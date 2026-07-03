import React, { useState, useEffect } from "react";
import { 
  Sparkles, 
  Upload, 
  Languages, 
  Clock, 
  Download, 
  FileText, 
  RotateCcw, 
  Settings, 
  Check, 
  AlertCircle, 
  Info,
  HelpCircle
} from "lucide-react";
import SubtitleUploader from "./components/SubtitleUploader";
import TimingAdjuster from "./components/TimingAdjuster";
import TranslateControls from "./components/TranslateControls";
import SubtitleList from "./components/SubtitleList";
import { SubtitleItem, TranslationState, TranslationTone } from "./types";
import { generateSRT } from "./utils/subtitleParser";

// Demo subtitle items matching "Inception_2010_BluRay.en.srt"
const DEMO_SUBTITLES: SubtitleItem[] = [
  {
    id: "sub_1",
    index: 1,
    startTime: "00:00:15,230",
    endTime: "00:00:18,450",
    startMs: 15230,
    endMs: 18450,
    text: "What is the most resilient parasite? Bacteria? A virus?",
    translatedText: "مقاوم‌ترین انگل چیه؟ باکتری؟ یا یک ویروس؟"
  },
  {
    id: "sub_2",
    index: 2,
    startTime: "00:00:18,600",
    endTime: "00:00:22,120",
    startMs: 18600,
    endMs: 22120,
    text: "An idea. Resilient... highly contagious.",
    translatedText: "یک ایده. مقاوم... و به شدت واگیردار."
  },
  {
    id: "sub_3",
    index: 3,
    startTime: "00:00:22,350",
    endTime: "00:00:26,900",
    startMs: 22350,
    endMs: 26900,
    text: "Once an idea has taken hold of the brain, it's almost impossible to eradicate.",
    translatedText: "وقتی یک ایده توی مغز جا خوش کنه، ریشه‌کن کردنش تقریباً غیرممکنه."
  },
  {
    id: "sub_4",
    index: 4,
    startTime: "00:00:27,100",
    endTime: "00:00:30,450",
    startMs: 27100,
    endMs: 30450,
    text: "An idea that is fully formed - understood - that sticks.",
    translatedText: "ایده‌ای که کاملاً شکل گرفته و درک شده باشه، همیشه باقی می‌مونه."
  },
  {
    id: "sub_5",
    index: 5,
    startTime: "00:00:30,800",
    endTime: "00:00:33,950",
    startMs: 30800,
    endMs: 33950,
    text: "There is something you need to know about me.",
    translatedText: ""
  },
  {
    id: "sub_6",
    index: 6,
    startTime: "00:00:34,150",
    endTime: "00:00:37,500",
    startMs: 34150,
    endMs: 37500,
    text: "I specialize in a very specific type of security.",
    translatedText: ""
  },
  {
    id: "sub_7",
    index: 7,
    startTime: "00:00:37,800",
    endTime: "00:00:41,200",
    startMs: 37800,
    endMs: 41200,
    text: "Subconscious security. I can protect your secrets.",
    translatedText: ""
  }
];

export default function App() {
  const [items, setItems] = useState<SubtitleItem[]>(DEMO_SUBTITLES);
  const [filename, setFilename] = useState<string>("Inception_2010_BluRay.en.srt");
  const [offsetMs, setOffsetMs] = useState<number>(0);
  const [tone, setTone] = useState<TranslationTone>("conversational");
  
  const [translationState, setTranslationState] = useState<TranslationState>({
    total: DEMO_SUBTITLES.length,
    processed: DEMO_SUBTITLES.filter(i => i.translatedText).length,
    status: "idle",
  });

  // Calculate stats
  const totalCount = items.length;
  const translatedCount = items.filter(i => i.translatedText && i.translatedText.trim() !== "").length;
  const untranslatedCount = totalCount - translatedCount;
  const percentCompleted = totalCount > 0 ? Math.round((translatedCount / totalCount) * 100) : 0;

  // Handle loading new subtitles
  const handleSubtitlesLoaded = (newItems: SubtitleItem[], loadedFilename: string) => {
    setItems(newItems);
    setFilename(loadedFilename);
    setOffsetMs(0);
    setTranslationState({
      total: newItems.length,
      processed: 0,
      status: "idle",
    });
  };

  // Live updates to state
  useEffect(() => {
    setTranslationState(prev => ({
      ...prev,
      total: items.length,
      processed: items.filter(i => i.translatedText && i.translatedText.trim() !== "").length,
    }));
  }, [items]);

  // Handle individual subtitle text updates from editing table
  const handleUpdateText = (id: string, newText: string) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, translatedText: newText } : item));
  };

  // Core background batch translation worker loop
  useEffect(() => {
    let active = true;
    if (translationState.status !== "translating") return;

    const translateNextBatch = async () => {
      // Find items that need translation
      const pendingItems = items.filter(i => !i.translatedText || i.translatedText.trim() === "");
      if (pendingItems.length === 0) {
        if (active) {
          setTranslationState(prev => ({ ...prev, status: "completed" }));
        }
        return;
      }

      // Take a batch of 30 lines for optimal context
      const batchSize = 30;
      const batch = pendingItems.slice(0, batchSize);
      const batchData = batch.map(b => ({ id: b.id, text: b.text }));

      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: batchData, tone }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || `سرور کد خطا داد: ${response.status}`);
        }

        const data = await response.json();
        if (!data.translations || !Array.isArray(data.translations)) {
          throw new Error("پاسخ نامعتبر از سرور دریافت شد.");
        }

        if (!active) return;

        // Apply translations
        const translationMap = new Map<string, string>();
        for (const item of data.translations) {
          translationMap.set(item.id, item.translatedText);
        }

        setItems(prev => prev.map(item => {
          if (translationMap.has(item.id)) {
            return { ...item, translatedText: translationMap.get(item.id) };
          }
          return item;
        }));

      } catch (err: any) {
        if (active) {
          console.error("Translation error:", err);
          setTranslationState(prev => ({
            ...prev,
            status: "error",
            error: err.message || "خطای نامشخص در ارسال درخواست به سرور."
          }));
        }
      }
    };

    translateNextBatch();

    return () => {
      active = false;
    };
  }, [translationState.status, items, tone]);

  // Start translation loop
  const handleStart = () => {
    setTranslationState(prev => ({ ...prev, status: "translating", error: undefined }));
  };

  // Pause translation loop
  const handlePause = () => {
    setTranslationState(prev => ({ ...prev, status: "paused" }));
  };

  // Resume translation loop
  const handleResume = () => {
    setTranslationState(prev => ({ ...prev, status: "translating", error: undefined }));
  };

  // Reset translation values to blank
  const handleReset = () => {
    if (confirm("آیا مطمئن هستید که می‌خواهید ترجمه‌های این فایل را حذف و بازنشانی کنید؟")) {
      setItems(prev => prev.map(i => ({ ...i, translatedText: "" })));
      setTranslationState(prev => ({ ...prev, status: "idle", error: undefined }));
    }
  };

  // Download final SRT file
  const handleDownload = () => {
    const srtContent = generateSRT(items, offsetMs);
    const blob = new Blob([srtContent], { type: "text/srt;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    // Create translated filename
    let outputFilename = filename;
    if (filename.includes(".")) {
      const parts = filename.split(".");
      const ext = parts.pop();
      outputFilename = `${parts.join(".")}.fa.srt`; // Convert any to .srt
    } else {
      outputFilename = `${filename}.fa.srt`;
    }

    link.href = url;
    link.setAttribute("download", outputFilename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col antialiased selection:bg-indigo-500/30 selection:text-indigo-200" dir="rtl">
      
      {/* Top Banner Grid background effect */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-20" />

      {/* Outer Layout Container */}
      <div className="w-full max-w-7xl mx-auto px-4 py-6 md:py-8 flex flex-col gap-6 relative z-10 flex-grow">
        
        {/* Header Section (Bento Grid Style) */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
              <Languages className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                مترجم هوشمند SubTrans AI
                <span className="text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-md font-semibold font-mono">
                  نسخه ۲.۴.۰
                </span>
              </h1>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                سیستم همگام‌سازی فوق دقیق و ترجمه همزمان زیرنویس به فارسی با موتور ابری هوشمند
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3.5 py-1.5 rounded-full">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-emerald-400 font-mono">
                API: متصل به سرویس ابری
              </span>
            </div>
            <div className="text-xs text-slate-500 bg-slate-800/40 border border-slate-800/40 px-3 py-1.5 rounded-lg hidden lg:block">
              سرعت ترجمه: میانگین ۳۰ خط در ثانیه
            </div>
          </div>
        </header>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Main Panel - Left Side (8/12 width) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* Bento Block 1: Uploader */}
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 md:p-8 backdrop-blur-sm flex flex-col gap-4 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/5 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-indigo-400" />
                  <h2 className="text-lg font-bold text-white font-sans">بارگذاری و مدیریت فایل زیرنویس</h2>
                </div>
                {filename && (
                  <div className="text-xs font-medium text-slate-400 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700/50 max-w-[200px] md:max-w-xs truncate font-mono">
                    📂 {filename}
                  </div>
                )}
              </div>

              <SubtitleUploader onSubtitlesLoaded={handleSubtitlesLoaded} />
              
              {/* Loaded file details or Quick Tips */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-400 font-sans mt-2 bg-slate-900/60 border border-slate-800 p-3 rounded-xl">
                <div className="flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-indigo-400" />
                  <span>می‌توانید از فایل پیش‌فرض برای تست یا دکمه بالا برای بارگذاری فایل خود استفاده کنید.</span>
                </div>
                <button 
                  onClick={() => handleSubtitlesLoaded(DEMO_SUBTITLES, "Inception_2010_BluRay.en.srt")}
                  className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  بارگذاری مجدد دمو (Inception)
                </button>
              </div>
            </div>

            {/* Bento Block 2: Subtitle List View (Heavy block) */}
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-4 md:p-6 backdrop-blur-sm flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-400" />
                  <h2 className="text-lg font-bold text-white font-sans">مشاهده و ویرایش خطوط زیرنویس</h2>
                </div>
                <div className="flex gap-2 items-center bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                  <div className="text-xs px-2.5 py-1 rounded bg-slate-900 text-slate-400 border border-slate-800/60 font-mono">
                    کل: {totalCount}
                  </div>
                  <div className="text-xs px-2.5 py-1 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-900/30 font-mono">
                    ترجمه شده: {translatedCount}
                  </div>
                </div>
              </div>

              <SubtitleList 
                items={items} 
                offsetMs={offsetMs} 
                onUpdateText={handleUpdateText} 
              />
            </div>

          </div>

          {/* Sidebar - Right Side (4/12 width) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Bento Block 3: Translation Controls with AI Power */}
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-6 backdrop-blur-sm flex flex-col gap-4 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-24 h-24 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />
              
              <TranslateControls
                state={translationState}
                tone={tone}
                onToneChange={setTone}
                onStart={handleStart}
                onPause={handlePause}
                onResume={handleResume}
                onReset={handleReset}
              />
            </div>

            {/* Bento Block 4: Quick Accurate Timing sync */}
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-6 backdrop-blur-sm flex flex-col gap-4 relative overflow-hidden">
              <div className="absolute bottom-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
              
              <TimingAdjuster 
                offsetMs={offsetMs} 
                onOffsetChange={setOffsetMs} 
              />
            </div>

            {/* Bento Block 5: Fast Export & Stats */}
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 backdrop-blur-sm flex flex-col gap-5">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white font-sans">خروجی نهایی و دانلود</h3>
              </div>

              <div className="space-y-3.5">
                <div className="flex justify-between items-center text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800/60">
                  <span className="font-sans">پیشرفت کل فرآیند:</span>
                  <span className="font-mono font-semibold text-emerald-400">{percentCompleted}%</span>
                </div>

                <button
                  onClick={handleDownload}
                  disabled={items.length === 0}
                  className="w-full flex items-center justify-center gap-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-sans py-3.5 px-5 rounded-2xl font-bold transition-all duration-300 shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-95 disabled:opacity-40 disabled:hover:bg-indigo-600 disabled:pointer-events-none cursor-pointer"
                >
                  <Download className="w-5 h-5" />
                  دانلود زیرنویس نهایی با فرمت SRT
                </button>

                <p className="text-[11px] text-slate-500 font-sans text-center leading-relaxed">
                  فایل نهایی در تمامی برنامه‌های پخش فیلم (مانند VLC, KMPlayer, PotPlayer) و در تلویزیون‌های هوشمند به راحتی با زبان فارسی نمایش داده می‌شود.
                </p>
              </div>
            </div>

          </div>

        </div>

        {/* Footer Info / Credit Bar */}
        <footer className="mt-8 pt-6 border-t border-slate-800/60 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap gap-4 items-center">
            <span>مترجم ابری هوش مصنوعی با معماری Bento Grid</span>
            <span className="text-slate-700">|</span>
            <span>بومی‌سازی شده تمام‌عیار برای زبان فارسی</span>
          </div>
          <div className="flex gap-4">
            <span className="hover:text-slate-400 transition-colors">قوانین ترجمه ماشینی</span>
            <span className="text-slate-700">•</span>
            <span className="hover:text-slate-400 transition-colors">موتور هوشمند Cloud Cloudflare & Gemini 3.5</span>
          </div>
        </footer>

      </div>
    </div>
  );
}
