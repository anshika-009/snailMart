export type Language = 'en' | 'hi' | 'morse';

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  ' ': '/',
};

export function toMorse(text: string): string {
  return text
    .toUpperCase()
    .split('')
    .map((ch) => MORSE_MAP[ch] ?? ch)
    .join(' ');
}

export const TRANSLATIONS = {
  brand: {
    en: 'SnailMart',
    hi: 'स्नेलमार्ट',
  },
  tagline: {
    en: 'Delivery in 10 Hours (Hopefully)',
    hi: '10 घंटे में डिलीवरी (शायद)',
  },
  searchPlaceholder: {
    en: 'Search for items we might hide from you...',
    hi: 'वो सामान खोजें जो हम आपसे छुपा सकते हैं...',
  },
  under100: {
    en: 'Under ₹100',
    hi: '₹100 से कम',
  },
  above500: {
    en: '₹500 & Above',
    hi: '₹500 और अधिक',
  },
  allItems: {
    en: 'All Regrets',
    hi: 'सभी पछतावे',
  },
  electronics: {
    en: 'Electronics (Explosion Hazard)',
    hi: 'इलेक्ट्रॉनिक्स (धमाके का खतरा)',
  },
  snacks: {
    en: 'Junk Food (Mom Watching)',
    hi: 'जंक फूड (मम्मी देख रही हैं)',
  },
  cosmetics: {
    en: 'Cosmetics (Empty Dabbi)',
    hi: 'सौंदर्य प्रसाधन (खाली डब्बी)',
  },
  groceries: {
    en: 'Daily Essentials',
    hi: 'दैनिक ज़रूरतें',
  },
  healthy: {
    en: 'Forced Healthy Stuff',
    hi: 'जबरदस्ती सेहतमंद सामान',
  },
  dragInstruction: {
    en: 'DRAG & DROP items into the 3D Basket on the right! Clicking "Add" is too convenient.',
    hi: 'दाईं ओर 3D टोकरी में सामान खींचकर डालें! बटन दबाना बहुत आसान है।',
  },
  buyNow: {
    en: 'Buy Now',
    hi: 'अभी खरीदें',
  },
  emptyCart: {
    en: 'Empty Cart',
    hi: 'कार्ट खाली करें',
  },
  exitSite: {
    en: 'Exit Website',
    hi: 'वेबसाइट छोड़ें',
  },
  loginBtn: {
    en: 'Torture Login / Account',
    hi: 'लॉगिन / खाता',
  },
  basketTitle: {
    en: '3D Snail Basket',
    hi: '3D स्नेल टोकरी',
  },
  basketCapacity: {
    en: 'Basket Capacity',
    hi: 'टोकरी की क्षमता',
  },
  scrollLocked: {
    en: 'Scrolling Permission Required',
    hi: 'स्क्रॉल करने की अनुमति आवश्यक है',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS;

export function t(key: TranslationKey, lang: Language): string {
  const entry = TRANSLATIONS[key];
  if (lang === 'morse') {
    return toMorse(entry.en);
  }
  return entry[lang];
}

export function translateText(enText: string, hiText: string, lang: Language): string {
  if (lang === 'morse') return toMorse(enText);
  if (lang === 'hi') return hiText;
  return enText;
}
