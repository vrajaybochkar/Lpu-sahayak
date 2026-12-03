import {
  AttendanceDay,
  CampusHappening,
  FeedbackEntry,
  IndianLanguage,
  LeaveRequestItem,
  SupervisorAlert,
  TaskItem,
  WorkerIdentity,
} from '../types/sahayak';

import { STAFF_WORKERS_DATABASE } from './workersDatabase';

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

export function buildPersonalizedWorkerGreeting(
  worker: Pick<WorkerIdentity, 'name' | 'assignedZone' | 'roleLabel' | 'uid'>,
  langCode: string,
  timeIST: string
): { nativeText: string; englishText: string } {
  const englishText = `Namaste ${worker.name} (${worker.uid}), attendance marked at ${timeIST}. Duty zone: ${worker.assignedZone}.`;

  const templates: Record<string, string> = {
    hi: `नमस्ते ${worker.name} जी! आपकी उपस्थिति दर्ज हो गई है। आज आपकी ड्यूटी ${worker.assignedZone} पर है।`,
    pa: `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ${worker.name} ਜੀ! ਤੁਹਾਡੀ ਹਾਜ਼ਰੀ ਦਰਜ ਹੋ ਗਈ ਹੈ। ਅੱਜ ਤੁਹਾਡੀ ਡਿਊਟੀ ${worker.assignedZone} ਵਿੱਚ ਹੈ।`,
    bn: `নমস্কার ${worker.name} জি! আপনার উপস্থিতি নথিভুক্ত হয়েছে। আজ আপনার ডিউটি ${worker.assignedZone}-এ।`,
    te: `నమస్కారం ${worker.name} గారు! మీ హాజరు నమోదైంది. నేడు మీ డ్యూటీ ${worker.assignedZone} వద్ద ఉంది.`,
    mr: `नमस्कार ${worker.name} जी! तुमची उपस्थिती नोंदवली गेली आहे. आज तुमची ड्युटी ${worker.assignedZone} येथे आहे.`,
    ta: `வணக்கம் ${worker.name} அவர்களே! உங்கள் வருகை பதிவு செய்யப்பட்டது. இன்று உங்கள் பணி ${worker.assignedZone}-ல் உள்ளது.`,
    gu: `નમસ્તે ${worker.name} જી! તમારી હાજરી નોંધાઈ ગઈ છે. આજે તમારી ડ્યુટી ${worker.assignedZone} ખાતે છે.`,
    kn: `ನಮಸ್ಕಾರ ${worker.name} ಅವರೇ! ನಿಮ್ಮ ಹಾಜರಾತಿ ದಾಖಲಾಗಿದೆ. ಇಂದು ನಿಮ್ಮ ಕರ್ತವ್ಯ ${worker.assignedZone} ನಲ್ಲಿ ಇದೆ.`,
    ml: `നമസ്കാരം ${worker.name} ജീ! നിങ്ങളുടെ ഹാജർ രേഖപ്പെടുത്തിയിട്ടുണ്ട്. ഇന്ന് നിങ്ങളുടെ ഡ്യൂട്ടി ${worker.assignedZone}-ലാണ്.`,
    or: `ନମସ୍କାର ${worker.name} ଜୀ! ଆପଣଙ୍କ ଉପସ୍ଥାନ ପଞ୍ଜୀକୃତ ହୋଇଛି। ଆଜି ଆପଣଙ୍କ ଡ୍ୟୁଟି ${worker.assignedZone} ରେ ଅଛି।`,
    as: `নমস্কাৰ ${worker.name} জী! আপোনাৰ উপস্থিতি পঞ্জীয়ন কৰা হৈছে। আজি আপোনাৰ ডিউটি ${worker.assignedZone} ত আছে।`,
  };

  return {
    nativeText: templates[langCode] || templates.hi,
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

export const INDIAN_LANGUAGES: IndianLanguage[] = [
  {
    code: 'hi',
    bcp47: 'hi-IN',
    native: 'हिंदी',
    name: 'Hindi (Default)',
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

export const DEFAULT_WORKER = STAFF_WORKERS_DATABASE[0];

export function createInitialTasks(): TaskItem[] {
  return [
    {
      id: 'hk-1',
      code: 'ROOM 204',
      title: 'BH-4 Wing A · Room 204',
      desc: 'Scan door NFC tag & attach clean room photo.',
      tagScanned: false,
      photoProof: false,
      needsTag: true,
      needsPhoto: true,
      done: false,
      btn: 'Mark Room Clean',
    },
    {
      id: 'hk-2',
      code: 'ROOM 205',
      title: 'BH-4 Wing A · Washroom',
      desc: 'Scan washroom NFC tag to unlock completion.',
      tagScanned: false,
      photoProof: false,
      needsTag: true,
      needsPhoto: true,
      done: false,
      btn: 'Mark Washroom Clean',
    },
    {
      id: 'hk-3',
      code: 'CORRIDOR A',
      title: 'BH-4 3rd Floor Corridor',
      desc: 'Morning sweep & disinfectant mop completed.',
      tagScanned: true,
      photoProof: true,
      needsTag: true,
      needsPhoto: false,
      done: true,
      btn: 'Completed',
    },
  ];
}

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
      mr: 'सूचना: ब्लॉक १३ मध्ये व्हीआयपी भेट आहे, सर्व संबंधित कर्मचाऱ्यांनी त्वरित हजर राहावे.',
      ta: 'அறிவிப்பு: பிளாக் 13-ல் விஐபி வருகை உள்ளது, தொடர்புடைய பணியாளர்கள் உடனே வரவும்.',
      gu: 'સૂચના: બ્લોક 13 માં VIP મુલાકાત છે, તમામ સંબંધિત સ્ટાફ તાત્કાલિક રિપોર્ટ કરે.',
      kn: 'ಸೂಚನೆ: ಬ್ಲಾಕ್ 13 ರಲ್ಲಿ ವಿಐಪಿ ಭೇಟಿ ಇದೆ, ಸಂಬಂಧಿತ ಸಿಬ್ಬಂದಿ ತಕ್ಷಣ ವರದಿ ಮಾಡಿ.',
      ml: 'അറിയിപ്പ്: ബ്ലോക്ക് 13-ൽ വിഐപി സന്ദർശനമുണ്ട്, ബന്ധപ്പെട്ട ജീവനക്കാർ ഉടൻ റിപ്പോർട്ട് ചെയ്യുക.',
      or: 'ସୂଚନା: ବ୍ଲକ୍ ୧୩ ରେ ଭିଆଇପି ଗସ୍ତ ଅଛି, ସମସ୍ତ ସମ୍ପୃକ୍ତ କର୍ମଚାରୀ ତୁରନ୍ତ ରିପୋର୍ଟ କରନ୍ତୁ।',
      as: 'জাননী: ব্লক ১৩ ত ভিআইপি ভ্ৰমণ আছে, সকলো সংশ্লিষ্ট কৰ্মচাৰীয়ে তৎক্ষণাত ৰিপোৰ্ট কৰক।',
    },
  },
  {
    title: 'Water Valve Inspection',
    englishText: 'BH-4 3rd floor corridor water inspection at 11:30 AM IST — keep area dry.',
    translations: {
      hi: 'सूचना: बीएच-4 तीसरी मंजिल पर साढ़े ग्यारह बजे पानी की जांच है, रास्ता सूखा रखें।',
      pa: 'ਸੂਚਨਾ: ਬੀਐਚ-4 ਤੀਜੀ ਮੰਜ਼ਿਲ ਤੇ 11:30 ਵਜੇ ਪਾਣੀ ਦੀ ਜਾਂਚ ਹੈ, ਰਸਤਾ ਸੁੱਕਾ ਰੱਖੋ।',
      bn: 'বিজ্ঞপ্তি: বিএইচ-৪ ৩য় তলায় ১১:৩০-এ জল পরীক্ষা হবে, করিডোর শুকনো রাখুন।',
      te: 'సూచన: బీహెచ్-4 మూడవ అంతస్తులో 11:30కి నీటి తనిఖీ ఉంది, కారిడార్ పొడిగా ఉంచండి.',
      mr: 'सूचना: बीएच-४ तिसऱ्या मजल्यावर ११:३० वाजता पाणी तपासणी आहे, कॉरिडॉर कोरडा ठेवा.',
      ta: 'அறிவிப்பு: பிஎச்-4 மூன்றாம் தளத்தில் 11:30 மணிக்கு நீர் ஆய்வு உள்ளது, இடத்தை உலர வைக்கவும்.',
      gu: 'સૂચના: BH-4 ત્રીજા માળે 11:30 વાગ્યે પાણીની તપાસ છે, કોરિડોર સૂકો રાખો.',
      kn: 'ಸೂಚನೆ: ಬಿಎಚ್-4 ಮೂರನೇ ಮಹಡಿಯಲ್ಲಿ 11:30ಕ್ಕೆ ನೀರಿನ ತಪಾಸಣೆ ಇದೆ, ಕಾರಿಡಾರ್ ಒಣಗಿಸಿಡಿ.',
      ml: 'അറിയിപ്പ്: ബിഎച്ച്-4 മൂന്നാം നിലയിൽ 11:30-ന് ജല പരിശോധനയുണ്ട്, ഇടനാഴി ഉണക്കി വയ്ക്കുക.',
      or: 'ସୂଚନା: ବିଏଚ-୪ ତୃତୀୟ ମହଲାରେ ୧୧:୩୦ ରେ ଜଳ ଯାଞ୍ଚ ଅଛି, କରିଡର ଶୁଖିଲା ରଖନ୍ତୁ।',
      as: 'জাননী: বিএইচ-৪ তৃতীয় মহলাত ১১:৩০ বজাত পানীৰ পৰীক্ষা আছে, বাট শুকানকৈ ৰাখক।',
    },
  },
  {
    title: 'Gate Convoy Clearance',
    englishText: 'Main Gate 1 VIP convoy arriving in 15 mins — clear entry lane immediately.',
    translations: {
      hi: 'सूचना: मेन गेट 1 पर 15 मिनट में वीआईपी काफिला आ रहा है, रास्ता तुरंत साफ करें।',
      pa: 'ਸੂਚਨਾ: ਮੇਨ ਗੇਟ 1 ਤੇ 15 ਮਿੰਟਾਂ ਵਿੱਚ ਵੀਆਈਪੀ ਕਾਫਿਲਾ ਆ ਰਿਹਾ ਹੈ, ਰਸਤਾ ਸਾਫ਼ ਕਰੋ।',
      bn: 'বিজ্ঞপ্তি: মেইন গেট ১-এ ১৫ মিনিটে ভিআইপি কনভয় আসছে, প্রবেশপথ পরিষ্কার করুন।',
      te: 'సూచన: మెయిన్ గేట్ 1 వద్ద 15 నిమిషాల్లో వీఐపీ కాన్వాయ్ వస్తోంది, దారిని క్లియర్ చేయండి.',
      mr: 'सूचना: मेन गेट १ वर १५ मिनिटांत व्हीआयपी ताफा येत आहे, रस्ता त्वरित मोकळा करा.',
      ta: 'அறிவிப்பு: மெயின் கேட் 1-ல் 15 நிமிடங்களில் விஐபி வாகனம் வருகிறது, வழியை சரிசெய்யவும்.',
      gu: 'સૂચના: મેઇન ગેટ 1 પર 15 મિનિટમાં VIP કાફલો આવી રહ્યો છે, રસ્તો સાફ કરો.',
      kn: 'ಸೂಚನೆ: ಮೇನ್ ಗೇಟ್ 1 ರಲ್ಲಿ 15 ನಿಮಿಷಗಳಲ್ಲಿ ವಿಐಪಿ ಬೆಂಗಾವಲು ಬರುತ್ತಿದೆ, ದಾರಿ ತೆರವುಗೊಳಿಸಿ.',
      ml: 'അറിയിപ്പ്: മെയിൻ ഗേറ്റ് 1-ൽ 15 മിനിറ്റിനുള്ളിൽ വിഐപി വാഹനവ്യൂഹം എത്തും, വഴി ഒഴിച്ചിടുക.',
      or: 'ସୂଚନା: ମେନ୍ ଗେଟ୍ ୧ ରେ ୧୫ ମିନିଟରେ ଭିଆଇପି ଗାଡ଼ି ଆସୁଛି, ରାସ୍ତା ସଫା କରନ୍ତୁ।',
      as: 'জাননী: মেইন গেট ১ ত ১৫ মিনিটত ভিআইপি কনভয় আহি আছে, পথ তৎক্ষণাত খালী কৰক।',
    },
  },
];

export function createInitialSupervisorAlerts(): SupervisorAlert[] {
  return [
    {
      id: 'alert-init-1',
      title: 'Morning Briefing · BH-4',
      englishText: 'Complete Room 204–205 NFC scans before 11:00 AM inspection.',
      translations: {
        hi: 'सूचना: सुबह 11 बजे की जांच से पहले कमरा 204 और 205 का एनएफसी स्कैन पूरा करें।',
        pa: 'ਸੂਚਨਾ: ਸਵੇਰੇ 11 ਵਜੇ ਦੀ ਜਾਂਚ ਤੋਂ ਪਹਿਲਾਂ ਕਮਰਾ 204 ਅਤੇ 205 ਦਾ ਐਨਐਫਸੀ ਸਕੈਨ ਪੂਰਾ ਕਰੋ।',
        bn: 'বিজ্ঞপ্তি: সকাল ১১টার পরিদর্শনের আগে রুম ২০৪ ও ২০৫-এর এনএফসি স্ক্যান সম্পন্ন করুন।',
        te: 'సూచన: ఉదయం 11 గంటల తనిఖీకి ముందు గది 204 మరియు 205 ఎన్ఎఫ్‌సి స్కాన్ పూర్తి చేయండి.',
        mr: 'सूचना: सकाळी ११ च्या तपासणीपूर्वी खोली २०४ आणि २०५ चे एनएफसी स्कॅन पूर्ण करा.',
        ta: 'அறிவிப்பு: காலை 11 மணி ஆய்வுக்கு முன் அறை 204 மற்றும் 205 NFC ஸ்கேனை முடிக்கவும்.',
        gu: 'સૂચના: સવારે 11 વાગ્યાની તપાસ પહેલાં રૂમ 204 અને 205 નું NFC સ્કેન પૂર્ણ કરો.',
        kn: 'ಸೂಚನೆ: ಬೆಳಗ್ಗೆ 11 ಗಂಟೆಯ ತಪಾಸಣೆಗೆ ಮುನ್ನ ಕೊಠಡಿ 204 ಮತ್ತು 205 ಎನ್‌ಎಫ್‌ಸಿ ಸ್ಕ್ಯಾನ್ ಪೂರ್ಣಗೊಳಿಸಿ.',
        ml: 'അറിയിപ്പ്: രാവിലെ 11 മണി പരിശോധനയ്ക്ക് മുമ്പ് റൂം 204, 205 NFC സ്കാൻ പൂർത്തിയാക്കുക.',
        or: 'ସୂଚନା: ସକାଳ ୧୧ ଟା ଯାଞ୍ଚ ପୂର୍ବରୁ ରୁମ୍ ୨୦୪ ଏବଂ ୨୦୫ ର NFC ସ୍କାନ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ।',
        as: 'জাননী: পুৱা ১১ বজাৰ পৰিদৰ্শনৰ আগতে কোঠা ২০৪ আৰু ২০৫ ৰ এনএফচি স্কেন সম্পূৰ্ণ কৰক।',
      },
      timestampIST: '07:15 AM IST',
      read: false,
    },
  ];
}

export function createInitialAttendanceCalendar(): AttendanceDay[] {
  return [
    { day: 1, status: 'present' },
    { day: 2, status: 'present' },
    { day: 3, status: 'present' },
    { day: 4, status: 'off', note: 'Weekly Off' },
    { day: 5, status: 'present' },
    { day: 6, status: 'present' },
    { day: 7, status: 'present' },
    { day: 8, status: 'present' },
    { day: 9, status: 'leave', note: 'Paid Leave' },
    { day: 10, status: 'present' },
    { day: 11, status: 'off', note: 'Weekly Off' },
    { day: 12, status: 'present' },
    { day: 13, status: 'present' },
    { day: 14, status: 'present' },
    { day: 15, status: 'present' },
    { day: 16, status: 'absent', note: 'Unpaid Absence' },
    { day: 17, status: 'present' },
    { day: 18, status: 'off', note: 'Weekly Off' },
    { day: 19, status: 'present' },
    { day: 20, status: 'present' },
    { day: 21, status: 'present' },
    { day: 22, status: 'present' },
    { day: 23, status: 'present' },
    { day: 24, status: 'present' },
    { day: 25, status: 'off', note: 'Weekly Off' },
    { day: 26, status: 'present' },
  ];
}

export function createInitialLeaveRequests(): LeaveRequestItem[] {
  return [
    {
      id: 'lv-1',
      type: 'Paid Leave',
      dateLabel: '09 Nov · Family Function',
      reason: 'Approved by Harjinder Singh',
      status: 'Approved',
    },
  ];
}

export function createInitialHappenings(): CampusHappening[] {
  return [
    {
      id: 'hap-1',
      category: 'VIP Visit',
      title: 'Block 13 Chancellor & VIP Delegation Visit',
      dateTimeIST: 'Today · 11:30 AM IST',
      location: 'Block 13 Auditorium & Lawn',
      prepNote: 'VIP corridor sanitization and red-carpet entry prep required.',
      acknowledged: false,
    },
    {
      id: 'hap-2',
      category: 'Convocation',
      title: 'Annual Convocation Rehearsal & Seating Setup',
      dateTimeIST: 'Tomorrow · 08:00 AM IST',
      location: 'Shanti Devi Mittal Auditorium',
      prepNote: 'Extra housekeeping shift & drinking water stations assigned.',
      acknowledged: true,
    },
    {
      id: 'hap-3',
      category: 'Campus Fest',
      title: 'YouthVibe Cultural Fest · Night Cleanup Crew',
      dateTimeIST: '06 Dec · 06:00 PM IST',
      location: 'Baldev Raj Mittal Unipolis',
      prepNote: 'Double overtime pay applicable for evening cleanup volunteers.',
      acknowledged: false,
    },
    {
      id: 'hap-4',
      category: 'Staff Welfare',
      title: 'Free Staff Eye Checkup & Winter Uniform Camp',
      dateTimeIST: '08 Dec · 10:00 AM – 04:00 PM IST',
      location: 'Uni Hospital Ground Floor',
      prepNote: 'Bring LPU Staff ID card for free prescription glasses & sweater.',
      acknowledged: false,
    },
  ];
}

export function createInitialFeedbackEntries(): FeedbackEntry[] {
  return [
    {
      id: 'fb-1',
      from: 'Harjinder Singh',
      role: 'Housekeeping Supervisor',
      rating: 5,
      comment: 'BH-4 Wing A rooms passed surprise hygiene audit with 100% score.',
      timestampIST: 'Yesterday · 02:45 PM IST',
    },
    {
      id: 'fb-2',
      from: 'Er. A.K. Verma',
      role: 'Hostel Warden, BH-4',
      rating: 5,
      comment: 'Prompt reporting of 3rd floor corridor water seepage prevented damage.',
      timestampIST: '29 Nov · 11:20 AM IST',
    },
  ];
}
