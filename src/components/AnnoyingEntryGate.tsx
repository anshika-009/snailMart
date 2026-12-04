import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Language, translateText } from "../data/translations";

interface AnnoyingEntryGateProps {
  lang: Language;
  onComplete: (consentSummary: string) => void;
}

// 3D Pretzel: slowly sways while you wait. It plumps up as the meter climbs to 99%
// and deflates as the meter falls back to 0%. Moving the mouse too fast turns it
// angry red, makes it shake and spins it backwards.
const PRETZEL_R = 0.1; // thickness of the dough rope

const PRETZEL_POINTS: [number, number, number][] = [
  // left end, resting on top of the left arm of the "U"
  [-0.8, -0.1, 0.2],
  [-0.45, 0.0, 0.12],
  // first pass through the centre crossing (over)
  [0.0, 0.22, 0.14],
  // up and around the right lobe
  [0.2, 0.52, 0.0],
  [0.48, 0.72, 0],
  [0.8, 0.45, 0],
  // down the right arm and around the bottom of the "U"
  [0.88, -0.05, 0],
  [0.62, -0.58, 0],
  [0.0, -0.8, 0],
  [-0.62, -0.58, 0],
  [-0.88, -0.05, 0],
  // up and around the left lobe
  [-0.8, 0.45, 0],
  [-0.48, 0.72, 0],
  [-0.2, 0.52, 0],
  // second pass through the centre crossing (under)
  [0.0, 0.22, -0.14],
  [0.45, 0.0, 0.0],
  // right end, resting on top of the right arm of the "U"
  [0.8, -0.1, 0.2],
];

// Deterministic pseudo-random so the salt never jumps around between renders.
const rand = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const QueueShell3D: React.FC<{ progress: number; penalized: boolean }> = ({
  progress,
  penalized,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const shown = useRef(progress);

  const { curve, tube, salt, startPt, endPt } = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(
      PRETZEL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      "centripetal",
    );
    const geo = new THREE.TubeGeometry(c, 260, PRETZEL_R, 18, false);
    const grains: {
      pos: [number, number, number];
      rot: [number, number, number];
      size: number;
    }[] = [];
    const COUNT = 54;
    for (let i = 0; i < COUNT; i++) {
      const t = (i + 0.5) / COUNT;
      const pt = c.getPointAt(t);
      grains.push({
        pos: [
          pt.x + (rand(i + 1) - 0.5) * 0.09,
          pt.y + (rand(i + 101) - 0.5) * 0.09,
          pt.z + PRETZEL_R * 0.92,
        ],
        rot: [rand(i + 7) * 3, rand(i + 13) * 3, rand(i + 29) * 3],
        size: 0.028 + rand(i + 51) * 0.022,
      });
    }
    return {
      curve: c,
      tube: geo,
      salt: grains,
      startPt: c.getPointAt(0),
      endPt: c.getPointAt(1),
    };
  }, []);

  useEffect(() => () => tube.dispose(), [tube]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    // Ease the displayed progress so the pretzel grows/shrinks smoothly.
    shown.current += (progress - shown.current) * Math.min(1, delta * 6);
    const done = Math.min(1, Math.max(0, shown.current / 100));

    if (groupRef.current) {
      const g = groupRef.current;
      g.rotation.y = penalized ? t * -4.5 : Math.sin(t * 0.8) * 0.55;
      g.rotation.x = -0.12 + Math.sin(t * 0.6) * 0.05;
      g.rotation.z = penalized
        ? Math.sin(t * 30) * 0.25
        : Math.sin(t * 1.5) * 0.04;
      g.scale.setScalar((0.72 + done * 0.4) * (1 + Math.sin(t * 3) * 0.015));
    }
  });

  const dough = penalized ? "#ef4444" : "#a8601f";
  const doughGlow = penalized ? "#b91c1c" : "#3b1d08";

  return (
    <group>
      <ambientLight intensity={0.85} />
      <directionalLight position={[2, 4, 3]} intensity={1.7} />
      <pointLight position={[-2, 0.5, 2]} intensity={0.7} color="#fde68a" />

      <group ref={groupRef}>
        <mesh geometry={tube}>
          <meshPhysicalMaterial
            color={dough}
            emissive={doughGlow}
            emissiveIntensity={0.35}
            roughness={0.45}
            clearcoat={0.6}
            clearcoatRoughness={0.35}
          />
        </mesh>

        {/* rounded rope ends */}
        {[startPt, endPt].map((pt, idx) => (
          <mesh key={idx} position={pt}>
            <sphereGeometry args={[PRETZEL_R, 18, 14]} />
            <meshPhysicalMaterial
              color={dough}
              emissive={doughGlow}
              emissiveIntensity={0.35}
              roughness={0.45}
              clearcoat={0.6}
            />
          </mesh>
        ))}

        {/* coarse salt */}
        {salt.map((g, idx) => (
          <mesh key={idx} position={g.pos} rotation={g.rot}>
            <boxGeometry args={[g.size, g.size, g.size]} />
            <meshStandardMaterial
              color="#fffaf0"
              roughness={0.3}
              emissive="#ffffff"
              emissiveIntensity={0.15}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/*  PHASE 2 — "Cookie Jar": a preference centre that fights back.      */
/*  - Eight cookie types, each a tiny toggle that needs a 1.5s hold.   */
/*  - Toggling one nudges a random neighbour the other way.            */
/*  - The Accept/Reject labels swap every 1.1s.                        */
/*  - Details live in a postage-stamp scroll box you must read to end. */
/*  - The jar slowly shrinks. Click fast.                              */
/* ------------------------------------------------------------------ */

const COOKIES = [
  {
    id: "essential",
    label: 'Strictly Necessary Cookies (we define "necessary")',
  },
  { id: "marketing", label: "Marketing cookies that follow you into dreams" },
  { id: "chocchip", label: "Chocolate-chip cookies (not edible, sadly)" },
  { id: "posture", label: "Posture & slouch analytics" },
  { id: "sock", label: "Sock colour fingerprinting" },
  { id: "uncle", label: "Share your search history with your uncle" },
  { id: "lunar", label: "Lunar-phase based price personalisation" },
  { id: "regret", label: "Regret telemetry (always on)" },
];

const LEGALESE =
  "By interacting with, looking at, thinking about, or being near this cookie jar you irrevocably consent to all cookies, past, present, and snack-adjacent. SnailMart may share cookie data with partners, subsidiaries, distant cousins, and the moon. Rejecting cookies constitutes acceptance. Accepting cookies constitutes acceptance. Reading this constitutes acceptance. Scroll to the end of this notice to enable the button that says what it says. ";

const CookieJar: React.FC<{ onDone: (summary: string) => void }> = ({
  onDone,
}) => {
  const [on, setOn] = useState<string[]>(COOKIES.map((c) => c.id));
  const [swap, setSwap] = useState(false);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const [scale, setScale] = useState(1);
  const [msg, setMsg] = useState("Click a switch to change it. (Probably.)");
  const [confirmStep, setConfirmStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSwap((s) => !s), 1100);
    return () => clearInterval(id);
  }, []);

  // The jar shrinks slowly but never below 75%, then resets.
  useEffect(() => {
    const id = setInterval(
      () => setScale((s) => (s <= 0.78 ? 1 : s - 0.03)),
      900,
    );
    return () => clearInterval(id);
  }, []);

  const toggle = (id: string) => {
    const flip = (list: string[], x: string) =>
      list.includes(x) ? list.filter((y) => y !== x) : [...list, x];
    setOn((prev) => {
      let next = flip(prev, id);
      // 1 in 3 clicks also flips a random neighbour the other way.
      if (Math.random() < 0.33) {
        const others = COOKIES.filter((c) => c.id !== id);
        const victim = others[Math.floor(Math.random() * others.length)];
        next = flip(next, victim.id);
        setMsg(
          `Changed that one. "${victim.label.split(" ")[0]}…" also changed. You are welcome.`,
        );
      } else {
        setMsg("Changed. For now.");
      }
      return next;
    });
  };

  const labelA = swap ? "Reject All" : "Accept All";
  const labelB = swap ? "Accept All" : "Reject All";

  const finish = () => {
    if (confirmStep < 2) {
      setConfirmStep((s) => s + 1);
      setMsg(
        confirmStep === 0
          ? "Are you sure you want to make a choice? Choices are final (and ignored)."
          : "Last chance to choose differently. We will still do what we want.",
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
      <h2 className="text-base font-black ugly-serif mb-0.5">
        🍪 Cookie Jar™ Preference Centre
      </h2>

      <div className="space-y-1 mb-2 bg-white/80 border border-slate-400 p-2">
        {COOKIES.map((c) => {
          const checked = on.includes(c.id);
          return (
            <label
              key={c.id}
              className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(c.id)}
                className="w-3.5 h-3.5 shrink-0 accent-slate-600"
              />
              <span>{c.label}</span>
            </label>
          );
        })}
      </div>

      <div
        data-legal
        className="h-10 overflow-y-scroll text-[8px] leading-tight text-slate-500 border border-slate-400 bg-white/60 p-1 mb-2"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2)
            setScrolledToEnd(true);
        }}
      >
        {LEGALESE.repeat(4)}
      </div>

      <p className="text-[10px] font-mono font-bold text-rose-700 min-h-[1.5rem]">
        {msg}
      </p>

      <div className="flex gap-2 mt-1">
        <button
          type="button"
          disabled={!scrolledToEnd}
          onClick={finish}
          className="flex-1 py-1.5 text-[11px] font-bold bg-slate-300 text-slate-600 border border-slate-400 disabled:opacity-50"
        >
          {labelA}
        </button>
        <button
          type="button"
          disabled={!scrolledToEnd}
          onClick={finish}
          className="flex-1 py-1.5 text-[11px] font-bold bg-slate-300 text-slate-600 border border-slate-400 disabled:opacity-50"
        >
          {labelB}
        </button>
      </div>
      {!scrolledToEnd && (
        <p className="text-[9px] text-slate-500 mt-1">
          Buttons unlock after scrolling the tiny box to the bottom.
        </p>
      )}
    </div>
  );
};

export const AnnoyingEntryGate: React.FC<AnnoyingEntryGateProps> = ({
  lang,
  onComplete,
}) => {
  const [phase, setPhase] = useState<"queue" | "cookies">("queue");

  // Phase 1: Anti-Speed Queue Gate.
  // The meter climbs to 99%, then FALLS back to 0%, and only at 0% does the page open.
  // Moving the mouse too fast sets you back: -14% while climbing, +10% while falling.
  const [progress, setProgress] = useState(14);
  const [direction, setDirection] = useState<"up" | "down">("up");
  const [penalized, setPenalized] = useState(false);
  const [queueMsg, setQueueMsg] = useState(
    "Hold STILL! Moving your mouse too fast resets your queue progress!",
  );
  const lastMouseRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const progressRef = useRef(14);
  const directionRef = useRef<"up" | "down">("up");

  useEffect(() => {
    if (phase !== "queue") return;
    let openTimer: ReturnType<typeof setTimeout> | undefined;

    const timer = setInterval(() => {
      const prev = progressRef.current;
      let next = prev;

      if (directionRef.current === "up") {
        next = Math.min(99, prev + 5);
        if (next >= 99) {
          directionRef.current = "down";
          setDirection("down");
          setQueueMsg(
            "99%! Now the timer counts back DOWN to 0. The page opens only at zero.",
          );
        }
      } else {
        next = Math.max(0, prev - 3);
        if (next <= 0) {
          clearInterval(timer);
          setQueueMsg("0%. The page is opening. Probably.");
          openTimer = setTimeout(() => setPhase("cookies"), 550);
        }
      }

      progressRef.current = next;
      setProgress(next);
    }, 240);

    return () => {
      clearInterval(timer);
      if (openTimer) clearTimeout(openTimer);
    };
  }, [phase]);

  const handleQueueMouseMove = (e: React.MouseEvent) => {
    if (phase !== "queue" || progressRef.current <= 0) return;
    const now = performance.now();
    if (lastMouseRef.current) {
      const dist = Math.hypot(
        e.clientX - lastMouseRef.current.x,
        e.clientY - lastMouseRef.current.y,
      );
      const dt = Math.max(16, now - lastMouseRef.current.t);
      const speed = dist / dt; // px per ms
      if (speed > 1.35) {
        setPenalized(true);
        if (directionRef.current === "up") {
          progressRef.current = Math.max(5, progressRef.current - 14);
          setQueueMsg(
            "🚨 MOUSE MOVED TOO FAST! Patience violation: -14% progress!",
          );
        } else {
          progressRef.current = Math.min(99, progressRef.current + 10);
          setQueueMsg(
            "🚨 MOUSE MOVED TOO FAST! The countdown went back UP by 10%!",
          );
        }
        setProgress(progressRef.current);
        setTimeout(() => setPenalized(false), 600);
      }
    }
    lastMouseRef.current = { x: e.clientX, y: e.clientY, t: now };
  };

  return (
    <div
      onMouseMove={handleQueueMouseMove}
      className="fixed inset-0 z-50 bg-gradient-to-br from-rose-950 via-slate-950 to-amber-950 text-white flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="max-w-lg w-full bg-yellow-300 text-slate-950 border-4 border-slate-950 rounded-3xl p-6 shadow-[10px_10px_0px_#ef4444] my-auto">
        {phase === "queue" ? (
          <div className="text-center">
            <span className="inline-block bg-rose-600 text-white px-3 py-1 rounded-full text-xs font-mono font-black uppercase mb-2 animate-pulse">
              🐌 ANTI-SPEED WAITING ROOM
            </span>
            <h1 className="text-2xl font-black cursed-font mb-1">
              {translateText(
                "SnailMart Patience Check",
                "स्नेलमार्ट धैर्य परीक्षा",
                lang,
              )}
            </h1>

            <div className="w-full h-56 bg-slate-950 border-4 border-slate-900 rounded-2xl overflow-hidden mb-3">
              <Canvas camera={{ position: [0, 0, 3.1], fov: 45 }}>
                <QueueShell3D progress={progress} penalized={penalized} />
              </Canvas>
            </div>

            <div className="w-full h-7 bg-slate-900 rounded-full border-2 border-slate-950 overflow-hidden relative mb-2">
              <div
                className={`h-full transition-all duration-150 ${
                  penalized
                    ? "bg-rose-600"
                    : direction === "down"
                      ? "bg-amber-400"
                      : "bg-lime-400"
                }`}
                style={{ width: `${Math.min(100, progress)}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-xs font-mono font-black text-white drop-shadow">
                {Math.floor(progress)}% {direction === "down" ? "▼" : "▲"}
              </span>
            </div>

            <p
              className={`text-xs font-mono font-black min-h-[2.25rem] flex items-center justify-center ${
                penalized ? "text-rose-700 animate-shake" : "text-slate-900"
              }`}
            >
              {queueMsg}
            </p>
          </div>
        ) : (
          <CookieJar onDone={onComplete} />
        )}
      </div>
    </div>
  );
};
