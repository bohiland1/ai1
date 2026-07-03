import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Gemini API client safely
let ai: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
} catch (error) {
  console.error("Failed to initialize Gemini API:", error);
}

app.use(express.json({ limit: "50mb" }));

// Endpoint for batch subtitle translation
app.post("/api/translate", async (req, res) => {
  try {
    const { items, tone = "conversational" } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
       res.status(400).json({ error: "Invalid items list" });
       return;
    }

    if (!process.env.GEMINI_API_KEY || !ai) {
       res.status(500).json({ 
        error: "کلید API برای مدل هوش مصنوعی در سرور یافت نشد. لطفاً آن را در بخش Secrets تنظیم کنید." 
      });
       return;
    }

    // Prepare system instructions for translating subtitles to Persian
    const toneInstruction = tone === "formal" 
      ? "Use a formal and literary Persian translation (کتابی و رسمی)." 
      : "Use a friendly, conversational, and standard spoken Persian translation (عامینه و صمیمانه، متناسب با لحن فیلم/سریال).";

    const systemInstruction = `You are a professional subtitle translator translating movie/show subtitles to Persian (Farsi).
Strictly translate the input list of subtitles, preserving the meaning, emotional tone, and context.
${toneInstruction}
Translate idioms and jokes to their natural Persian equivalents if possible, rather than literal translation.
Never summarize. Keep a 1-to-1 mapping for each "id" in the output JSON.
Return the output EXACTLY matching the requested JSON schema. Do not change the IDs.`;

    const prompt = `Translate the following subtitle items to Persian:\n${JSON.stringify(items)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.3, // Lower temperature for more accurate and consistent translations
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            translations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  translatedText: { type: Type.STRING }
                },
                required: ["id", "translatedText"]
              }
            }
          },
          required: ["translations"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response received from Gemini");
    }

    const result = JSON.parse(text);
    res.json(result);
  } catch (error: any) {
    console.error("Translation API error:", error);
    res.status(500).json({ 
      error: "خطا در ترجمه با هوش مصنوعی: " + (error.message || "خطای ناشناخته") 
    });
  }
});

// Setup Vite Dev server or Serve Static build
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

setupVite().catch((err) => {
  console.error("Vite startup error:", err);
});
