/* Cyber Run Pro — physics.js : fizik reyèl pou vitès la.
   Motè ak koub pisans, bwat vitès (chanjman vitès otomatik), rezistans lè (v²), rezistans woulman,
   fren motè, fren ABS ki limite pa adezyon kawoutchou yo, downforce, patinaj nan demaraj.
   Inite: vitès an km/h (menm jan ak rès jwèt la), yon pa = 1/60 s. */
(function (root) {
  'use strict';
  const G = 9.81, RHO = 1.2, DT = 1 / 60, KMH = 3.6;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* m: mas (kg) · kw: pisans nan wou yo · mu: adezyon kawoutchou · crr: rezistans woulman
     gears: kantite vitès · red: liy wouj (tr/min) · idle: ralanti · shift: tan pou chanje vitès (s)
     launch: pati pwa a ki ka pouse (moto: limit wheelie) · eb: fren motè (m/s² nan liy wouj)
     df: downforce (plis adezyon a gwo vitès) · ev: motè elektrik (yon sèl vitès) */
  const SPECS = {
    moto:    { m: 275,  kw: 120, mu: 1.05, crr: 0.018, gears: 6, red: 12500, idle: 1300, shift: 0.07, launch: 0.78, eb: 1.3, df: 0.05 },
    machin:  { m: 1450, kw: 560, mu: 1.25, crr: 0.012, gears: 7, red: 8500,  idle: 900,  shift: 0.06, launch: 0.80, eb: 1.0, df: 0.45 },
    truck:   { m: 2950, kw: 640, mu: 0.95, crr: 0.016, gears: 6, red: 6200,  idle: 700,  shift: 0.22, launch: 0.85, eb: 1.2, df: 0.05 },
    phantom: { m: 1550, kw: 560, mu: 1.20, crr: 0.012, gears: 7, red: 8000,  idle: 850,  shift: 0.08, launch: 0.80, eb: 1.0, df: 0.35 },
    buggy:   { m: 900,  kw: 260, mu: 1.00, crr: 0.022, gears: 5, red: 7500,  idle: 900,  shift: 0.15, launch: 0.80, eb: 1.4, df: 0.10 },
    bolt:    { m: 240,  kw: 140, mu: 1.05, crr: 0.016, gears: 1, red: 15000, idle: 0,    shift: 0,    launch: 0.78, eb: 1.6, df: 0.05, ev: true }
  };

  // Koub pisans motè a selon pousantaj tr/min (x = rpm / liy wouj). Motè elektrik: pisans konstan.
  const powerCurve = (s, x) => s.ev ? 1 : clamp(x * (2.1 - 1.15 * x), 0.22, 1);

  function create(type, vmaxKmh) {
    const s = SPECS[type] || SPECS.machin;
    const vmax = Math.max(60, vmaxKmh || 220) / KMH;
    const top = vmax * 1.12;                                     // liy wouj nan dènye vitès la
    const vg = [];                                               // vitès (m/s) nan liy wouj pou chak gear
    for (let i = 1; i <= s.gears; i++) vg.push(top * Math.pow(i / s.gears, 0.6));
    // Rezistans lè (Cd·A) kalkile pou vitès tèminal la tonbe jis sou vitès maksimòm jwèt la
    const vt = vmax * 1.03, P = s.kw * 1000 * powerCurve(s, vt / top);
    const cda = Math.max(0.2, 2 * (P / vt - s.crr * s.m * G) / (RHO * vt * vt));
    return { s, vmax, vg, cda, gear: 1, rpm: s.idle, shiftT: 0, shiftEvent: 0, slip: false, accel: 0 };
  }

  /* Yon pa fizik. Retounen nouvo vitès la (km/h). boost = miltiplikatè nitro (1 = pa gen nitro). */
  function step(st, speedKmh, throttle, brake, boost, capKmh) {
    const s = st.s, v = Math.max(0, speedKmh / KMH), m = s.m;
    const vr = clamp(v / st.vmax, 0, 1.5);
    const grip = s.mu * G * (1 + s.df * vr * vr);                // adezyon (m/s²), monte ak downforce
    const drag = 0.5 * RHO * st.cda * v * v / m + s.crr * G * (v > 0.3 ? 1 : 0);
    st.shiftEvent = 0; st.slip = false;

    // Bwat vitès otomatik
    if (st.shiftT > 0) st.shiftT -= DT;
    if (!s.ev) {
      while (st.gear > 1 && v < st.vg[st.gear - 2] * 0.62) { st.gear--; st.shiftEvent = -1; }
      if (throttle && !brake && st.shiftT <= 0 && st.gear < s.gears && v >= st.vg[st.gear - 1] * 0.97) {
        st.gear++; st.shiftT = s.shift; st.shiftEvent = 1;
      }
    }
    const vgTop = st.vg[st.gear - 1];
    const x = clamp(v / vgTop, 0, 1.05);

    let a;
    if (brake) {
      a = -(Math.min(grip, 1.6 * G) * 0.95) - drag;               // fren ABS: limite pa adezyon kawoutchou yo
    } else if (throttle) {
      let drive = 0;
      if (st.shiftT <= 0 || s.ev) {
        const P = s.kw * 1000 * powerCurve(s, Math.max(x, 0.3)) * boost * boost * boost;
        const traction = grip * s.launch;
        drive = Math.min(P / (m * Math.max(v, 2)), traction);
        if (x >= 1.02 && boost <= 1) drive = 0;                    // limitè rpm (nitro pase l)
        if (boost > 1) drive += (boost - 1) * 2.6 * G;              // nitro: pouse dirèk (tankou yon fize)
        st.slip = P / (m * Math.max(v, 2)) > traction * 1.15 && v < 30;
      }
      a = drive - drag;
    } else {
      a = -drag - s.eb * clamp(x, 0.15, 1);                       // fren motè
    }

    let nv = Math.max(0, v + a * DT) * KMH;
    if (capKmh != null && nv > capKmh) nv = Math.max(capKmh, speedKmh - 1.2);   // desann dousman anba limit lan (egz. apre nitro)
    st.accel += ((nv - speedKmh) / KMH / DT - st.accel) * 0.15;  // akselerasyon lis (m/s²) pou kamera a

    // Tr/min: swiv vitès la; desann pandan yon chanjman vitès
    const target = s.ev ? Math.max(600, (v / vgTop) * s.red) : Math.max(s.idle, x * s.red);
    st.rpm += (target - st.rpm) * (st.shiftT > 0 ? 0.35 : 0.5);
    return nv;
  }

  const api = {
    SPECS, create, step, powerCurve,
    st: null, ready: false,
    reset(type, vmaxKmh) { this.st = create(type, vmaxKmh); this.ready = true; },
    step1(speed, throttle, brake, boost, cap) { return step(this.st, speed, throttle, brake, boost, cap); },
    get gear() { return this.st ? this.st.gear : 1; },
    get gears() { return this.st ? this.st.s.gears : 1; },
    get rpm() { return this.st ? this.st.rpm : 0; },
    get rpmFrac() { return this.st ? clamp(this.st.rpm / this.st.s.red, 0, 1) : 0; },
    get ev() { return !!(this.st && this.st.s.ev); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.CRPHYS = api;
})(typeof window !== 'undefined' ? window : null);
