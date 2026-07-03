import { useState } from "react";
import { Clock, Plus, Minus, RotateCcw } from "lucide-react";

interface TimingAdjusterProps {
  offsetMs: number;
  onOffsetChange: (offsetMs: number) => void;
}

export default function TimingAdjuster({ offsetMs, onOffsetChange }: TimingAdjusterProps) {
  const [inputValue, setInputValue] = useState<string>((offsetMs / 1000).toString());

  const handleInputChange = (val: string) => {
    setInputValue(val);
    const parsed = parseFloat(val);
    if (!isNaN(parsed)) {
      onOffsetChange(Math.round(parsed * 1000));
    }
  };

  const adjustOffset = (amountMs: number) => {
    const newOffset = offsetMs + amountMs;
    onOffsetChange(newOffset);
    setInputValue((newOffset / 1000).toString());
  };

  const resetOffset = () => {
    onOffsetChange(0);
    setInputValue("0");
  };

  return (
    <div id="timing-adjuster" className="bg-transparent">
      <div className="flex items-center gap-2 mb-3">
        <Clock className="w-5 h-5 text-indigo-400" />
        <h3 className="text-base font-bold text-white font-sans">
          تنظیم دقیق زمان‌بندی (هماهنگ‌ساز)
        </h3>
      </div>

      <p className="text-xs text-slate-400 mb-5 font-sans leading-relaxed">
        اگر صدای فیلم با زیرنویس هماهنگ نیست، می‌توانید زمان تمامی خطوط زیرنویس را به ثانیه یا میلی‌ثانیه جلو یا عقب ببرید.
      </p>

      <div className="flex flex-col gap-5">
        {/* Manual Input & Reset */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-400 font-sans">
            میزان تأخیر دستی:
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                step="0.1"
                value={inputValue}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="0.0"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-center text-white font-mono focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-sans select-none">
                ثانیه
              </span>
            </div>
            
            <button
              onClick={resetOffset}
              disabled={offsetMs === 0}
              title="بازنشانی زمان‌بندی"
              className="px-3 border border-slate-800 bg-slate-900 hover:border-indigo-500 text-slate-400 hover:text-indigo-400 rounded-xl transition-all duration-200 disabled:opacity-30 disabled:hover:border-slate-800 disabled:hover:text-slate-400 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
          
          <div className="text-[11px] font-sans mt-0.5">
            {offsetMs > 0 ? (
              <span className="text-emerald-400 font-semibold">
                زمان زیرنویس به میزان {(offsetMs / 1000).toLocaleString("fa-IR")} ثانیه جلو برده شده است.
              </span>
            ) : offsetMs < 0 ? (
              <span className="text-amber-400 font-semibold">
                زمان زیرنویس به میزان {Math.abs(offsetMs / 1000).toLocaleString("fa-IR")} ثانیه عقب کشیده شده است.
              </span>
            ) : (
              <span className="text-slate-500">
                زمان‌بندی در حالت پیش‌فرض و هماهنگ قرار دارد.
              </span>
            )}
          </div>
        </div>

        {/* Quick Adjust Buttons */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-slate-400 font-sans">
            تنظیم سریع زمان‌بندی:
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => adjustOffset(-1000)}
              className="flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-900 text-slate-300 font-sans py-2 px-3 rounded-xl border border-slate-800 hover:border-slate-700 transition-all duration-200 text-xs cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5 text-rose-500" />
              ۱ ثانیه
            </button>
            <button
              onClick={() => adjustOffset(1000)}
              className="flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-900 text-slate-300 font-sans py-2 px-3 rounded-xl border border-slate-800 hover:border-slate-700 transition-all duration-200 text-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-500" />
              ۱ ثانیه
            </button>
            <button
              onClick={() => adjustOffset(-250)}
              className="flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-900 text-slate-300 font-sans py-2 px-3 rounded-xl border border-slate-800 hover:border-slate-700 transition-all duration-200 text-xs cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5 text-rose-400" />
              ۲۵۰ ms
            </button>
            <button
              onClick={() => adjustOffset(250)}
              className="flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-900 text-slate-300 font-sans py-2 px-3 rounded-xl border border-slate-800 hover:border-slate-700 transition-all duration-200 text-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              ۲۵۰ ms
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
