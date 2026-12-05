import {
  IndianLanguage,
  ResolvedWorkerSchedule,
  StaffRole,
  WorkerGender,
} from '../types/sahayak';

export const STAFF_ROLES: StaffRole[] = [
  'Housekeeping Staff',
  'Chef',
  'Mess Staff',
  'Security Guard',
  'Maintenance',
  'Gardener / Grounds',
  'Other Worker',
];

export const LPU_HOSTELS: string[] = [
  'BH-1',
  'BH-2',
  'BH-3',
  'BH-4',
  'BH-5',
  'BH-6',
  'BH-7',
  'BH-8',
  'BH-9',
  'BH-10',
  'BH-11',
  'BH-12',
  'BH-13',
  'BH-14',
  'BH-15',
  'GH-1',
  'GH-2',
  'GH-3',
  'GH-4',
  'GH-5',
  'GH-6',
  'GH-7',
  'GH-8',
  'GH-9',
  'GH-10',
  'Apartments A',
  'Apartments B',
  'Apartments C',
  'Academic Blocks',
];

const LS_SEQUENCE_STORE = 'sahayak_worker_sequences';

interface SequenceStore {
  byName: Record<string, string>;
  nextSeq: number;
}

export function normalizeHostelName(hostel: string): string {
  const trimmed = hostel.trim();
  if (trimmed.toUpperCase() === 'BH-15+') return 'BH-15';
  if (trimmed.toUpperCase() === 'GH-10+') return 'GH-10';
  if (LPU_HOSTELS.includes(trimmed)) return trimmed;
  if (/^BH-/i.test(trimmed)) return 'BH-15';
  if (/^GH-/i.test(trimmed)) return 'GH-10';
  return 'BH-5';
}

export function getHostelCode4(hostel: string): string {
  const clean = normalizeHostelName(hostel).toUpperCase();

  const bhMatch = clean.match(/^BH-(\d+)$/);
  if (bhMatch) {
    return `BH${bhMatch[1].padStart(2, '0')}`;
  }
  const ghMatch = clean.match(/^GH-(\d+)$/);
  if (ghMatch) {
    return `GH${ghMatch[1].padStart(2, '0')}`;
  }
  if (clean === 'APARTMENTS A') return 'APTA';
  if (clean === 'APARTMENTS B') return 'APTB';
  if (clean === 'APARTMENTS C') return 'APTC';
  if (clean === 'ACADEMIC BLOCKS') return 'ACAD';

  return clean.replace(/[^A-Z0-9]/g, '').slice(0, 4).padEnd(4, '0');
}

export function getNameTwoLetters(fullName: string): string {
  const words = fullName
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-z]/g, '').toUpperCase())
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`;
  }
  if (words.length === 1) {
    if (words[0].length >= 2) return words[0].slice(0, 2);
    return `${words[0]}X`;
  }
  return 'WK';
}

export function peekWorkerSequence(fullName: string): string {
  const key = fullName.trim().toLowerCase().replace(/\s+/g, ' ');
  try {
    const raw = localStorage.getItem(LS_SEQUENCE_STORE);
    if (raw) {
      const store = JSON.parse(raw) as SequenceStore;
      if (key && store.byName?.[key]) {
        return store.byName[key];
      }
      const next = Math.max(1, Number(store.nextSeq) || 1);
      return String(next).padStart(2, '0');
    }
  } catch {
    // ignore
  }
  return '01';
}

export function generateWorkerEmployeeId(
  hostel: string,
  fullName: string,
  gender: WorkerGender = 'male'
): { employeeId: string; sequenceNumber: string } {
  const hostel4 = getHostelCode4(hostel);
  const genderChar = gender === 'female' ? 'W' : 'M';
  const name2 = getNameTwoLetters(fullName);
  const nameKey = fullName.trim().toLowerCase().replace(/\s+/g, ' ');

  let store: SequenceStore = { byName: {}, nextSeq: 1 };
  try {
    const raw = localStorage.getItem(LS_SEQUENCE_STORE);
    if (raw) {
      const parsed = JSON.parse(raw) as SequenceStore;
      store = {
        byName: parsed.byName || {},
        nextSeq: Math.max(1, Number(parsed.nextSeq) || 1),
      };
    }
  } catch {
    store = { byName: {}, nextSeq: 1 };
  }

  let sequenceNumber = store.byName[nameKey];
  if (!sequenceNumber) {
    sequenceNumber = String(store.nextSeq).padStart(2, '0');
    store.byName[nameKey] = sequenceNumber;
    store.nextSeq = store.nextSeq >= 99 ? 1 : store.nextSeq + 1;
    try {
      localStorage.setItem(LS_SEQUENCE_STORE, JSON.stringify(store));
    } catch {
      // ignore
    }
  }

  const rawId = `${hostel4}${genderChar}${name2}${sequenceNumber}`
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const employeeId = rawId.slice(0, 9).padEnd(9, '0');
  return { employeeId, sequenceNumber };
}

const ROLE_SHIFT_OPTIONS: Record<StaffRole, string[]> = {
  'Housekeeping Staff': [
    '06:00 AM - 02:00 PM IST',
    '07:00 AM - 03:00 PM IST',
    '02:00 PM - 10:00 PM IST',
  ],
  Chef: ['05:30 AM - 01:30 PM IST', '12:30 PM - 08:30 PM IST'],
  'Mess Staff': ['06:30 AM - 02:30 PM IST', '01:00 PM - 09:00 PM IST'],
  'Security Guard': [
    '06:00 AM - 02:00 PM IST',
    '02:00 PM - 10:00 PM IST',
    '10:00 PM - 06:00 AM IST',
  ],
  Maintenance: ['08:00 AM - 04:00 PM IST', '01:00 PM - 09:00 PM IST'],
  'Gardener / Grounds': ['06:00 AM - 02:00 PM IST', '07:00 AM - 03:00 PM IST'],
  'Other Worker': ['08:00 AM - 04:00 PM IST', '09:00 AM - 05:00 PM IST'],
};

const ROLE_SUBZONE_BY_HOSTEL: Record<StaffRole, (hostel: string) => string[]> = {
  'Housekeeping Staff': (h) => [
    `${h} · Wing A & Corridors`,
    `${h} · Wing B & Washrooms`,
    `${h} · Common Rooms & Stairs`,
  ],
  Chef: (h) => [`${h} · Mess 1 Kitchen`, `${h} · Mess 2 Kitchen`],
  'Mess Staff': (h) => [`${h} · Mess 1 Dining Hall`, `${h} · Mess 2 Serving Bay`],
  'Security Guard': (h) => [`${h} · Main Entry Gate`, `${h} · Perimeter & Desk`],
  Maintenance: (h) => [`${h} · Electrical & Pump Bay`, `${h} · Floor Utility Rooms`],
  'Gardener / Grounds': (h) => [
    `${h} · Central Lawn & Courtyard`,
    `${h} · Pathway Planters & Park`,
  ],
  'Other Worker': (h) => [`${h} · General Utility & Support`, `${h} · Warden Office Support`],
};

const ROLE_CHECKPOINT_POOLS: Record<StaffRole, string[]> = {
  'Housekeeping Staff': [
    'Floor & Corridor Deep Sanitization',
    'Washroom Hygiene & Supplies Restock',
    'Drinking Water Cooler Area Cleaning',
    'Staircase & Lift Lobby Mop',
    'Waste Bin Emptying & Segregation',
    'Common Room Dusting & Window Wipe',
  ],
  Chef: [
    'Breakfast / Meal Ingredient Prep & Quality Audit',
    'Cooking Line Hygiene & Food Temperature Check',
    'Chapati & Bulk Dal Preparation Station',
    'Kitchen Chimney & Burner Safety Check',
    'Fresh Produce Wash & Cold Store Audit',
  ],
  'Mess Staff': [
    'Mess Serving Counter Setup & Sanitization',
    'Dining Tables & Drinking Water Refill Check',
    'Plate & Utensil Sanitization Bay',
    'Food Waste Disposal & Floor Mop',
    'Dry Ration & Napkin Stock Replenishment',
  ],
  'Security Guard': [
    'Entry Register & Student ID Verification',
    'CCTV Monitor & Perimeter Patrol',
    'Visitor Pass & Parcel Screening',
    'Parking & Two-Wheeler Lane Check',
    'Emergency Exit & Gate Lock Audit',
  ],
  Maintenance: [
    'Main Distribution Board & MCB Check',
    'Corridor Lighting & Ceiling Fan Audit',
    'RO Water Cooler & Geyser Inspection',
    'Water Pump Pressure & Tank Level Audit',
    'Switchboard & Plumbing Leak Sign-Off',
  ],
  'Gardener / Grounds': [
    'Hostel Lawn Mowing & Hedge Trimming',
    'Garden Planter Watering & Soil Care',
    'Dry Leaves Sweeping & Compost Disposal',
    'Outdoor Courtyard & Walkway Cleanup',
    'Irrigation Sprinkler & Hose Pressure Check',
  ],
  'Other Worker': [
    'Hostel Notice Board & Parcel Desk Support',
    'Store Inventory & Linen Movement Check',
    'General Furniture & Common Area Setup',
    'Warden Office Dispatch & Errand Sign-Off',
    'Hostel Utility Room Inspection',
  ],
};

function pickRandomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function pickRandomSubset<T>(items: T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export function assignRandomDutyForRole(
  employeeId: string,
  role: StaffRole,
  hostel: string = 'BH-5'
): ResolvedWorkerSchedule {
  const cleanCode = employeeId.trim().toUpperCase();
  const cleanHostel = hostel.trim() || 'BH-5';
  const zones = ROLE_SUBZONE_BY_HOSTEL[role](cleanHostel);
  const assignedZone = pickRandomItem(zones);
  const shiftTime = pickRandomItem(ROLE_SHIFT_OPTIONS[role]);
  const selectedTasks = pickRandomSubset(ROLE_CHECKPOINT_POOLS[role], 3);
  const checkpoints = selectedTasks.map((task) => `${task} (${assignedZone})`);

  return {
    id: `duty-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    wardenCode: cleanCode,
    role,
    shiftTime,
    assignedZone,
    checkpoints,
  };
}

export function buildGpsVerificationSpeech(
  verified: boolean,
  langCode: string,
  distanceMeters?: number
): { nativeText: string; englishText: string } {
  if (verified) {
    const englishText =
      'GPS verified inside LPU campus. You can now scan your face to mark attendance.';
    const map: Record<string, string> = {
      hi: 'जीपीएस सत्यापित हो गया है। अब आप अपना चेहरा स्कैन कर सकते हैं।',
      pa: 'ਜੀਪੀਐਸ ਸਤਿਆਪਿਤ ਹੋ ਗਿਆ ਹੈ। ਹੁਣ ਤੁਸੀਂ ਆਪਣਾ ਚਿਹਰਾ ਸਕੈਨ ਕਰ ਸਕਦੇ ਹੋ।',
      bn: 'জিপিএস যাচাই সম্পন্ন হয়েছে। এখন আপনি আপনার মুখ স্ক্যান করতে পারেন।',
      te: 'జీపీఎస్ ధృవీకరించబడింది. ఇప్పుడు మీరు మీ ముఖాన్ని స్కాన్ చేయవచ్చు.',
      en: englishText,
    };
    return {
      nativeText: map[langCode] || map.hi,
      englishText,
    };
  }

  const distLabel =
    typeof distanceMeters === 'number' && distanceMeters > 0
      ? ` (${distanceMeters.toLocaleString('en-IN')}m from gate)`
      : '';
  const englishText = `GPS not verified${distLabel}. Face scanning is locked until GPS inside LPU campus is verified.`;
  const map: Record<string, string> = {
    hi: 'जीपीएस सत्यापित नहीं है। जब तक कैंपस जीपीएस सत्यापित नहीं होता, चेहरा स्कैन बंद रहेगा।',
    pa: 'ਜੀਪੀਐਸ ਸਤਿਆਪਿਤ ਨਹੀਂ ਹੈ। ਕੈਂਪਸ ਜੀਪੀਐਸ ਤੋਂ ਬਿਨਾਂ ਚਿਹਰਾ ਸਕੈਨ ਦੀ ਆਗਿਆ ਨਹੀਂ ਹੈ।',
    bn: 'জিপিএস যাচাই হয়নি। ক্যাম্পাস জিপিএস ছাড়া মুখ স্ক্যান করা যাবে না।',
    te: 'జీపీఎస్ ధృవీకరించబడలేదు. క్యాంపస్ జీపీఎస్ లేకుండా ముఖం స్కాన్ అనుమతించబడదు.',
    en: englishText,
  };
  return {
    nativeText: map[langCode] || map.hi,
    englishText,
  };
}

export const LPU_MAIN_GATE = {
  lat: 31.256,
  lng: 75.7051,
  label: 'LPU Main Gate, Phagwara',
};

export const LPU_OUTSIDE_DEMO_COORDS = {
  lat: 31.2895,
  lng: 75.742,
};

export const LPU_CAMPUS_RADIUS_METERS = 2500;

export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusMeters = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusMeters * c);
}

export function formatISTTime(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
    return `${formatted} IST`;
  } catch {
    return '10:30 AM IST';
  }
}

export function formatFullISTStamp(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date);
    return `${formatted} IST`;
  } catch {
    return '05 Dec 2026, 10:30:00 AM IST';
  }
}

export function formatISTDateLabel(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return 'Today';
  }
}

export function getISTDateKey(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function buildPersonalizedWorkerGreeting(
  params: {
    name: string;
    staffId: string;
    gender: WorkerGender;
    assignedZone?: string | null;
  },
  langCode: string,
  timeIST: string
): { nativeText: string; englishText: string } {
  const { name, staffId, assignedZone } = params;
  const zoneClean = assignedZone?.trim() || 'LPU Campus';
  const englishText = `Namaste ${name} (${staffId}), attendance marked at ${timeIST}. Zone: ${zoneClean}.`;

  const templatesWithZone: Record<string, string> = {
    hi: `नमस्ते ${name} जी! आपकी उपस्थिति दर्ज हो गई है। आज आपका कार्य क्षेत्र ${zoneClean} है।`,
    pa: `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ${name} ਜੀ! ਤੁਹਾਡੀ ਹਾਜ਼ਰੀ ਦਰਜ ਹੋ ਗਈ ਹੈ। ਅੱਜ ਤੁਹਾਡੀ ਡਿਊਟੀ ${zoneClean} ਵਿੱਚ ਹੈ।`,
    bn: `নমস্কার ${name} জি! আপনার উপস্থিতি নথিভুক্ত হয়েছে। আজ আপনার ডিউটি ${zoneClean}-এ।`,
    te: `నమస్కారం ${name} గారు! మీ హాజరు నమోదైంది. నేడు మీ డ్యూటీ ${zoneClean} వద్ద ఉంది.`,
    en: `Namaste ${name}! Your attendance is marked at ${timeIST}. Assigned zone: ${zoneClean}.`,
    mr: `नमस्कार ${name} जी! तुमची उपस्थिती नोंदवली गेली आहे. आज तुमची ड्युटी ${zoneClean} येथे आहे.`,
    ta: `வணக்கம் ${name} அவர்களே! உங்கள் வருகை பதிவு செய்யப்பட்டது. இன்று உங்கள் பணி ${zoneClean}-ல் உள்ளது.`,
    gu: `નમસ્તે ${name} જી! તમારી હાજરી નોંધાઈ ગઈ છે. આજે તમારી ડ્યુટી ${zoneClean} ખાતે છે.`,
    kn: `ನಮಸ್ಕಾರ ${name} ಅವರೇ! ನಿಮ್ಮ ಹಾಜರಾತಿ ದಾಖಲಾಗಿದೆ. ಇಂದು ನಿಮ್ಮ ಕರ್ತವ್ಯ ${zoneClean} ನಲ್ಲಿ ಇದೆ.`,
    ml: `നമസ്കാരം ${name} ജീ! നിങ്ങളുടെ ഹാജർ രേഖപ്പെടുത്തിയിട്ടുണ്ട്. ഇന്ന് നിങ്ങളുടെ ഡ്യൂട്ടി ${zoneClean}-ലാണ്.`,
    or: `ନମସ୍କାର ${name} ଜୀ! ଆପଣଙ୍କ ଉପସ୍ଥାନ ପଞ୍ଜୀକୃତ ହୋଇଛି। ଆଜି ଆପଣଙ୍କ ଡ୍ୟୁଟି ${zoneClean} ରେ ଅଛି।`,
    as: `নমস্কাৰ ${name} জী! আপোনাৰ উপস্থিতি পঞ্জীয়ন কৰা হৈছে। আজি আপোনাৰ ডিউটি ${zoneClean} ত আছে।`,
  };

  return {
    nativeText: templatesWithZone[langCode] || templatesWithZone.hi,
    englishText,
  };
}

export function buildProofCompletedSpeech(
  taskCode: string,
  langCode: string,
  phase: 'Before Work' | 'After Work' = 'After Work'
): { nativeText: string; englishText: string } {
  const englishText =
    phase === 'Before Work'
      ? `Before-work photo uploaded for ${taskCode}. Complete task and upload After-work photo.`
      : `After-work photo uploaded for ${taskCode}. Ready for Warden approval.`;

  const beforeTemplates: Record<string, string> = {
    hi: 'काम से पहले की फोटो दर्ज हो गई है। अब काम पूरा करके बाद की फोटो अपलोड करें।',
    pa: 'ਕੰਮ ਤੋਂ ਪਹਿਲਾਂ ਦੀ ਫੋਟੋ ਦਰਜ ਹੋ ਗਈ ਹੈ। ਹੁਣ ਕੰਮ ਪੂਰਾ ਕਰਕੇ ਬਾਅਦ ਦੀ ਫੋਟੋ ਅਪਲੋਡ ਕਰੋ।',
    bn: 'কাজের আগের ছবি নথিভুক্ত হয়েছে। এখন কাজ শেষ করে পরের ছবি আপলোড করুন।',
    te: 'పనికి ముందు ఫోటో నమోదైంది. ఇప్పుడు పని పూర్తి చేసి తర్వాత ఫోటో అప్‌లోడ్ చేయండి.',
    en: englishText,
  };

  const afterTemplates: Record<string, string> = {
    hi: 'काम के बाद की फोटो दर्ज हो गई है। कार्य वार्डन की मंजूरी के लिए भेज दिया गया है।',
    pa: 'ਕੰਮ ਤੋਂ ਬਾਅਦ ਦੀ ਫੋਟੋ ਦਰਜ ਹੋ ਗਈ ਹੈ। ਕੰਮ ਵਾਰਡਨ ਦੀ ਮਨਜ਼ੂਰੀ ਲਈ ਭੇਜ ਦਿੱਤਾ ਗਿਆ ਹੈ।',
    bn: 'কাজের পরের ছবি নথিভুক্ত হয়েছে। কাজটি ওয়ার্ডেনের অনুমোদনের জন্য পাঠানো হয়েছে।',
    te: 'పని తర్వాత ఫోటో నమోదైంది. వార్డెన్ ఆమోదం కోసం పంపబడింది.',
    en: englishText,
  };

  const map = phase === 'Before Work' ? beforeTemplates : afterTemplates;
  return {
    nativeText: map[langCode] || map.hi,
    englishText,
  };
}

export const ONBOARDING_LANGUAGES: IndianLanguage[] = [
  {
    code: 'hi',
    bcp47: 'hi-IN',
    native: 'हिंदी',
    name: 'Hindi',
    greeting: 'नमस्ते! हिंदी भाषा चुनी गई है।',
    engGreeting: 'Namaste! Hindi language selected.',
  },
  {
    code: 'pa',
    bcp47: 'pa-IN',
    native: 'ਪੰਜਾਬੀ',
    name: 'Punjabi',
    greeting: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਪੰਜਾਬੀ ਭਾਸ਼ਾ ਚੁਣੀ ਗਈ ਹੈ।',
    engGreeting: 'Sat Sri Akal! Punjabi language selected.',
  },
  {
    code: 'bn',
    bcp47: 'bn-IN',
    native: 'বাংলা',
    name: 'Bengali',
    greeting: 'নমস্কার! বাংলা ভাষা নির্বাচন করা হয়েছে।',
    engGreeting: 'Nomoshkar! Bengali language selected.',
  },
  {
    code: 'te',
    bcp47: 'te-IN',
    native: 'తెలుగు',
    name: 'Telugu',
    greeting: 'నమస్కారం! తెలుగు భాష ఎంపిక చేయబడింది.',
    engGreeting: 'Namaskaram! Telugu language selected.',
  },
  {
    code: 'en',
    bcp47: 'en-IN',
    native: 'English',
    name: 'English',
    greeting: 'Hello! English voice assistant selected.',
    engGreeting: 'Hello! English voice assistant selected.',
  },
];

export const INDIAN_LANGUAGES: IndianLanguage[] = [
  ...ONBOARDING_LANGUAGES,
  {
    code: 'mr',
    bcp47: 'mr-IN',
    native: 'मराठी',
    name: 'Marathi',
    greeting: 'नमस्कार! मराठी भाषा निवडली आहे.',
    engGreeting: 'Namaskar! Marathi language selected.',
  },
  {
    code: 'ta',
    bcp47: 'ta-IN',
    native: 'தமிழ்',
    name: 'Tamil',
    greeting: 'வணக்கம்! தமிழ் மொழி தேர்ந்தெடுக்கப்பட்டது.',
    engGreeting: 'Vanakkam! Tamil language selected.',
  },
  {
    code: 'gu',
    bcp47: 'gu-IN',
    native: 'ગુજરાતી',
    name: 'Gujarati',
    greeting: 'નમસ્તે! ગુજરાતી ભાષા પસંદ કરવામાં આવી છે.',
    engGreeting: 'Namaste! Gujarati language selected.',
  },
  {
    code: 'kn',
    bcp47: 'kn-IN',
    native: 'ಕನ್ನಡ',
    name: 'Kannada',
    greeting: 'ನಮಸ್ಕಾರ! ಕನ್ನಡ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ.',
    engGreeting: 'Namaskara! Kannada language selected.',
  },
  {
    code: 'ml',
    bcp47: 'ml-IN',
    native: 'മലയാളം',
    name: 'Malayalam',
    greeting: 'നമസ്കാരം! മലയാളം ഭാഷ തിരഞ്ഞെടുത്തു.',
    engGreeting: 'Namaskaram! Malayalam language selected.',
  },
  {
    code: 'or',
    bcp47: 'or-IN',
    native: 'ଓଡ଼ିଆ',
    name: 'Odia',
    greeting: 'ନମସ୍କାର! ଓଡ଼ିଆ ଭାଷା ଚୟନ ହୋଇଛି।',
    engGreeting: 'Namaskar! Odia language selected.',
  },
  {
    code: 'as',
    bcp47: 'as-IN',
    native: 'অসমীয়া',
    name: 'Assamese',
    greeting: 'নমস্কাৰ! অসমীয়া ভাষা বাছনি কৰা হৈছে।',
    engGreeting: 'Nomoskar! Assamese language selected.',
  },
];

export const SUPERVISOR_ALERT_TEMPLATES: Array<{
  title: string;
  englishText: string;
  translations: Record<string, string>;
}> = [
  {
    title: 'VIP Inspection Alert',
    englishText: 'VIP visit at Block 13 — all housekeeping & security staff report promptly.',
    translations: {
      hi: 'सूचना: ब्लॉक 13 में वीआईपी दौरा है, सभी संबंधित कर्मचारी तुरंत रिपोर्ट करें।',
      pa: 'ਸੂਚਨਾ: ਬਲਾਕ 13 ਵਿੱਚ ਵੀਆਈਪੀ ਦੌਰਾ ਹੈ, ਸਾਰੇ ਸੰਬੰਧਿਤ ਕਰਮਚਾਰੀ ਤੁਰੰਤ ਰਿਪੋਰਟ ਕਰਨ।',
      bn: 'বিজ্ঞপ্তি: ব্লক ১৩-তে ভিআইপি পরিদর্শন আছে, সংশ্লিষ্ট সকল কর্মী অবিলম্বে রিপোর্ট করুন।',
      te: 'సూచన: బ్లాక్ 13లో వీఐపీ పర్యటన ఉంది, సంబంధిత సిబ్బంది తక్షణమే రిపోర్ట్ చేయండి.',
      en: 'Alert: VIP visit at Block 13. All assigned staff report promptly.',
      mr: 'सूचना: ब्लॉक १३ मध्ये व्हीआयपी भेट आहे, सर्व संबंधित कर्मचाऱ्यांनी त्वरित हजर राहावे.',
      ta: 'அறிவிப்பு: பிளாக் 13-ல் விஐபி வருகை உள்ளது, தொடர்புடைய பணியாளர்கள் உடனே வரவும்.',
      gu: 'સૂચના: બ્લોક 13 માં VIP મુલાકાત છે, તમામ સંબંધિત સ્ટાફ તાત્કાલિક રિપોર્ટ કરે.',
      kn: 'ಸೂಚನೆ: ಬ್ಲಾಕ್ 13 ರಲ್ಲಿ ವಿಐಪಿ ಭೇಟಿ ಇದೆ, ಸಂಬಂಧಿತ ಸಿಬ್ಬಂದಿ ತಕ್ಷಣ ವರದಿ ಮಾಡಿ.',
      ml: 'അറിയിപ്പ്: ബ്ലോക്ക് 13-ൽ വിഐപി സന്ദർശനമുണ്ട്, ബന്ധപ്പെട്ട ജീവനക്കാർ ഉടൻ റിപ്പോർട്ട് ചെയ്യുക.',
      or: 'ସୂଚନା: ବ୍ଲକ୍ ୧୩ ରେ ଭିଆଇପି ଗସ୍ତ ଅଛି, ସମସ୍ତ ସମ୍ପୃକ୍ତ କର୍ମଚାରୀ ତୁରନ୍ତ ରିପୋରଟ କରନ୍ତୁ।',
      as: 'জাননী: ব্লক ১৩ ত ভিআইপি ভ্ৰমণ আছে, সকলো সংশ্লিষ্ট কৰ্মচাৰীয়ে তৎক্ষণাত ৰিপোৰ্ট কৰক।',
    },
  },
];
