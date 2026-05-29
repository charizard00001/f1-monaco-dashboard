/* Bottom bar: lap-time sector timeline (also the scrubber), playback controls, mini stats */

function fmt(sec) {
  sec = Math.max(0, sec);
  const m = Math.floor(sec / 60);
  const s = (sec % 60);
  const ss = s.toFixed(3);
  return m + ':' + (s < 10 ? '0' : '') + ss;
}
function fmtShort(sec) {
  return (Math.max(0, sec)).toFixed(3);
}

function LapTimeline({ lap, lapTime, playing, onSeek, onScrubStart, accent }) {
  const barRef = useRef(null);
  const total = lap.seconds;
  const frac = Math.min(1, lapTime / total);

  function seekFromEvent(e) {
    const r = barRef.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    onSeek(Math.max(0, Math.min(1, x)) * total);
  }
  function down(e) {
    onScrubStart();
    seekFromEvent(e);
    const move = (ev) => seekFromEvent(ev);
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  // current sector
  let acc = 0, curSec = 1;
  for (const s of lap.sectors) { if (lapTime >= acc) curSec = s.id; acc += s.seconds; }

  return (
    <div className="timeline-wrap">
      <div className="timeline-head">
        <span className="panel-eyebrow">Lap Time Breakdown</span>
        <div className="time-readout">
          <span className="time-now" style={{ color: accent }}>{fmtShort(lapTime)}</span>
          <span className="time-tot">/ {lap.time}</span>
        </div>
      </div>
      <div className="timeline-bar" ref={barRef} onPointerDown={down}>
        {lap.sectors.map((s) => (
          <div key={s.id} className={'tl-sector ' + (curSec === s.id ? 'active' : '')}
            style={{ flex: s.seconds, '--sc': s.color }}>
            <div className="tl-fill" style={{ background: s.color }} />
            <div className="tl-sector-label">
              <span className="tl-s" style={{ color: s.color }}>{s.label}</span>
              <span className="tl-time">{s.time}</span>
            </div>
          </div>
        ))}
        {/* progress mask + playhead */}
        <div className="tl-progress" style={{ width: (frac * 100) + '%' }} />
        <div className="tl-head" style={{ left: (frac * 100) + '%', background: accent }}>
          <span className="tl-head-knob" style={{ borderColor: accent }} />
        </div>
      </div>
    </div>
  );
}

function PlaybackControls({ playing, onToggle, onRestart, accent }) {
  return (
    <div className="pb-controls">
      <button className="pb-btn ghost" onClick={onRestart} title="Restart lap">
        <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" fill="currentColor" /></svg>
      </button>
      <button className="pb-btn play" onClick={onToggle} style={{ background: accent }} title={playing ? 'Pause' : 'Play lap'}>
        {playing
          ? <svg viewBox="0 0 24 24" width="22" height="22"><rect x="6" y="5" width="4" height="14" fill="#fff" /><rect x="14" y="5" width="4" height="14" fill="#fff" /></svg>
          : <svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5v14l11-7z" fill="#fff" /></svg>}
      </button>
    </div>
  );
}

function MiniStats({ stats, accent }) {
  return (
    <div className="stats-grid">
      {stats.map((s, i) => (
        <div className="stat-tile" key={i}>
          <div className="stat-value">{s.value}<span className="stat-unit">{s.unit}</span></div>
          <div className="stat-label">{s.label}</div>
          <div className="stat-tag" style={{ color: accent }}>{s.tag}</div>
        </div>
      ))}
    </div>
  );
}

window.LapTimeline = LapTimeline;
window.PlaybackControls = PlaybackControls;
window.MiniStats = MiniStats;
