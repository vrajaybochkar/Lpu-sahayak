import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

function hasNonLatin(text: string): boolean {
  return /[^\u0000-\u024F\s.,!?0-9'"()\-:/]/.test(text);
}

function detectSourceLangForMyMemory(text: string, hintCode?: string): string {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  const cleanHint = (hintCode || '').split('-')[0].toLowerCase();
  if (cleanHint === 'hi' || cleanHint === 'pa' || cleanHint === 'bn' || cleanHint === 'te' || cleanHint === 'en') {
    return cleanHint;
  }
  return 'hi';
}

async function fetchMyMemoryPair(text: string, from: string, to: string): Promise<string> {
  if (from === to) return text.trim();
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${from}|${to}`)}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`MyMemory HTTP ${resp.status}`);
  }
  const data = (await resp.json()) as {
    responseStatus?: number;
    responseData?: { translatedText?: string };
    matches?: Array<{ translation?: string }>;
  };
  const translated =
    data.responseData?.translatedText?.trim() ||
    data.matches?.[0]?.translation?.trim() ||
    '';
  if (!translated) {
    throw new Error('Empty translation returned from MyMemory');
  }
  return translated;
}

async function translateWithMyMemoryServer(
  text: string,
  sourceLangCode?: string
): Promise<{ hindi: string; english: string }> {
  const src = detectSourceLangForMyMemory(text, sourceLangCode);

  if (src === 'hi') {
    const english = await fetchMyMemoryPair(text, 'hi', 'en');
    return { hindi: text.trim(), english };
  }
  if (src === 'en') {
    const hindi = await fetchMyMemoryPair(text, 'en', 'hi');
    return { hindi, english: text.trim() };
  }

  const [hindi, english] = await Promise.all([
    fetchMyMemoryPair(text, src, 'hi'),
    fetchMyMemoryPair(text, src, 'en'),
  ]);
  return { hindi, english };
}

async function translateWithGeminiServer(
  text: string,
  sourceLangName?: string,
  sourceLangCode?: string
): Promise<{ hindi: string; english: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY missing');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      'Translate the following campus hostel worker issue into BOTH natural Hindi (Devanagari script) and clear, natural English.',
      `Source language: ${sourceLangName || sourceLangCode || 'auto-detect'}`,
      `Worker input: "${text}"`,
      'Return strictly JSON with keys "hindi" and "english". "english" MUST be in English script only (never copy Hindi words into "english"). "hindi" MUST be in Hindi Devanagari script.',
    ].join('\n'),
    config: {
      systemInstruction:
        'You are a bilingual translator for LPU hostel support staff and wardens. Return strict JSON: {"hindi": "<clean Hindi Devanagari text>", "english": "<natural English translation>"}. Never copy Hindi Devanagari text into the "english" field.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          hindi: {
            type: Type.STRING,
            description: 'Clean Hindi translation in Devanagari script.',
          },
          english: {
            type: Type.STRING,
            description: 'Natural English translation (English script only).',
          },
        },
        required: ['hindi', 'english'],
      },
    },
  });

  const rawJson = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawJson) as {
    hindi?: string;
    english?: string;
    hindiText?: string;
    englishText?: string;
  };

  const hindi = (parsed.hindi || parsed.hindiText || '').trim();
  const english = (parsed.english || parsed.englishText || '').trim();

  if (!hindi || !english || hasDevanagari(english) || hasNonLatin(english)) {
    throw new Error('Gemini returned incomplete or untranslated output');
  }

  return { hindi, english };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/translate-issue', async (req: Request, res: Response) => {
    const { text, sourceLangName, sourceLangCode } = req.body as {
      text?: string;
      sourceLangName?: string;
      sourceLangCode?: string;
    };

    const trimmed = typeof text === 'string' ? text.trim() : '';
    if (!trimmed) {
      res.status(400).json({ error: 'Issue text is required for translation.' });
      return;
    }

    try {
      const geminiResult = await translateWithGeminiServer(
        trimmed,
        sourceLangName,
        sourceLangCode
      );
      res.json({
        hindi: geminiResult.hindi,
        english: geminiResult.english,
        hindiText: geminiResult.hindi,
        englishText: geminiResult.english,
        provider: 'gemini',
      });
      return;
    } catch {
      // Fall back cleanly to MyMemory Translation API when GEMINI_API_KEY is absent, rate-limited, or errors
      try {
        const fallback = await translateWithMyMemoryServer(trimmed, sourceLangCode);
        res.json({
          hindi: fallback.hindi,
          english: fallback.english,
          hindiText: fallback.hindi,
          englishText: fallback.english,
          provider: 'mymemory',
        });
        return;
      } catch (fallbackErr: unknown) {
        const message =
          fallbackErr instanceof Error
            ? fallbackErr.message
            : 'Translation service is temporarily unavailable.';
        res.status(502).json({ error: message });
      }
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LPU Sahayak server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
