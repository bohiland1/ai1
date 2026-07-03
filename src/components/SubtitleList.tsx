import React, { useState, useMemo } from "react";
import { Search, Edit2, Check, ArrowRightLeft, Clock } from "lucide-react";
import { SubtitleItem } from "../types";
import { formatMsToSRT } from "../utils/subtitleParser";

interface SubtitleListProps {
  items: SubtitleItem[];
  offsetMs: number;
  onUpdateText: (id: string, newText: string) => void;
}

export default function SubtitleList({ items, offsetMs, onUpdateText }: SubtitleListProps) {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "translated" | "untranslated">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  // Filter items
  const filteredItems = useMemo(() => {
    let result = items;

    // Filter by type
    if (filterType === "translated") {
      result = result.filter((item) => item.translatedText && item.translatedText.trim() !== "");
    } else if (filterType === "untranslated") {
      result = result.filter((item) => !item.translatedText || item.translatedText.trim() === "");
    }

    // Filter by search string
    if (search.trim() !== "") {
      const q = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.text.toLowerCase().includes(q) ||
          (item.translatedText && item.translatedText.toLowerCase().includes(q))
      );
    }

    return result;
  }, [items, filterType, search]);

  // Total pages
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage) || 1;

  // Slice items for current page
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredItems.slice(start, start + itemsPerPage);
  }, [filteredItems, currentPage]);

  // Adjust current page if filter reduces item count
  useMemo(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const handleStartEdit = (item: SubtitleItem) => {
    setEditingId(item.id);
    setEditingValue(item.translatedText || "");
  };

  const handleSaveEdit = (id: string) => {
    onUpdateText(id, editingValue);
    setEditingId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === "Enter") {
      handleSaveEdit(id);
    } else if (e.key === "Escape") {
      setEditingId(null);
    }
  };

  return (
    <div id="subtitle-list" className="bg-slate-950/40 border border-slate-800 rounded-2xl overflow-hidden">
      {/* Search & Filter Header */}
      <div className="p-4 md:p-5 border-b border-slate-800/80 flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-900/40">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در زیرنویس اصلی یا ترجمه..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-4 pr-10 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 font-sans transition-all duration-200"
          />
        </div>

        <div className="flex gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <button
            onClick={() => setFilterType("all")}
            className={`px-3 py-1.5 text-xs font-semibold font-sans rounded-lg border whitespace-nowrap cursor-pointer transition-all duration-200 ${
              filterType === "all"
                ? "bg-slate-800 text-white border-slate-700"
                : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-300"
            }`}
          >
            همه ({items.length})
          </button>
          <button
            onClick={() => setFilterType("translated")}
            className={`px-3 py-1.5 text-xs font-semibold font-sans rounded-lg border whitespace-nowrap cursor-pointer transition-all duration-200 ${
              filterType === "translated"
                ? "bg-indigo-600/10 text-indigo-300 border-indigo-500/30"
                : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-300"
            }`}
          >
            ترجمه شده ({items.filter(i => i.translatedText).length})
          </button>
          <button
            onClick={() => setFilterType("untranslated")}
            className={`px-3 py-1.5 text-xs font-semibold font-sans rounded-lg border whitespace-nowrap cursor-pointer transition-all duration-200 ${
              filterType === "untranslated"
                ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
                : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-300"
            }`}
          >
            باقی‌مانده ({items.filter(i => !i.translatedText).length})
          </button>
        </div>
      </div>

      {/* Subtitles Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-900/60 border-b border-slate-800/80 text-slate-400 text-[11px] font-sans font-bold uppercase tracking-wider">
              <th className="py-3 px-4 w-12 text-center">#</th>
              <th className="py-3 px-4 w-40">زمان‌بندی {offsetMs !== 0 && "(هماهنگ)"}</th>
              <th className="py-3 px-4 w-1/2">متن اصلی زیرنویس</th>
              <th className="py-3 px-4 w-1/2">ترجمه به زبان فارسی</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {paginatedItems.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-12 text-center text-xs text-slate-500 font-sans">
                  موردی یافت نشد.
                </td>
              </tr>
            ) : (
              paginatedItems.map((item) => {
                const finalStart = formatMsToSRT(item.startMs + offsetMs);
                const finalEnd = formatMsToSRT(item.endMs + offsetMs);

                return (
                  <tr key={item.id} className="hover:bg-slate-900/30 group transition-all duration-150">
                    <td className="py-3 px-4 text-center text-[11px] text-slate-500 font-mono">
                      {item.index}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-400 font-mono">
                      <div className="flex flex-col gap-0.5">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-500" />
                          {finalStart}
                        </span>
                        <span className="text-slate-600 mr-4">↓</span>
                        <span className="mr-4 text-slate-500">{finalEnd}</span>
                        {offsetMs !== 0 && (
                          <span className="text-[10px] text-indigo-400 font-sans mt-1">
                            {offsetMs > 0 ? "+" : ""}
                            {offsetMs / 1000} ثانیه هماهنگی
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-300 font-sans ltr text-left leading-relaxed">
                      {item.text}
                    </td>
                    <td className="py-3 px-4 text-xs font-sans leading-relaxed">
                      {editingId === item.id ? (
                        <div className="flex gap-2 w-full">
                          <input
                            type="text"
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => handleKeyDown(e, item.id)}
                            className="flex-1 bg-slate-950 border border-indigo-500 rounded-lg px-3 py-1 text-xs text-white font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            autoFocus
                          />
                          <button
                            onClick={() => handleSaveEdit(item.id)}
                            className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => handleStartEdit(item)}
                          className="flex justify-between items-center gap-4 group/edit cursor-pointer p-1.5 rounded-lg hover:bg-slate-900/60 transition-colors"
                        >
                          {item.translatedText && item.translatedText.trim() !== "" ? (
                            <span className="text-slate-200 font-sans font-medium">{item.translatedText}</span>
                          ) : (
                            <span className="text-slate-600 font-sans italic text-[11px]">
                              در انتظار ترجمه...
                            </span>
                          )}
                          <Edit2 className="w-3.5 h-3.5 text-indigo-400 opacity-0 group-hover/edit:opacity-100 group-hover:opacity-100 transition-opacity shrink-0" />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-slate-800 flex flex-col sm:flex-row gap-4 items-center justify-between bg-slate-900/40">
          <span className="text-xs text-slate-500 font-sans">
            نمایش {((currentPage - 1) * itemsPerPage + 1).toLocaleString("fa-IR")} تا{" "}
            {Math.min(currentPage * itemsPerPage, filteredItems.length).toLocaleString("fa-IR")} از{" "}
            {filteredItems.length.toLocaleString("fa-IR")} خط زیرنویس
          </span>

          <div className="flex gap-1.5">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="px-2.5 py-1.5 text-xs font-sans rounded-lg border border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-300 disabled:opacity-20 cursor-pointer"
            >
              ابتدا
            </button>
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-2.5 py-1.5 text-xs font-sans rounded-lg border border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-300 disabled:opacity-20 cursor-pointer"
            >
              قبلی
            </button>
            
            <div className="flex items-center px-3.5 text-xs font-sans text-slate-400 bg-slate-900 border border-slate-800/80 rounded-lg">
              صفحه {currentPage.toLocaleString("fa-IR")} از {totalPages.toLocaleString("fa-IR")}
            </div>

            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1.5 text-xs font-sans rounded-lg border border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-300 disabled:opacity-20 cursor-pointer"
            >
              بعدی
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1.5 text-xs font-sans rounded-lg border border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-300 disabled:opacity-20 cursor-pointer"
            >
              انتها
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
