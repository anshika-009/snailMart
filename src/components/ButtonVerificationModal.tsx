import React, { useState } from "react";
import { Language, translateText } from "../data/translations";

interface ButtonVerificationModalProps {
  lang: Language;
  actionLabel: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const ButtonVerificationModal: React.FC<
  ButtonVerificationModalProps
> = ({ lang, actionLabel, onSuccess, onCancel }) => {
  const [hits, setHits] = useState(0);
  const [targetPos, setTargetPos] = useState({ top: 45, left: 45 });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const randomizePositions = () => {
    // The red decoy always sits on top of the green target (see render below).
    setTargetPos({
      top: Math.floor(15 + Math.random() * 62),
      left: Math.floor(15 + Math.random() * 68),
    });
  };

  const handleHit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setStatusMsg(null);
    const next = hits + 1;
    if (next >= 3) {
      onSuccess();
    } else {
      setHits(next);
      randomizePositions();
    }
  };

  const handleDecoy = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHits(0);
    setStatusMsg("🚨 CLICKED THE DECOY! Progress reset to 0/3! Pay attention!");
    randomizePositions();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-yellow-100 border-4 border-slate-900 rounded-3xl p-5 chaos-shadow">
        <span className="inline-block bg-purple-700 text-white px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold mb-2">
          🖱️ BUTTON CLICKING LICENSE EXAM
        </span>
        <h3 className="text-xl font-black text-slate-900 mb-1 cursed-font">
          {translateText(
            "Prove You Know How To Click",
            "साबित करें कि आपको क्लिक करना आता है",
            lang,
          )}
        </h3>
        <p className="text-xs text-slate-700 mb-3 font-bold">
          {translateText(
            `Before clicking "${actionLabel}", click the GREEN target 3 times (${hits}/3). Avoid the RED decoy or you restart from 0!`,
            `"${actionLabel}" दबाने से पहले हरे बिंदु पर 3 बार क्लिक करें (${hits}/3)। लाल बिंदु से बचें!`,
            lang,
          )}
        </p>

        <div
          onClick={() =>
            setStatusMsg("Missed! Do you even own a functioning mouse?")
          }
          className="relative w-full h-52 bg-white border-4 border-dashed border-slate-900 rounded-2xl overflow-hidden cursor-crosshair mb-3"
        >
          {/* Real Green Target */}
          <button
            type="button"
            onClick={handleHit}
            style={{ top: `${targetPos.top}%`, left: `${targetPos.left}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-emerald-500 hover:bg-emerald-400 border-2 border-slate-900 text-slate-950 text-[11px] font-black shadow-md transition-all"
          >
            {hits + 1}
          </button>

          {/* Evil Red Decoy: parked on top of the green number, covering its lower half */}
          <button
            type="button"
            onClick={handleDecoy}
            style={{
              top: `${targetPos.top}%`,
              left: `${targetPos.left}%`,
              transform: "translate(calc(-50% + 8px), calc(-50% + 16px))",
            }}
            className="absolute z-10 px-2 py-1 rounded-full bg-rose-600 hover:bg-rose-500 border-2 border-slate-900 text-white text-[10px] font-black shadow-md transition-all animate-pulse"
          >
            RESET
          </button>

          {statusMsg && (
            <div className="absolute bottom-2 inset-x-2 text-center bg-rose-600 text-white text-[11px] font-mono font-black py-1 px-2 rounded">
              {statusMsg}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="w-full py-2 text-xs font-bold text-slate-600 hover:text-slate-950 underline"
        >
          Admit defeat & cancel clicking
        </button>
      </div>
    </div>
  );
};
