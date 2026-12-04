import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Language, translateText } from '../data/translations';
import { ThreeStageSubmitButton } from './ThreeStageSubmitButton';

interface LoginTortureModalProps {
  lang: Language;
  currentUser: string | null;
  onLoginSuccess: (name: string) => void;
  onClose: () => void;
}

const Dustbin3DScene: React.FC<{ dumping: boolean }> = ({ dumping }) => {
  const lidRef = useRef<THREE.Group>(null);
  const paperRef = useRef<THREE.Mesh>(null);
  const binRef = useRef<THREE.Group>(null);
  const dumpProgress = useRef(0);

  useFrame(({ clock }) => {
    if (dumping) {
      dumpProgress.current = Math.min(1, dumpProgress.current + 0.045);
    } else {
      dumpProgress.current = Math.max(0, dumpProgress.current - 0.05);
    }

    const p = dumpProgress.current;
    if (lidRef.current) {
      lidRef.current.rotation.x = -p * 1.45;
    }
    if (paperRef.current) {
      if (dumping) {
        paperRef.current.visible = true;
        // Paper ball drops from y=1.8 down into bin y=-0.1
        paperRef.current.position.y = 1.8 - p * 1.95;
        paperRef.current.rotation.x += 0.25;
        paperRef.current.rotation.z += 0.18;
      } else {
        paperRef.current.visible = false;
        paperRef.current.position.y = 1.8;
      }
    }
    if (binRef.current && dumping && p > 0.7) {
      binRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 35) * 0.08;
    } else if (binRef.current) {
      binRef.current.rotation.z = 0;
    }
  });

  return (
    <group position={[0, -0.35, 0]}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2, 4, 3]} intensity={1.4} />

      <group ref={binRef}>
        {/* Dustbin Body */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.72, 0.54, 1.35, 24]} />
          <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* Red Hazard Stripe */}
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.69, 0.65, 0.22, 24]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>

        {/* Hinged Lid */}
        <group ref={lidRef} position={[0, 0.7, -0.65]}>
          <mesh position={[0, 0.06, 0.65]}>
            <cylinderGeometry args={[0.78, 0.78, 0.12, 24]} />
            <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.17, 0.65]}>
            <boxGeometry args={[0.3, 0.1, 0.1]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        </group>
      </group>

      {/* Crumpled Password Paper Ball */}
      <mesh ref={paperRef} position={[0, 1.8, 0]}>
        <dodecahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial color="#fef08a" roughness={0.95} />
      </mesh>
    </group>
  );
};

function toAlternatingUpper(str: string, startLower = true): string {
  return str
    .split('')
    .map((ch, idx) => {
      const shouldLower = startLower ? idx % 2 === 0 : idx % 2 === 1;
      return shouldLower ? ch.toLowerCase() : ch.toUpperCase();
    })
    .join('');
}

const NAME_CAPTCHA_TILES = [
  { id: 'birth', label: 'A suspiciously wet birth certificate', valid: true },
  { id: 'tea', label: 'Your mom yelling your name from the kitchen', valid: true },
  { id: 'snail', label: 'A snail carrying your Aadhaar card', valid: true },
  { id: 'pizza', label: 'An unrelated slice of pepperoni', valid: false },
];

export const LoginTortureModal: React.FC<LoginTortureModalProps> = ({
  lang,
  currentUser,
  onLoginSuccess,
  onClose,
}) => {
  const [name, setName] = useState(currentUser ?? '');
  const [nameVerified, setNameVerified] = useState(false);
  const [selectedTiles, setSelectedTiles] = useState<string[]>([]);
  const [nameConfirmText, setNameConfirmText] = useState('');
  const [nameError, setNameError] = useState('');

  const [pwdNormal, setPwdNormal] = useState('');
  const [pwdBackwards, setPwdBackwards] = useState('');
  const [pwdAlt, setPwdAlt] = useState('');
  const [dumping, setDumping] = useState(false);
  const [pwdError, setPwdError] = useState('');

  const toggleTile = (id: string) => {
    setSelectedTiles((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleVerifyName = () => {
    const clean = name.trim();
    if (clean.length < 2) {
      setNameError('Enter a name longer than 1 letter, please.');
      return;
    }
    const validIds = NAME_CAPTCHA_TILES.filter((t) => t.valid).map((t) => t.id);
    const hasAllValid =
      validIds.every((id) => selectedTiles.includes(id)) && !selectedTiles.includes('pizza');

    if (!hasAllValid) {
      setNameError(
        'Name CAPTCHA failed! Select all 3 tiles that prove your name exists (NOT the pepperoni).'
      );
      return;
    }

    if (nameConfirmText.trim().toLowerCase() !== clean.toLowerCase()) {
      setNameError(`Please re-confirm that "${clean}" is actually "${clean}".`);
      return;
    }

    setNameError('');
    setNameVerified(true);
  };

  const triggerDustbinDump = (reason: string) => {
    setPwdError(reason);
    setDumping(true);
    setTimeout(() => {
      setPwdNormal('');
      setPwdBackwards('');
      setPwdAlt('');
    }, 600);
    setTimeout(() => {
      setDumping(false);
    }, 2200);
  };

  const handlePasswordSubmit = () => {
    if (pwdNormal.length < 4) {
      triggerDustbinDump('Too short (min 4 chars)! Dumped into 3D Dustbin!');
      return;
    }
    if (!/[IVX]/i.test(pwdNormal)) {
      triggerDustbinDump(
        'Missing a Roman numeral (I, V, or X)! Ancient Rome disapproves — dumped in 3D Dustbin!'
      );
      return;
    }
    const expectedReverse = pwdNormal.split('').reverse().join('');
    if (pwdBackwards !== expectedReverse) {
      triggerDustbinDump(
        `Backwards password wrong! Expected "${expectedReverse}". Dumped into 3D Dustbin!`
      );
      return;
    }
    const altA = toAlternatingUpper(pwdNormal, true);
    const altB = toAlternatingUpper(pwdNormal, false);
    if (pwdAlt !== altA && pwdAlt !== altB) {
      triggerDustbinDump(
        `Alternating uppercase wrong! Expected "${altA}" or "${altB}". Dumped into 3D Dustbin!`
      );
      return;
    }

    onLoginSuccess(name.trim());
  };

  return (
    <div className="fixed inset-0 z-[90] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-xl w-full bg-white border-4 border-slate-900 rounded-3xl p-6 chaos-shadow my-auto">
        <div className="flex items-center justify-between mb-3">
          <span className="bg-amber-300 border-2 border-slate-900 px-3 py-0.5 rounded-full text-xs font-black uppercase">
            🔐 Torture Authentication
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold text-slate-500 hover:text-slate-900 underline"
          >
            Close
          </button>
        </div>

        {!nameVerified ? (
          <div>
            <h2 className="text-2xl font-black text-slate-900 mb-1">
              {translateText('Step 1: Verify Your Name Is Actually Yours', 'चरण 1: नाम सत्यापन', lang)}
            </h2>
            <p className="text-xs text-slate-600 mb-3">
              SnailMart does not trust that you know your own legal name.
            </p>

            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul"
                  className="w-full border-2 border-slate-900 rounded-xl p-2.5 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">
                  Name CAPTCHA: Select all items that feel like your legal name:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {NAME_CAPTCHA_TILES.map((tile) => {
                    const active = selectedTiles.includes(tile.id);
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => toggleTile(tile.id)}
                        className={`p-2.5 rounded-xl border-2 text-left text-xs font-bold transition ${
                          active
                            ? 'bg-yellow-300 border-slate-900 ring-2 ring-slate-900'
                            : 'bg-slate-50 border-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {active ? '☑ ' : '☐ '}
                        {tile.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Swear under oath by re-typing your exact name:
                </label>
                <input
                  type="text"
                  value={nameConfirmText}
                  onChange={(e) => setNameConfirmText(e.target.value)}
                  placeholder="Type your name again..."
                  className="w-full border-2 border-slate-900 rounded-xl p-2 text-sm"
                />
              </div>
            </div>

            {nameError && (
              <p className="text-xs font-bold text-rose-700 bg-rose-100 border border-rose-300 rounded-lg p-2 mb-3">
                {nameError}
              </p>
            )}

            <button
              type="button"
              onClick={handleVerifyName}
              className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 border-2 border-slate-900 rounded-xl font-black text-slate-900"
            >
              Confirm My Name Is Actually My Name →
            </button>
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-black text-slate-900 mb-1">
              {translateText(
                `Step 2: Triple-Format Password Security (${name})`,
                `चरण 2: पासवर्ड सुरक्षा (${name})`,
                lang
              )}
            </h2>
            <p className="text-xs text-slate-600 mb-3">
              Enter your password normally (must include a Roman numeral <code>I</code>,{' '}
              <code>V</code>, or <code>X</code>), backwards, AND in alternating uppercase (e.g.{' '}
              <code>sNaIlX</code>). Any mistake dumps it in the 3D Dustbin!
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center mb-4">
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700">
                    1. Password (Normally)
                  </label>
                  <input
                    type="text"
                    value={pwdNormal}
                    onChange={(e) => setPwdNormal(e.target.value)}
                    placeholder="e.g. snail99"
                    className="w-full border-2 border-slate-900 rounded-lg p-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700">
                    2. Password (Backwards)
                  </label>
                  <input
                    type="text"
                    value={pwdBackwards}
                    onChange={(e) => setPwdBackwards(e.target.value)}
                    placeholder="e.g. 99lians"
                    className="w-full border-2 border-slate-900 rounded-lg p-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700">
                    3. Alternating Uppercase
                  </label>
                  <input
                    type="text"
                    value={pwdAlt}
                    onChange={(e) => setPwdAlt(e.target.value)}
                    placeholder="e.g. sNaIl99"
                    className="w-full border-2 border-slate-900 rounded-lg p-2 text-sm font-mono"
                  />
                </div>
              </div>

              {/* 3D Dustbin */}
              <div className="flex flex-col items-center">
                <div className="w-full h-44 bg-slate-100 border-2 border-slate-900 rounded-2xl overflow-hidden relative">
                  <Canvas camera={{ position: [0, 0.7, 3.2], fov: 45 }}>
                    <Dustbin3DScene dumping={dumping} />
                  </Canvas>
                  {dumping && (
                    <span className="absolute top-2 inset-x-2 text-center bg-rose-600 text-white text-[10px] font-black py-0.5 rounded">
                      🗑 PASSWORD DUMPED!
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-mono text-slate-500 mt-1">
                  3D Password Rejector Bin
                </span>
              </div>
            </div>

            {pwdError && (
              <p className="text-xs font-bold text-rose-700 bg-rose-100 border border-rose-300 rounded-lg p-2 mb-3 animate-shake">
                {pwdError}
              </p>
            )}

            <ThreeStageSubmitButton
              lang={lang}
              className="w-full"
              onFinalApprove={handlePasswordSubmit}
            />
          </div>
        )}
      </div>
    </div>
  );
};
