/* TrackMap — stylised Monaco circuit with speed heatmap, sector colouring,
   clickable corner markers and an animated car dot driven by lap time. */
const { useState, useEffect, useRef, useMemo } = React;

const CX = 510, CY = 430; // visual centre of the circuit, for label placement

function colorForSample(s, mode, accent) {
  if (mode === 'speed') return speedColor(s.speed);
  if (mode === 'throttle') return throttleColor(s.throttle);
  if (mode === 'gear') return GEAR_COLORS[s.gear];
  if (mode === 'sector') return window.MONACO.SECTOR[s.sector].color;
  return accent;
}

// Heatmap layer — memoised so the 60fps dot updates don't re-diff hundreds of lines.
const Heatmap = React.memo(function Heatmap({ profile, mode, accent }) {
  if (!profile) return null;
  const s = profile.samples;
  const segs = [];
  for (let i = 0; i < s.length; i++) {
    const a = s[i], b = s[(i + 1) % s.length];
    segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, c: colorForSample(a, mode, accent) });
  }
  return (
    <g>
      <g filter="url(#trackGlow)" opacity="0.55">
        {segs.map((g, i) => (
          <line key={i} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}
            stroke={g.c} strokeWidth="17" strokeLinecap="round" />
        ))}
      </g>
      {segs.map((g, i) => (
        <line key={i} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}
          stroke={g.c} strokeWidth="7.5" strokeLinecap="round" />
      ))}
    </g>
  );
});

function CornerMarkers({ nodes, profile, showLabels, selectedId, onSelect, accent }) {
  if (!profile) return null;
  const corners = nodes.filter(n => n.corner);
  return (
    <g>
      {corners.map((nd) => {
        const sc = window.MONACO.SECTOR[nd.sector].color;
        const sel = selectedId === nd.n;
        // outward label direction
        const dx = nd.x - CX, dy = nd.y - CY;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        const lx = nd.x + ux * 46, ly = nd.y + uy * 46;
        const anchor = ux > 0.25 ? 'start' : ux < -0.25 ? 'end' : 'middle';
        return (
          <g key={nd.n} className="corner-marker" onClick={() => onSelect(nd.n)} style={{ cursor: 'pointer' }}>
            {showLabels && (
              <g opacity={sel ? 1 : 0.92}>
                <line x1={nd.x + ux * 13} y1={nd.y + uy * 13} x2={lx} y2={ly}
                  stroke={sel ? accent : 'rgba(255,255,255,.28)'} strokeWidth="1.2" />
                <text x={lx + ux * 5} y={ly + uy * 4} textAnchor={anchor}
                  className="corner-label" fill={sel ? '#fff' : 'rgba(238,242,248,.82)'}
                  style={{ fontWeight: sel ? 700 : 600 }}>
                  <tspan className="corner-num" fill={sc}>{'T' + nd.n + '  '}</tspan>
                  {nd.short}
                </text>
              </g>
            )}
            {sel && <circle cx={nd.x} cy={nd.y} r="16" fill="none" stroke={accent} strokeWidth="2" className="sel-ring" />}
            <circle cx={nd.x} cy={nd.y} r={sel ? 8 : 5.5} fill="#0D0F14" stroke={sc} strokeWidth="2.5" />
            <circle cx={nd.x} cy={nd.y} r={sel ? 3.4 : 2.4} fill={sc} />
            {/* invisible larger hit target */}
            <circle cx={nd.x} cy={nd.y} r="20" fill="transparent" />
          </g>
        );
      })}
    </g>
  );
}

function TrackMap({ nodes, mapMode, showLabels, selectedId, onSelect, lapTime, accent, onProfile }) {
  const pathRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const d = useMemo(() => catmullRomClosed(nodes, 0.5), [nodes]);

  useEffect(() => {
    if (pathRef.current) {
      const p = buildProfile(pathRef.current, nodes, window.MONACO.LAP.seconds);
      setProfile(p);
      if (onProfile) onProfile(p);
    }
  }, [d]);

  // current car position + trail
  let car = null;
  if (profile && pathRef.current) {
    const dist = profile.distAtTime(lapTime);
    const pt = pathRef.current.getPointAtLength(dist);
    const trail = [];
    for (let k = 1; k <= 7; k++) {
      const td = (dist - k * profile.total * 0.012 + profile.total) % profile.total;
      const tp = pathRef.current.getPointAtLength(td);
      trail.push({ x: tp.x, y: tp.y, o: 0.5 * (1 - k / 8), r: 4.5 * (1 - k / 9) });
    }
    car = { x: pt.x, y: pt.y, trail };
  }

  const heatmap = useMemo(() => <Heatmap profile={profile} mode={mapMode} accent={accent} />, [profile, mapMode, accent]);
  const markers = useMemo(
    () => <CornerMarkers nodes={nodes} profile={profile} showLabels={showLabels} selectedId={selectedId} onSelect={onSelect} accent={accent} />,
    [profile, showLabels, selectedId, accent]
  );

  const sfNode = nodes[0];

  return (
    <svg viewBox="0 0 1000 720" className="track-svg" preserveAspectRatio="xMidYMid meet">
      <defs>
        <filter id="trackGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="dotGlow" x="-300%" y="-300%" width="700%" height="700%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* measurement / dot path (invisible) */}
      <path ref={pathRef} d={d} fill="none" stroke="none" />
      {/* dark casing for depth */}
      <path d={d} fill="none" stroke="#05070B" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#181C25" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />

      {heatmap}
      {markers}

      {/* start/finish line */}
      <g transform={`translate(${sfNode.x},${sfNode.y})`}>
        <rect x="-3" y="-13" width="6" height="26" fill="#fff" rx="1" transform="rotate(20)" />
        <text x="0" y="34" textAnchor="middle" className="sf-label" fill="rgba(255,255,255,.6)">START / FINISH</text>
      </g>

      {/* car dot + trail */}
      {car && (
        <g>
          {car.trail.map((t, i) => (
            <circle key={i} cx={t.x} cy={t.y} r={t.r} fill={accent} opacity={t.o} />
          ))}
          <circle cx={car.x} cy={car.y} r="12" fill={accent} opacity="0.5" filter="url(#dotGlow)" />
          <circle cx={car.x} cy={car.y} r="6.5" fill="#fff" />
          <circle cx={car.x} cy={car.y} r="3" fill={accent} />
        </g>
      )}
    </svg>
  );
}

window.TrackMap = TrackMap;
