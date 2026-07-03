interface Env {
  GEMINI_API_KEY: string;
}

export const onRequestPost = async (context: { request: Request; env: Env }): Promise<Response> => {
  try {
    const apiKey = context.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: "کلید API مربوط به Gemini در تنظیمات (Environment Variables) کلودفلر یافت نشد. لطفاً متغیر GEMINI_API_KEY را تنظیم کنید.",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json;charset=UTF-8" },
        }
      );
    }

    // Parse incoming request body
    const body: any = await context.request.json().catch(() => ({}));
    const { items, tone = "conversational" } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return new Response(
        JSON.stringify({ error: "لیست خطوط زیرنویس نامعتبر است." }),
        {
          status: 400,
          headers: { "Content-Type": "application/json;charset=UTF-8" },
        }
      );
    }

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

    // Build standard payload for Google Gemini API
    const geminiPayload = {
      contents: [
        {
          parts: [
            { text: prompt }
          ]
        }
      ],
      systemInstruction: {
        parts: [
          { text: systemInstruction }
        ]
      },
      generationConfig: {
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            translations: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  translatedText: { type: "STRING" }
                },
                required: ["id", "translatedText"]
              }
            }
          },
          required: ["translations"]
        }
      }
    };

    // Use Gemini 2.5 Flash for faster and extremely accurate Persian translation in Cloudflare
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(geminiPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(
        JSON.stringify({
          error: `خطا در فراخوانی هوش مصنوعی جمینی: ${response.status} - ${errorText}`,
        }),
        {
          status: 502,
          headers: { "Content-Type": "application/json;charset=UTF-8" },
        }
      );
    }

    const responseData: any = await response.json();
    const candidateText = responseData.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!candidateText) {
      return new Response(
        JSON.stringify({ error: "پاسخ معتبری از هوش مصنوعی دریافت نشد." }),
        {
          status: 502,
          headers: { "Content-Type": "application/json;charset=UTF-8" },
        }
      );
    }

    // Cloudflare Workers returns candidate text which is already the JSON we requested
    const result = JSON.parse(candidateText.trim());

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json;charset=UTF-8" },
    });

  } catch (error: any) {
    return new Response(
      JSON.stringify({
        error: `خطای سرور ابری کلودفلر: ${error.message || "خطای ناشناخته"}`,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json;charset=UTF-8" },
      }
    );
  }
};
