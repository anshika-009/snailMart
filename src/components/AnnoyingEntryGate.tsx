import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Language, translateText } from '../data/translations';
import { ThreeStageSubmitButton } from './ThreeStageSubmitButton';

interface AnnoyingEntryGateProps {
  lang: Language;
  onComplete: (consentSummary: string) => void;
}

// 3D Slow Spinning Snail Shell & Sandglass Torture Scene
const QueueShell3D: React.FC<{ progress: number; penalized: boolean }> = ({
  progress,
  penalized,
}) => {
  const shellRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (shellRef.current) {
      shellRef.current.rotation.y = t * (penalized ? -4.5 : 0.45);
      shellRef.current.rotation.z = penalized ? Math.sin(t * 30) * 0.25 : Math.sin(t * 1.5) * 0.08;
      const s = 0.85 + (progress / 100) * 0.35;
      shellRef.current.scale.setScalar(s);
    }
  });

  return (
    <group>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2, 4, 3]} intensity={1.5} />
      <group ref={shellRef}>
        <mesh>
          <torusKnotGeometry args={[0.62, 0.22, 72, 12]} />
          <meshStandardMaterial
            color={penalized ? '#ef4444' : '#eab308'}
            emissive={penalized ? '#b91c1c' : '#854d0e'}
            emissiveIntensity={0.45}
            roughness={0.35}
          />
        </mesh>
      </group>
    </group>
  );
};

const INVASIVE_TRACKERS = [
  { id: 'fridge', label: 'Webcam access to judge your empty refrigerator' },
  { id: 'eyeblink', label: 'Track eyeball moisture & blink rate per product' },
  { id: '4am', label: 'Send 4:00 AM SMS updates about Gary the Snail’s posture' },
  { id: 'battery', label: 'Drain 18% extra battery for "atmospheric rendering"' },
  { id: 'crumbs', label: 'Monetize keyboard crumbs via third-party pigeons' },
];

export const AnnoyingEntryGate: React.FC<AnnoyingEntryGateProps> = ({ lang, onComplete }) => {
  const [phase, setPhase] = useState<'queue' | 'darkconsent'>('queue');

  // Phase 1: Anti-Speed Queue Gate (moving mouse fast pushes percentage BACKWARDS!)
  const [progress, setProgress] = useState(14);
  const [penalized, setPenalized] = useState(false);
  const [queueMsg, setQueueMsg] = useState(
    'Hold STILL! Moving your mouse too fast resets your queue progress!'
  );
  const lastMouseRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const betrayedRef = useRef(0);

  // Phase 2: Hostile Dark-Pattern Consent ("Reject All" checks MORE boxes!)
  const [checkedIds, setCheckedIds] = useState<string[]>(
    INVASIVE_TRACKERS.map((t) => t.id)
  );
  const [rejectAttempts, setRejectAttempts] = useState(0);
  const [pledgeText, setPledgeText] = useState('');

  useEffect(() => {
    if (phase !== 'queue') return;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 99 && betrayedRef.current === 0) {
          betrayedRef.current = 1;
          setQueueMsg('BETRAYAL! 99% → 96% (Somebody sneezed in front of you in the queue)');
          return 96;
        }
        if (prev >= 99 && betrayedRef.current === 1) {
          betrayedRef.current = 2;
          setQueueMsg('Almost... 99% → 98% (Snail tied its shoelace)');
          return 98;
        }
        if (prev >= 99 && betrayedRef.current >= 2) {
          clearInterval(timer);
          setTimeout(() => setPhase('darkconsent'), 550);
          return 100;
        }
        return Math.min(99, prev + 5);
      });
    }, 240);

    return () => clearInterval(timer);
  }, [phase]);

  const handleQueueMouseMove = (e: React.MouseEvent) => {
    if (phase !== 'queue') return;
    const now = performance.now();
    if (lastMouseRef.current) {
      const dist = Math.hypot(e.clientX - lastMouseRef.current.x, e.clientY - lastMouseRef.current.y);
      const dt = Math.max(16, now - lastMouseRef.current.t);
      const speed = dist / dt; // px per ms
      if (speed > 1.35) {
        setPenalized(true);
        setProgress((p) => Math.max(5, p - 14));
        setQueueMsg('🚨 MOUSE MOVED TOO FAST! Patience violation: -14% progress!');
        setTimeout(() => setPenalized(false), 600);
      }
    }
    lastMouseRef.current = { x: e.clientX, y: e.clientY, t: now };
  };

  const toggleTracker = (id: string) => {
    setCheckedIds((prev) => {
      if (prev.includes(id)) {
        // Unchecking one sometimes re-checks another random one!
        const remaining = prev.filter((x) => x !== id);
        if (Math.random() < 0.45 && remaining.length < INVASIVE_TRACKERS.length - 1) {
          const other = INVASIVE_TRACKERS.find((t) => t.id !== id && !remaining.includes(t.id));
          if (other) return [...remaining, other.id];
        }
        return remaining;
      }
      return [...prev, id];
    });
  };

  const handleRejectAllTrap = () => {
    // Hostile dark pattern: Reject All selects EVERY checkbox + insults you!
    setRejectAttempts((c) => c + 1);
    setCheckedIds(INVASIVE_TRACKERS.map((t) => t.id));
  };

  const canEnter = pledgeText.trim().toUpperCase() === 'I CONSENT TO PAIN';

  return (
    <div
      onMouseMove={handleQueueMouseMove}
      className="fixed inset-0 z-50 bg-gradient-to-br from-rose-950 via-slate-950 to-amber-950 text-white flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="max-w-lg w-full bg-yellow-300 text-slate-950 border-4 border-slate-950 rounded-3xl p-6 shadow-[10px_10px_0px_#ef4444] my-auto">
        {phase === 'queue' ? (
          <div className="text-center">
            <span className="inline-block bg-rose-600 text-white px-3 py-1 rounded-full text-xs font-mono font-black uppercase mb-2 animate-pulse">
              🐌 ANTI-SPEED WAITING ROOM
            </span>
            <h1 className="text-2xl font-black cursed-font mb-1">
              {translateText('SnailMart Patience Check', 'स्नेलमार्ट धैर्य परीक्षा', lang)}
            </h1>
            <p className="text-xs font-bold text-slate-800 mb-3">
              Keep your cursor STILL while our 3D Snail Shell loads. Moving your mouse fast deducts
              progress!
            </p>

            <div className="w-full h-48 bg-slate-950 border-4 border-slate-900 rounded-2xl overflow-hidden mb-3">
              <Canvas camera={{ position: [0, 0, 2.8], fov: 45 }}>
                <QueueShell3D progress={progress} penalized={penalized} />
              </Canvas>
            </div>

            <div className="w-full h-7 bg-slate-900 rounded-full border-2 border-slate-950 overflow-hidden relative mb-2">
              <div
                className={`h-full transition-all duration-150 ${
                  penalized ? 'bg-rose-600' : 'bg-lime-400'
                }`}
                style={{ width: `${Math.min(100, progress)}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-xs font-mono font-black text-white drop-shadow">
                {Math.floor(progress)}%
              </span>
            </div>

            <p
              className={`text-xs font-mono font-black min-h-[2.25rem] flex items-center justify-center ${
                penalized ? 'text-rose-700 animate-shake' : 'text-slate-900'
              }`}
            >
              {queueMsg}
            </p>
          </div>
        ) : (
          <div>
            <span className="inline-block bg-slate-950 text-yellow-300 px-3 py-1 rounded-full text-xs font-mono font-black uppercase mb-2">
              📜 HOSTILE SURVEILLANCE WAIVER
            </span>
            <h2 className="text-xl font-black cursed-font mb-1">
              Manage Your Invasive Tracking Permissions
            </h2>
            <p className="text-xs font-bold text-slate-800 mb-3">
              All terrifying permissions are pre-selected. Unchecking one might secretly re-enable
              another!
            </p>

            <div className="space-y-1.5 mb-3 bg-white border-2 border-slate-950 rounded-xl p-3">
              {INVASIVE_TRACKERS.map((item) => {
                const checked = checkedIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className="flex items-start gap-2 text-xs font-bold cursor-pointer py-0.5"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTracker(item.id)}
                      className="mt-0.5 accent-rose-600"
                    />
                    <span className={checked ? 'text-rose-700' : 'text-slate-400 line-through'}>
                      {item.label}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="mb-3">
              <button
                type="button"
                onClick={handleRejectAllTrap}
                className="w-full py-1.5 bg-slate-200 hover:bg-rose-200 border-2 border-slate-950 rounded-lg text-xs font-black"
              >
                Reject All Invasive Trackers (Definitely Works)
              </button>
              {rejectAttempts > 0 && (
                <p className="text-[11px] font-mono font-black text-rose-700 mt-1 animate-pulse">
                  😈 Trap triggered ({rejectAttempts}x)! Clicking "Reject All" re-checked ALL 5
                  trackers!
                </p>
              )}
            </div>

            <div className="mb-4">
              <label className="block text-xs font-black mb-1">
                Type <code className="bg-white px-1.5 py-0.5 rounded border border-slate-900">I CONSENT TO PAIN</code>{' '}
                to unlock SnailMart:
              </label>
              <input
                type="text"
                value={pledgeText}
                onChange={(e) => setPledgeText(e.target.value)}
                placeholder="Type I CONSENT TO PAIN..."
                className="w-full border-2 border-slate-950 rounded-xl p-2 text-sm font-mono bg-white"
              />
            </div>

            <ThreeStageSubmitButton
              lang={lang}
              disabled={!canEnter}
              className="w-full"
              onFinalApprove={() => onComplete(`${checkedIds.length}/5 trackers enabled`)}
            />
          </div>
        )}
      </div>
    </div>
  );
};
