import {
  IndianLanguage,
  ResolvedWorkerSchedule,
  StaffRole,
  WorkerGender,
} from '../types/sahayak';

export const STAFF_ROLES: StaffRole[] = [
  'Housekeeping Staff',
  'Security Guard',
  'Chef / Mess Staff',
  'Maintenance / Electrician',
  'Gardener / Grounds',
  'Other Worker',
];

const ROLE_DEFAULT_ZONES: Record<StaffRole, string[]> = {
  'Housekeeping Staff': [
    'BH-4 · Hostel Wings A & B',
    'GH-2 · Floors 1–3',
    'BH-2 · Hostel Corridors',
    'BH-6 · Wing C & Washrooms',
    'GH-4 · Common Areas',
    'Block 13 · Academic Wing',
  ],
  'Security Guard': [
    'Main Gate 1 · Entry Desk',
    'BH-4 · Hostel Security Post',
    'GH-2 · Main Entrance',
    'BH-2 · Gate & Night Desk',
    'Uni Hospital · Gate Post',
    'Block 13 · VIP Reception Gate',
  ],
  'Chef / Mess Staff': [
    'BH-2 · Mess 1',
    'BH-2 · Mess 2',
    'BH-4 · Mess 1',
    'BH-4 · Mess 2',
    'GH-2 · Mess 1',
    'GH-2 · Mess 2',
  ],
  'Maintenance / Electrician': [
    'BH-2 & Mess 1 · Electrical Block',
    'BH-4 · Utility Wing',
    'Block 13 · Panel Room',
    'GH-2 · Maintenance Bay',
    'BH-6 · Pump & Generator Room',
  ],
  'Gardener / Grounds': [
    'LPU Central Lawns',
    'BH-4 · Courtyard Grounds',
    'GH-2 · Garden Block',
    'Block 13 · Front Boulevard',
    'Uni Mall · Fountain Park',
  ],
  'Other Worker': [
    'Block 13 · Campus Support',
    'BH-4 · Hostel Operations',
    'BH-2 · Mess Logistics',
    'Main Gate · Support Desk',
    'GH-2 · Hostel Support Desk',
  ],
};

const ROLE_SHIFT_OPTIONS: Record<StaffRole, string[]> = {
  'Housekeeping Staff': [
    '06:00 AM - 02:00 PM IST',
    '07:00 AM - 03:00 PM IST',
    '02:00 PM - 10:00 PM IST',
  ],
  'Security Guard': [
    '06:00 AM - 02:00 PM IST',
    '02:00 PM - 10:00 PM IST',
    '10:00 PM - 06:00 AM IST',
  ],
  'Chef / Mess Staff': [
    '05:30 AM - 01:30 PM IST',
    '12:30 PM - 08:30 PM IST',
  ],
  'Maintenance / Electrician': [
    '08:00 AM - 04:00 PM IST',
    '01:00 PM - 09:00 PM IST',
  ],
  'Gardener / Grounds': [
    '06:00 AM - 02:00 PM IST',
    '07:00 AM - 03:00 PM IST',
  ],
  'Other Worker': [
    '08:00 AM - 04:00 PM IST',
    '09:00 AM - 05:00 PM IST',
  ],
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
  'Security Guard': [
    'Entry Register & Student ID Check',
    'CCTV Console & Perimeter Patrol',
    'Visitor Pass & Parcel Screening',
    'Parking & Two-Wheeler Lane Check',
    'Emergency Exit & Gate Lock Audit',
    'Shift Key Handover & Log Sign-Off',
  ],
  'Chef / Mess Staff': [
    'Kitchen Prep & Ingredient Quality Check',
    'Cooking Line & Food Temperature Audit',
    'Serving Counter Setup & Hygiene Check',
    'Chapati & Bulk Meal Station Prep',
    'Utensil Sanitization & Dishwash Bay',
    'Dry Ration & Cold Store Inspection',
  ],
  'Maintenance / Electrician': [
    'Main Distribution Board & MCB Check',
    'Corridor Lighting & Ceiling Fan Audit',
    'RO Water Cooler & Geyser Inspection',
    'Backup Generator & Inverter Check',
    'Water Pump Pressure & Tank Audit',
    'Switchboard & Wiring Safety Sign-Off',
  ],
  'Gardener / Grounds': [
    'Morning Lawn Watering & Sprinkler Check',
    'Hedge Trimming & Planter Cleanup',
    'Hostel Courtyard Dry Leaf Sweep',
    'Nursery Sapling Care & Potting',
    'Walkway Border & Weed Removal',
    'Garden Tool Shed & Compost Audit',
  ],
  'Other Worker': [
    'Block Material & Supply Distribution',
    'Hostel Desk Support & Parcel Log',
    'Event Area Seating & Stage Setup',
    'Store Room Inventory Count Check',
    'Inter-Block Dispatch & File Run',
    'End-of-Shift Supervisor Handover',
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
  wardenCode: string,
  role: StaffRole
): ResolvedWorkerSchedule {
  const cleanCode = wardenCode.trim().toUpperCase();
  const assignedZone = pickRandomItem(ROLE_DEFAULT_ZONES[role]);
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
    return '03 Dec 2026, 10:30:00 AM IST';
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
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    return parts;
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
  const { name, staffId, gender, assignedZone } = params;
  const zoneClean = assignedZone?.trim();
  const englishText = zoneClean
    ? `Namaste ${name} (${staffId}), attendance marked at ${timeIST}. Zone: ${zoneClean}.`
    : `Namaste ${name} (${staffId}), attendance marked at ${timeIST}. Your hostel or mess schedule is managed by your Warden.`;

  const hiHonorific = gender === 'female' ? 'जी' : 'जी';
  const templatesWithZone: Record<string, string> = {
    hi: `नमस्ते ${name} ${hiHonorific}! आपकी उपस्थिति दर्ज हो गई है। आज आपका कार्य क्षेत्र ${zoneClean} है।`,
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

  const templatesNoZone: Record<string, string> = {
    hi: `नमस्ते ${name} ${hiHonorific}! आपकी उपस्थिति दर्ज हो गई है। आपका कार्य क्षेत्र आपके वार्डन द्वारा अपडेट किया जाएगा।`,
    pa: `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ${name} ਜੀ! ਤੁਹਾਡੀ ਹਾਜ਼ਰੀ ਦਰਜ ਹੋ ਗਈ ਹੈ। ਤੁਹਾਡੀ ਡਿਊਟੀ ਦਾ ਸਥਾਨ ਵਾਰਡਨ ਵੱਲੋਂ ਅਪਡੇਟ ਕੀਤਾ ਜਾਵੇਗਾ।`,
    bn: `নমস্কার ${name} জি! আপনার উপস্থিতি নথিভুক্ত হয়েছে। আপনার কাজের স্থান আপনার ওয়ার্ডেন আপডেট করবেন।`,
    te: `నమస్కారం ${name} గారు! మీ హాజరు నమోదైంది. మీ డ్యూటీ స్థలం వార్డెన్ ద్వారా అప్‌డేట్ చేయబడుతుంది.`,
    en: `Namaste ${name}! Your attendance is marked at ${timeIST}. Your location is managed by your Warden.`,
    mr: `नमस्कार ${name} जी! तुमची उपस्थिती नोंदवली गेली आहे. तुमचे कार्य क्षेत्र वॉर्डनद्वारे अपडेट केले जाईल.`,
    ta: `வணக்கம் ${name} அவர்களே! உங்கள் வருகை பதிவு செய்யப்பட்டது. உங்கள் பணி இடம் வார்டனால் புதுப்பிக்கப்படும்.`,
    gu: `નમસ્તે ${name} જી! તમારી હાજરી નોંધાઈ ગઈ છે. તમારું કાર્ય સ્થળ વોર્ડન દ્વારા અપડેટ કરવામાં આવશે.`,
    kn: `ನಮಸ್ಕಾರ ${name} ಅವರೇ! ನಿಮ್ಮ ಹಾಜರಾತಿ ದಾಖಲಾಗಿದೆ. ನಿಮ್ಮ ಕರ್ತವ್ಯ ಸ್ಥಳವನ್ನು ವಾರ್ಡನ್ ನವೀಕರಿಸುತ್ತಾರೆ.`,
    ml: `നമസ്കാരം ${name} ജീ! നിങ്ങളുടെ ഹാജർ രേഖപ്പെടുത്തിയിട്ടുണ്ട്. നിങ്ങളുടെ ജോലി സ്ഥലം വാർഡൻ അപ്ഡേറ്റ് ചെയ്യും.`,
    or: `ନମସ୍କାର ${name} ଜୀ! ଆପଣଙ୍କ ଉପସ୍ଥାନ ପଞ୍ଜୀକୃତ ହୋଇଛି। ଆପଣଙ୍କ ଡ୍ୟୁଟି ସ୍ଥାନ ୱାର୍ଡେନ୍ ଦ୍ୱାରା ଅପଡେଟ୍ ହେବ।`,
    as: `নমস্কাৰ ${name} জী! আপোনাৰ উপস্থিতি পঞ্জীয়ন কৰা হৈছে। আপোনাৰ কামৰ স্থান ৱাৰ্ডেনে আপডেট কৰিব।`,
  };

  return {
    nativeText: zoneClean
      ? templatesWithZone[langCode] || templatesWithZone.hi
      : templatesNoZone[langCode] || templatesNoZone.hi,
    englishText,
  };
}

export function buildProofCompletedSpeech(
  taskCode: string,
  langCode: string
): { nativeText: string; englishText: string } {
  const englishText = `Photo proof submitted for ${taskCode}. Duty completed.`;

  const templates: Record<string, string> = {
    hi: 'फोटो प्रमाण दर्ज हो गया है। कार्य पूरा हुआ।',
    pa: 'ਫੋਟੋ ਸਬੂਤ ਦਰਜ ਹੋ ਗਿਆ ਹੈ। ਕੰਮ ਪੂਰਾ ਹੋਇਆ।',
    bn: 'ছবির প্রমাণ নথিভুক্ত হয়েছে। কাজ সম্পন্ন হয়েছে।',
    te: 'ఫోటో ఆధారం నమోదైంది. పని పూర్తయింది.',
    en: 'Photo proof submitted. Duty checkpoint completed.',
    mr: 'फोटो पुरावा नोंदवला गेला आहे. काम पूर्ण झाले.',
    ta: 'புகைப்பட ஆதாரம் பதிவு செய்யப்பட்டது. பணி முடிந்தது.',
    gu: 'ફોટો પુરાવો નોંધાઈ ગયો છે. કાર્ય પૂર્ણ થયું.',
    kn: 'ಫೋಟೋ ಪುರಾವೆ ದಾಖಲಾಗಿದೆ. ಕೆಲಸ ಪೂರ್ಣಗೊಂಡಿದೆ.',
    ml: 'ഫോട്ടോ തെളിവ് രേഖപ്പെടുത്തി. ജോലി പൂർത്തിയായി.',
    or: 'ଫଟୋ ପ୍ରମାଣ ପଞ୍ଜୀକୃତ ହୋଇଛି। କାମ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା।',
    as: "ফটো প্ৰমাণ পঞ্জীয়ন কৰা হৈছে। কাম সম্পূৰ্ণ হ'ল।",
  };

  return {
    nativeText: templates[langCode] || templates.hi,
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
