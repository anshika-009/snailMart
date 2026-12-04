import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// Every 60 seconds the lights flicker and go out, and the light switch jumps
// to a new random spot. The page is dark except for a small flashlight around
// the cursor, so the switch has to be hunted down again each time.
// Rendered in a portal on <body> so page tilts/transforms can't break it.

const randomPos = () => ({
  x: 6 + Math.random() * 84, // vw
  y: 12 + Math.random() * 78, // vh
});

const LIGHTS_ON_MS = 60000; // how long the lights stay on before going out

type Phase = "lit" | "flicker" | "dark";

export const FlickerLights: React.FC = () => {
  const [phase, setPhase] = useState<Phase>("lit");
  const [pos, setPos] = useState(randomPos);
  const [mouse, setMouse] = useState({ x: -999, y: -999 });
  const [blink, setBlink] = useState(false);

  // Lights stay on for LIGHTS_ON_MS, then flicker ~0.8s and go dark with the
  // switch somewhere new. The countdown restarts each time the lights come back on.
  useEffect(() => {
    if (phase !== "lit") return;
    const id = setTimeout(() => setPhase("flicker"), LIGHTS_ON_MS);
    return () => clearTimeout(id);
  }, [phase]);

  // After ~0.8s of flickering, go dark and move the switch.
  useEffect(() => {
    if (phase !== "flicker") return;
    const id = setTimeout(() => {
      setPos(randomPos());
      setPhase("dark");
    }, 800);
    return () => clearTimeout(id);
  }, [phase]);

  // Blink the overlay while flickering.
  useEffect(() => {
    if (phase !== "flicker") return;
    const id = setInterval(() => setBlink((b) => !b), 90);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  if (phase === "lit") return null;

  return createPortal(
    phase === "flicker" ? (
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 2147483000,
          background: blink ? "rgba(0,0,0,0.9)" : "rgba(0,0,0,0.05)",
        }}
      />
    ) : (
      <>
        {/* The switch sits UNDER the darkness, so it is only visible in the flashlight */}
        <button
          type="button"
          aria-label="Light switch"
          onClick={() => setPhase("lit")}
          className="fixed w-10 h-14 rounded-md bg-slate-200 border-2 border-slate-500 shadow-lg flex items-start justify-center pt-1.5 cursor-pointer"
          style={{ zIndex: 2147482999, left: `${pos.x}vw`, top: `${pos.y}vh` }}
        >
          <span className="block w-4 h-7 rounded bg-slate-500 border border-slate-700" />
        </button>

        {/* Darkness with a flashlight hole around the cursor; clicks pass through */}
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            zIndex: 2147483000,
            background: `radial-gradient(circle 90px at ${mouse.x}px ${mouse.y}px, transparent 0%, rgba(0,0,0,0.35) 60%, rgba(0,0,0,0.97) 100%)`,
          }}
        />
        <div
          className="fixed top-3 left-1/2 -translate-x-1/2 pointer-events-none bg-black/80 text-yellow-300 text-xs font-black px-3 py-1 rounded-full border border-yellow-300"
          style={{ zIndex: 2147483001 }}
        >
          💡 Lights are out. Find the switch!
        </div>
      </>
    ),
    document.body,
  );
};
