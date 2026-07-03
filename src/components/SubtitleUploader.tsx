import React, { useState, useRef } from "react";
import { Upload, FileText, AlertCircle } from "lucide-react";
import { parseSubtitleFile } from "../utils/subtitleParser";
import { SubtitleItem } from "../types";

interface SubtitleUploaderProps {
  onSubtitlesLoaded: (items: SubtitleItem[], filename: string) => void;
}

export default function SubtitleUploader({ onSubtitlesLoaded }: SubtitleUploaderProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (!file.name.endsWith(".srt") && !file.name.endsWith(".vtt") && !file.name.endsWith(".txt")) {
      setError("فرمت فایل معتبر نیست. لطفاً یک فایل با پسوند .srt یا .vtt آپلود کنید.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        const parsedItems = parseSubtitleFile(text, file.name);
        if (parsedItems.length === 0) {
          setError("ساختار فایل خوانا نیست. مطمئن شوید فایل زیرنویس خالی یا آسیب‌دیده نباشد.");
          return;
        }
        onSubtitlesLoaded(parsedItems, file.name);
      } catch (err) {
        setError("خطا در پردازش فایل زیرنویس. فرمت فایل نامعتبر است.");
      }
    };
    reader.readAsText(file);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  return (
    <div id="subtitle-uploader" className="w-full">
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 md:p-10 transition-all duration-300 cursor-pointer text-center group ${
          isDragActive
            ? "border-indigo-500 bg-indigo-500/10 scale-[1.01]"
            : "border-slate-800 bg-slate-950/40 hover:border-indigo-500 hover:bg-slate-900/40"
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileSelect}
          accept=".srt,.vtt,.txt"
          className="hidden"
        />

        <div className={`p-4 rounded-full mb-4 transition-all duration-300 ${
          isDragActive ? "bg-indigo-600 text-white animate-pulse" : "bg-slate-900 text-indigo-400 group-hover:scale-110"
        }`}>
          <Upload className="w-8 h-8" />
        </div>

        <h3 className="text-lg font-bold text-slate-200 mb-1 font-sans">
          بارگذاری فایل زیرنویس
        </h3>
        <p className="text-sm text-slate-400 max-w-md mb-4 font-sans leading-relaxed">
          فایل زیرنویس با فرمت‌های <span className="font-mono text-xs font-semibold px-1.5 py-0.5 bg-slate-900 border border-slate-800 rounded text-slate-300">SRT</span> یا <span className="font-mono text-xs font-semibold px-1.5 py-0.5 bg-slate-900 border border-slate-800 rounded text-slate-300">VTT</span> را به اینجا بکشید یا برای انتخاب کلیک کنید.
        </p>
        
        <div className="flex items-center gap-3 text-xs text-slate-500 font-sans mt-1">
          <span className="flex items-center gap-1 bg-slate-900/60 px-2 py-1 rounded-md border border-slate-800">
            <FileText className="w-3.5 h-3.5 text-indigo-400" /> SRT SubRip
          </span>
          <span>•</span>
          <span className="flex items-center gap-1 bg-slate-900/60 px-2 py-1 rounded-md border border-slate-800">
            <FileText className="w-3.5 h-3.5 text-indigo-400" /> WebVTT
          </span>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 bg-rose-950/40 border border-rose-900/30 text-rose-300 p-4 rounded-xl mt-4 text-sm font-sans animate-fade-in">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
