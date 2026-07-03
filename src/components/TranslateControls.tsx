import { Sparkles, Pause, Play, AlertCircle, Languages } from "lucide-react";
import { TranslationState, TranslationTone } from "../types";

interface TranslateControlsProps {
  state: TranslationState;
  tone: TranslationTone;
  onToneChange: (tone: TranslationTone) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
}

export default function TranslateControls({
  state,
  tone,
  onToneChange,
  onStart,
  onPause,
  onResume,
  onReset,
}: TranslateControlsProps) {
  const percent = state.total > 0 ? Math.round((state.processed / state.total) * 100) : 0;

  return (
    <div id="translate-controls" className="bg-transparent">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Languages className="w-5 h-5 text-indigo-400" />
          <h3 className="text-base font-bold text-white font-sans">
            ترجمه هوشمند با هوش مصنوعی
          </h3>
        </div>
        <div className="flex items-center gap-1 px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-[10px] font-semibold font-sans">
          <Sparkles className="w-3 h-3 animate-spin" />
          Gemini 3.5 Active
        </div>
      </div>

      <p className="text-xs text-slate-400 mb-5 font-sans leading-relaxed">
        زیرنویس شما در بسته‌های ۳0 خطی برای ترجمه فوق‌العاده دقیق و با حفظ کامل بافت داستانی فیلم به مدل هوش مصنوعی ابری ارسال می‌شود.
      </p>

      {/* Tone selection */}
      <div className="mb-5">
        <label className="text-xs font-semibold text-slate-400 font-sans block mb-2">
          انتخاب لحن ترجمه فارسی:
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onToneChange("conversational")}
            disabled={state.status === "translating"}
            className={`py-2 px-3 rounded-xl text-xs font-sans font-medium transition-all duration-200 border text-center cursor-pointer ${
              tone === "conversational"
                ? "border-indigo-500 bg-indigo-500/10 text-indigo-300"
                : "border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-300"
            } disabled:opacity-40`}
          >
            عامینه (فیلم و سریال)
          </button>
          <button
            type="button"
            onClick={() => onToneChange("formal")}
            disabled={state.status === "translating"}
            className={`py-2 px-3 rounded-xl text-xs font-sans font-medium transition-all duration-200 border text-center cursor-pointer ${
              tone === "formal"
                ? "border-indigo-500 bg-indigo-500/10 text-indigo-300"
                : "border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-300"
            } disabled:opacity-40`}
          >
            رسمی (مستند و آموزشی)
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          {state.status === "idle" && (
            <button
              onClick={onStart}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-sans py-2.5 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer shadow-lg shadow-indigo-600/15"
            >
              <Sparkles className="w-4 h-4 text-indigo-200" />
              شروع ترجمه ابری به فارسی
            </button>
          )}

          {state.status === "translating" && (
            <button
              onClick={onPause}
              className="flex-1 flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-sans py-2.5 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
              توقف موقت ترجمه
            </button>
          )}

          {state.status === "paused" && (
            <button
              onClick={onResume}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-sans py-2.5 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              ادامه ترجمه
            </button>
          )}

          {(state.status === "completed" || state.status === "paused" || state.status === "error") && (
            <button
              onClick={onReset}
              className="border border-slate-800 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-slate-200 font-sans py-2.5 px-4 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer"
            >
              بازنشانی ترجمه
            </button>
          )}
        </div>

        {/* Progress Display */}
        {state.status !== "idle" && (
          <div className="bg-slate-950/60 rounded-2xl p-4 border border-slate-800 animate-fade-in">
            <div className="flex justify-between items-center text-[11px] text-slate-400 font-sans mb-1.5">
              <span>میزان پیشرفت:</span>
              <span className="font-mono font-bold text-slate-200">
                {percent}% ({state.processed} از {state.total})
              </span>
            </div>
            
            {/* Outer Progress Bar */}
            <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
              <div
                className="bg-indigo-500 h-full rounded-full transition-all duration-300 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>

            {/* Status indicators */}
            <div className="mt-3 flex items-center gap-2 text-[10px] font-sans">
              {state.status === "translating" && (
                <span className="text-indigo-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
                  در حال دریافت ترجمه از ابر...
                </span>
              )}
              {state.status === "paused" && (
                <span className="text-amber-400 font-medium">
                  ترجمه موقتاً متوقف شد. خطوط پردازش شده ذخیره شده‌اند.
                </span>
              )}
              {state.status === "completed" && (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  ✓ ترجمه با موفقیت کامل شد! حالا دانلود کنید.
                </span>
              )}
            </div>
          </div>
        )}

        {/* Translation Error Banner */}
        {state.status === "error" && state.error && (
          <div className="flex items-start gap-2.5 bg-rose-950/40 border border-rose-900/30 text-rose-300 p-4 rounded-xl text-xs font-sans animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <div className="flex-1">
              <p className="font-bold mb-1">خطا در فرآیند ترجمه:</p>
              <p className="leading-relaxed text-[11px] text-rose-400">{state.error}</p>
              <button
                onClick={onResume}
                className="mt-2 text-xs font-bold text-emerald-400 hover:text-emerald-300 underline underline-offset-2 cursor-pointer"
              >
                تلاش مجدد برای ادامه فرآیند
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
