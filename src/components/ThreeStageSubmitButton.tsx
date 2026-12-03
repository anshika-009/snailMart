import React, { useState } from 'react';
import { Language, translateText } from '../data/translations';

interface ThreeStageSubmitButtonProps {
  onFinalApprove: () => void;
  disabled?: boolean;
  lang: Language;
  className?: string;
}

export const ThreeStageSubmitButton: React.FC<ThreeStageSubmitButtonProps> = ({
  onFinalApprove,
  disabled = false,
  lang,
  className = '',
}) => {
  const [stage, setStage] = useState<0 | 1 | 2>(0);

  const labels = [
    translateText('Confirm submission', 'सबमिशन की पुष्टि करें', lang),
    translateText('Confirm the confirmation', 'पुष्टि की भी पुष्टि करें', lang),
    translateText('Approve the final submission', 'अंतिम सबमिशन को मंज़ूरी दें', lang),
  ];

  const handleClick = () => {
    if (disabled) return;
    if (stage < 2) {
      setStage((s) => (s + 1) as 0 | 1 | 2);
    } else {
      setStage(0);
      onFinalApprove();
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1 text-[11px] font-mono text-slate-600">
        <span className={stage >= 0 ? 'text-emerald-700 font-bold' : ''}>[1/3]</span>
        <span>→</span>
        <span className={stage >= 1 ? 'text-amber-700 font-bold' : 'opacity-40'}>[2/3]</span>
        <span>→</span>
        <span className={stage === 2 ? 'text-rose-700 font-bold' : 'opacity-40'}>[3/3]</span>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={handleClick}
        className={`px-4 py-2.5 rounded-lg font-extrabold border-2 border-slate-900 transition-all active:translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed ${
          stage === 0
            ? 'bg-yellow-400 hover:bg-yellow-300 text-slate-900'
            : stage === 1
            ? 'bg-orange-400 hover:bg-orange-300 text-slate-900'
            : 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
        } ${className}`}
      >
        {labels[stage]}
      </button>
    </div>
  );
};
