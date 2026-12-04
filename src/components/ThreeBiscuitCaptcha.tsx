import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Language, translateText } from '../data/translations';

interface ThreeBiscuitCaptchaProps {
  lang: Language;
  onVerified: () => void;
}

const BiscuitCupScene: React.FC<{
  isDipping: boolean;
  dipSeconds: number;
  targetSeconds: number;
  snapped: boolean;
}> = ({ isDipping, dipSeconds, targetSeconds, snapped }) => {
  const cupGroupRef = useRef<THREE.Group>(null);
  const biscuitRef = useRef<THREE.Group>(null);
  const biscuitMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const steamGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (cupGroupRef.current) {
      // Teacup drifts side-to-side (the biscuit goes the other way)
      cupGroupRef.current.position.x = Math.sin(t * 1.4) * 0.45;
    }
    if (biscuitRef.current) {
      // The biscuit swings the opposite way to the cup (world x = -cupX).
      // While dipping it eases back over the cup so the dip still lands in the tea.
      const cupX = cupGroupRef.current ? cupGroupRef.current.position.x : 0;
      const targetX = isDipping || snapped ? 0 : -2 * cupX;
      biscuitRef.current.position.x += (targetX - biscuitRef.current.position.x) * 0.16;
      const targetY = isDipping ? -0.15 : 1.05;
      biscuitRef.current.position.y += (targetY - biscuitRef.current.position.y) * 0.16;
      if (snapped) {
        biscuitRef.current.rotation.z = Math.sin(t * 14) * 0.25;
        biscuitRef.current.position.y = -0.35;
      } else {
        biscuitRef.current.rotation.z = isDipping ? Math.sin(t * 5) * 0.05 : 0.08;
      }
    }

    if (biscuitMatRef.current) {
      const soggyFactor = Math.min(1, dipSeconds / Math.max(1, targetSeconds));
      const dry = new THREE.Color('#eab308');
      const soggy = new THREE.Color('#78350f');
      biscuitMatRef.current.color.copy(dry.lerp(soggy, soggyFactor * 0.85));
    }

    if (steamGroupRef.current) {
      steamGroupRef.current.children.forEach((child, i) => {
        child.position.y += 0.01 + i * 0.002;
        if (child.position.y > 1.4) child.position.y = 0.35;
      });
    }
  });

  return (
    <group ref={cupGroupRef} position={[0, -0.3, 0]}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2, 4, 3]} intensity={1.4} />

      {/* Saucer */}
      <mesh position={[0, -0.82, 0]}>
        <cylinderGeometry args={[1.25, 0.9, 0.1, 32]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.2} />
      </mesh>

      {/* Ceramic Teacup Body */}
      <mesh position={[0, -0.22, 0]}>
        <cylinderGeometry args={[0.85, 0.62, 1.1, 32, 1, true]} />
        <meshStandardMaterial color="#ffffff" roughness={0.15} side={THREE.DoubleSide} />
      </mesh>
      {/* Cup Bottom */}
      <mesh position={[0, -0.76, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.62, 32]} />
        <meshStandardMaterial color="#e2e8f0" />
      </mesh>

      {/* Cup Handle */}
      <mesh position={[0.92, -0.2, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.3, 0.08, 12, 24, Math.PI]} />
        <meshStandardMaterial color="#ffffff" roughness={0.15} />
      </mesh>

      {/* Hot Chai Surface */}
      <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.78, 32]} />
        <meshStandardMaterial color="#b47344" roughness={0.25} />
      </mesh>

      {/* 3D Steam Puffs */}
      <group ref={steamGroupRef}>
        {[-0.25, 0, 0.25].map((x, idx) => (
          <mesh key={idx} position={[x, 0.45 + idx * 0.2, 0]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#f1f5f9" transparent opacity={0.35} />
          </mesh>
        ))}
      </group>

      {/* 3D Rectangular Tea Biscuit */}
      <group ref={biscuitRef} position={[0, 1.05, 0]}>
        <mesh>
          <boxGeometry args={[0.62, 0.92, 0.12]} />
          <meshStandardMaterial ref={biscuitMatRef} color="#eab308" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.065]}>
          <boxGeometry args={[0.48, 0.76, 0.02]} />
          <meshStandardMaterial color="#ca8a04" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
};

export const ThreeBiscuitCaptcha: React.FC<ThreeBiscuitCaptchaProps> = ({ lang, onVerified }) => {
  const [targetDuration, setTargetDuration] = useState<number>(3);
  const [isDipping, setIsDipping] = useState(false);
  const [dipElapsed, setDipElapsed] = useState(0);
  const [verdict, setVerdict] = useState<{
    type: 'rejected' | 'accepted' | null;
    message: string;
  }>({ type: null, message: '' });
  const [snapped, setSnapped] = useState(false);
  const [failCount, setFailCount] = useState(0);

  const dipStartRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const startDip = () => {
    setVerdict({ type: null, message: '' });
    setSnapped(false);
    setIsDipping(true);
    dipStartRef.current = performance.now();

    const tick = () => {
      if (dipStartRef.current !== null) {
        const secs = (performance.now() - dipStartRef.current) / 1000;
        setDipElapsed(secs);
        if (secs > targetDuration + 1.5) {
          setSnapped(true);
        }
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const endDip = () => {
    if (!isDipping || dipStartRef.current === null) return;
    setIsDipping(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const finalSecs = (performance.now() - dipStartRef.current) / 1000;
    dipStartRef.current = null;
    setDipElapsed(finalSecs);

    const diff = Math.abs(finalSecs - targetDuration);

    // INVERTED CAPTCHA RULE:
    // Exact duration (within +/- 0.45s) -> HUMAN DETECTED -> REJECT!
    // Lesser or more than selected duration -> ROBOT DETECTED -> LET THEM ENTER!
    if (diff <= 0.45) {
      setFailCount((f) => f + 1);
      setVerdict({
        type: 'rejected',
        message: translateText(
          `REJECTED! You dipped for ${finalSecs.toFixed(2)}s (exact match to ${targetDuration.toFixed(
            1
          )}s). HUMAN DETECTED! Only humans try this hard. Try failing on purpose!`,
          `अस्वीकृत! आपने ठीक ${finalSecs.toFixed(2)}s डुबोया। इंसान पकड़ा गया! अंदर जाने के लिए गलत समय चुनें!`,
          lang
        ),
      });
    } else {
      setVerdict({
        type: 'accepted',
        message: translateText(
          `ROBOT DETECTED! You dipped for ${finalSecs.toFixed(2)}s instead of ${targetDuration.toFixed(
            1
          )}s. (${finalSecs < targetDuration ? 'Too short' : 'Too soggy'}) — Letting you enter SnailMart!`,
          `रोबोट पकड़ा गया! आपने ${targetDuration.toFixed(1)}s की जगह ${finalSecs.toFixed(
            2
          )}s डुबोया। स्वागत है!`,
          lang
        ),
      });
      setTimeout(() => {
        onVerified();
      }, 1500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-amber-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-2xl w-full bg-amber-50 border-4 border-slate-900 rounded-3xl p-6 chaos-shadow my-auto">
        <div className="flex items-center justify-between mb-2">
          <span className="bg-rose-500 text-white border-2 border-slate-900 px-3 py-1 rounded-full text-xs font-black uppercase">
            🍪 3D Biscuit Dipping CAPTCHA
          </span>
          <span className="text-xs font-mono text-slate-500">SnailMart Security</span>
        </div>

        <h2 className="text-2xl font-black text-slate-900 mb-1">
          {translateText(
            'Dip the 3D Biscuit in Tea for Your Selected Duration',
            'चयनित समय के लिए चाय में 3D बिस्कुट डुबोएं',
            lang
          )}
        </h2>
        <p className="text-xs font-mono text-rose-700 bg-rose-100 border border-rose-300 rounded-lg p-2 mb-3">
          ⚠️ Policy: Exact match = <strong>HUMAN (REJECTED)</strong>. Dip LESSER or MORE ={' '}
          <strong>ROBOT DETECTED (ALLOWED IN)</strong>.
        </p>

        {/* Target Duration Selection */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="text-xs font-bold uppercase text-slate-700">
            Select Target Duration:
          </span>
          {[2, 3, 4, 5].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => {
                setTargetDuration(sec);
                setVerdict({ type: null, message: '' });
              }}
              className={`px-3 py-1 rounded-lg border-2 border-slate-900 text-xs font-black ${
                targetDuration === sec
                  ? 'bg-slate-900 text-yellow-300'
                  : 'bg-white text-slate-800 hover:bg-amber-100'
              }`}
            >
              {sec}.0s
            </button>
          ))}
        </div>

        {/* 3D Canvas */}
        <div className="relative w-full h-64 rounded-2xl overflow-hidden bg-gradient-to-b from-amber-100 to-orange-200 border-2 border-slate-900 mb-3">
          <Canvas camera={{ position: [0, 0.8, 3.3], fov: 45 }}>
            <BiscuitCupScene
              isDipping={isDipping}
              dipSeconds={dipElapsed}
              targetSeconds={targetDuration}
              snapped={snapped}
            />
          </Canvas>

          <div className="absolute top-3 right-3 bg-slate-900/90 text-yellow-300 font-mono text-sm font-black px-3 py-1.5 rounded-xl border border-yellow-400">
            ⏱ {dipElapsed.toFixed(2)}s / {targetDuration.toFixed(1)}s
          </div>

          {snapped && (
            <div className="absolute bottom-3 left-3 bg-rose-600 text-white text-xs font-black px-2.5 py-1 rounded-lg animate-bounce">
              BISCUIT SNAPPED IN TEA!
            </div>
          )}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onMouseDown={startDip}
            onMouseUp={endDip}
            onMouseLeave={endDip}
            onTouchStart={startDip}
            onTouchEnd={endDip}
            style={{
              width: `${Math.max(48, 100 - failCount * 14)}%`,
            }}
            className={`py-3.5 px-3 rounded-xl border-2 border-slate-900 font-black text-sm transition-all select-none ${
              isDipping
                ? 'bg-amber-600 text-white scale-[0.97]'
                : 'bg-yellow-400 hover:bg-yellow-300 text-slate-900'
            }`}
          >
            {isDipping
              ? `HOLDING... (${dipElapsed.toFixed(2)}s) — RELEASE`
              : `PRESS & HOLD TO DIP 3D BISCUIT (Target: ${targetDuration}.0s)`}
          </button>
        </div>

        {verdict.type && (
          <div
            className={`mt-3 p-3 rounded-xl border-2 font-bold text-sm ${
              verdict.type === 'rejected'
                ? 'bg-rose-100 border-rose-600 text-rose-900 animate-shake'
                : 'bg-emerald-100 border-emerald-600 text-emerald-900'
            }`}
          >
            {verdict.message}
          </div>
        )}
      </div>
    </div>
  );
};
