import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';

const G = 1.4;
const R = 287;
const PA = 101325;

function simulateDischarge(p0g, dmm, VL, TC, Cd) {
  const p0 = PA + p0g * 1e5;
  const A = Math.PI * Math.pow(dmm / 2000, 2);
  const V = VL / 1000;
  const T = TC + 273.15;
  const crit = Math.pow(2 / (G + 1), G / (G - 1));

  const mdot = (P) => {
    const r = PA / P;
    if (r <= crit) {
      return Cd * A * P * Math.sqrt(G / (R * T)) * Math.pow(2 / (G + 1), (G + 1) / (2 * (G - 1)));
    }
    return Cd * A * P * Math.sqrt((2 * G) / ((G - 1) * R * T) * (Math.pow(r, 2 / G) - Math.pow(r, (G + 1) / G)));
  };

  const tau = V / (Cd * A * Math.sqrt(G * R * T));
  const dt = tau / 300;
  let P = p0;
  let t = 0;
  let i = 0;
  const pts = [{ t: 0, p: p0g }];

  while (P - PA > 0.01 * (p0 - PA) && i < 30000) {
    P -= (mdot(P) * R * T) / V * dt;
    t += dt;
    i += 1;
    if (i % 5 === 0) pts.push({ t, p: (P - PA) / 1e5 });
  }
  pts.push({ t, p: (P - PA) / 1e5 });

  const half = pts.find((q) => q.p <= p0g / 2);
  return {
    pts,
    tEnd: t,
    flow0: (mdot(p0) / 1.204) * 60000,
    choked: PA / p0 <= crit,
    tHalf: half ? half.t : t,
  };
}

function fmtTime(s) {
  if (s < 90) return `${s.toFixed(s < 10 ? 1 : 0)} s`;
  if (s < 5400) return `${(s / 60).toFixed(1)} min`;
  return `${(s / 3600).toFixed(1)} h`;
}

const SEEDS = Array.from({ length: 60 }, (_, i) => ({
  x: Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1,
  y: Math.abs(Math.sin(i * 78.233) * 12345.678) % 1,
  s: 1 + (i % 5),
}));

function SliderRow({ label, value, unit, min, max, step, onChange }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-[#335441]">{label}</span>
        <span className="font-mono font-extrabold text-[#00311e]">
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="mt-1 w-full accent-[#00311e] cursor-pointer"
      />
    </div>
  );
}

function TankGraphic({ p0, pNow, tick }) {
  const ratio = Math.max(0, pNow / p0);
  const count = Math.round(ratio * SEEDS.length);

  const particles = SEEDS.slice(0, count).map((s, i) => {
    const x = 62 + s.x * 196 + Math.sin(tick * 0.07 * s.s + i) * 7;
    const y = 46 + s.y * 138 + Math.cos(tick * 0.06 * s.s + i * 2) * 7;
    return <circle key={i} cx={x} cy={y} r={2.4} fill="#335441" opacity={0.85} />;
  });

  const stream =
    ratio > 0.02
      ? Array.from({ length: 7 }, (_, i) => {
          const f = (tick * 0.02 * (0.4 + ratio) + i / 7) % 1;
          return (
            <circle
              key={`s-${i}`}
              cx={292 + f * (40 + 60 * ratio)}
              cy={115 + Math.sin(i * 3 + f * 6) * (2 + 10 * f)}
              r={2.3}
              fill="#00311e"
              opacity={(1 - f) * 0.9}
            />
          );
        })
      : null;

  const angle = -120 + ratio * 240;

  return (
    <svg viewBox="0 0 400 245" className="w-full" role="img" aria-label="Tank leaking gas">
      <rect
        x={50}
        y={34}
        width={220}
        height={162}
        rx={16}
        fill="#AAB883"
        opacity={0.18 + 0.35 * ratio}
        stroke="#00311e"
        strokeWidth={2}
      />
      <rect x={50} y={34} width={220} height={162} rx={16} fill="none" stroke="#00311e" strokeWidth={2} />
      <rect x={268} y={108} width={8} height={14} fill="#fef7e5" />
      <path d="M270 108 h10 M270 122 h10" stroke="#00311e" strokeWidth={2} />
      {particles}
      {stream}
      <text x={290} y={148} fill="#00311e" fontSize={11} fontWeight={700}>
        leak
      </text>
      <g transform="translate(335,52)">
        <circle r={30} fill="#ffffff" stroke="#335441" strokeWidth={2} />
        <line
          x1={0}
          y1={0}
          x2={0}
          y2={-24}
          stroke="#00311e"
          strokeWidth={2.5}
          strokeLinecap="round"
          transform={`rotate(${angle})`}
        />
        <circle r={3.5} fill="#00311e" />
        <text y={46} textAnchor="middle" fill="#00311e" fontSize={11} fontWeight={700}>
          {pNow.toFixed(2)} bar g
        </text>
      </g>
      <text x={50} y={222} fill="#335441" fontSize={11} fontWeight={600}>
        Gas density tracks pressure; dark dots show the escaping jet
      </text>
    </svg>
  );
}

function DischargeCurve({ pts, tEnd, p0, frac }) {
  const W = 580;
  const H = 260;
  const L = 52;
  const B = 30;
  const T = 28;
  const Rr = 28;

  const x = (t) => L + (t / tEnd) * (W - L - Rr);
  const y = (v) => T + (1 - v / p0) * (H - T - B);
  const pathD = pts.map((q, i) => `${i ? 'L' : 'M'}${x(q.t).toFixed(1)} ${y(q.p).toFixed(1)}`).join('');
  const idx = Math.min(pts.length - 1, Math.round(frac * (pts.length - 1)));
  const cur = pts[idx];
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[420px]" role="img" aria-label="Pressure decay curve">
        <text x={L} y={13} fill="#00311e" fontSize={11} fontWeight={700}>
          bar (gauge)
        </text>
        {ticks.map((f) => (
          <g key={f}>
            <line x1={L} x2={W - Rr} y1={y(p0 * f)} y2={y(p0 * f)} stroke="#d4d4d8" strokeDasharray="3 3" />
            <text x={L - 8} y={y(p0 * f) + 4} textAnchor="end" fill="#335441" fontSize={11} fontWeight={700}>
              {(p0 * f).toFixed(1)}
            </text>
            <text x={x(tEnd * f)} y={H - 8} textAnchor="middle" fill="#335441" fontSize={11} fontWeight={700}>
              {fmtTime(tEnd * f)}
            </text>
          </g>
        ))}
        <path d={pathD} fill="none" stroke="#00311e" strokeWidth={2.5} />
        <line
          x1={x(cur.t)}
          x2={x(cur.t)}
          y1={T}
          y2={H - B}
          stroke="#AAB883"
          strokeWidth={2}
          strokeDasharray="4 3"
        />
        <circle cx={x(cur.t)} cy={y(cur.p)} r={5.5} fill="#AAB883" stroke="#00311e" strokeWidth={2} />
      </svg>
    </div>
  );
}

export default function PressureLeakageVisualizer() {
  const [p0, setP0] = useState(8);
  const [d, setD] = useState(1);
  const [V, setV] = useState(20);
  const [T, setT] = useState(20);
  const [cd, setCd] = useState(0.62);
  const [frac, setFrac] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [tick, setTick] = useState(0);

  const sim = useMemo(() => simulateDischarge(p0, d, V, T, cd), [p0, d, V, T, cd]);
  const raf = useRef(null);
  const last = useRef(0);

  useEffect(() => {
    if (!playing) return undefined;
    const step = (ts) => {
      const dt = last.current ? (ts - last.current) / 1000 : 0;
      last.current = ts;
      setTick((k) => k + 1);
      setFrac((f) => {
        const n = f + dt / 10;
        if (n >= 1) {
          setPlaying(false);
          return 1;
        }
        return n;
      });
      raf.current = requestAnimationFrame(step);
    };
    last.current = 0;
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);

  const idx = Math.min(sim.pts.length - 1, Math.round(frac * (sim.pts.length - 1)));
  const pNow = sim.pts[idx].p;

  const togglePlay = () => {
    if (frac >= 1) setFrac(0);
    setPlaying((p) => !p);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Controls Card */}
        <div className="rounded-2xl border-2 border-[#335441] bg-white p-4 nb-shadow space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-extrabold text-[#00311e]">Orifice Discharge Parameters</h3>
            <StatusBadge variant="info">Illustrative Sim</StatusBadge>
          </div>
          <SliderRow label="Initial pressure" value={p0} unit="bar g" min={1} max={30} step={0.5} onChange={(v) => { setP0(v); setFrac(0); }} />
          <SliderRow label="Hole diameter" value={d} unit="mm" min={0.1} max={5} step={0.1} onChange={(v) => { setD(v); setFrac(0); }} />
          <SliderRow label="Tank volume" value={V} unit="L" min={1} max={200} step={1} onChange={(v) => { setV(v); setFrac(0); }} />
          <SliderRow label="Gas temperature" value={T} unit="°C" min={-20} max={80} step={1} onChange={(v) => { setT(v); setFrac(0); }} />
          <SliderRow label="Discharge coeff." value={cd} unit="" min={0.5} max={1} step={0.01} onChange={(v) => { setCd(v); setFrac(0); }} />

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={togglePlay}
              className="nb-btn inline-flex items-center gap-1.5 bg-[#00311e] px-4 py-1.5 text-xs font-bold text-[#fef7e5]"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Pause' : frac >= 1 ? 'Replay' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setFrac(0);
              }}
              className="nb-btn inline-flex items-center gap-1.5 bg-[#fef7e5] px-3.5 py-1.5 text-xs font-bold text-[#00311e]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={frac}
            aria-label="Simulation timeline scrubber"
            onChange={(e) => {
              setPlaying(false);
              setFrac(parseFloat(e.target.value));
            }}
            className="w-full accent-[#00311e] cursor-pointer"
          />
        </div>

        {/* Tank Visualizer */}
        <div className="flex flex-col justify-center rounded-2xl border-2 border-[#335441] bg-[#fef7e5] p-4 nb-shadow">
          <TankGraphic p0={p0} pNow={pNow} tick={tick} />
        </div>
      </div>

      {/* Simulation Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border-2 border-[#335441] bg-white px-4 py-3 nb-shadow">
          <span className="block text-[11px] font-bold text-[#335441]/75">Initial Leak Rate</span>
          <b className="font-display text-lg font-extrabold text-[#00311e]">
            {sim.flow0.toFixed(sim.flow0 < 10 ? 2 : 0)} L/min
          </b>
        </div>
        <div className="rounded-xl border-2 border-[#335441] bg-white px-4 py-3 nb-shadow">
          <span className="block text-[11px] font-bold text-[#335441]/75">Time to Half Pressure</span>
          <b className="font-display text-lg font-extrabold text-[#00311e]">{fmtTime(sim.tHalf)}</b>
        </div>
        <div className="rounded-xl border-2 border-[#335441] bg-[#AAB883] px-4 py-3 nb-shadow">
          <span className="block text-[11px] font-bold text-[#00311e]/80">Initial Flow Regime</span>
          <b className="font-display text-lg font-extrabold text-[#00311e]">
            {sim.choked ? 'Choked (sonic)' : 'Subsonic'}
          </b>
        </div>
      </div>

      {/* Decay Curve SVG */}
      <div className="rounded-2xl border-2 border-[#335441] bg-white p-4 nb-shadow">
        <DischargeCurve pts={sim.pts} tEnd={sim.tEnd} p0={p0} frac={frac} />
        <p className="mt-2 text-[11px] font-medium text-[#335441]/75">
          Isothermal ideal-gas orifice model (1 atm). Illustrative simulation only — tyre compliance limits quantitative
          flow inference in the physical prototype.
        </p>
      </div>
    </div>
  );
}
