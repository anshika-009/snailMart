import React, { useState } from 'react';
import { Language, translateText } from '../data/translations';
import { CartItem } from './ThreeBasketAndChaos';
import { ThreeStageSubmitButton } from './ThreeStageSubmitButton';

interface CheckoutLoopModalProps {
  lang: Language;
  cart: CartItem[];
  totalAmount: number;
  userName: string | null;
  onSuccessOrder: () => void;
  onAbort: () => void;
}

const LOOP_STEPS = [
  {
    title: 'Are you sure?',
    subtitle: 'Your items will travel by garden snail across 4 traffic jams.',
    btn: 'Yes, I am sure →',
  },
  {
    title: 'Really sure?',
    subtitle: 'Your bank balance and common sense are both filing complaints.',
    btn: 'Really sure, continue →',
  },
  {
    title: 'Last chance?',
    subtitle: 'Once you hover or click here, there is literally no escape.',
    btn: 'Take my last chance →',
  },
  {
    title: 'Please reconsider.',
    subtitle: 'We are begging you. Think about how slow a snail actually is.',
    btn: 'I refuse to reconsider →',
  },
];

export const CheckoutLoopModal: React.FC<CheckoutLoopModalProps> = ({
  lang,
  cart,
  totalAmount,
  userName,
  onSuccessOrder,
  onAbort,
}) => {
  const [termsScrolledBottom, setTermsScrolledBottom] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [phoneSlider, setPhoneSlider] = useState(7419283745);
  const [phoneConfirmed, setPhoneConfirmed] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [hoveredOnce, setHoveredOnce] = useState(false);
  const [ordered, setOrdered] = useState(false);

  const inFinalSubmit = stepIdx >= LOOP_STEPS.length;

  const handleTermsScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 10) {
      setTermsScrolledBottom(true);
    }
  };

  return (
    <div className="fixed inset-0 z-[95] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border-4 border-slate-900 rounded-3xl p-6 chaos-shadow">
        {ordered ? (
          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-3 rounded-2xl overflow-hidden border-2 border-slate-900">
              <img
                src="/images/snailmart-logo.jpg"
                alt="Snail delivery"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="inline-block bg-emerald-400 border-2 border-slate-900 px-3 py-0.5 rounded-full text-xs font-black mb-2">
              🐌 ORDER DISPATCHED (SORT OF)
            </span>
            <h3 className="text-2xl font-black text-slate-900 mb-1">
              Thank You{userName ? `, ${userName}` : ''}!
            </h3>
            <p className="text-sm text-slate-600 mb-3">
              Gary the Snail has left the warehouse with your {cart.length} item(s) worth{' '}
              <strong>₹{totalAmount}</strong>.
            </p>
            <div className="bg-amber-50 border-2 border-slate-900 rounded-xl p-3 text-xs font-mono text-left mb-4 space-y-1">
              <p>📍 Distance: 1.4 km</p>
              <p>⏱ Estimated Arrival: 14 hrs 37 mins</p>
              <p>💨 Current Speed: 0.03 km/h</p>
            </div>
            <button
              type="button"
              onClick={onSuccessOrder}
              className="w-full py-2.5 bg-yellow-400 hover:bg-yellow-300 border-2 border-slate-900 rounded-xl font-black"
            >
              Return to SnailMart Suffering
            </button>
          </div>
        ) : !termsAccepted ? (
          <div>
            <span className="inline-block bg-amber-400 border-2 border-slate-900 text-slate-950 text-[11px] font-mono font-black px-2.5 py-0.5 rounded-full mb-2">
              📜 MANDATORY FINE PRINT TORTURE
            </span>
            <h3 className="text-xl font-black text-slate-900 mb-1">
              Read All 15 Clauses Before Buying
            </h3>
            <p className="text-xs text-slate-600 mb-2">
              Scroll to the absolute bottom of this tiny box to unlock the checkbox.
            </p>
            <div
              onScroll={handleTermsScroll}
              className="h-32 overflow-y-scroll border-2 border-slate-900 rounded-xl p-3 bg-amber-50 text-[11px] font-mono text-slate-700 space-y-2 mb-3"
            >
              <p>1. SnailMart guarantees nothing arrives on time or intact.</p>
              <p>2. Electronics are stored directly underneath a leaking sprinkler.</p>
              <p>3. Cosmetic jars may contain 100% pure air unless reinforced.</p>
              <p>4. Mom’s Diet Police reserves the right to dump broccoli in your cart.</p>
              <p>5. Gary the Snail takes mandatory 45-minute lettuce breaks.</p>
              <p>6. Earth Gravity Convenience Tax is non-negotiable.</p>
              <p>7. Emotional Support Fee funds snail therapy sessions.</p>
              <p>8. Clicking "Under ₹100" shows ₹500+ items as an artistic statement.</p>
              <p>9. Once you hover over "Are you sure?", your Back button dies forever.</p>
              <p>10. Congratulations, you reached the bottom! Check the box below.</p>
            </div>

            <label
              className={`flex items-center gap-2 text-xs font-bold mb-4 ${
                termsScrolledBottom ? 'text-slate-900 cursor-pointer' : 'text-slate-400'
              }`}
            >
              <input
                type="checkbox"
                disabled={!termsScrolledBottom}
                onChange={(e) => {
                  if (e.target.checked) setTermsAccepted(true);
                }}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>
                {termsScrolledBottom
                  ? 'I accept total disappointment & slow delivery'
                  : 'Scroll to the bottom to enable this checkbox...'}
              </span>
            </label>

            <button
              type="button"
              onClick={onAbort}
              className="w-full py-2 border-2 border-slate-900 rounded-xl font-bold text-xs hover:bg-rose-50"
            >
              Escape Before Reading
            </button>
          </div>
        ) : !phoneConfirmed ? (
          <div>
            <span className="inline-block bg-purple-600 text-white border-2 border-slate-900 text-[11px] font-mono font-black px-2.5 py-0.5 rounded-full mb-2">
              📞 PRECISION PHONE NUMBER SLIDER
            </span>
            <h3 className="text-xl font-black text-slate-900 mb-1 cursed-font">
              Select Your 10-Digit Phone Number
            </h3>
            <p className="text-xs text-slate-600 mb-3">
              Typing digits is outdated. Please slide accurately between 6,000,000,000 and
              9,999,999,999!
            </p>

            <div className="bg-amber-100 border-4 border-slate-900 rounded-2xl p-4 text-center mb-3">
              <p className="text-[10px] font-mono uppercase text-slate-600 mb-1">
                Selected Phone Number
              </p>
              <p className="text-2xl font-mono font-black text-rose-700 tracking-widest">
                +91 {phoneSlider}
              </p>
            </div>

            <input
              type="range"
              min={6000000000}
              max={9999999999}
              step={1}
              value={phoneSlider}
              onChange={(e) => setPhoneSlider(Number(e.target.value))}
              className="w-full accent-rose-600 mb-2"
            />

            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setPhoneSlider((p) => Math.max(6000000000, p - 1))}
                className="flex-1 py-1.5 bg-slate-200 border-2 border-slate-900 rounded-lg font-mono font-black text-xs"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() =>
                  setPhoneSlider(Math.floor(6000000000 + Math.random() * 3999999999))
                }
                className="flex-1 py-1.5 bg-yellow-300 border-2 border-slate-900 rounded-lg font-black text-xs"
              >
                🎲 Random Stranger
              </button>
              <button
                type="button"
                onClick={() => setPhoneSlider((p) => Math.min(9999999999, p + 1))}
                className="flex-1 py-1.5 bg-slate-200 border-2 border-slate-900 rounded-lg font-mono font-black text-xs"
              >
                +1
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPhoneConfirmed(true)}
              className="w-full py-3 bg-emerald-400 hover:bg-emerald-300 border-2 border-slate-900 rounded-xl font-black text-sm text-slate-950"
            >
              Deliver To +91 {phoneSlider} (Good Luck) →
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="bg-rose-600 text-white text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full">
                🛒 CONFIRM PURCHASE LOOP ({Math.min(stepIdx + 1, 5)}/5)
              </span>
              <span className="text-xs font-mono font-bold text-slate-500">₹{totalAmount}</span>
            </div>

            {!inFinalSubmit ? (
              <>
                <h3 className="text-2xl font-black text-slate-900 mb-1">
                  {LOOP_STEPS[stepIdx].title}
                </h3>
                <p className="text-sm text-slate-600 mb-5">{LOOP_STEPS[stepIdx].subtitle}</p>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredOnce(true)}
                    onClick={() => setStepIdx((s) => s + 1)}
                    className="w-full py-3 bg-emerald-400 hover:bg-emerald-300 border-2 border-slate-900 rounded-xl font-black text-slate-950"
                  >
                    {LOOP_STEPS[stepIdx].btn}
                  </button>

                  <button
                    type="button"
                    disabled={hoveredOnce}
                    onClick={onAbort}
                    className={`w-full py-2.5 border-2 rounded-xl font-bold text-xs transition ${
                      hoveredOnce
                        ? 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed line-through'
                        : 'bg-white border-slate-900 text-slate-800 hover:bg-rose-50'
                    }`}
                  >
                    {hoveredOnce
                      ? translateText(
                          '🔒 CANNOT GO BACK! You hovered once — point of no return!',
                          '🔒 वापस नहीं जा सकते! आपने माउस होवर कर दिया!',
                          lang
                        )
                      : translateText('Cancel & Go Back', 'रद्द करें और वापस जाएं', lang)}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-xl font-black text-slate-900 mb-1">
                  Final Triple-Approval Required
                </h3>
                <p className="text-xs text-slate-600 mb-4">
                  You survived "Please reconsider." Now complete all 3 confirmation stages to
                  release the snail!
                </p>

                <ThreeStageSubmitButton
                  lang={lang}
                  className="w-full"
                  onFinalApprove={() => setOrdered(true)}
                />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
