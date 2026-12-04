import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Product } from '../data/products';
import { Language, t, translateText } from '../data/translations';

export interface CartItem {
  uid: string;
  product: Product;
  paidPrice: number;
  note?: string;
}

export function playExplosionAudio() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    // Electric zap
    const zapOsc = ctx.createOscillator();
    const zapGain = ctx.createGain();
    zapOsc.type = 'sawtooth';
    zapOsc.frequency.setValueAtTime(720, ctx.currentTime + 0.15);
    zapOsc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.55);
    zapGain.gain.setValueAtTime(0.001, ctx.currentTime);
    zapGain.gain.setValueAtTime(0.14, ctx.currentTime + 0.18);
    zapGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    zapOsc.connect(zapGain).connect(ctx.destination);
    zapOsc.start(ctx.currentTime + 0.15);
    zapOsc.stop(ctx.currentTime + 0.62);

    // Explosion boom
    const bufferSize = Math.floor(ctx.sampleRate * 0.9);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, ctx.currentTime + 0.55);
    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.5, ctx.currentTime + 0.55);
    boomGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.45);
    noise.connect(filter).connect(boomGain).connect(ctx.destination);
    noise.start(ctx.currentTime + 0.55);
  } catch {
    // Optional audio
  }
}

interface ThreeBasketSceneProps {
  items: CartItem[];
  overflowTriggered: boolean;
  isDragOver: boolean;
  explosionKey: number;
}

const Basket3DScene: React.FC<ThreeBasketSceneProps> = ({
  items,
  overflowTriggered,
  isDragOver,
  explosionKey,
}) => {
  const basketGroupRef = useRef<THREE.Group>(null);
  const spilledItemRef = useRef<THREE.Mesh>(null);

  // In-place 3D explosion refs
  const dropsRef = useRef<THREE.Group>(null);
  const sparksRef = useRef<THREE.Group>(null);
  const fireballRef = useRef<THREE.Mesh>(null);
  const shockwaveRef = useRef<THREE.Mesh>(null);
  const shrapnelRef = useRef<THREE.Group>(null);
  const smokeRef = useRef<THREE.Group>(null);
  const boomLightRef = useRef<THREE.PointLight>(null);
  const explosionStartRef = useRef<number | null>(null);
  const lastExplosionKeyRef = useRef<number>(0);

  const shrapnelMeta = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.25;
        const speed = 1.6 + (i % 5) * 0.55;
        return {
          vx: Math.cos(angle) * speed,
          vy: 1.5 + (i % 4) * 0.9,
          vz: Math.sin(angle) * speed,
          rx: (i % 2 === 0 ? 1 : -1) * (4 + (i % 4)),
          rz: (i % 3 === 0 ? 1 : -1) * (3 + (i % 5)),
          color: i % 3 === 0 ? '#f97316' : i % 3 === 1 ? '#0f172a' : '#facc15',
          size: 0.14 + (i % 3) * 0.06,
        };
      }),
    []
  );

  const smokeMeta = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        x: Math.cos((i / 8) * Math.PI * 2) * 0.4,
        z: Math.sin((i / 8) * Math.PI * 2) * 0.4,
        speed: 0.8 + (i % 3) * 0.35,
      })),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (explosionKey !== lastExplosionKeyRef.current) {
      lastExplosionKeyRef.current = explosionKey;
      explosionStartRef.current = explosionKey > 0 ? t : null;
    }

    const boomAge =
      explosionStartRef.current !== null ? t - explosionStartRef.current : -1;
    const explodeAt = 0.55;
    const postBoom = boomAge >= 0 ? Math.max(0, boomAge - explodeAt) : -1;
    const isExplodingNow = boomAge >= 0 && boomAge < 3.6;

    if (basketGroupRef.current) {
      if (isExplodingNow && postBoom >= 0 && postBoom < 0.7) {
        const decay = 1 - postBoom / 0.7;
        basketGroupRef.current.position.x = Math.sin(t * 70) * 0.16 * decay;
        basketGroupRef.current.rotation.z = Math.cos(t * 60) * 0.15 * decay;
      } else if (overflowTriggered) {
        basketGroupRef.current.position.x = 0;
        basketGroupRef.current.rotation.z = Math.sin(t * 28) * 0.09;
      } else if (isDragOver) {
        basketGroupRef.current.position.x = 0;
        basketGroupRef.current.scale.setScalar(1.07 + Math.sin(t * 8) * 0.03);
        basketGroupRef.current.rotation.z = 0;
      } else {
        basketGroupRef.current.position.x = 0;
        basketGroupRef.current.scale.setScalar(1);
        basketGroupRef.current.rotation.y = Math.sin(t * 0.7) * 0.2;
        basketGroupRef.current.rotation.z = 0;
      }
    }

    if (spilledItemRef.current && overflowTriggered) {
      spilledItemRef.current.position.y = 0.7 + Math.abs(Math.sin(t * 6)) * 0.65;
      spilledItemRef.current.position.x = 1.15 + Math.sin(t * 3) * 0.15;
      spilledItemRef.current.rotation.x += 0.08;
      spilledItemRef.current.rotation.z += 0.07;
    }

    // Water splash drops inside basket before explosion
    if (dropsRef.current) {
      dropsRef.current.visible = isExplodingNow && boomAge < explodeAt + 0.3;
      if (dropsRef.current.visible) {
        dropsRef.current.children.forEach((drop, idx) => {
          drop.position.y -= 0.07 + (idx % 3) * 0.015;
          if (drop.position.y < -0.3) drop.position.y = 1.45;
        });
      }
    }

    // Electric sparks inside basket
    if (sparksRef.current) {
      sparksRef.current.visible =
        isExplodingNow && boomAge > 0.12 && boomAge < explodeAt + 0.25;
      if (sparksRef.current.visible) {
        sparksRef.current.rotation.z = t * 22;
        sparksRef.current.rotation.y = t * 14;
        sparksRef.current.scale.setScalar(1.0 + Math.abs(Math.sin(t * 34)) * 0.9);
      }
    }

    // Fireball
    if (fireballRef.current) {
      if (isExplodingNow && postBoom > 0 && postBoom < 1.25) {
        fireballRef.current.visible = true;
        const scale = 0.3 + Math.sin(Math.min(1, postBoom / 0.4) * (Math.PI / 2)) * 2.1;
        fireballRef.current.scale.setScalar(scale);
        const mat = fireballRef.current.material as THREE.MeshStandardMaterial;
        mat.opacity = Math.max(0, 1 - postBoom / 1.2);
      } else {
        fireballRef.current.visible = false;
      }
    }

    // Shockwave ring
    if (shockwaveRef.current) {
      if (isExplodingNow && postBoom > 0 && postBoom < 1.1) {
        shockwaveRef.current.visible = true;
        const ringScale = 0.35 + postBoom * 4.2;
        shockwaveRef.current.scale.set(ringScale, ringScale, 1);
        const mat = shockwaveRef.current.material as THREE.MeshStandardMaterial;
        mat.opacity = Math.max(0, 0.95 - postBoom / 1.0);
      } else {
        shockwaveRef.current.visible = false;
      }
    }

    // Shrapnel
    if (shrapnelRef.current) {
      shrapnelRef.current.visible = isExplodingNow && postBoom > 0;
      if (shrapnelRef.current.visible) {
        shrapnelRef.current.children.forEach((piece, i) => {
          const meta = shrapnelMeta[i];
          const pt = Math.min(postBoom, 2.5);
          piece.position.set(
            meta.vx * pt,
            0.05 + meta.vy * pt - 2.6 * pt * pt,
            meta.vz * pt
          );
          piece.rotation.x = meta.rx * pt;
          piece.rotation.z = meta.rz * pt;
        });
      }
    }

    // Smoke plume
    if (smokeRef.current) {
      smokeRef.current.visible = isExplodingNow && postBoom > 0.1;
      if (smokeRef.current.visible) {
        smokeRef.current.children.forEach((puff, i) => {
          const meta = smokeMeta[i];
          const sTime = Math.max(0, postBoom - 0.1);
          puff.position.set(
            meta.x * (1 + sTime * 0.5),
            0.1 + sTime * meta.speed * 1.1,
            meta.z * (1 + sTime * 0.5)
          );
          puff.scale.setScalar(0.35 + sTime * 0.4);
        });
      }
    }

    if (boomLightRef.current) {
      if (isExplodingNow && postBoom > 0 && postBoom < 0.6) {
        boomLightRef.current.intensity = 16 * (1 - postBoom / 0.6);
      } else {
        boomLightRef.current.intensity = 0;
      }
    }
  });

  const itemColors = useMemo(
    () =>
      items.map((it) => {
        switch (it.product.category) {
          case 'electronics':
            return '#3b82f6';
          case 'snacks':
            return '#ef4444';
          case 'cosmetics':
            return '#ec4899';
          case 'healthy':
            return '#22c55e';
          default:
            return '#eab308';
        }
      }),
    [items]
  );

  return (
    <group position={[0, -0.25, 0]}>
      <ambientLight intensity={0.95} />
      <directionalLight position={[3, 4, 3]} intensity={1.4} />
      <pointLight ref={boomLightRef} position={[0, 0.5, 1.2]} intensity={0} color="#fb923c" />

      <group ref={basketGroupRef}>
        {/* Basket Bottom */}
        <mesh position={[0, -0.55, 0]}>
          <boxGeometry args={[1.65, 0.12, 1.25]} />
          <meshStandardMaterial color={isDragOver ? '#facc15' : '#ca8a04'} roughness={0.6} />
        </mesh>

        {/* Basket Wire Walls */}
        <mesh position={[0, -0.05, 0.62]}>
          <boxGeometry args={[1.75, 0.95, 0.08]} />
          <meshStandardMaterial color="#eab308" wireframe />
        </mesh>
        <mesh position={[0, -0.05, -0.62]}>
          <boxGeometry args={[1.75, 0.95, 0.08]} />
          <meshStandardMaterial color="#eab308" wireframe />
        </mesh>
        <mesh position={[-0.85, -0.05, 0]}>
          <boxGeometry args={[0.08, 0.95, 1.25]} />
          <meshStandardMaterial color="#eab308" wireframe />
        </mesh>
        <mesh position={[0.85, -0.05, 0]}>
          <boxGeometry args={[0.08, 0.95, 1.25]} />
          <meshStandardMaterial color="#eab308" wireframe />
        </mesh>
        <mesh position={[0, 0.44, 0]}>
          <boxGeometry args={[1.85, 0.1, 1.35]} />
          <meshStandardMaterial color="#0f172a" wireframe />
        </mesh>

        {/* 3D Items Stacked Inside Basket */}
        {items.slice(0, 6).map((item, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = col === 0 ? -0.38 : 0.38;
          const y = -0.25 + row * 0.36;
          const z = ((idx % 3) - 1) * 0.2;
          return (
            <mesh key={item.uid} position={[x, y, z]} rotation={[0.1 * idx, 0.3 * idx, 0]}>
              <boxGeometry args={[0.48, 0.36, 0.44]} />
              <meshStandardMaterial color={itemColors[idx]} roughness={0.4} />
            </mesh>
          );
        })}
      </group>

      {/* Overflowing 3D Item Bouncing Outside */}
      {overflowTriggered && (
        <mesh ref={spilledItemRef} position={[1.15, 0.9, 0.2]}>
          <boxGeometry args={[0.45, 0.45, 0.45]} />
          <meshStandardMaterial color="#f43f5e" emissive="#be123c" emissiveIntensity={0.35} />
        </mesh>
      )}

      {/* IN-PLACE 3D EXPLOSION EFFECTS INSIDE THE BASKET */}
      <group ref={dropsRef} visible={false}>
        {[-0.55, -0.3, -0.1, 0.15, 0.35, 0.55, -0.4, 0.25, 0].map((x, i) => (
          <mesh key={i} position={[x, 0.4 + (i % 4) * 0.3, ((i % 3) - 1) * 0.22]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.9} />
          </mesh>
        ))}
      </group>

      <group ref={sparksRef} position={[0, 0.15, 0.2]} visible={false}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} rotation={[i * 0.5, i * 0.3, (i * Math.PI) / 3]}>
            <octahedronGeometry args={[0.45, 0]} />
            <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={2.2} />
          </mesh>
        ))}
      </group>

      <mesh ref={fireballRef} position={[0, 0.1, 0]} visible={false}>
        <icosahedronGeometry args={[0.8, 1]} />
        <meshStandardMaterial
          color="#fb923c"
          emissive="#ef4444"
          emissiveIntensity={2.4}
          transparent
          opacity={1}
        />
      </mesh>

      <mesh
        ref={shockwaveRef}
        position={[0, -0.1, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <torusGeometry args={[0.68, 0.1, 12, 32]} />
        <meshStandardMaterial
          color="#fde047"
          emissive="#f97316"
          emissiveIntensity={2.0}
          transparent
          opacity={0.95}
        />
      </mesh>

      <group ref={shrapnelRef} visible={false}>
        {shrapnelMeta.map((m, i) => (
          <mesh key={i}>
            <boxGeometry args={[m.size, m.size * 0.7, m.size * 1.2]} />
            <meshStandardMaterial
              color={m.color}
              emissive={m.color === '#0f172a' ? '#000000' : m.color}
              emissiveIntensity={m.color === '#0f172a' ? 0 : 1.2}
              roughness={0.4}
            />
          </mesh>
        ))}
      </group>

      <group ref={smokeRef} visible={false}>
        {smokeMeta.map((_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.34, 10, 10]} />
            <meshStandardMaterial color="#475569" transparent opacity={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

// 3D Sad Crying Item for Emotional Blackmail
const SadItem3DScene: React.FC = () => {
  const cubeRef = useRef<THREE.Group>(null);
  const tearLeftRef = useRef<THREE.Mesh>(null);
  const tearRightRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (cubeRef.current) {
      cubeRef.current.position.y = Math.sin(t * 4) * 0.08;
      cubeRef.current.rotation.z = Math.sin(t * 6) * 0.1;
    }
    if (tearLeftRef.current && tearRightRef.current) {
      const drop = (t * 1.4) % 0.8;
      tearLeftRef.current.position.y = 0.05 - drop;
      tearRightRef.current.position.y = 0.05 - drop;
    }
  });

  return (
    <group>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2, 3, 2]} intensity={1.2} />
      <group ref={cubeRef}>
        <mesh>
          <boxGeometry args={[1.0, 1.0, 1.0]} />
          <meshStandardMaterial color="#fb7185" roughness={0.5} />
        </mesh>
        <mesh position={[-0.22, 0.15, 0.51]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.22, 0.15, 0.51]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh ref={tearLeftRef} position={[-0.22, 0, 0.54]}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshStandardMaterial color="#38bdf8" />
        </mesh>
        <mesh ref={tearRightRef} position={[0.22, 0, 0.54]}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshStandardMaterial color="#38bdf8" />
        </mesh>
      </group>
    </group>
  );
};

interface BasketSidebarProps {
  lang: Language;
  basketRef: React.RefObject<HTMLElement>;
  cart: CartItem[];
  maxCapacity: number;
  overflowAlert: boolean;
  isDragOver: boolean;
  explosionKey: number;
  isExplodingUI: boolean;
  snailTipPercent: number;
  onChangeSnailTip: (val: number) => void;
  onExpandBasket: () => void;
  onRequestRemoveItem: (item: CartItem) => void;
  onRequestEmptyCart: () => void;
  onStartCheckout: (finalTotal: number) => void;
  blackmailTarget: { mode: 'single'; item: CartItem } | { mode: 'all' } | null;
  confirmBlackmailRemove: () => void;
  cancelBlackmail: () => void;
}

export const ThreeBasketAndChaos: React.FC<BasketSidebarProps> = ({
  lang,
  basketRef,
  cart,
  maxCapacity,
  overflowAlert,
  isDragOver,
  explosionKey,
  isExplodingUI,
  snailTipPercent,
  onChangeSnailTip,
  onExpandBasket,
  onRequestRemoveItem,
  onRequestEmptyCart,
  onStartCheckout,
  blackmailTarget,
  confirmBlackmailRemove,
  cancelBlackmail,
}) => {
  const [guiltClicks, setGuiltClicks] = useState(0);
  const [tipSnapNotice, setTipSnapNotice] = useState(false);
  const [crumbsChecked, setCrumbsChecked] = useState(true);
  const [breathingChecked, setBreathingChecked] = useState(true);
  const [emptyDodgeCount, setEmptyDodgeCount] = useState(0);

  const subtotal = cart.reduce((acc, item) => acc + item.paidPrice, 0);
  const snailTherapyFee = cart.length > 0 ? 19 : 0;
  const gravityFee = cart.length > 0 ? 11 : 0;
  const crumbsFee = cart.length > 0 && crumbsChecked ? (breathingChecked ? 9 : 23) : 0;
  const breathingFee = cart.length > 0 && breathingChecked ? (crumbsChecked ? 14 : 28) : 0;
  const tipAmount = Math.round((subtotal * snailTipPercent) / 100);
  const grandTotal =
    subtotal + snailTherapyFee + gravityFee + crumbsFee + breathingFee + tipAmount;

  const handleTipSlider = (rawVal: number) => {
    // Evil tip slider: if user drags below 15%, snaps back to 18%!
    if (rawVal < 15) {
      onChangeSnailTip(18);
      setTipSnapNotice(true);
      setTimeout(() => setTipSnapNotice(false), 2500);
    } else {
      onChangeSnailTip(rawVal);
    }
  };

  return (
    <>
      <aside
        ref={basketRef}
        className={`bg-white border-4 border-slate-900 rounded-3xl p-4 chaos-shadow transition-all ${
          isExplodingUI
            ? 'ring-8 ring-orange-500 bg-orange-50 animate-shake'
            : isDragOver
            ? 'ring-4 ring-fuchsia-500 bg-lime-100 -translate-x-2 rotate-1'
            : ''
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-black text-slate-900">{t('basketTitle', lang)}</h2>
          <span
            className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border-2 border-slate-900 ${
              cart.length >= maxCapacity ? 'bg-rose-600 text-white animate-pulse' : 'bg-yellow-300 text-slate-900'
            }`}
          >
            {cart.length} / {maxCapacity}
          </span>
        </div>

        {/* 3D Interactive Basket + In-Place Explosion Canvas */}
        <div
          className={`w-full h-56 rounded-2xl overflow-hidden border-4 mb-3 relative transition-colors ${
            isExplodingUI
              ? 'bg-slate-950 border-orange-500 short-circuit-flicker'
              : 'bg-gradient-to-b from-amber-100 to-yellow-50 border-dashed border-slate-900'
          }`}
        >
          <Canvas camera={{ position: [0, 1.35, 3.45], fov: 46 }}>
            <Basket3DScene
              items={cart}
              overflowTriggered={overflowAlert}
              isDragOver={isDragOver}
              explosionKey={explosionKey}
            />
          </Canvas>

          {isExplodingUI && (
            <div className="absolute top-2 inset-x-2 bg-orange-600 text-white border-2 border-yellow-300 px-2 py-1 rounded-lg text-center text-xs font-black uppercase animate-bounce pointer-events-none">
              💥 SHORT-CIRCUIT DETONATION IN PROGRESS! (+₹75)
            </div>
          )}

          <div className="absolute bottom-1.5 inset-x-2 text-center pointer-events-none">
            <span className="bg-slate-900/90 text-yellow-300 text-[11px] font-mono font-black px-2.5 py-0.5 rounded">
              {isDragOver ? '🎯 DROP RIGHT HERE!' : 'DRAG PRODUCT CARDS INTO THIS 3D BASKET'}
            </span>
          </div>
        </div>

        {overflowAlert && (
          <div className="mb-3 p-3 rounded-xl bg-rose-600 border-4 border-slate-900 text-xs text-white font-black animate-shake shadow-lg">
            <p className="mb-2 text-sm uppercase">
              💥 BASKET OVERFLOW! Item bounced out in 3D! Remove something or pay ₹99!
            </p>
            <button
              type="button"
              onClick={onExpandBasket}
              className="w-full py-2 bg-yellow-400 text-slate-950 border-2 border-slate-900 rounded-lg font-black text-xs hover:bg-yellow-300"
            >
              Pay ₹99 Quantum Basket Expansion (+2 slots)
            </button>
          </div>
        )}

        {/* Cart Items List */}
        <div className="space-y-2 max-h-52 overflow-y-auto pr-1 mb-3">
          {cart.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4 font-mono">
              Basket is empty & depressed. Grab & drag any item here!
            </p>
          ) : (
            cart.map((item) => (
              <div
                key={item.uid}
                className="flex items-center gap-2 bg-amber-50 border-2 border-slate-900 rounded-xl p-2"
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  className="w-10 h-10 rounded-lg object-cover border border-slate-300 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-slate-900 truncate">
                    {lang === 'hi' ? item.product.nameHi : item.product.name}
                  </p>
                  <p className="text-[11px] font-mono font-bold text-emerald-700">
                    ₹{item.paidPrice}
                    {item.note && (
                      <span className="ml-1 text-[10px] text-rose-600 font-black">
                        ({item.note})
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRequestRemoveItem(item)}
                  className="px-2 py-1 text-xs font-black bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-lg border border-rose-400"
                  title="Attempt to remove"
                >
                  ✕
                </button>
              </div>
            ))
          )}
        </div>

        {/* Absurd Hidden Fees & Evil Tip Slider */}
        {cart.length > 0 && (
          <div className="bg-rose-50 border-2 border-slate-900 rounded-xl p-2.5 mb-3 text-xs space-y-1.5">
            <div className="flex justify-between font-mono text-[11px]">
              <span>Items Subtotal:</span>
              <span>₹{subtotal}</span>
            </div>
            <div className="flex justify-between font-mono text-[11px] text-rose-700">
              <span>Snail Emotional Support Fee:</span>
              <span>+₹{snailTherapyFee}</span>
            </div>
            <div className="flex justify-between font-mono text-[11px] text-rose-700">
              <span>Earth Gravity Convenience Tax:</span>
              <span>+₹{gravityFee}</span>
            </div>

            {/* Mutually Sabotaged Fee Checkboxes */}
            <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer bg-yellow-100 px-2 py-1 rounded border border-slate-900">
              <span className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={crumbsChecked}
                  onChange={() => {
                    if (crumbsChecked) {
                      setCrumbsChecked(false);
                      setBreathingChecked(true);
                    } else {
                      setCrumbsChecked(true);
                    }
                  }}
                />
                Include Free Pre-Crushed Crumbs
              </span>
              <span className="font-mono">+₹{crumbsFee}</span>
            </label>

            <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer bg-yellow-100 px-2 py-1 rounded border border-slate-900">
              <span className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={breathingChecked}
                  onChange={() => {
                    if (breathingChecked) {
                      setBreathingChecked(false);
                      setCrumbsChecked(true);
                    } else {
                      setBreathingChecked(true);
                    }
                  }}
                />
                Gary’s Breathing Carbon Offset
              </span>
              <span className="font-mono">+₹{breathingFee}</span>
            </label>
            <div className="pt-1 border-t border-rose-200">
              <div className="flex justify-between font-bold text-[11px] mb-1">
                <span>Mandatory Snail Tip ({snailTipPercent}%):</span>
                <span className="font-mono">+₹{tipAmount}</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                value={snailTipPercent}
                onChange={(e) => handleTipSlider(Number(e.target.value))}
                className="w-full accent-rose-600"
              />
              {tipSnapNotice && (
                <p className="text-[11px] font-black text-rose-700 animate-pulse">
                  🚫 Nice try! Tip below 15% automatically snapped back to 18%!
                </p>
              )}
            </div>
          </div>
        )}

        {/* Totals & Checkout */}
        <div className="border-t-2 border-slate-900 pt-3 space-y-2">
          <div className="flex items-center justify-between text-sm font-black">
            <span>{translateText('Total Regret', 'कुल खर्च', lang)}</span>
            <span className="text-xl font-mono text-emerald-700">₹{grandTotal}</span>
          </div>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => onStartCheckout(grandTotal)}
            className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 border-2 border-slate-900 rounded-xl font-black text-slate-950 text-sm"
          >
            {t('buyNow', lang)} (₹{grandTotal})
          </button>

          {cart.length > 0 && (
            <button
              type="button"
              onMouseEnter={() => {
                if (emptyDodgeCount < 2) {
                  setEmptyDodgeCount((c) => c + 1);
                }
              }}
              onClick={() => {
                setEmptyDodgeCount(0);
                onRequestEmptyCart();
              }}
              style={{
                transform:
                  emptyDodgeCount === 1
                    ? 'translateX(28px) rotate(2deg)'
                    : emptyDodgeCount === 2
                    ? 'translateX(-28px) rotate(-2deg)'
                    : 'none',
              }}
              className="w-full py-1.5 bg-rose-100 hover:bg-rose-200 border-2 border-slate-900 rounded-xl font-bold text-rose-900 text-xs transition-transform"
            >
              {t('emptyCart', lang)}
            </button>
          )}
        </div>
      </aside>

      {/* Emotional Blackmail Modal */}
      {blackmailTarget && (
        <div className="fixed inset-0 z-[96] bg-slate-950/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border-4 border-slate-900 rounded-3xl p-5 chaos-shadow">
            <span className="inline-block bg-rose-600 text-white text-xs font-black px-2.5 py-0.5 rounded-full mb-2">
              💔 EMOTIONAL DAMAGE ALERT
            </span>
            <h3 className="text-xl font-black text-slate-900 mb-1">
              {blackmailTarget.mode === 'all'
                ? 'Are you REALLY murdering your entire cart?'
                : `You are abandoning ${blackmailTarget.item.product.name}?!`}
            </h3>
            <p className="text-xs text-slate-600 mb-3">
              {blackmailTarget.mode === 'all'
                ? 'Every single item in this basket quit its warehouse family just to ride a slow snail to your house. They are crying right now.'
                : 'It waited 4 hours in a dusty shelf dreaming of being delivered to you. If you remove it, it will never trust a shopper again.'}
            </p>
            <div className="w-full h-40 rounded-2xl overflow-hidden bg-rose-50 border-2 border-slate-900 mb-4">
              <Canvas camera={{ position: [0, 0.2, 2.7], fov: 45 }}>
                <SadItem3DScene />
              </Canvas>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setGuiltClicks(0);
                  cancelBlackmail();
                }}
                className="w-full py-2.5 bg-emerald-400 hover:bg-emerald-300 border-2 border-slate-900 rounded-xl font-black text-sm text-slate-950"
              >
                I'm Sorry! Keep It In My Cart 🥺
              </button>
              <button
                type="button"
                onClick={() => {
                  if (guiltClicks < 1) {
                    setGuiltClicks((c) => c + 1);
                  } else {
                    setGuiltClicks(0);
                    confirmBlackmailRemove();
                  }
                }}
                className="w-full py-2 bg-rose-100 hover:bg-rose-200 border-2 border-slate-900 rounded-xl font-bold text-xs text-rose-900"
              >
                {guiltClicks === 0
                  ? 'Yes, I have no soul (Click again to be cruel)'
                  : 'I CONFIRM I AM HEARTLESS — REMOVE'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
