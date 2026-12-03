import React, { useState } from 'react';
import { Language, translateText } from '../data/translations';
import { ThreeStageSubmitButton } from './ThreeStageSubmitButton';

interface ExitQuestionnaireModalProps {
  lang: Language;
  onStay: () => void;
}

export const ExitQuestionnaireModal: React.FC<ExitQuestionnaireModalProps> = ({ lang, onStay }) => {
  const [reason, setReason] = useState('My electronics exploded in 3D after getting wet');
  const [essay, setEssay] = useState('');
  const [apologyScore, setApologyScore] = useState('10/10');
  const [exited, setExited] = useState(false);

  const isEssayValid = essay.trim().length >= 25;

  return (
    <div className="fixed inset-0 z-[98] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-lg w-full bg-white border-4 border-slate-900 rounded-3xl p-6 chaos-shadow my-auto">
        {exited ? (
          <div className="text-center py-4">
            <h2 className="text-2xl font-black text-rose-600 mb-2">
              Exit Request Filed (Processing Time: 10 Hours)
            </h2>
            <p className="text-sm text-slate-600 mb-4">
              Just like our deliveries, your exit request is riding a snail. Feel free to stay
              trapped here while it processes.
            </p>
            <button
              type="button"
              onClick={onStay}
              className="px-6 py-2.5 bg-yellow-400 border-2 border-slate-900 rounded-xl font-black"
            >
              Fine, Keep Shopping on SnailMart
            </button>
          </div>
        ) : (
          <div>
            <span className="inline-block bg-rose-600 text-white text-xs font-mono font-bold px-3 py-0.5 rounded-full mb-2">
              🚪 MANDATORY EXIT INTERROGATION
            </span>
            <h2 className="text-2xl font-black text-slate-900 mb-1">
              {translateText('Why Do You Want To Leave SnailMart?', 'आप स्नेलमार्ट क्यों छोड़ना चाहते हैं?', lang)}
            </h2>
            <p className="text-xs text-slate-600 mb-4">
              You are legally required to explain your betrayal before exiting this tab.
            </p>

            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  1. Primary Excuse
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full border-2 border-slate-900 rounded-lg p-2 text-xs font-bold"
                >
                  <option>My electronics exploded in 3D after getting wet</option>
                  <option>The biscuit CAPTCHA insulted my reflexes</option>
                  <option>Mom added broccoli to my chips cart</option>
                  <option>My cosmetic dabbi was empty inside</option>
                  <option>I prefer delivery faster than geological erosion</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  2. How deeply do you regret leaving us?
                </label>
                <div className="flex gap-2">
                  {['7/10', '9/10', '10/10', 'Unbearable'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setApologyScore(opt)}
                      className={`flex-1 py-1.5 rounded-lg border-2 border-slate-900 text-xs font-black ${
                        apologyScore === opt ? 'bg-slate-900 text-yellow-300' : 'bg-amber-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  3. Explain your departure in at least 25 characters ({essay.trim().length}/25):
                </label>
                <textarea
                  rows={3}
                  value={essay}
                  onChange={(e) => setEssay(e.target.value)}
                  placeholder="Dear SnailMart, I am leaving because..."
                  className="w-full border-2 border-slate-900 rounded-xl p-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <ThreeStageSubmitButton
                lang={lang}
                disabled={!isEssayValid}
                className="w-full"
                onFinalApprove={() => setExited(true)}
              />
              <button
                type="button"
                onClick={onStay}
                className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-900 underline"
              >
                Nevermind, I will stay and suffer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
