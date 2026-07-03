export interface SubtitleItem {
  id: string;
  index: number;
  startTime: string; // formatted string "HH:MM:SS,mmm" or "HH:MM:SS.mmm"
  endTime: string;   // formatted string "HH:MM:SS,mmm" or "HH:MM:SS.mmm"
  startMs: number;   // absolute start time in milliseconds (for shifting/syncing)
  endMs: number;     // absolute end time in milliseconds (for shifting/syncing)
  text: string;      // original subtitle content
  translatedText?: string; // translated subtitle content in Persian
}

export type TranslationTone = "conversational" | "formal";

export interface TranslationState {
  total: number;
  processed: number;
  status: "idle" | "translating" | "paused" | "completed" | "error";
  error?: string;
}
