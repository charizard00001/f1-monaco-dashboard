/* Monaco Grand Prix — lap anatomy data.
   Stylized but Monaco-accurate telemetry for a pole qualifying lap (~1:10.270).
   Track laid out clockwise on a 1000 x 720 viewBox. Nodes in driving order.
   `corner: true` nodes get a labelled marker + telemetry card; others shape the line. */
(function () {
  // Sector colours (real F1 timing colours)
  var SECTOR = {
    1: { name: 'Sector 1', color: '#E8002D' }, // red
    2: { name: 'Sector 2', color: '#F4C300' }, // yellow
    3: { name: 'Sector 3', color: '#B026FF' }  // purple
  };

  // Ordered nodes around the lap. speed = km/h at that point.
  var NODES = [
    { x: 210, y: 560, sector: 1, speed: 282 }, // start/finish line
    { x: 292, y: 532, sector: 1, speed: 292 }, // S/F straight (near top speed)
    { x: 364, y: 520, sector: 1, speed: 92, corner: true, n: 1, name: 'Sainte Devote', short: 'STE DEVOTE',
      tel: { entry: 290, apex: 92, exit: 132, brake: 95, gear: 2, type: 'Right · 1st-gear flick' } },
    { x: 328, y: 398, sector: 1, speed: 232 }, // Beau Rivage climb (flat out)
    { x: 300, y: 252, sector: 1, speed: 110, corner: true, n: 3, name: 'Massenet', short: 'MASSENET',
      tel: { entry: 250, apex: 110, exit: 150, brake: 60, gear: 3, type: 'Left · blind crest' } },
    { x: 388, y: 196, sector: 1, speed: 142, corner: true, n: 4, name: 'Casino Square', short: 'CASINO',
      tel: { entry: 150, apex: 142, exit: 162, brake: 28, gear: 4, type: 'Right · over the brow' } },
    { x: 470, y: 214, sector: 2, speed: 150 },
    { x: 526, y: 282, sector: 2, speed: 90, corner: true, n: 5, name: 'Mirabeau', short: 'MIRABEAU',
      tel: { entry: 175, apex: 90, exit: 112, brake: 65, gear: 2, type: 'Right · downhill entry' } },
    { x: 516, y: 342, sector: 2, speed: 78 },
    { x: 458, y: 366, sector: 2, speed: 47, corner: true, n: 6, name: 'Grand Hotel Hairpin', short: 'HAIRPIN',
      tel: { entry: 96, apex: 47, exit: 76, brake: 45, gear: 1, type: 'Right · slowest in F1' } },
    { x: 522, y: 402, sector: 2, speed: 88 },
    { x: 612, y: 426, sector: 2, speed: 92, corner: true, n: 8, name: 'Portier', short: 'PORTIER',
      tel: { entry: 112, apex: 92, exit: 134, brake: 30, gear: 2, type: 'Right · onto seafront' } },
    { x: 724, y: 418, sector: 2, speed: 224 },
    { x: 822, y: 476, sector: 2, speed: 284, corner: true, n: 9, name: 'Tunnel', short: 'TUNNEL',
      tel: { entry: 250, apex: 284, exit: 296, brake: 0, gear: 8, type: 'Right · flat out, blind' } },
    { x: 852, y: 566, sector: 2, speed: 296 }, // tunnel exit — fastest point
    { x: 788, y: 622, sector: 3, speed: 70, corner: true, n: 10, name: 'Nouvelle Chicane', short: 'CHICANE',
      tel: { entry: 296, apex: 70, exit: 122, brake: 110, gear: 2, type: 'Left-right · heavy braking' } },
    { x: 652, y: 650, sector: 3, speed: 150, corner: true, n: 12, name: 'Tabac', short: 'TABAC',
      tel: { entry: 185, apex: 150, exit: 172, brake: 25, gear: 4, type: 'Left · against the wall' } },
    { x: 560, y: 606, sector: 3, speed: 118, corner: true, n: 13, name: 'Swimming Pool', short: 'POOL',
      tel: { entry: 248, apex: 118, exit: 130, brake: 40, gear: 3, type: 'Left-right-right-left esses' } },
    { x: 506, y: 652, sector: 3, speed: 88 },
    { x: 414, y: 664, sector: 3, speed: 80, corner: true, n: 17, name: 'La Rascasse', short: 'RASCASSE',
      tel: { entry: 112, apex: 80, exit: 96, brake: 22, gear: 2, type: 'Right · tight & late' } },
    { x: 322, y: 632, sector: 3, speed: 100, corner: true, n: 18, name: 'Anthony Noghes', short: 'A. NOGHES',
      tel: { entry: 110, apex: 100, exit: 138, brake: 18, gear: 2, type: 'Right · onto the straight' } }
  ];

  var LAP = {
    driver: 'POLE LAP',
    time: '1:10.270',
    seconds: 70.270,
    sectors: [
      { id: 1, label: 'S1', time: '19.512', seconds: 19.512, color: SECTOR[1].color },
      { id: 2, label: 'S2', time: '34.226', seconds: 34.226, color: SECTOR[2].color },
      { id: 3, label: 'S3', time: '16.532', seconds: 16.532, color: SECTOR[3].color }
    ]
  };

  var STATS = [
    { label: 'Top speed', value: '296', unit: 'km/h', tag: 'TUNNEL EXIT' },
    { label: 'Min speed', value: '47', unit: 'km/h', tag: 'HAIRPIN' },
    { label: 'Full throttle', value: '47', unit: '%', tag: 'OF THE LAP' },
    { label: 'Braking zones', value: '8', unit: 'major', tag: 'HEAVY STOPS' },
    { label: 'Gear changes', value: '52', unit: '/ lap', tag: 'BUSIEST GRID' },
    { label: 'Corners', value: '19', unit: 'turns', tag: '3.337 KM' }
  ];

  // Car systems most stressed at Monaco. stress 0-100 for the bar.
  var SYSTEMS = [
    { key: 'wing', name: 'Front Wing', stress: 96, load: 'MAX DOWNFORCE',
      note: 'Highest-downforce package of the year — every wing element maxed for mechanical grip.' },
    { key: 'brakes', name: 'Brakes', stress: 88, load: 'EXTREME HEAT',
      note: 'Stop-start layout spikes disc temps; little airflow to cool between zones.' },
    { key: 'gearbox', name: 'Gearbox', stress: 82, load: '52 SHIFTS / LAP',
      note: 'Constant up/down shifts — among the most gear changes on the calendar.' },
    { key: 'tyres', name: 'Tyres', stress: 64, load: 'LOW DEG · HIGH GRIP',
      note: 'Smooth surface means low wear, but warm-up and mechanical grip are everything.' }
  ];

  window.MONACO = { NODES: NODES, SECTOR: SECTOR, LAP: LAP, STATS: STATS, SYSTEMS: SYSTEMS };
})();
