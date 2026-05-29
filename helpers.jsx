/* Geometry + colour helpers for the Monaco dashboard. Exported to window. */

// --- Catmull-Rom -> cubic bezier, closed loop. Returns SVG path `d` string. ---
function catmullRomClosed(pts, tension) {
  tension = tension == null ? 0.5 : tension;
  var n = pts.length;
  var d = 'M ' + pts[0].x + ' ' + pts[0].y + ' ';
  for (var i = 0; i < n; i++) {
    var p0 = pts[(i - 1 + n) % n];
    var p1 = pts[i];
    var p2 = pts[(i + 1) % n];
    var p3 = pts[(i + 2) % n];
    var c1x = p1.x + (p2.x - p0.x) * tension / 3;
    var c1y = p1.y + (p2.y - p0.y) * tension / 3;
    var c2x = p2.x - (p3.x - p1.x) * tension / 3;
    var c2y = p2.y - (p3.y - p1.y) * tension / 3;
    d += 'C ' + c1x + ' ' + c1y + ' ' + c2x + ' ' + c2y + ' ' + p2.x + ' ' + p2.y + ' ';
  }
  return d + 'Z';
}

// --- colour utils ---
function hexToRgb(h) {
  h = h.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function mix(a, b, t) {
  var ra = hexToRgb(a), rb = hexToRgb(b);
  var r = Math.round(ra[0] + (rb[0] - ra[0]) * t);
  var g = Math.round(ra[1] + (rb[1] - ra[1]) * t);
  var bl = Math.round(ra[2] + (rb[2] - ra[2]) * t);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

// Speed heatmap: slow = deep blue, mid = amber, fast = bright red.
function speedColor(v) {
  var lo = 47, mid = 165, hi = 296;
  if (v <= mid) return mix('#1656FF', '#FF9A1F', (v - lo) / (mid - lo));
  return mix('#FF9A1F', '#FF1E3C', Math.min(1, (v - mid) / (hi - mid)));
}

// Throttle map: full throttle red, braking blue, neutral/cornering amber.
// state: 1 = on power, -1 = braking, 0 = coasting/cornering
function throttleColor(state) {
  if (state > 0) return '#FF1E3C';
  if (state < 0) return '#1656FF';
  return '#FF9A1F';
}

function gearForSpeed(v) {
  if (v < 55) return 1;
  if (v < 95) return 2;
  if (v < 135) return 3;
  if (v < 175) return 4;
  if (v < 215) return 5;
  if (v < 250) return 6;
  if (v < 285) return 7;
  return 8;
}
var GEAR_COLORS = {
  1: '#1656FF', 2: '#1E86FF', 3: '#16C2C2', 4: '#37D67A',
  5: '#F4C300', 6: '#FF9A1F', 7: '#FF5A2C', 8: '#FF1E3C'
};

// Build a sampled profile along the path. Returns { samples, total, byDist, timeMap, totalTime }.
// Each sample: { d (distance), x, y, speed, sector, gear }.
function buildProfile(pathEl, nodes, lapSeconds) {
  var total = pathEl.getTotalLength();
  var N = 420;
  var samples = [];

  // distance of each node along the path (closest-point search)
  var nodeDist = nodes.map(function () { return 0; });
  var coarse = 1400;
  var pts = [];
  for (var i = 0; i <= coarse; i++) {
    var p = pathEl.getPointAtLength(total * i / coarse);
    pts.push(p);
  }
  nodes.forEach(function (nd, ni) {
    var best = Infinity, bestD = 0;
    for (var j = 0; j <= coarse; j++) {
      var dx = pts[j].x - nd.x, dy = pts[j].y - nd.y;
      var dd = dx * dx + dy * dy;
      if (dd < best) { best = dd; bestD = total * j / coarse; }
    }
    nodeDist[ni] = bestD;
  });
  // node 0 sits at distance 0 (start/finish) — force monotonic increasing wrap
  // speed lookup by distance, interpolating between bracketing nodes (in node order)
  function speedAtDist(dist) {
    // find segment k such that nodeDist[k] <= dist < nodeDist[k+1] (with wrap)
    for (var k = 0; k < nodes.length; k++) {
      var a = nodeDist[k];
      var b = (k + 1 < nodes.length) ? nodeDist[k + 1] : total;
      if (b <= a) b += total;
      var dd = dist;
      if (dd < a) dd += total;
      if (dd >= a && dd <= b) {
        var t = (dd - a) / (b - a);
        var sa = nodes[k].speed;
        var sb = nodes[(k + 1) % nodes.length].speed;
        return { speed: sa + (sb - sa) * t, sector: nodes[k].sector };
      }
    }
    return { speed: nodes[0].speed, sector: 1 };
  }

  for (var s = 0; s < N; s++) {
    var dist = total * s / N;
    var pt = pathEl.getPointAtLength(dist);
    var info = speedAtDist(dist);
    samples.push({ d: dist, x: pt.x, y: pt.y, speed: info.speed, sector: info.sector, gear: gearForSpeed(info.speed) });
  }
  // throttle state from speed gradient
  for (var z = 0; z < N; z++) {
    var prev = samples[(z - 1 + N) % N].speed;
    var next = samples[(z + 1) % N].speed;
    var dv = next - prev;
    var st = 0;
    if (dv > 1.2 && samples[z].speed > 110) st = 1;
    else if (dv < -1.2) st = -1;
    samples[z].throttle = st;
  }

  // time map: dt per segment = length / speed, scaled so total == lapSeconds
  var cum = [0];
  for (var m = 1; m <= N; m++) {
    var seg = total / N;
    var sp = Math.max(30, samples[m % N].speed);
    cum.push(cum[m - 1] + seg / sp);
  }
  var rawTotal = cum[N];
  var scale = lapSeconds / rawTotal;
  var timeAtSample = cum.map(function (c) { return c * scale; });

  // time -> distance
  function distAtTime(tt) {
    tt = ((tt % lapSeconds) + lapSeconds) % lapSeconds;
    var lo = 0, hi = N;
    while (lo < hi) {
      var midi = (lo + hi) >> 1;
      if (timeAtSample[midi] < tt) lo = midi + 1; else hi = midi;
    }
    var i1 = Math.max(1, lo);
    var t0 = timeAtSample[i1 - 1], t1 = timeAtSample[i1];
    var f = t1 > t0 ? (tt - t0) / (t1 - t0) : 0;
    return total * ((i1 - 1) + f) / N;
  }

  function timeAtDist(dist) {
    dist = ((dist % total) + total) % total;
    var i = Math.round(dist / total * N);
    return timeAtSample[Math.max(0, Math.min(N, i))];
  }

  return {
    total: total, samples: samples, nodeDist: nodeDist, N: N,
    distAtTime: distAtTime, speedAtDist: speedAtDist,
    timeAtDist: timeAtDist, timeAtSample: timeAtSample
  };
}

Object.assign(window, {
  catmullRomClosed: catmullRomClosed,
  speedColor: speedColor, throttleColor: throttleColor,
  gearForSpeed: gearForSpeed, GEAR_COLORS: GEAR_COLORS,
  buildProfile: buildProfile, mix: mix
});
