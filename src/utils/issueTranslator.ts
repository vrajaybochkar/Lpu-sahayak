// Bilingual Hindi + English live issue captioning & translation helper for LPU support staff

interface PhraseEntry {
  patterns: RegExp[];
  hindi: string;
  english: string;
}

const DOMAIN_PHRASES: PhraseEntry[] = [
  {
    patterns: [
      /पाइप.*टूटा|pipe.*(broken|leak)|पाइप.*लीक|পাইপ.*ভাঙা|ਪਾਈਪ.*ਟੁੱਟ|పైపు.*పగిలి/i,
    ],
    hindi: 'हॉस्टल में पानी का पाइप टूटा / लीक हो रहा है।',
    english: 'Water pipe is broken or leaking in the hostel.',
  },
  {
    patterns: [
      /वाटर\s*कूलर|water\s*cooler|पानी.*खराब|पानी\s*नहीं|पानी\s*बंद|no\s*water|ਪਾਣੀ\s*ਨਹੀਂ|জল\s*নেই|నీరు\s*లేదు/i,
    ],
    hindi: 'पीने का पानी / वाटर कूलर काम नहीं कर रहा है।',
    english: 'Drinking water / water cooler is not working.',
  },
  {
    patterns: [
      /सफाई|झाड़ू|फिनाइल|mop|broom|phenyl|cleaning|dustbin|कचरा|ਸਫ਼ਾਈ|ਝਾੜੂ|পরিষ্কার|శుభ్రత/i,
    ],
    hindi: 'सफाई सामग्री (झाड़ू, पोछा, फिनाइल) की तुरंत आवश्यकता है।',
    english: 'Cleaning supplies (broom, mop, phenyl) are urgently needed.',
  },
  {
    patterns: [
      /बाथरूम|टॉयलेट|washroom|toilet|bathroom|blocked|जाम|चोक/i,
    ],
    hindi: 'हॉस्टल वॉशरूम / ड्रेनेज जाम है, तुरंत सफाई व मरम्मत चाहिए।',
    english: 'Hostel washroom / drain is blocked and needs urgent attention.',
  },
  {
    patterns: [
      /लाइट|बल्ब|बिजली|पंखा|light|bulb|fan|electricity|power|switch|बिजली\s*नहीं|ਬਿਜਲੀ|আলো|కరెంటు/i,
    ],
    hindi: 'कॉरिडोर / कमरे की लाइट, पंखा या बिजली स्विच खराब है।',
    english: 'Corridor / room light, fan, or electrical switch is faulty.',
  },
  {
    patterns: [
      /मेस|खाना|रोटी|दाल|चावल|गैस|सिलेंडर|mess|kitchen|food|gas|stove|खाना\s*खत्म|ਰਸੋਈ|মেস|మెస్/i,
    ],
    hindi: 'मेस किचन में गैस / राशन या उपकरण की सहायता चाहिए।',
    english: 'Mess kitchen needs gas, ration, or equipment support.',
  },
  {
    patterns: [
      /गेट|सुरक्षा|ताला|चाबी|gate|security|lock|cctv|visitor/i,
    ],
    hindi: 'सुरक्षा गेट / सीसीटीवी या लॉक से संबंधित समस्या है।',
    english: 'Security gate, CCTV, or lock issue reported at post.',
  },
  {
    patterns: [
      /छुट्टी|बीमार|तबीयत|leave|sick|relief|रिलीफ|मदद|help/i,
    ],
    hindi: 'तबीयत खराब / तुरंत शिफ्ट रिलीफ की आवश्यकता है।',
    english: 'Worker requested urgent relief or medical leave support.',
  },
];

const WORD_HINDI_TO_EN: Array<[RegExp, string]> = [
  [/नमस्ते/g, 'namaste'],
  [/हॉस्टल/g, 'hostel'],
  [/कमरा|रूम/g, 'room'],
  [/ब्लॉक/g, 'block'],
  [/मंजिल|फ्लोर/g, 'floor'],
  [/पानी/g, 'water'],
  [/बिजली/g, 'electricity'],
  [/लाइट/g, 'light'],
  [/पंखा/g, 'fan'],
  [/मेस/g, 'mess'],
  [/खाना/g, 'food'],
  [/किचन/g, 'kitchen'],
  [/सफाई/g, 'cleaning'],
  [/बाथरूम|टॉयलेट|वॉशरूम/g, 'washroom'],
  [/पाइप/g, 'pipe'],
  [/टूटा|खराब|बंद/g, 'broken / not working'],
  [/नहीं है|खत्म/g, 'unavailable / finished'],
  [/चाहिए|ज़रूरत|आवश्यकता/g, 'needed'],
  [/तुरंत|जल्दी/g, 'urgently'],
  [/मदद|सहायता/g, 'help'],
  [/गैस/g, 'gas'],
  [/झाड़ू/g, 'broom'],
  [/फिनाइल/g, 'phenyl'],
  [/डस्टबिन|कचरा/g, 'dustbin / waste'],
  [/ताला|गेट/g, 'gate / lock'],
];

const WORD_EN_TO_HI: Array<[RegExp, string]> = [
  [/\bhostel\b/gi, 'हॉस्टल'],
  [/\broom\b/gi, 'कमरा'],
  [/\bblock\b/gi, 'ब्लॉक'],
  [/\bfloor\b/gi, 'मंजिल'],
  [/\bwater\b/gi, 'पानी'],
  [/\belectricity\b|\bpower\b/gi, 'बिजली'],
  [/\blight\b|\bbulb\b/gi, 'लाइट'],
  [/\bfan\b/gi, 'पंखा'],
  [/\bmess\b/gi, 'मेस'],
  [/\bfood\b/gi, 'खाना'],
  [/\bkitchen\b/gi, 'रसोई'],
  [/\bcleaning\b|\bclean\b/gi, 'सफाई'],
  [/\bwashroom\b|\btoilet\b|\bbathroom\b/gi, 'वॉशरूम'],
  [/\bpipe\b/gi, 'पाइप'],
  [/\bbroken\b|\bfaulty\b|\bleaking\b/gi, 'खराब / टूटा हुआ'],
  [/\bnot working\b/gi, 'काम नहीं कर रहा'],
  [/\bneeded\b|\bneed\b|\brequire\b/gi, 'आवश्यकता है'],
  [/\burgent\b|\burgently\b|\bimmediately\b/gi, 'तुरंत'],
  [/\bgas\b/gi, 'गैस'],
  [/\bbroom\b/gi, 'झाड़ू'],
  [/\bmop\b/gi, 'पोछा'],
  [/\bphenyl\b/gi, 'फिनाइल'],
  [/\bgate\b/gi, 'गेट'],
];

function containsDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

function containsNonLatinScript(text: string): boolean {
  return /[^\u0000-\u024F\s.,!?0-9-]/.test(text);
}

export function translateIssueToHindiAndEnglish(
  rawText: string,
  sourceLangCode: string
): { hindiText: string; englishText: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      hindiText: 'अपनी समस्या बोलकर बताएं...',
      englishText: 'Speak your issue aloud...',
    };
  }

  for (const entry of DOMAIN_PHRASES) {
    if (entry.patterns.some((p) => p.test(trimmed))) {
      const hindiText = containsDevanagari(trimmed)
        ? trimmed
        : `${entry.hindi} (${trimmed})`;
      const englishText =
        sourceLangCode === 'en' && !containsNonLatinScript(trimmed)
          ? trimmed
          : `${entry.english} [${trimmed}]`;
      return { hindiText, englishText };
    }
  }

  if (containsDevanagari(trimmed)) {
    let translatedEn = trimmed;
    for (const [regex, eng] of WORD_HINDI_TO_EN) {
      translatedEn = translatedEn.replace(regex, ` ${eng} `);
    }
    const cleanEn = translatedEn.replace(/\s+/g, ' ').trim();
    const stillHasDevanagari = containsDevanagari(cleanEn);
    return {
      hindiText: trimmed,
      englishText: stillHasDevanagari
        ? 'Translating Hindi speech to English...'
        : cleanEn,
    };
  }

  if (containsNonLatinScript(trimmed)) {
    return {
      hindiText: 'हिंदी अनुवाद तैयार हो रहा है...',
      englishText: 'Translating speech to English...',
    };
  }

  // English / Latin input -> translate recognizable terms to Hindi alongside original English
  let hiApprox = trimmed;
  for (const [regex, hiWord] of WORD_EN_TO_HI) {
    hiApprox = hiApprox.replace(regex, hiWord);
  }
  const hindiText =
    hiApprox === trimmed
      ? 'हिंदी अनुवाद तैयार हो रहा है...'
      : hiApprox;

  return {
    hindiText,
    englishText: trimmed,
  };
}

function detectSourceLangCode(text: string, hintCode: string): string {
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

async function fetchMyMemoryTranslation(text: string, from: string, to: string): Promise<string> {
  if (from === to) return text.trim();
  const res = await fetch(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${from}|${to}`)}`
  );
  if (!res.ok) {
    throw new Error(`MyMemory HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    responseData?: { translatedText?: string };
    matches?: Array<{ translation?: string }>;
  };
  const translated =
    data.responseData?.translatedText?.trim() ||
    data.matches?.[0]?.translation?.trim() ||
    '';
  if (!translated) {
    throw new Error('Empty MyMemory translation');
  }
  return translated;
}

async function translateWithMyMemoryClient(
  text: string,
  sourceLangCode: string
): Promise<{ hindiText: string; englishText: string }> {
  const src = detectSourceLangCode(text, sourceLangCode);
  if (src === 'hi') {
    const englishText = await fetchMyMemoryTranslation(text, 'hi', 'en');
    return { hindiText: text.trim(), englishText };
  }
  if (src === 'en') {
    const hindiText = await fetchMyMemoryTranslation(text, 'en', 'hi');
    return { hindiText, englishText: text.trim() };
  }
  const [hindiText, englishText] = await Promise.all([
    fetchMyMemoryTranslation(text, src, 'hi'),
    fetchMyMemoryTranslation(text, src, 'en'),
  ]);
  return { hindiText, englishText };
}

async function translateViaClientViteGeminiKey(
  text: string,
  sourceLangName: string,
  sourceLangCode: string
): Promise<{ hindiText: string; englishText: string } | null> {
  const viteKey = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env
    ?.VITE_GEMINI_API_KEY?.trim();
  if (!viteKey) return null;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(viteKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Translate this worker issue into strict JSON {"hindi": "<clean Hindi Devanagari text>", "english": "<natural English translation>"}. Source language: ${sourceLangName || sourceLangCode}. Input: "${text}"`,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    }
  );

  if (!response.ok) return null;
  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  if (!rawText) return null;

  const parsed = JSON.parse(rawText) as { hindi?: string; english?: string };
  const hindiText = parsed.hindi?.trim() || '';
  const englishText = parsed.english?.trim() || '';
  if (!hindiText || !englishText || containsDevanagari(englishText)) {
    return null;
  }
  return { hindiText, englishText };
}

export async function translateIssueWithGemini(params: {
  text: string;
  sourceLangName: string;
  sourceLangCode: string;
}): Promise<{ hindiText: string; englishText: string }> {
  const trimmed = params.text.trim();
  if (!trimmed) {
    throw new Error('Issue text is empty.');
  }

  // 1. Try server-side Gemini + server MyMemory fallback route
  try {
    const response = await fetch('/api/translate-issue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: trimmed,
        sourceLangName: params.sourceLangName,
        sourceLangCode: params.sourceLangCode,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      hindi?: string;
      english?: string;
      hindiText?: string;
      englishText?: string;
    };

    const hi = (payload.hindi || payload.hindiText || '').trim();
    const en = (payload.english || payload.englishText || '').trim();
    if (response.ok && hi && en && !containsDevanagari(en)) {
      return { hindiText: hi, englishText: en };
    }
  } catch {
    // Static Vite/Vercel environment without Express backend -> fall through to client fallbacks
  }

  // 2. Try VITE_GEMINI_API_KEY if configured in static deployment
  try {
    const clientGemini = await translateViaClientViteGeminiKey(
      trimmed,
      params.sourceLangName,
      params.sourceLangCode
    );
    if (clientGemini) {
      return clientGemini;
    }
  } catch {
    // Fall through cleanly to MyMemory
  }

  // 3. Automatic free MyMemory fallback (never echoes raw Hindi into EN:)
  return translateWithMyMemoryClient(trimmed, params.sourceLangCode);
}
