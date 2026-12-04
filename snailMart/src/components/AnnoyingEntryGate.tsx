import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../data/translations';

interface AnnoyingEntryGateProps {
  lang: Language;
  onComplete: (consentSummary: string) => void;
}

/* ------------------------------------------------------------------ */
/*  PHASE 1 — "Loading" that only loads while you babysit it.          */
/*  Three bars. Each one needs you to keep pressing a tiny, moving     */
/*  "Keep Alive" button. Stop for 1.2s and the bar drains. Finishing   */
/*  a bar just reveals another bar.                                    */
/* ------------------------------------------------------------------ */

const LOADER_STAGES = [
  { title: 'Loading SnailMart…', done: 'Loaded! Now loading the loader…' },
  { title: 'Loading the loader…', done: 'Loaded! Now un-loading things you did not need…' },
  { title: 'Un-loading…', done: 'Almost! Re-loading the first bar for quality assurance…' },
];

const FAKE_STATUS = [
  'Reticulating splines (slowly)',
  'Asking the server nicely',
  'Buffering your patience',
  'Polishing 0 of 4,217 pixels',
  'Waiting for a snail to finish a sentence',
  'Compressing the word "instant"',
];

const SEQUENCE = [0, 1, 2, 0]; // the first bar comes back for a second round

const KeepAliveLoader: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [step, setStep] = useState(0); // index into SEQUENCE
  const [pct, setPct] = useState(0);
  const [status, setStatus] = useState(FAKE_STATUS[0]);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [flash, setFlash] = useState('');
  const lastPressRef = useRef(performance.now());
  const doneRef = useRef(false);

  // Drain when you stop pressing.
  useEffect(() => {
    const id = setInterval(() => {
      if (performance.now() - lastPressRef.current > 1200) {
        setPct((p) => (p >= 100 ? p : Math.max(0, p - 4)));
      }
    }, 150);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setStatus(FAKE_STATUS[Math.floor(Math.random() * FAKE_STATUS.length)]);
    }, 1800);
    return () => clearInterval(id);
  }, []);

  const stage = SEQUENCE[Math.min(step, SEQUENCE.length - 1)];

  const press = () => {
    if (doneRef.current) return;
    lastPressRef.current = performance.now();
    // The button hops somewhere new on every press.
    setPos({ x: 8 + Math.random() * 84, y: 18 + Math.random() * 72 });
    const next = pct + 3 + Math.random() * 4;
    if (next < 100) {
      setPct(next);
      return;
    }
    doneRef.current = true;
    setPct(100);
    const last = step >= SEQUENCE.length - 1;
    setFlash(last ? 'Loaded. For real this time. Probably.' : LOADER_STAGES[stage].done);
    setTimeout(() => {
      doneRef.current = false;
      setFlash('');
      setPct(0);
      if (last) onDone();
      else setStep((s) => s + 1);
    }, 1300);
  };

  const current = LOADER_STAGES[stage];

  return (
    <div className="text-center">
      <span className="inline-block bg-black text-lime-300 px-2 py-0.5 text-[10px] font-mono font-black uppercase mb-2">
        loading… ({step}/{SEQUENCE.length} bars)
      </span>
      <h1 className="text-lg font-black mb-1 ugly-serif">{current.title}</h1>
      <p className="text-[11px] font-mono text-slate-700 mb-2">{status}</p>

      <div className="relative w-full h-4 bg-slate-300 border border-slate-600 mb-1">
        <div
          className="h-full bg-slate-500"
          style={{ width: `${pct}%`, transition: 'width 0.6s steps(3)' }}
        />
      </div>
      <p className="text-[10px] font-mono text-slate-500 mb-2">
        {/* The percent label lies by up to 8 points. */}
        {Math.max(0, Math.min(100, Math.round(pct + ((step * 7) % 17) - 8)))}% (approximately)
      </p>

      <div className="relative w-full h-40 bg-slate-950 border-2 border-slate-600 overflow-hidden">
        <p className="absolute top-1 left-1 right-1 text-[9px] font-mono text-slate-500">
          Press KEEP ALIVE to keep loading. It moves. We are not sorry.
        </p>
        <button
          type="button"
          onClick={press}
          style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[9px] font-mono font-bold bg-slate-700 text-slate-300 border border-slate-500 hover:bg-slate-600"
        >
          keep alive
        </button>
      </div>

      <p className="text-xs font-black text-rose-700 min-h-[2rem] mt-2">{flash}</p>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  PHASE 2 — "Cookie Jar": a preference centre that fights back.      */
/*  - Eight cookie types, each a tiny toggle that needs a 1.5s hold.   */
/*  - Toggling one nudges a random neighbour the other way.            */
/*  - The Accept/Reject labels swap every 1.1s.                        */
/*  - Details live in a postage-stamp scroll box you must read to end. */
/*  - The jar slowly shrinks. Click fast.                              */
/* ------------------------------------------------------------------ */

const COOKIES = [
  { id: 'essential', label: 'Strictly Necessary Cookies (we define "necessary")' },
  { id: 'marketing', label: 'Marketing cookies that follow you into dreams' },
  { id: 'chocchip', label: 'Chocolate-chip cookies (not edible, sadly)' },
  { id: 'posture', label: 'Posture & slouch analytics' },
  { id: 'sock', label: 'Sock colour fingerprinting' },
  { id: 'uncle', label: 'Share your search history with your uncle' },
  { id: 'lunar', label: 'Lunar-phase based price personalisation' },
  { id: 'regret', label: 'Regret telemetry (always on)' },
];

const LEGALESE =
  'By interacting with, looking at, thinking about, or being near this cookie jar you irrevocably consent to all cookies, past, present, and snack-adjacent. SnailMart may share cookie data with partners, subsidiaries, distant cousins, and the moon. Rejecting cookies constitutes acceptance. Accepting cookies constitutes acceptance. Reading this constitutes acceptance. Scroll to the end of this notice to enable the button that says what it says. ';

const CookieJar: React.FC<{ onDone: (summary: string) => void }> = ({ onDone }) => {
  const [on, setOn] = useState<string[]>(COOKIES.map((c) => c.id));
  const [holding, setHolding] = useState<string | null>(null);
  const [holdPct, setHoldPct] = useState(0);
  const [swap, setSwap] = useState(false);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const [scale, setScale] = useState(1);
  const [msg, setMsg] = useState('Hold a toggle for 1.5 seconds to change it.');
  const [confirmStep, setConfirmStep] = useState(0);
  const holdTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const id = setInterval(() => setSwap((s) => !s), 1100);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setScale((s) => (s <= 0.55 ? 1 : s - 0.03)), 700);
    return () => clearInterval(id);
  }, []);

  const stopHold = () => {
    if (holdTimer.current) clearInterval(holdTimer.current);
    holdTimer.current = null;
    setHolding(null);
    setHoldPct(0);
  };

  const startHold = (id: string) => {
    stopHold();
    setHolding(id);
    let pct = 0;
    holdTimer.current = setInterval(() => {
      pct += 10;
      setHoldPct(pct);
      if (pct >= 100) {
        stopHold();
        setOn((prev) => {
          let next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
          // Neighbour sabotage: flip a different random toggle the other way.
          const others = COOKIES.filter((c) => c.id !== id);
          const victim = others[Math.floor(Math.random() * others.length)];
          next = next.includes(victim.id)
            ? next.filter((x) => x !== victim.id)
            : [...next, victim.id];
          setMsg(`Changed "${id}". "${victim.id}" also changed. You are welcome.`);
          return next;
        });
      }
    }, 150);
  };

  useEffect(() => () => stopHold(), []);

  const labelA = swap ? 'Reject All' : 'Accept All';
  const labelB = swap ? 'Accept All' : 'Reject All';

  const finish = () => {
    // Every button path ends the same way: more consent than you wanted.
    if (confirmStep < 2) {
      setConfirmStep((s) => s + 1);
      setMsg(
        confirmStep === 0
          ? 'Are you sure you want to make a choice? Choices are final (and ignored).'
          : 'Last chance to choose differently. We will still do what we want.'
      );
      return;
    }
    onDone(`${Math.max(on.length, 6)}/8 cookies baked into you`);
  };

  return (
    <div
      className="origin-top transition-transform duration-700"
      style={{ transform: `scale(${scale})` }}
    >
      <h2 className="text-base font-black ugly-serif mb-0.5">🍪 Cookie Jar™ Preference Centre</h2>
      <p className="text-[10px] text-slate-500 mb-2">
        This jar is shrinking. Plan accordingly.
      </p>

      <div className="space-y-1 mb-2 bg-white/80 border border-slate-400 p-2">
        {COOKIES.map((c) => {
          const checked = on.includes(c.id);
          const isHolding = holding === c.id;
          return (
            <div key={c.id} className="flex items-center gap-2 text-[10px] text-slate-600">
              <button
                type="button"
                aria-pressed={checked}
                onPointerDown={() => startHold(c.id)}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                className="relative w-6 h-3 rounded-full border border-slate-500 shrink-0 overflow-hidden"
                style={{ background: checked ? '#a3a3a3' : '#d4d4d4' }}
              >
                <span
                  className="absolute top-0 h-full bg-slate-700"
                  style={{ width: isHolding ? `${holdPct}%` : checked ? '100%' : '0%' }}
                />
              </button>
              <span>{c.label}</span>
            </div>
          );
        })}
      </div>

      <div
        className="h-10 overflow-y-scroll text-[8px] leading-tight text-slate-500 border border-slate-400 bg-white/60 p-1 mb-2"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) setScrolledToEnd(true);
        }}
      >
        {LEGALESE.repeat(6)}
      </div>

      <p className="text-[10px] font-mono font-bold text-rose-700 min-h-[1.5rem]">{msg}</p>

      <div className="flex gap-2 mt-1">
        <button
          type="button"
          disabled={!scrolledToEnd}
          onClick={finish}
          className="flex-1 py-1 text-[10px] font-bold bg-slate-300 text-slate-500 border border-slate-400 disabled:opacity-50"
        >
          {labelA}
        </button>
        <button
          type="button"
          disabled={!scrolledToEnd}
          onClick={finish}
          className="flex-1 py-1 text-[10px] font-bold bg-slate-300 text-slate-500 border border-slate-400 disabled:opacity-50"
        >
          {labelB}
        </button>
      </div>
      {!scrolledToEnd && (
        <p className="text-[9px] text-slate-500 mt-1">Buttons unlock after scrolling the tiny box. All of it.</p>
      )}
    </div>
  );
};

export const AnnoyingEntryGate: React.FC<AnnoyingEntryGateProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'loader' | 'cookies'>('loader');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-md w-full bg-neutral-200 text-slate-900 border-2 border-slate-500 p-5 my-auto">
        {phase === 'loader' ? (
          <KeepAliveLoader onDone={() => setPhase('cookies')} />
        ) : (
          <CookieJar onDone={onComplete} />
        )}
      </div>
    </div>
  );
};
