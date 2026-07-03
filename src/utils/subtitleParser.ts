import { SubtitleItem } from "../types";

// Helper: Convert time string "HH:MM:SS,mmm" or "HH:MM:SS.mmm" or "MM:SS.mmm" to milliseconds
export function parseTimeToMs(timeStr: string): number {
  const cleaned = timeStr.trim().replace(",", "."); // Normalize commas to dots
  const parts = cleaned.split(":");
  let hrs = 0;
  let mins = 0;
  let secs = 0;

  if (parts.length === 3) {
    hrs = parseInt(parts[0], 10);
    mins = parseInt(parts[1], 10);
    secs = parseFloat(parts[2]);
  } else if (parts.length === 2) {
    mins = parseInt(parts[0], 10);
    secs = parseFloat(parts[1]);
  } else {
    secs = parseFloat(cleaned);
  }

  if (isNaN(hrs)) hrs = 0;
  if (isNaN(mins)) mins = 0;
  if (isNaN(secs)) secs = 0;

  return Math.round((hrs * 3600 + mins * 60 + secs) * 1000);
}

// Helper: Convert milliseconds to SRT format (HH:MM:SS,mmm)
export function formatMsToSRT(ms: number): string {
  if (ms < 0) ms = 0;
  const totalSecs = Math.floor(ms / 1000);
  const msecs = ms % 1000;
  const secs = totalSecs % 60;
  const totalMins = Math.floor(totalSecs / 60);
  const mins = totalMins % 60;
  const hrs = Math.floor(totalMins / 60);

  const pad = (num: number, size: number) => {
    let s = num.toString();
    while (s.length < size) s = "0" + s;
    return s;
  };

  return `${pad(hrs, 2)}:${pad(mins, 2)}:${pad(secs, 2)},${pad(msecs, 3)}`;
}

// Helper: Convert milliseconds to VTT format (HH:MM:SS.mmm)
export function formatMsToVTT(ms: number): string {
  if (ms < 0) ms = 0;
  const totalSecs = Math.floor(ms / 1000);
  const msecs = ms % 1000;
  const secs = totalSecs % 60;
  const totalMins = Math.floor(totalSecs / 60);
  const mins = totalMins % 60;
  const hrs = Math.floor(totalMins / 60);

  const pad = (num: number, size: number) => {
    let s = num.toString();
    while (s.length < size) s = "0" + s;
    return s;
  };

  return `${pad(hrs, 2)}:${pad(mins, 2)}:${pad(secs, 2)}.${pad(msecs, 3)}`;
}

// Main parser: Detect and parse subtitle text (SRT or VTT)
export function parseSubtitleFile(content: string, filename: string): SubtitleItem[] {
  // Normalize line endings
  const normalized = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const isVTT = filename.endsWith(".vtt") || normalized.trim().startsWith("WEBVTT");

  const items: SubtitleItem[] = [];
  
  // Split content by empty lines to find subtitle blocks
  const blocks = normalized.split(/\n\s*\n/);
  let indexCounter = 1;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i].trim();
    if (!block || block === "WEBVTT") continue;

    const lines = block.split("\n");
    let timingIndex = -1;
    let timingLine = "";

    // Find the timing line that contains "-->"
    for (let j = 0; j < lines.length; j++) {
      if (lines[j].includes("-->")) {
        timingIndex = j;
        timingLine = lines[j];
        break;
      }
    }

    if (timingIndex === -1) continue; // Not a valid subtitle block

    // Parse timing line e.g., "00:01:20,000 --> 00:01:23,000" or with styles "00:01:20.000 --> 00:01:23.000 align:middle"
    const timingParts = timingLine.split("-->");
    const startStr = timingParts[0].trim().split(" ")[0];
    const endStr = timingParts[1].trim().split(" ")[0];

    const startMs = parseTimeToMs(startStr);
    const endMs = parseTimeToMs(endStr);

    // Subtitle text consists of lines after the timing line
    const textLines = lines.slice(timingIndex + 1);
    
    // For VTT, remove any basic styling/metadata tags like <b>, <i>, <c.color>
    const text = textLines
      .join("\n")
      .replace(/<[^>]+>/g, "") // remove HTML-like tags
      .trim();

    if (!text) continue; // Skip empty blocks

    items.push({
      id: `sub_${indexCounter}`,
      index: indexCounter,
      startTime: formatMsToSRT(startMs),
      endTime: formatMsToSRT(endMs),
      startMs,
      endMs,
      text,
      translatedText: "",
    });

    indexCounter++;
  }

  return items;
}

// Generate subtitle output in SRT format
export function generateSRT(items: SubtitleItem[], offsetMs: number = 0): string {
  let output = "";
  for (const item of items) {
    const finalStart = formatMsToSRT(item.startMs + offsetMs);
    const finalEnd = formatMsToSRT(item.endMs + offsetMs);
    // Use translatedText if available, otherwise fallback to original text
    const subtitleText = item.translatedText && item.translatedText.trim() !== "" 
      ? item.translatedText 
      : item.text;

    output += `${item.index}\n`;
    output += `${finalStart} --> ${finalEnd}\n`;
    output += `${subtitleText}\n\n`;
  }
  return output.trim() + "\n";
}

// Apply timing offset directly to item strings
export function getShiftedTimeStrings(startMs: number, endMs: number, offsetMs: number) {
  return {
    startTime: formatMsToSRT(startMs + offsetMs),
    endTime: formatMsToSRT(endMs + offsetMs),
  };
}
