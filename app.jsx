/* App shell: fixed-canvas scaling, header, HUD, legend, playback engine, Tweaks */

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "mapMode": "speed",
  "showLabels": true,
  "accent": "#E8002D",
  "playbackSpeed": 1
}/*EDITMODE-END*/;

const MODE_LABELS = { speed: 'Speed Heatmap', throttle: 'Throttle / Brake', gear: 'Gear Map', sector: 'Sector Map' };

function useCanvasScale(w, h) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / w, window.innerHeight / h));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [w, h]);
  return scale;
}

function Legend({ mode, accent }) {
  if (mode === 'speed') {
    return (
      <div className="legend">
        <span className="legend-title">SPEED</span>
        <div className="legend-bar" style={{ background: 'linear-gradient(90deg,#1656FF,#FF9A1F,#FF1E3C)' }} />
        <div className="legend-ends"><span>47</span><span>296 km/h</span></div>
      </div>
    );
  }
  if (mode === 'throttle') {
    return (
      <div className="legend row">
        <span className="legend-title">THROTTLE</span>
        <span className="lg-key"><i style={{ background: '#FF1E3C' }} />Full</span>
        <span className="lg-key"><i style={{ background: '#FF9A1F' }} />Coast</span>
        <span className="lg-key"><i style={{ background: '#1656FF' }} />Brake</span>
      </div>
    );
  }
  if (mode === 'gear') {
    return (
      <div className="legend row">
        <span className="legend-title">GEAR</span>
        {[1,2,3,4,5,6,7,8].map(g => <span key={g} className="lg-gear" style={{ background: GEAR_COLORS[g] }}>{g}</span>)}
      </div>
    );
  }
  return (
    <div className="legend row">
      <span className="legend-title">SECTOR</span>
      {[1,2,3].map(s => (
        <span key={s} className="lg-key"><i style={{ background: window.MONACO.SECTOR[s].color }} />{window.MONACO.SECTOR[s].name}</span>
      ))}
    </div>
  );
}

function HUD({ live, accent }) {
  if (!live) return null;
  const thr = live.throttle;
  return (
    <div className="hud">
      <div className="hud-speed">
        <span className="hud-val">{live.speed}</span>
        <span className="hud-unit">KM/H</span>
      </div>
      <div className="hud-row">
        <div className="hud-gear"><span className="hud-gear-label">GEAR</span><span className="hud-gear-num" style={{ color: accent }}>{live.gear}</span></div>
        <div className="hud-thr">
          <span className="hud-thr-label">{thr > 0 ? 'THROTTLE' : thr < 0 ? 'BRAKING' : 'COAST'}</span>
          <div className="hud-thr-bar">
            <div className="hud-thr-fill" style={{
              width: (thr > 0 ? 100 : thr < 0 ? 0 : 35) + '%',
              background: thr < 0 ? '#1656FF' : accent
            }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const { NODES, LAP, STATS, SYSTEMS } = window.MONACO;

  const [playing, setPlaying] = useState(true);
  const [lapTime, setLapTime] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [profile, setProfile] = useState(null);

  const total = LAP.seconds;
  const scale = useCanvasScale(1600, 980);

  // playback loop
  const raf = useRef(0);
  const last = useRef(0);
  useEffect(() => {
    if (!playing) return;
    last.current = performance.now();
    const tick = (now) => {
      const dt = (now - last.current) / 1000;
      last.current = now;
      setLapTime((prev) => (prev + dt * t.playbackSpeed) % total);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, t.playbackSpeed, total]);

  // derive live telemetry from profile + lapTime
  let live = null, currentCorner = null;
  if (profile) {
    const dist = profile.distAtTime(lapTime);
    const si = Math.round(dist / profile.total * profile.N) % profile.N;
    const samp = profile.samples[si];
    live = { speed: Math.round(samp.speed), gear: samp.gear, sector: samp.sector, throttle: samp.throttle };
    // nearest corner ahead
    const corners = NODES.filter(n => n.corner);
    let best = Infinity;
    corners.forEach((c) => {
      const cd = profile.nodeDist[NODES.indexOf(c)];
      const ahead = (cd - dist + profile.total) % profile.total;
      if (ahead < best) { best = ahead; currentCorner = c; }
    });
  }

  const selectedNode = selectedId != null ? NODES.find(n => n.n === selectedId) : null;
  const explorerCorner = selectedNode || currentCorner;
  const isLive = selectedId == null;

  function selectCorner(n) {
    setSelectedId(n);
    setPlaying(false);
    if (profile) {
      const node = NODES.find(nd => nd.n === n);
      const dd = profile.nodeDist[NODES.indexOf(node)];
      setLapTime(profile.timeAtDist(dd));
    }
  }
  function togglePlay() {
    if (!playing) { setSelectedId(null); }
    setPlaying(p => !p);
  }
  function restart() { setSelectedId(null); setLapTime(0); setPlaying(true); }
  function scrubStart() { setPlaying(false); setSelectedId(null); }

  return (
    <div className="stage">
      <div className="canvas" style={{ transform: `translate(-50%,-50%) scale(${scale})` }}>
        {/* HEADER */}
        <header className="header">
          <div className="hd-left">
            <div className="hd-eyebrow"><span className="hd-flag" />Formula 1 · Grand Prix de Monaco · Qualifying</div>
            <h1 className="hd-title">Anatomy of a <em>Lap</em></h1>
          </div>
          <div className="hd-right">
            <div className="hd-laptime">
              <span className="hd-lt-label">Pole Lap</span>
              <span className="hd-lt-val">{LAP.time}</span>
            </div>
            <div className="hd-meta">3.337 KM<span className="hd-dot">/</span>19 TURNS<span className="hd-dot">/</span>78 LAPS</div>
          </div>
        </header>

        {/* MAIN */}
        <div className="main">
          <section className="panel track-panel">
            <div className="track-topbar">
              <span className="panel-eyebrow">Circuit de Monaco</span>
              <span className="mode-tag" style={{ borderColor: t.accent, color: t.accent }}>{MODE_LABELS[t.mapMode]}</span>
            </div>
            <div className="track-holder">
              <TrackMap
                nodes={NODES} mapMode={t.mapMode} showLabels={t.showLabels}
                selectedId={selectedId} onSelect={selectCorner}
                lapTime={lapTime} accent={t.accent} onProfile={setProfile} />
              <HUD live={live} accent={t.accent} />
              <Legend mode={t.mapMode} accent={t.accent} />
            </div>
          </section>

          <aside className="side-col">
            <CornerExplorer corner={explorerCorner} isLive={isLive} accent={t.accent} />
            <CarAnatomy systems={SYSTEMS} accent={t.accent} />
          </aside>
        </div>

        {/* BOTTOM */}
        <div className="bottom">
          <section className="panel bottom-left">
            <div className="tl-row">
              <PlaybackControls playing={playing} onToggle={togglePlay} onRestart={restart} accent={t.accent} />
              <LapTimeline lap={LAP} lapTime={lapTime} playing={playing}
                onSeek={setLapTime} onScrubStart={scrubStart} accent={t.accent} />
            </div>
          </section>
          <section className="panel bottom-right">
            <MiniStats stats={STATS} accent={t.accent} />
          </section>
        </div>

        {/* TWEAKS */}
        <TweaksPanel>
          <TweakSection label="Track map" />
          <TweakSelect label="Map mode" value={t.mapMode}
            options={['speed', 'throttle', 'gear', 'sector']}
            onChange={(v) => setTweak('mapMode', v)} />
          <TweakToggle label="Corner labels" value={t.showLabels} onChange={(v) => setTweak('showLabels', v)} />
          <TweakSection label="Playback" />
          <TweakSlider label="Playback speed" value={t.playbackSpeed} min={0.25} max={3} step={0.25} unit="x"
            onChange={(v) => setTweak('playbackSpeed', v)} />
          <TweakSection label="Brand" />
          <TweakColor label="Accent" value={t.accent}
            options={['#E8002D', '#00E5FF', '#FFD000', '#19E07A', '#B026FF']}
            onChange={(v) => setTweak('accent', v)} />
        </TweaksPanel>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
