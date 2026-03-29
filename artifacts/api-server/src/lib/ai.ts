import { z } from "zod";
import { env } from "./env.js";
import { logger } from "./logger.js";

const AiAnalysisSchema = z.object({
  summary: z.string(),
  categories: z.array(
    z.object({
      name: z.string(),
      amount: z.number(),
    })
  ),
  total_spent: z.number(),
  insights: z.array(z.string()),
  confidence: z.number(),
});

export type AiAnalysis = z.infer<typeof AiAnalysisSchema>;

const SYSTEM_PROMPT = `You are a financial document analysis AI. Analyze the given text and respond with ONLY a valid JSON object — no extra text, no markdown, no code fences.

The JSON must exactly match this schema:
{
  "summary": "string - brief summary of the document",
  "categories": [{"name": "string", "amount": number}],
  "total_spent": number,
  "insights": ["string"],
  "confidence": number between 0 and 1
}

Do not include any text before or after the JSON object.`;

function buildFinancialPrompt(content: string): string {
  return `Analyze this financial document/message and return the structured JSON:\n\n${content}`;
}

async function callGroq(
  messages: Array<{ role: string; content: string }>,
  attempt = 1
): Promise<string> {
  if (!env.GROQ_API_KEY) {
    throw new Error("Missing environment variable: GROQ_API_KEY");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.GROQ_MODEL,
        messages,
        temperature: 0.1,
        max_tokens: 1024,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
    };

    return data.choices[0]?.message?.content ?? "";
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzeFinancialContent(content: string): Promise<AiAnalysis | null> {
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildFinancialPrompt(content) },
  ];

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const raw = await callGroq(messages, attempt);

      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : raw;

      const parsed = JSON.parse(jsonStr);
      const validated = AiAnalysisSchema.safeParse(parsed);

      if (validated.success) {
        return validated.data;
      }

      logger.warn({ attempt, error: validated.error.message }, "AI response validation failed, retrying");
      lastError = new Error(validated.error.message);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      logger.warn({ attempt, error: lastError.message }, "AI request failed, retrying");

      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
  }

  logger.error({ error: lastError?.message }, "AI analysis failed after 3 attempts");
  return null;
}

export async function extractTextFromBuffer(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  if (!env.GROQ_API_KEY) {
    throw new Error("Missing environment variable: GROQ_API_KEY");
  }

  if (mimeType === "application/pdf") {
    return extractTextFromPdf(buffer);
  }

  const base64 = buffer.toString("base64");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.2-11b-vision-preview",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64}`,
                },
              },
              {
                type: "text",
                text: "Extract all text from this image. Return only the raw text content, no commentary.",
              },
            ],
          },
        ],
        temperature: 0,
        max_tokens: 2048,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Groq Vision API error: ${response.status}`);
    }

    const data = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
    };

    return data.choices[0]?.message?.content ?? "";
  } finally {
    clearTimeout(timeout);
  }
}

async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  const text = buffer.toString("utf-8");
  const readable = text
    .replace(/[^\x20-\x7E\n\r\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (readable.length > 50) {
    return readable;
  }

  return "PDF content could not be extracted as text. Please use an image format for better OCR results.";
}

export function cleanExtractedText(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7E\n]/g, "")
    .trim()
    .slice(0, 8000);
}
