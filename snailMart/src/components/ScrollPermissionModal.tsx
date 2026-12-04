import React, { useState } from 'react';
import { Language, t, translateText } from '../data/translations';

interface ScrollPermissionModalProps {
  lang: Language;
  onApprove: () => void;
}

export const ScrollPermissionModal: React.FC<ScrollPermissionModalProps> = ({ lang, onApprove }) => {
  const [reason, setReason] = useState('Desperately looking for overpriced snacks');
  const [pledge, setPledge] = useState('');

  const canApprove = pledge === 'pLeAsE pRetTy PlEaSe';

  return (
    <div className="fixed inset-0 z-[95] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-amber-50 border-4 border-slate-900 rounded-3xl p-5 chaos-shadow">
        <span className="inline-block bg-rose-600 text-white text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full mb-2">
          🛑 SCROLL POLICE
        </span>
        <h3 className="text-xl font-black text-slate-900 mb-1">{t('scrollLocked', lang)}</h3>
        <p className="text-xs text-slate-700 mb-3">
          {translateText(
            'You attempted to scroll downward without a valid Vertical Motion Permit.',
            'आपने बिना अनुमति के नीचे स्क्रॉल करने की कोशिश की।',
            lang
          )}
        </p>

        <div className="space-y-3 mb-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              State reason for scrolling:
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border-2 border-slate-900 rounded-lg p-2 text-xs font-semibold bg-white"
            >
              <option>Desperately looking for overpriced snacks</option>
              <option>My finger slipped on the mouse wheel</option>
              <option>Enjoying the pain of this website</option>
              <option>I am a slow snail inspector</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Type <code className="bg-yellow-200 px-1 rounded">pLeAsE pRetTy PlEaSe</code> exactly
              (case matters) to unlock a generous 60px of scrolling:
            </label>
            <input
              type="text"
              value={pledge}
              onChange={(e) => setPledge(e.target.value)}
              placeholder="Type it exactly..."
              className="w-full border-2 border-slate-900 rounded-lg p-2 text-sm font-mono bg-white"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={!canApprove}
          onClick={onApprove}
          className="w-full py-2.5 bg-yellow-400 hover:bg-yellow-300 disabled:opacity-40 border-2 border-slate-900 rounded-xl font-black text-sm text-slate-900"
        >
          Grant Scroll Permit (Expires Soon)
        </button>
      </div>
    </div>
  );
};
