import { Language } from "@/types";

export const LANGUAGE_META: Record<
  Language,
  { label: string; nativeName: string; speechCode: string }
> = {
  en: { label: "English", nativeName: "English", speechCode: "en-IN" },
  hi: { label: "Hindi", nativeName: "हिन्दी", speechCode: "hi-IN" },
  bn: { label: "Bengali", nativeName: "বাংলা", speechCode: "bn-IN" },
};

export const UI_TEXT = {
  brandTagline: {
    en: "Saathi to Your Future",
    hi: "आपके भविष्य का साथी",
    bn: "আপনার ভবিষ্যতের সাথী",
  },
  nav: {
    home: { en: "Home", hi: "होम", bn: "হোম" },
    recommendations: {
      en: "For You",
      hi: "आपके लिए",
      bn: "আপনার জন্য",
    },
    opportunities: {
      en: "Opportunities For You",
      hi: "आपके लिए अवसर",
      bn: "আপনার জন্য সুযোগ",
    },
    findScholarships: {
      en: "Find Scholarships",
      hi: "छात्रवृत्ति खोजें",
      bn: "বৃত্তি খুঁজুন",
    },
    findInternships: {
      en: "Find Internships",
      hi: "इंटर्नशिप खोजें",
      bn: "ইন্টার্নশিপ খুঁজুন",
    },
    findResearch: {
      en: "Research & Fellowships",
      hi: "रिसर्च और फ़ेलोशिप",
      bn: "রিসার্চ ও ফেলোশিপ",
    },
    findJobs: {
      en: "Find Jobs",
      hi: "नौकरी खोजें",
      bn: "চাকরি খুঁজুন",
    },
    profile: { en: "My Profile", hi: "मेरी प्रोफ़ाइल", bn: "আমার প্রোফাইল" },
    scholarships: { en: "Find Scholarships", hi: "छात्रवृत्ति खोजें", bn: "বৃত্তি খুঁজুন" },
    eligibility: { en: "Eligibility Check", hi: "पात्रता जांच", bn: "যোগ্যতা যাচাই" },
    documents: { en: "Document Checklist", hi: "दस्तावेज़ सूची", bn: "নথিপত্র তালিকা" },
    assistant: { en: "Application Assistant", hi: "आवेदन सहायक", bn: "আবেদন সহায়ক" },
    progress: { en: "My Progress", hi: "मेरी प्रगति", bn: "আমার অগ্রগতি" },
    helpdesk: { en: "Helpdesk Mode", hi: "हेल्पडेस्क मोड", bn: "হেল্পডেস্ক মোড" },
    pro: { en: "FormSaathi Pro", hi: "FormSaathi प्रो", bn: "FormSaathi প্রো" },
    help: { en: "Help & Support", hi: "सहायता", bn: "সাহায্য ও সহায়তা" },
  },
  hero: {
    badge: {
      en: "Voice-First Scholarship Companion • Demo MVP",
      hi: "वॉइस-फर्स्ट छात्रवृत्ति साथी • डेमो MVP",
      bn: "ভয়েস-ফার্স্ট বৃত্তি সাথী • ডেমো MVP",
    },
    title: {
      en: "Hello, Future Scholar!",
      hi: "नमस्ते, भविष्य के विद्वान!",
      bn: "নমস্কার, ভবিষ্যতের মেধাবী!",
    },
    subtitle: {
      en: "Let's find the right scholarship for you.",
      hi: "आइए आपके लिए सही छात्रवृत्ति खोजें।",
      bn: "চলুন আপনার জন্য সঠিক বৃত্তি খুঁজে বের করি।",
    },
    desc: {
      en: "Just speak or type in English, Hindi, or Bengali — I'll guide you through eligibility, documents, and form readiness step by step.",
      hi: "बस बोलें या लिखें — मैं आपको पात्रता, दस्तावेज़ और आवेदन की तैयारी में हर कदम पर मदद करूंगा।",
      bn: "শুধু কথা বলুন বা লিখুন — আমি যোগ্যতা, নথিপত্র এবং আবেদনের প্রস্তুতিতে প্রতিটি ধাপে সাহায্য করব।",
    },
    talkBtn: {
      en: "Talk to FormSaathi",
      hi: "FormSaathi से बात करें",
      bn: "FormSaathi-র সাথে কথা বলুন",
    },
    listeningBtn: {
      en: "Listening... Tap to Stop",
      hi: "सुन रहा हूँ... रोकने के लिए दबाएं",
      bn: "শুনছি... থামাতে ট্যাপ করুন",
    },
    exploreBtn: {
      en: "Explore Demo Scholarships",
      hi: "डेमो छात्रवृत्तियाँ देखें",
      bn: "ডেমো বৃত্তি দেখুন",
    },
  },
  demoBanner: {
    en: "DEMONSTRATION DATA: Scholarships shown below are simulated examples for practice. Always verify live schemes on official portals like scholarships.gov.in.",
    hi: "डेमो डेटा: नीचे दिखाई गई छात्रवृत्तियाँ अभ्यास के लिए सिमुलेटेड उदाहरण हैं। वास्तविक योजनाओं के लिए हमेशा scholarships.gov.in जैसे आधिकारिक पोर्टल देखें।",
    bn: "ডেমো ডেটা: নিচে দেখানো বৃত্তিগুলি অনুশীলনের জন্য সিমুলেটেড উদাহরণ। আসল প্রকল্পের জন্য সর্বদা scholarships.gov.in-এর মতো অফিসিয়াল পোর্টাল দেখুন।",
  },
  privacyBanner: {
    en: "Privacy First: FormSaathi never asks for Aadhaar numbers, bank passwords, or sensitive documents, and never submits forms automatically.",
    hi: "गोपनीयता सर्वोपरि: FormSaathi कभी भी आधार नंबर, बैंक पासवर्ड या संवेदनशील दस्तावेज़ नहीं मांगता और न ही स्वचालित रूप से फॉर्म जमा करता है।",
    bn: "গোপনীয়তা প্রথম: FormSaathi কখনো আধার নম্বর, ব্যাংক পাসওয়ার্ড বা সংবেদনশীল নথি চায় না এবং নিজে থেকে ফর্ম জমা দেয় না।",
  },
  common: {
    checkEligibility: { en: "Check Eligibility", hi: "पात्रता जांचें", bn: "যোগ্যতা যাচাই" },
    viewDetails: { en: "View Details", hi: "विवरण देखें", bn: "বিস্তারিত দেখুন" },
    viewAll: { en: "View All", hi: "सभी देखें", bn: "সব দেখুন" },
    demoTag: { en: "DEMO", hi: "डेमो", bn: "ডেমো" },
    save: { en: "Save", hi: "सहेजें", bn: "সংরক্ষণ করুন" },
    saved: { en: "Saved", hi: "सहेजा गया", bn: "সংরক্ষিত" },
    repeatVoice: { en: "Speak", hi: "सुनें", bn: "শুনুন" },
    stopVoice: { en: "Stop", hi: "रोकें", bn: "থামান" },
    typePlaceholder: {
      en: "Or type your message here...",
      hi: "या यहाँ अपना संदेश लिखें...",
      bn: "অথবা এখানে আপনার বার্তা লিখুন...",
    },
    send: { en: "Send", hi: "भेजें", bn: "পাঠান" },
    confirmYes: { en: "Yes, that's right", hi: "हाँ, यह सही है", bn: "হ্যাঁ, এটাই ঠিক" },
    confirmEdit: { en: "No, let me correct it", hi: "नहीं, मुझे सुधारना है", bn: "না, আমি ঠিক করব" },
  },
  voice: {
    assistantTitle: {
      en: "FormSaathi Assistant",
      hi: "FormSaathi सहायक",
      bn: "FormSaathi সহায়ক",
    },
    onlineStatus: {
      en: "Online • Voice & Text",
      hi: "ऑनलाइन • आवाज़ और टेक्स्ट",
      bn: "অনলাইন • ভয়েস ও টেক্সট",
    },
    speakingStatus: {
      en: "Speaking response...",
      hi: "उत्तर बोल रहा हूँ...",
      bn: "উত্তর বলছি...",
    },
    processingStatus: {
      en: "Processing speech...",
      hi: "आपकी बात समझ रहा हूँ...",
      bn: "আপনার কথা প্রসেস করছি...",
    },
    idleHint: {
      en: "Idle • Tap mic or Alt+M",
      hi: "तैयार • माइक दबाएं या Alt+M",
      bn: "প্রস্তুত • মাইক ট্যাপ করুন বা Alt+M",
    },
    hearingLive: {
      en: "Hearing you:",
      hi: "सुन रहा हूँ:",
      bn: "শুনছি:",
    },
    cancelListening: {
      en: "Cancel",
      hi: "रद्द करें",
      bn: "বাতিল",
    },
    handsFreeOn: {
      en: "Hands-free ON",
      hi: "हैंड्स-फ्री चालू",
      bn: "হ্যান্ডস-ফ্রি চালু",
    },
    handsFreeOff: {
      en: "Hands-free",
      hi: "हैंड्स-फ्री",
      bn: "হ্যান্ডস-ফ্রি",
    },
    autoSpeakOn: {
      en: "Auto-speak ON",
      hi: "ऑटो-स्पीक चालू",
      bn: "অটো-স্পিক চালু",
    },
    autoSpeakOff: {
      en: "Auto-speak OFF",
      hi: "ऑटो-स्पीक बंद",
      bn: "অটো-স্পিক বন্ধ",
    },
    speedSlow: { en: "0.85x Slow", hi: "0.85x धीमा", bn: "0.85x ধীর" },
    speedNormal: { en: "1x Normal", hi: "1x सामान्य", bn: "1x স্বাভাবিক" },
    speedFast: { en: "1.15x Fast", hi: "1.15x तेज़", bn: "1.15x দ্রুত" },
    startMicLabel: {
      en: "Start voice input (Alt+M)",
      hi: "आवाज़ इनपुट शुरू करें (Alt+M)",
      bn: "ভয়েস ইনপুট শুরু করুন (Alt+M)",
    },
    stopMicLabel: {
      en: "Stop listening",
      hi: "सुनना बंद करें",
      bn: "শোনা বন্ধ করুন",
    },
    resetChat: {
      en: "Reset conversation",
      hi: "बातचीत रीसेट करें",
      bn: "কথোপকথন রিসেট করুন",
    },
    copyReply: { en: "Copy", hi: "कॉपी", bn: "কপি" },
    copiedReply: { en: "Copied", hi: "कॉपी हुआ", bn: "কপি হয়েছে" },
    openLink: { en: "Open", hi: "खोलें", bn: "খুলুন" },
    viewDetails: { en: "View", hi: "देखें", bn: "দেখুন" },
    browseScholarships: {
      en: "Browse All Scholarships",
      hi: "सभी छात्रवृत्तियाँ देखें",
      bn: "সব বৃত্তি দেখুন",
    },
    errUnsupported: {
      en: "Voice recognition is not supported in this browser (works best in Chrome/Edge). Please type below.",
      hi: "इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है (Chrome/Edge में सबसे अच्छा काम करता है)। कृपया नीचे टाइप करें।",
      bn: "এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয় (Chrome/Edge-এ সবচেয়ে ভালো কাজ করে)। অনুগ্রহ করে নিচে টাইপ করুন।",
    },
    errDenied: {
      en: "Microphone permission was denied. Please allow microphone access or type your message below.",
      hi: "माइक्रोफ़ोन की अनुमति अस्वीकार की गई। कृपया माइक की अनुमति दें या नीचे टाइप करें।",
      bn: "মাইক্রোফোনের অনুমতি দেওয়া হয়নি। অনুগ্রহ করে মাইক্রোফোন অনুমতি দিন অথবা নিচে টাইপ করুন।",
    },
    errNoSpeech: {
      en: "No speech detected. Tap the microphone and speak clearly, or type below.",
      hi: "कोई आवाज़ सुनाई नहीं दी। माइक दबाकर स्पष्ट बोलें या नीचे टाइप करें।",
      bn: "কোনো কথা শোনা যায়নি। মাইকে ট্যাপ করে স্পষ্ট বলুন অথবা নিচে টাইপ করুন।",
    },
    errNetwork: {
      en: "Speech service needs an active internet connection. Please check your network or type below.",
      hi: "वॉइस सेवा के लिए इंटरनेट कनेक्शन आवश्यक है। नेटवर्क जांचें या नीचे टाइप करें।",
      bn: "ভয়েস পরিষেবার জন্য ইন্টারনেট সংযোগ প্রয়োজন। নেটওয়ার্ক যাচাই করুন বা নিচে টাইপ করুন।",
    },
    errNoAudio: {
      en: "No microphone detected on this device. Please connect a mic or type below.",
      hi: "इस डिवाइस पर कोई माइक्रोफ़ोन नहीं मिला। कृपया माइक जोड़ें या नीचे टाइप करें।",
      bn: "এই ডিভাইসে কোনো মাইক্রোফোন পাওয়া যায়নি। মাইক সংযুক্ত করুন বা নিচে টাইপ করুন।",
    },
    errStart: {
      en: "Could not start microphone. Please type your message below.",
      hi: "माइक्रोफ़ोन शुरू नहीं हो सका। कृपया नीचे अपना संदेश टाइप करें।",
      bn: "মাইক্রোফোন চালু করা যায়নি। অনুগ্রহ করে নিচে টাইপ করুন।",
    },
    errUnclear: {
      en: "Could not hear clearly. Please try again or type below.",
      hi: "स्पष्ट सुनाई नहीं दिया। कृपया फिर से प्रयास करें या नीचे टाइप करें।",
      bn: "স্পষ্ট শোনা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন বা নিচে টাইপ করুন।",
    },
    pageSubtitle: {
      en: "Speak or type naturally in English, Hindi, Hinglish, or Bengali. FormSaathi streams live captions, asks one question at a time, and confirms details before saving.",
      hi: "अंग्रेज़ी, हिन्दी, हिंग्लिश या बांग्ला में सहजता से बोलें या लिखें। FormSaathi लाइव कैप्शन दिखाता है, एक बार में एक प्रश्न पूछता है और सहेजने से पहले पुष्टि करता है।",
      bn: "ইংরেজি, হিন্দি, হিংলিশ বা বাংলায় স্বাভাবিকভাবে বলুন বা লিখুন। FormSaathi লাইভ ক্যাপশন দেখায়, একবারে একটি প্রশ্ন করে এবং সংরক্ষণের আগে নিশ্চিত করে।",
    },
    tryAsking: {
      en: "Try Asking (Click to Send)",
      hi: "पूछकर देखें (भेजने के लिए क्लिक करें)",
      bn: "জিজ্ঞাসা করে দেখুন (পাঠাতে ক্লিক করুন)",
    },
    detectedContext: {
      en: "Detected Student Context",
      hi: "पहचाना गया छात्र विवरण",
      bn: "শনাক্তকৃত শিক্ষার্থীর তথ্য",
    },
    notSetYet: { en: "Not set yet", hi: "अभी सेट नहीं", bn: "এখনো সেট করা হয়নি" },
    ctxCourse: { en: "Course", hi: "कोर्स", bn: "কোর্স" },
    ctxBranch: { en: "Branch", hi: "ब्रांच", bn: "শাখা (Branch)" },
    ctxYear: { en: "Year", hi: "वर्ष", bn: "বর্ষ" },
    ctxInstitution: { en: "Institution", hi: "संस्थान", bn: "প্রতিষ্ঠান" },
    ctxIncome: { en: "Income", hi: "आय", bn: "আয়" },
    ctxState: { en: "State", hi: "राज्य", bn: "রাজ্য" },
    ctxCategory: { en: "Category", hi: "श्रेणी", bn: "ক্যাটাগরি" },
  },
  tips: [
    {
      en: "You can prepare documents for multiple scholarships at the same time so you never miss a deadline!",
      hi: "आप एक ही समय में कई छात्रवृत्तियों के लिए दस्तावेज़ तैयार कर सकते हैं ताकि कोई अंतिम तिथि न छूटे!",
      bn: "আপনি একসাথে একাধিক বৃত্তির জন্য নথিপত্র প্রস্তুত রাখতে পারেন যাতে কোনো শেষ তারিখ মিস না হয়!",
    },
    {
      en: "Keep your college bonafide certificate and family income certificate in a clear PDF folder before applying on official portals.",
      hi: "आधिकारिक पोर्टल पर आवेदन करने से पहले अपना कॉलेज बोनाफाइड और आय प्रमाण पत्र एक स्पष्ट PDF फ़ोल्डर में तैयार रखें।",
      bn: "অফিসিয়াল পোর্টালে আবেদনের আগে আপনার কলেজ বোনাফাইড ও আয়ের শংসাপত্র একটি স্পষ্ট পিডিএফ ফোল্ডারে রাখুন।",
    },
    {
      en: "Never share OTPs, bank passwords, or Aadhaar details with third-party agents. Always apply directly on official government portals.",
      hi: "कभी भी किसी तीसरे पक्ष को OTP, बैंक पासवर्ड या आधार विवरण न दें। हमेशा आधिकारिक सरकारी पोर्टल पर स्वयं आवेदन करें।",
      bn: "কখনোই তৃতীয় পক্ষকে ওটিপি, ব্যাংক পাসওয়ার্ড বা আধার তথ্য দেবেন না। সর্বদা অফিসিয়াল সরকারি পোর্টালে নিজে আবেদন করুন।",
    },
  ],
};

export function t(obj: { en: string; hi: string; bn: string }, lang: Language): string {
  return obj[lang] || obj.en;
}
