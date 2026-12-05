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
        ? `Worker Issue Reported (Hindi): ${trimmed}`
        : `Worker Issue: ${cleanEn}`,
    };
  }

  if (containsNonLatinScript(trimmed)) {
    return {
      hindiText: `कर्मचारी समस्या (${sourceLangCode.toUpperCase()}): ${trimmed}`,
      englishText: `Worker Issue (${sourceLangCode.toUpperCase()}): ${trimmed}`,
    };
  }

  // English / Latin input -> translate recognizable terms to Hindi alongside original English
  let hiApprox = trimmed;
  for (const [regex, hiWord] of WORD_EN_TO_HI) {
    hiApprox = hiApprox.replace(regex, hiWord);
  }
  const hindiText =
    hiApprox === trimmed
      ? `कर्मचारी सूचना: ${trimmed}`
      : `कर्मचारी समस्या: ${hiApprox}`;

  return {
    hindiText,
    englishText: trimmed,
  };
}
