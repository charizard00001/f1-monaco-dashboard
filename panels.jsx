/* Corner Explorer + Car Anatomy panels */

function Gauge({ label, value, unit, accent }) {
  return (
    <div className="tel-cell">
      <div className="tel-cell-label">{label}</div>
      <div className="tel-cell-value" style={accent ? { color: accent } : null}>
        {value}<span className="tel-cell-unit">{unit}</span>
      </div>
    </div>
  );
}

function SpeedTrace({ tel, accent }) {
  // mini entry->apex->exit curve
  const w = 248, h = 56;
  const vals = [tel.entry, tel.apex, tel.exit];
  const max = 300, min = 40;
  const xs = [10, w / 2, w - 10];
  const ys = vals.map(v => h - 8 - (v - min) / (max - min) * (h - 16));
  const pathD = `M ${xs[0]} ${ys[0]} Q ${xs[0] + 40} ${ys[1]} ${xs[1]} ${ys[1]} T ${xs[2]} ${ys[2]}`;
  return (
    <svg className="speed-trace" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <line x1="0" y1={h - 8} x2={w} y2={h - 8} stroke="rgba(255,255,255,.08)" strokeWidth="1" />
      <path d={pathD} fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
      {xs.map((x, i) => (
        <g key={i}>
          <circle cx={x} cy={ys[i]} r="3.5" fill="#0D0F14" stroke={accent} strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}

function CornerExplorer({ corner, isLive, accent }) {
  if (!corner) return null;
  const sec = window.MONACO.SECTOR[corner.sector];
  const t = corner.tel;
  return (
    <div className="panel corner-panel">
      <div className="panel-head">
        <span className="panel-eyebrow">Corner Explorer</span>
        <span className={'live-pill ' + (isLive ? 'on' : '')}>
          <i className="dot" />{isLive ? 'LIVE' : 'SELECTED'}
        </span>
      </div>

      <div className="corner-title-row">
        <div className="corner-tnum" style={{ color: sec.color }}>T{corner.n}</div>
        <div className="corner-name-wrap">
          <div className="corner-name">{corner.name}</div>
          <div className="corner-type">{t.type}</div>
        </div>
        <div className="sector-pill" style={{ borderColor: sec.color, color: sec.color }}>{sec.name}</div>
      </div>

      <div className="tel-grid">
        <Gauge label="Entry" value={t.entry} unit=" km/h" />
        <Gauge label="Apex" value={t.apex} unit=" km/h" accent={accent} />
        <Gauge label="Exit" value={t.exit} unit=" km/h" />
      </div>

      <SpeedTrace tel={t} accent={accent} />

      <div className="corner-foot">
        <div className="foot-item">
          <div className="tel-cell-label">Braking point</div>
          <div className="foot-value">{t.brake > 0 ? t.brake + 'm' : '\u2014'}</div>
        </div>
        <div className="foot-sep" />
        <div className="foot-item">
          <div className="tel-cell-label">Gear at apex</div>
          <div className="foot-value gear-big">{t.gear}</div>
        </div>
      </div>
    </div>
  );
}

function CarAnatomy({ systems, accent }) {
  return (
    <div className="panel car-panel">
      <div className="panel-head">
        <span className="panel-eyebrow">Car under load</span>
        <span className="panel-sub">MONACO SET-UP</span>
      </div>
      <div className="sys-list">
        {systems.map((s) => (
          <div className="sys-row" key={s.key}>
            <div className="sys-top">
              <span className="sys-name">{s.name}</span>
              <span className="sys-load" style={{ color: s.stress > 85 ? accent : 'rgba(238,242,248,.7)' }}>{s.load}</span>
            </div>
            <div className="sys-bar">
              <div className="sys-bar-fill" style={{
                width: s.stress + '%',
                background: s.stress > 85 ? accent : s.stress > 75 ? '#FF9A1F' : '#F4C300'
              }} />
            </div>
            <div className="sys-note">{s.note}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

window.CornerExplorer = CornerExplorer;
window.CarAnatomy = CarAnatomy;
