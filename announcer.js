/**
 * OrderAnnouncer — Core multilingual Web Speech API announcement engine.
 * Pure vanilla JavaScript, zero dependencies, no UI.
 *
 * Exposes global `OrderAnnouncer` (and CommonJS `module.exports` for tests).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.OrderAnnouncer = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SUPPORTED_LANGS = ['en', 'hi', 'mr', 'kn', 'ta'];

  var LANG_META = {
    en: { label: 'English', bcp47: ['en-in', 'en-gb', 'en-us', 'en'] },
    hi: { label: 'Hindi', bcp47: ['hi-in', 'hi'] },
    mr: { label: 'Marathi', bcp47: ['mr-in', 'mr'] },
    kn: { label: 'Kannada', bcp47: ['kn-in', 'kn'] },
    ta: { label: 'Tamil', bcp47: ['ta-in', 'ta'] },
  };

  // Numbers 0-10 as words in each language's native script.
  var NUMBERS_0_TO_10 = {
    en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
    hi: ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस'],
    mr: ['शून्य', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ', 'दहा'],
    kn: ['ಸೊನ್ನೆ', 'ಒಂದು', 'ಎರಡು', 'ಮೂರು', 'ನಾಲ್ಕು', 'ಐದು', 'ಆರು', 'ಏಳು', 'ಎಂಟು', 'ಒಂಬತ್ತು', 'ಹತ್ತು'],
    ta: ['பூஜ்யம்', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது', 'பத்து'],
  };

  // Native-script sentence templates and connectors per language.
  var TEMPLATES = {
    en: {
      table: function (t) { return 'Table number ' + t + '.'; },
      tableShort: function (t) { return 'Table ' + t; },
      and: ' and ',
      orderedAt: function (timeStr) { return 'Ordered at ' + timeStr + '.'; },
      batchPrefix: function (count) { return count + ' orders waiting.'; },
      testText: 'Test announcement. Paneer Butter Masala, Table number one.',
      enabledText: 'Announcements enabled.',
    },
    hi: {
      table: function (t) { return 'टेबल नंबर ' + t + '।'; },
      tableShort: function (t) { return 'टेबल ' + t; },
      and: ' और ',
      orderedAt: function (timeStr) { return 'ऑर्डर का समय ' + timeStr + '।'; },
      batchPrefix: function (count) { return count + ' ऑर्डर प्रतीक्षा में हैं।'; },
      testText: 'परीक्षण घोषणा। पनीर बटर मसाला, टेबल नंबर एक।',
      enabledText: 'घोषणाएँ चालू हैं।',
    },
    mr: {
      table: function (t) { return 'टेबल क्रमांक ' + t + '.'; },
      tableShort: function (t) { return 'टेबल ' + t; },
      and: ' आणि ',
      orderedAt: function (timeStr) { return 'ऑर्डरची वेळ ' + timeStr + '.'; },
      batchPrefix: function (count) { return count + ' ऑर्डर प्रतीक्षेत आहेत.'; },
      testText: 'चाचणी घोषणा. पनीर बटर मसाला, टेबल क्रमांक एक.',
      enabledText: 'घोषणा सुरू आहेत.',
    },
    kn: {
      table: function (t) { return 'ಟೇಬಲ್ ಸಂಖ್ಯೆ ' + t + '.'; },
      tableShort: function (t) { return 'ಟೇಬಲ್ ' + t; },
      and: ' ಮತ್ತು ',
      orderedAt: function (timeStr) { return 'ಆರ್ಡರ್ ಸಮಯ ' + timeStr + '.'; },
      batchPrefix: function (count) { return count + ' ಆರ್ಡರ್‌ಗಳು ಕಾಯುತ್ತಿವೆ.'; },
      testText: 'ಪರೀಕ್ಷಾ ಪ್ರಕಟಣೆ. ಪನೀರ್ ಬಟರ್ ಮಸಾಲಾ, ಟೇಬಲ್ ಸಂಖ್ಯೆ ಒಂದು.',
      enabledText: 'ಪ್ರಕಟಣೆಗಳು ಸಕ್ರಿಯವಾಗಿವೆ.',
    },
    ta: {
      table: function (t) { return 'மேசை எண் ' + t + '.'; },
      tableShort: function (t) { return 'மேசை ' + t; },
      and: ' மற்றும் ',
      orderedAt: function (timeStr) { return 'ஆர்டர் நேரம் ' + timeStr + '.'; },
      batchPrefix: function (count) { return count + ' ஆர்டர்கள் காத்திருக்கின்றன.'; },
      testText: 'சோதனை அறிவிப்பு. பனீர் பட்டர் மசாலா, மேசை எண் ஒன்று.',
      enabledText: 'அறிவிப்புகள் இயக்கப்பட்டுள்ளன.',
    },
  };

  // Native-script dictionary for common restaurant dishes.
  // Keys are normalized lowercase strings.
  var ITEM_DICTIONARY = {
    'paneer butter masala': {
      hi: 'पनीर बटर मसाला',
      mr: 'पनीर बटर मसाला',
      kn: 'ಪನೀರ್ ಬಟರ್ ಮಸಾಲಾ',
      ta: 'பனீர் பட்டர் மசாலா',
    },
    'butter naan': {
      hi: 'बटर नान',
      mr: 'बटर नान',
      kn: 'ಬಟರ್ ನಾನ್',
      ta: 'பட்டர் நான்',
    },
    'garlic naan': {
      hi: 'गार्लिक नान',
      mr: 'गार्लिक नान',
      kn: 'ಗಾರ್ಲಿಕ್ ನಾನ್',
      ta: 'பூண்டு நான்',
    },
    'naan': {
      hi: 'नान',
      mr: 'नान',
      kn: 'ನಾನ್',
      ta: 'நான்',
    },
    'tandoori roti': {
      hi: 'तंदूरी रोटी',
      mr: 'तंदूरी रोटी',
      kn: 'ತಂದೂರಿ ರೋಟಿ',
      ta: 'தந்தூரி ரொட்டி',
    },
    'roti': {
      hi: 'रोटी',
      mr: 'पोळी',
      kn: 'ರೋಟಿ',
      ta: 'ரொட்டி',
    },
    'chapati': {
      hi: 'चपाती',
      mr: 'चपाती',
      kn: 'ಚಪಾತಿ',
      ta: 'சப்பாத்தி',
    },
    'dal makhani': {
      hi: 'दाल मखनी',
      mr: 'दाल मखनी',
      kn: 'ದಾಲ್ ಮಖನಿ',
      ta: 'தால் மக்னி',
    },
    'dal tadka': {
      hi: 'दाल तड़का',
      mr: 'दाल तडका',
      kn: 'ದಾಲ್ ತಡ್ಕಾ',
      ta: 'தால் தட்கா',
    },
    'dal fry': {
      hi: 'दाल फ्राई',
      mr: 'दाल फ्राय',
      kn: 'ದಾಲ್ ಫ್ರೈ',
      ta: 'தால் ஃப்ரை',
    },
    'palak paneer': {
      hi: 'पालक पनीर',
      mr: 'पालक पनीर',
      kn: 'ಪಾಲಕ್ ಪನೀರ್',
      ta: 'பாலக் பனீர்',
    },
    'kadai paneer': {
      hi: 'कड़ाही पनीर',
      mr: 'कढई पनीर',
      kn: 'ಕಡಾಯಿ ಪನೀರ್',
      ta: 'கடாய் பனீர்',
    },
    'shahi paneer': {
      hi: 'शाही पनीर',
      mr: 'शाही पनीर',
      kn: 'ಶಾಹಿ ಪನೀರ್',
      ta: 'ஷாஹி பனீர்',
    },
    'matar paneer': {
      hi: 'मटर पनीर',
      mr: 'मटार पनीर',
      kn: 'ಮಟರ್ ಪನೀರ್',
      ta: 'மட்டர் பனீர்',
    },
    'paneer tikka': {
      hi: 'पनीर टिक्का',
      mr: 'पनीर टिक्का',
      kn: 'ಪನೀರ್ ಟಿಕ್ಕಾ',
      ta: 'பனீர் டிக்கா',
    },
    'paneer tikka masala': {
      hi: 'पनीर टिक्का मसाला',
      mr: 'पनीर टिक्का मसाला',
      kn: 'ಪನೀರ್ ಟಿಕ್ಕಾ ಮಸಾಲಾ',
      ta: 'பனீர் டிக்கா மசாலா',
    },
    'butter chicken': {
      hi: 'बटर चिकन',
      mr: 'बटर चिकन',
      kn: 'ಬಟರ್ ಚಿಕನ್',
      ta: 'பட்டர் சிக்கன்',
    },
    'chicken tikka': {
      hi: 'चिकन टिक्का',
      mr: 'चिकन टिक्का',
      kn: 'ಚಿಕನ್ ಟಿಕ್ಕಾ',
      ta: 'சிக்கன் டிக்கா',
    },
    'chicken tikka masala': {
      hi: 'चिकन टिक्का मसाला',
      mr: 'चिकन टिक्का मसाला',
      kn: 'ಚಿಕನ್ ಟಿಕ್ಕಾ ಮಸಾಲಾ',
      ta: 'சிக்கன் டிக்கா மசாலா',
    },
    'chicken biryani': {
      hi: 'चिकन बिरयानी',
      mr: 'चिकन बिर्याणी',
      kn: 'ಚಿಕನ್ ಬಿರಿಯಾನಿ',
      ta: 'சிக்கன் பிரியாணி',
    },
    'veg biryani': {
      hi: 'वेज बिरयानी',
      mr: 'व्हेज बिर्याणी',
      kn: 'ವೆಜ್ ಬಿರಿಯಾನಿ',
      ta: 'வெஜ் பிரியாணி',
    },
    'mutton biryani': {
      hi: 'मटन बिरयानी',
      mr: 'मटण बिर्याणी',
      kn: 'ಮಟನ್ ಬಿರಿಯಾನಿ',
      ta: 'மட்டன் பிரியாணி',
    },
    'jeera rice': {
      hi: 'जीरा राइस',
      mr: 'जिरा राईस',
      kn: 'ಜೀರಾ ರೈಸ್',
      ta: 'சீரக சாதம்',
    },
    'steamed rice': {
      hi: 'स्टीम्ड राइस',
      mr: 'साधा भात',
      kn: 'ಅನ್ನ',
      ta: 'சாதம்',
    },
    'plain rice': {
      hi: 'सादा चावल',
      mr: 'साधा भात',
      kn: 'ಅನ್ನ',
      ta: 'வெள்ளை சாதம்',
    },
    'veg fried rice': {
      hi: 'वेज फ्राइड राइस',
      mr: 'व्हेज फ्राईड राईस',
      kn: 'ವೆಜ್ ಫ್ರೈಡ್ ರೈಸ್',
      ta: 'வெஜ் ஃப்ரைட் ரைஸ்',
    },
    'fried rice': {
      hi: 'फ्राइड राइस',
      mr: 'फ्राईड राईस',
      kn: 'ಫ್ರೈಡ್ ರೈಸ್',
      ta: 'ஃப்ரைட் ரைஸ்',
    },
    'hakka noodles': {
      hi: 'हक्का नूडल्स',
      mr: 'हक्का नूडल्स',
      kn: 'ಹಕ್ಕಾ ನೂಡಲ್ಸ್',
      ta: 'ஹக்கா நூடுல்ஸ்',
    },
    'veg manchurian': {
      hi: 'वेज मंचूरियन',
      mr: 'व्हेज मंचुरियन',
      kn: 'ವೆಜ್ ಮಂಚೂರಿಯನ್',
      ta: 'வெஜ் மஞ்சூரியன்',
    },
    'chilli paneer': {
      hi: 'चिली पनीर',
      mr: 'चिली पनीर',
      kn: 'ಚಿಲ್ಲಿ ಪನೀರ್',
      ta: 'சில்லி பனீர்',
    },
    'masala dosa': {
      hi: 'मसाला डोसा',
      mr: 'मसाला डोसा',
      kn: 'ಮಸಾಲೆ ದೋಸೆ',
      ta: 'மசாலா தோசை',
    },
    'plain dosa': {
      hi: 'सादा डोसा',
      mr: 'साधा डोसा',
      kn: 'ಸಾದಾ ದೋಸೆ',
      ta: 'சாதா தோசை',
    },
    'idli': {
      hi: 'इडली',
      mr: 'इडली',
      kn: 'ಇಡ್ಲಿ',
      ta: 'இட்லி',
    },
    'medu vada': {
      hi: 'मेदू वड़ा',
      mr: 'मेदू वडा',
      kn: 'ಮೆದು ವಡೆ',
      ta: 'மெது வடை',
    },
    'vada': {
      hi: 'वड़ा',
      mr: 'वडा',
      kn: 'ವಡೆ',
      ta: 'வடை',
    },
    'pav bhaji': {
      hi: 'पाव भाजी',
      mr: 'पाव भाजी',
      kn: 'ಪಾವ್ ಭಾಜಿ',
      ta: 'பாவ் பாஜி',
    },
    'vada pav': {
      hi: 'वड़ा पाव',
      mr: 'वडा पाव',
      kn: 'ವಡಾ ಪಾವ್',
      ta: 'வடா பாவ்',
    },
    'chole bhature': {
      hi: 'छोले भटूरे',
      mr: 'छोले भटुरे',
      kn: 'ಛೋಲೆ ಭಟೂರೆ',
      ta: 'சோலே பட்டுரா',
    },
    'samosa': {
      hi: 'समोसा',
      mr: 'समोसा',
      kn: 'ಸಮೋಸಾ',
      ta: 'சமோசா',
    },
    'gulab jamun': {
      hi: 'गुलाब जामुन',
      mr: 'गुलाब जामून',
      kn: 'ಗುಲಾಬ್ ಜಾಮೂನ್',
      ta: 'குலாப் ஜாமுன்',
    },
    'rasmalai': {
      hi: 'रसमलाई',
      mr: 'रसमलाई',
      kn: 'ರಸಮಲೈ',
      ta: 'ரசமலாய்',
    },
    'lassi': {
      hi: 'लस्सी',
      mr: 'लस्सी',
      kn: 'ಲಸ್ಸಿ',
      ta: 'லஸ்ஸி',
    },
    'mango lassi': {
      hi: 'मैंगो लस्सी',
      mr: 'मँगो लस्सी',
      kn: 'ಮ್ಯಾಂಗೋ ಲಸ್ಸಿ',
      ta: 'மாம்பழ லஸ்ஸி',
    },
    'masala chai': {
      hi: 'मसाला चाय',
      mr: 'मसाला चहा',
      kn: 'ಮಸಾಲಾ ಚಹಾ',
      ta: 'மசாலா சாய்',
    },
    'chai': {
      hi: 'चाय',
      mr: 'चहा',
      kn: 'ಚಹಾ',
      ta: 'தேநீர்',
    },
    'tea': {
      hi: 'चाय',
      mr: 'चहा',
      kn: 'ಚಹಾ',
      ta: 'தேநீர்',
    },
    'filter coffee': {
      hi: 'फ़िल्टर कॉफ़ी',
      mr: 'फिल्टर कॉफी',
      kn: 'ಫಿಲ್ಟರ್ ಕಾಫಿ',
      ta: 'பில்டர் காபி',
    },
    'coffee': {
      hi: 'कॉफ़ी',
      mr: 'कॉफी',
      kn: 'ಕಾಫಿ',
      ta: 'காபி',
    },
    'cold coffee': {
      hi: 'कोल्ड कॉफ़ी',
      mr: 'कोल्ड कॉफी',
      kn: 'ಕೋಲ್ಡ್ ಕಾಫಿ',
      ta: 'கோல்ட் காபி',
    },
    'mineral water': {
      hi: 'मिनरल वॉटर',
      mr: 'मिनरल वॉटर',
      kn: 'ಮಿನರಲ್ ವಾಟರ್',
      ta: 'மினரல் வாட்டர்',
    },
    'raita': {
      hi: 'रायता',
      mr: 'रायता',
      kn: 'ರಾಯತ',
      ta: 'ராய்த்தா',
    },
    'papad': {
      hi: 'पापड़',
      mr: 'पापड',
      kn: 'ಹಪ್ಪಳ',
      ta: 'அப்பளம்',
    },
    'veg thali': {
      hi: 'वेज थाली',
      mr: 'व्हेज थाळी',
      kn: 'ವೆಜ್ ಥಾಲಿ',
      ta: 'வெஜ் தாலி',
    },
  };

  // Known voice gender hints (checked with word boundaries; female checked before male).
  var FEMALE_VOICE_HINTS = [
    'heera', 'swara', 'neerja', 'kalpana', 'aarohi', 'sapna', 'pallavi',
    'shruti', 'tanishaa', 'priya', 'ananya', 'asha', 'lekha', 'veena',
    'aditi', 'raveena', 'kanya', 'zira', 'aria', 'jenny', 'hazel',
    'susan', 'libby', 'sonia', 'natasha', 'clara', 'samantha', 'victoria',
    'karen', 'moira', 'tessa', 'fiona', 'female', 'woman', 'girl',
  ];

  var MALE_VOICE_HINTS = [
    'ravi', 'madhur', 'prabhat', 'hemant', 'manohar', 'gagan', 'valluvar',
    'rishi', 'david', 'mark', 'george', 'ryan', 'daniel', 'alex', 'fred',
    'oliver', 'arthur', 'male', 'man', 'boy',
  ];

  var MAX_SERVED_HISTORY = 2000;

  function hasToken(text, token) {
    var escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(?:^|[^a-z])' + escaped + '(?:$|[^a-z])', 'i').test(text);
  }

  function safeParseJson(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_err) {
      return fallback;
    }
  }

  function resolveStorage(customStorage) {
    if (customStorage) return customStorage;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch (_err) {
      return null;
    }
    return null;
  }

  function resolveSpeech(customSpeech) {
    if (customSpeech) return customSpeech;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      return window.speechSynthesis;
    }
    return null;
  }

  function resolveUtteranceClass(CustomClass) {
    if (CustomClass) return CustomClass;
    if (typeof window !== 'undefined' && window.SpeechSynthesisUtterance) {
      return window.SpeechSynthesisUtterance;
    }
    return null;
  }

  function normalizeLang(lang) {
    if (!lang) return 'en';
    var base = String(lang).toLowerCase().split(/[-_]/)[0];
    return SUPPORTED_LANGS.indexOf(base) !== -1 ? base : 'en';
  }

  function formatNumberWord(value, lang) {
    var words = NUMBERS_0_TO_10[lang] || NUMBERS_0_TO_10.en;
    var str = String(value == null ? '' : value).trim();
    if (/^\d+$/.test(str)) {
      var n = parseInt(str, 10);
      if (n >= 0 && n <= 10) {
        return words[n];
      }
    }
    return str;
  }

  function formatTimePhrase(dateInput, lang) {
    var d = dateInput instanceof Date ? dateInput : new Date(dateInput || Date.now());
    if (Number.isNaN(d.getTime())) {
      d = new Date();
    }
    var h24 = d.getHours();
    var m = d.getMinutes();
    var h12 = h24 % 12 || 12;
    var minPadded = m < 10 ? '0' + m : String(m);

    if (lang === 'en') {
      var ampm = h24 >= 12 ? 'PM' : 'AM';
      return h12 + ':' + minPadded + ' ' + ampm;
    }

    var periods = {
      hi: h24 >= 4 && h24 < 12 ? 'सुबह' : h24 >= 12 && h24 < 16 ? 'दोपहर' : h24 >= 16 && h24 < 20 ? 'शाम' : 'रात',
      mr: h24 >= 4 && h24 < 12 ? 'सकाळी' : h24 >= 12 && h24 < 16 ? 'दुपारी' : h24 >= 16 && h24 < 20 ? 'संध्याकाळी' : 'रात्री',
      kn: h24 >= 4 && h24 < 12 ? 'ಬೆಳಿಗ್ಗೆ' : h24 >= 12 && h24 < 16 ? 'ಮಧ್ಯಾಹ್ನ' : h24 >= 16 && h24 < 20 ? 'ಸಂಜೆ' : 'ರಾತ್ರಿ',
      ta: h24 >= 4 && h24 < 12 ? 'காலை' : h24 >= 12 && h24 < 16 ? 'மதியம்' : h24 >= 16 && h24 < 20 ? 'மாலை' : 'இரவு',
    };

    var p = periods[lang] || '';
    if (lang === 'hi') {
      return m === 0 ? p + ' ' + h12 + ' बजे' : p + ' ' + h12 + ' बजकर ' + m + ' मिनट';
    }
    if (lang === 'mr') {
      return m === 0 ? p + ' ' + h12 + ' वाजता' : p + ' ' + h12 + ' वाजून ' + m + ' मिनिटे';
    }
    if (lang === 'kn') {
      return m === 0 ? p + ' ' + h12 + ' ಗಂಟೆ' : p + ' ' + h12 + ' ಗಂಟೆ ' + m + ' ನಿಮಿಷ';
    }
    if (lang === 'ta') {
      return m === 0 ? p + ' ' + h12 + ' மணி' : p + ' ' + h12 + ' மணி ' + m + ' நிமிடம்';
    }
    return h12 + ':' + minPadded;
  }

  function translateItemName(item, lang) {
    if (lang !== 'en' && item.names && typeof item.names[lang] === 'string' && item.names[lang].trim()) {
      return item.names[lang].trim();
    }
    var baseName = String(item.name || '').trim();
    if (lang === 'en' || !baseName) {
      return baseName;
    }
    var dictEntry = ITEM_DICTIONARY[baseName.toLowerCase()];
    if (dictEntry && dictEntry[lang]) {
      return dictEntry[lang];
    }
    return baseName;
  }

  function formatItemsList(items, lang) {
    var tpl = TEMPLATES[lang] || TEMPLATES.en;
    var parts = items.map(function (item) {
      var qty = Number(item.qty || 1);
      var name = translateItemName(item, lang);
      return qty > 1 ? qty + ' ' + name : name;
    });

    if (parts.length === 0) return '';
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return parts[0] + tpl.and + parts[1];
    return parts.slice(0, -1).join(', ') + tpl.and + parts[parts.length - 1];
  }

  /**
   * Core OrderAnnouncer class.
   * @param {Object} [options]
   */
  function OrderAnnouncer(options) {
    options = options || {};

    this.restaurantId = String(options.restaurantId || 'default');
    this.lang = normalizeLang(options.lang || 'en');
    this.repeatMs = Math.max(5000, Number(options.repeatMs) || 60000);
    this.rate = Number(options.rate) > 0 ? Number(options.rate) : 1.0;
    this.pitch = Number(options.pitch) > 0 ? Number(options.pitch) : 1.0;
    this.preferredGender = options.preferredGender || null;
    this.spikeThreshold = Number(options.spikeThreshold) > 0 ? Number(options.spikeThreshold) : 10;
    this.maxMerge = Number(options.maxMerge) > 0 ? Number(options.maxMerge) : 5;
    this.maxRetries = Number.isFinite(options.maxRetries) ? Number(options.maxRetries) : 2;
    this.watchdogMs = Number(options.watchdogMs) > 0 ? Number(options.watchdogMs) : 0; // 0 = auto per utterance

    this._storage = resolveStorage(options.storage);
    this._speech = resolveSpeech(options.speechSynthesis);
    this._Utterance = resolveUtteranceClass(options.UtteranceClass);

    this._listeners = Object.create(null);
    this._orders = new Map(); // id -> normalized order record
    this._servedIds = []; // ordered list of served/cancelled ids for dedupe + persistence
    this._servedSet = new Set();
    this._seq = 0;

    this._voiceURIByLang = Object.create(null);
    this._voices = [];
    this._voicesLoaded = false;

    this._running = options.autoStart !== false;
    this._online = typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? navigator.onLine
      : true;

    this._completedCount = 0;
    this._failedCount = 0;
    this._needsUserGesture = false;

    this._isSpeaking = false;
    this._currentBatch = null; // { orders, isRepeat, isMerged, retryCount, text, isTest, runId, cancelReason }
    this._currentUtterance = null; // strong reference to prevent Chrome GC bug
    this._utteranceSeq = 0;
    this._watchdogTimer = null;
    this._pumpTimer = null;
    this._retryTimer = null;
    this._voiceCheckTimers = [];

    this._loadPersistedState();
    this._bindEnvironment();
    this._refreshVoices();

    if (this._running && this._orders.size > 0) {
      this._schedulePump(50);
    }
  }

  OrderAnnouncer.SUPPORTED_LANGS = SUPPORTED_LANGS.slice();
  OrderAnnouncer.LANG_META = LANG_META;
  OrderAnnouncer.ITEM_DICTIONARY = ITEM_DICTIONARY;
  OrderAnnouncer.NUMBERS_0_TO_10 = NUMBERS_0_TO_10;

  OrderAnnouncer.prototype._storageKey = function (suffix) {
    return 'bitbyte_announcer_' + this.restaurantId + '_' + suffix;
  };

  OrderAnnouncer.prototype._loadPersistedState = function () {
    if (!this._storage) return;

    var prefs = safeParseJson(this._storage.getItem(this._storageKey('prefs')), null);
    if (prefs && typeof prefs === 'object') {
      if (prefs.lang) this.lang = normalizeLang(prefs.lang);
      if (prefs.voiceURIByLang && typeof prefs.voiceURIByLang === 'object') {
        this._voiceURIByLang = prefs.voiceURIByLang;
      }
      if (typeof prefs.rate === 'number' && prefs.rate > 0) {
        this.rate = prefs.rate;
      }
      if (typeof prefs.repeatMs === 'number' && prefs.repeatMs >= 5000) {
        this.repeatMs = prefs.repeatMs;
      }
      if (typeof prefs.running === 'boolean') {
        this._running = prefs.running;
      }
      if (typeof prefs.completedCount === 'number') {
        this._completedCount = prefs.completedCount;
      }
      if (typeof prefs.failedCount === 'number') {
        this._failedCount = prefs.failedCount;
      }
    }

    var served = safeParseJson(this._storage.getItem(this._storageKey('served')), []);
    if (Array.isArray(served)) {
      for (var i = 0; i < served.length; i++) {
        var sid = String(served[i]);
        if (!this._servedSet.has(sid)) {
          this._servedSet.add(sid);
          this._servedIds.push(sid);
        }
      }
    }

    var orders = safeParseJson(this._storage.getItem(this._storageKey('orders')), []);
    if (Array.isArray(orders)) {
      var now = Date.now();
      for (var j = 0; j < orders.length; j++) {
        var o = orders[j];
        if (!o || !o.id) continue;
        var id = String(o.id);
        if (this._servedSet.has(id)) continue;
        o.id = id;
        o.seq = ++this._seq;
        // On reload, ensure nextAnnounceAt is finite
        if (typeof o.nextAnnounceAt !== 'number') {
          o.nextAnnounceAt = now;
        }
        this._orders.set(id, o);
      }
    }
  };

  OrderAnnouncer.prototype._persistOrders = function () {
    if (!this._storage) return;
    try {
      this._storage.setItem(
        this._storageKey('orders'),
        JSON.stringify(Array.from(this._orders.values()))
      );
      this._storage.setItem(
        this._storageKey('served'),
        JSON.stringify(this._servedIds.slice(-MAX_SERVED_HISTORY))
      );
      this._persistPrefs();
    } catch (_err) {
      // Ignore storage quota or private-mode errors
    }
  };

  OrderAnnouncer.prototype._persistPrefs = function () {
    if (!this._storage) return;
    try {
      this._storage.setItem(
        this._storageKey('prefs'),
        JSON.stringify({
          lang: this.lang,
          voiceURIByLang: this._voiceURIByLang,
          rate: this.rate,
          repeatMs: this.repeatMs,
          running: this._running,
          completedCount: this._completedCount,
          failedCount: this._failedCount,
        })
      );
    } catch (_err) {
      // Ignore storage errors
    }
  };

  OrderAnnouncer.prototype._bindEnvironment = function () {
    var self = this;

    if (this._speech) {
      this._onVoicesChanged = function () {
        self._refreshVoices();
      };
      if (typeof this._speech.addEventListener === 'function') {
        this._speech.addEventListener('voiceschanged', this._onVoicesChanged);
      } else {
        this._speech.onvoiceschanged = this._onVoicesChanged;
      }

      // Delayed re-checks for browsers that populate voices asynchronously without firing voiceschanged reliably
      [250, 1000, 2500].forEach(function (delay) {
        var t = setTimeout(function () {
          self._refreshVoices();
        }, delay);
        self._voiceCheckTimers.push(t);
      });
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      this._onOnline = function () {
        self._online = true;
        self._emit('net', { online: true });
        self._emitStatus();
        if (self._running) {
          self._schedulePump(50);
        }
      };
      this._onOffline = function () {
        self._online = false;
        self._emit('net', { online: false });
        self._emitStatus();
      };
      window.addEventListener('online', this._onOnline);
      window.addEventListener('offline', this._onOffline);
    }
  };

  OrderAnnouncer.prototype.destroy = function () {
    this.stop();
    for (var i = 0; i < this._voiceCheckTimers.length; i++) {
      clearTimeout(this._voiceCheckTimers[i]);
    }
    this._voiceCheckTimers = [];

    if (this._speech && this._onVoicesChanged) {
      if (typeof this._speech.removeEventListener === 'function') {
        this._speech.removeEventListener('voiceschanged', this._onVoicesChanged);
      } else if (this._speech.onvoiceschanged === this._onVoicesChanged) {
        this._speech.onvoiceschanged = null;
      }
    }

    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      if (this._onOnline) window.removeEventListener('online', this._onOnline);
      if (this._onOffline) window.removeEventListener('offline', this._onOffline);
    }
    this._listeners = Object.create(null);
  };

  OrderAnnouncer.prototype.on = function (event, fn) {
    if (typeof fn !== 'function') return function () {};
    if (!this._listeners[event]) {
      this._listeners[event] = [];
    }
    this._listeners[event].push(fn);
    var self = this;
    return function () {
      var list = self._listeners[event];
      if (!list) return;
      var idx = list.indexOf(fn);
      if (idx !== -1) list.splice(idx, 1);
    };
  };

  OrderAnnouncer.prototype._emit = function (event, payload) {
    var list = this._listeners[event];
    if (!list || list.length === 0) return;
    var snapshot = list.slice();
    for (var i = 0; i < snapshot.length; i++) {
      try {
        snapshot[i](payload);
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) {
          console.error('[OrderAnnouncer] listener error on "' + event + '":', err);
        }
      }
    }
  };

  /**
   * Detect voice gender ('Female' | 'Male' | 'Unknown') by known voice names & hints.
   * Checks female hints before male hints so "Female" does not match "male".
   */
  OrderAnnouncer.prototype.genderOf = function (voice) {
    if (!voice) return 'Unknown';
    var name = String((voice.name || '') + ' ' + (voice.voiceURI || '')).toLowerCase();
    for (var i = 0; i < FEMALE_VOICE_HINTS.length; i++) {
      if (hasToken(name, FEMALE_VOICE_HINTS[i])) return 'Female';
    }
    for (var j = 0; j < MALE_VOICE_HINTS.length; j++) {
      if (hasToken(name, MALE_VOICE_HINTS[j])) return 'Male';
    }
    return 'Unknown';
  };

  OrderAnnouncer.prototype._refreshVoices = function () {
    if (!this._speech || typeof this._speech.getVoices !== 'function') {
      this._voices = [];
      this._voicesLoaded = true;
      return;
    }
    var list = this._speech.getVoices() || [];
    this._voices = Array.prototype.slice.call(list);
    if (this._voices.length > 0) {
      this._voicesLoaded = true;
    }

    var statusByLang = Object.create(null);
    for (var i = 0; i < SUPPORTED_LANGS.length; i++) {
      var code = SUPPORTED_LANGS[i];
      statusByLang[code] = this.voices(code).length > 0 ? 'ready' : (this._voicesLoaded ? 'missing' : 'checking');
    }

    this._emit('voices', {
      lang: this.lang,
      voices: this.voices(this.lang),
      statusByLang: statusByLang,
    });
    this._emitStatus();
  };

  /**
   * Returns available voices for `lang` (or all voices if lang is omitted).
   * Prefers on-device voices (`localService === true`) when offline.
   */
  OrderAnnouncer.prototype.voices = function (lang) {
    var all = this._voices || [];
    var target = lang ? normalizeLang(lang) : null;
    var filtered = target
      ? all.filter(function (v) {
          var vLang = String(v.lang || '').toLowerCase().replace('_', '-');
          return vLang === target || vLang.indexOf(target + '-') === 0;
        })
      : all.slice();

    var isOffline = !this._online;
    var self = this;
    return filtered.slice().sort(function (a, b) {
      // Offline: prefer localService voices first
      if (isOffline && Boolean(a.localService) !== Boolean(b.localService)) {
        return a.localService ? -1 : 1;
      }
      // Prefer exact -IN locale (e.g. en-IN, hi-IN, mr-IN, kn-IN, ta-IN)
      var aIn = String(a.lang || '').toLowerCase().indexOf('-in') !== -1 ? 0 : 1;
      var bIn = String(b.lang || '').toLowerCase().indexOf('-in') !== -1 ? 0 : 1;
      if (aIn !== bIn) return aIn - bIn;

      // Prefer preferredGender if set
      if (self.preferredGender) {
        var pref = String(self.preferredGender).toLowerCase();
        var aMatch = self.genderOf(a).toLowerCase() === pref ? 0 : 1;
        var bMatch = self.genderOf(b).toLowerCase() === pref ? 0 : 1;
        if (aMatch !== bMatch) return aMatch - bMatch;
      }
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  };

  OrderAnnouncer.prototype.getSelectedVoice = function (lang) {
    var target = normalizeLang(lang || this.lang);
    var langVoices = this.voices(target);
    var savedId = this._voiceURIByLang[target];

    if (savedId && langVoices.length > 0) {
      for (var i = 0; i < langVoices.length; i++) {
        if (langVoices[i].voiceURI === savedId || langVoices[i].name === savedId) {
          if (this._online || langVoices[i].localService !== false) {
            return langVoices[i];
          }
          // Offline and saved voice is cloud-only: check if an on-device voice exists
          var hasLocal = langVoices.some(function (v) { return v.localService === true; });
          if (!hasLocal) {
            return langVoices[i];
          }
          break;
        }
      }
    }

    if (langVoices.length > 0) {
      // If preferredGender is specified, pick matching gender or fall back sensibly to first
      if (this.preferredGender) {
        var pref = String(this.preferredGender).toLowerCase();
        for (var j = 0; j < langVoices.length; j++) {
          if (this.genderOf(langVoices[j]).toLowerCase() === pref) {
            return langVoices[j];
          }
        }
      }
      return langVoices[0];
    }

    return null;
  };

  OrderAnnouncer.prototype._getStatusSnapshot = function () {
    var langVoices = this.voices(this.lang);
    var selectedVoice = this.getSelectedVoice(this.lang);
    var voiceStatus = langVoices.length > 0
      ? 'ready'
      : (this._voicesLoaded ? 'no-voice' : 'checking');

    var statusByLang = Object.create(null);
    for (var i = 0; i < SUPPORTED_LANGS.length; i++) {
      var code = SUPPORTED_LANGS[i];
      var count = this.voices(code).length;
      statusByLang[code] = count > 0 ? 'ready' : (this._voicesLoaded ? 'missing' : 'checking');
    }

    return {
      running: this._running,
      speaking: this._isSpeaking,
      lang: this.lang,
      voice: selectedVoice,
      voiceStatus: voiceStatus,
      statusByLang: statusByLang,
      online: this._online,
      pendingCount: this._orders.size,
      completedCount: this._completedCount,
      failedCount: this._failedCount,
      needsUserGesture: this._needsUserGesture,
      repeatMs: this.repeatMs,
      effectiveRepeatMs: this._getEffectiveRepeatMs(),
    };
  };

  OrderAnnouncer.prototype._emitStatus = function () {
    this._emit('status', this._getStatusSnapshot());
  };

  OrderAnnouncer.prototype._emitOrders = function () {
    this._emit('orders', {
      orders: this.list(),
      stats: {
        pending: this._orders.size,
        completed: this._completedCount,
        failed: this._failedCount,
      },
    });
  };

  OrderAnnouncer.prototype._getEffectiveRepeatMs = function () {
    var count = this._orders.size;
    if (count <= 0) return this.repeatMs;
    return Math.max(this.repeatMs, count * 5000);
  };

  /**
   * Returns a snapshot array of active unserved orders (oldest first).
   */
  OrderAnnouncer.prototype.list = function () {
    return Array.from(this._orders.values()).sort(function (a, b) {
      return a.addedAt - b.addedAt || a.seq - b.seq;
    });
  };

  /**
   * Builds the announcement text for a single order in the active (or specified) language.
   */
  OrderAnnouncer.prototype.formatOrderText = function (order, lang) {
    var target = normalizeLang(lang || this.lang);
    var tpl = TEMPLATES[target] || TEMPLATES.en;
    var tableWord = formatNumberWord(order.table, target);
    var itemsText = formatItemsList(order.items, target);
    var timeStr = formatTimePhrase(order.orderedAt, target);

    return tpl.table(tableWord) + ' ' + itemsText + '. ' + tpl.orderedAt(timeStr);
  };

  /**
   * Builds merged announcement text for a burst of up to 5 orders.
   */
  OrderAnnouncer.prototype.formatMergedText = function (orders, lang) {
    if (orders.length === 1) {
      return this.formatOrderText(orders[0], lang);
    }
    var target = normalizeLang(lang || this.lang);
    var tpl = TEMPLATES[target] || TEMPLATES.en;
    var parts = [tpl.batchPrefix(orders.length)];
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      var tableWord = formatNumberWord(o.table, target);
      var itemsText = formatItemsList(o.items, target);
      parts.push(tpl.tableShort(tableWord) + ': ' + itemsText + '.');
    }
    return parts.join(' ');
  };

  /**
   * Adds a new order to the engine. Deduplicates against active and already-served IDs.
   * @param {Object} rawOrder { id, table, orderedAt, items: [{ name, qty, names? }] }
   * @returns {boolean} true if accepted, false if duplicate or invalid
   */
  OrderAnnouncer.prototype.addOrder = function (rawOrder) {
    if (!rawOrder || rawOrder.id == null || rawOrder.id === '') {
      this._emit('warn', { message: 'Order is missing an id.', payload: rawOrder });
      return false;
    }

    var id = String(rawOrder.id);

    if (this._servedSet.has(id)) {
      this._emit('dup', { id: id, reason: 'already_served' });
      return false;
    }

    if (this._orders.has(id)) {
      this._emit('dup', { id: id, reason: 'already_active' });
      return false;
    }

    var table = rawOrder.table != null && rawOrder.table !== '' ? String(rawOrder.table).trim() : null;
    var items = Array.isArray(rawOrder.items)
      ? rawOrder.items
          .filter(function (it) { return it && String(it.name || '').trim() !== ''; })
          .map(function (it) {
            return {
              name: String(it.name).trim(),
              qty: Math.max(1, Number(it.qty || 1) || 1),
              names: it.names && typeof it.names === 'object' ? it.names : undefined,
            };
          })
      : [];

    if (!table || items.length === 0) {
      this._emit('warn', { message: 'Order requires table and at least one item.', payload: rawOrder });
      return false;
    }

    var orderedAt = rawOrder.orderedAt ? new Date(rawOrder.orderedAt).getTime() : Date.now();
    if (Number.isNaN(orderedAt)) orderedAt = Date.now();

    var now = Date.now();
    var record = {
      id: id,
      table: table,
      orderedAt: orderedAt,
      items: items,
      addedAt: now,
      seq: ++this._seq,
      announcedCount: 0,
      lastAttemptAt: 0,
      nextAnnounceAt: now,
    };

    this._orders.set(id, record);
    this._persistOrders();
    this._emitOrders();
    this._emitQueue();
    this._emitStatus();

    if (this._running && !this._isSpeaking) {
      this._schedulePump(0);
    }
    return true;
  };

  /**
   * Marks an order as served or cancelled. Stops it immediately even if speaking right now.
   * Also remembers the ID if served arrives before the order itself.
   */
  OrderAnnouncer.prototype.markServed = function (rawId) {
    if (rawId == null || rawId === '') return false;
    var id = String(rawId);

    if (!this._servedSet.has(id)) {
      this._servedSet.add(id);
      this._servedIds.push(id);
      if (this._servedIds.length > MAX_SERVED_HISTORY) {
        var removed = this._servedIds.shift();
        this._servedSet.delete(removed);
      }
    }

    var existing = this._orders.get(id) || null;
    if (existing) {
      this._orders.delete(id);
      this._completedCount += 1;
    }

    // If this order is in the currently speaking batch, stop immediately (or remove from batch).
    if (this._isSpeaking && this._currentBatch && !this._currentBatch.isTest) {
      var remaining = this._currentBatch.orders.filter(function (o) {
        return o.id !== id;
      });
      if (remaining.length !== this._currentBatch.orders.length) {
        this._currentBatch.orders = remaining;
        if (remaining.length === 0) {
          this._cancelCurrentSpeech('served');
        }
      }
    }

    this._persistOrders();
    this._emit('served', { id: id, order: existing });
    this._emitOrders();
    this._emitQueue();
    this._emitStatus();

    if (this._running && !this._isSpeaking) {
      this._schedulePump(0);
    }
    return Boolean(existing);
  };

  OrderAnnouncer.prototype.start = function () {
    this._needsUserGesture = false;
    if (this._running) {
      if (!this._isSpeaking) this._schedulePump(0);
      this._emitStatus();
      return this;
    }
    this._running = true;
    this._persistPrefs();
    this._emitStatus();
    this._schedulePump(0);
    return this;
  };

  OrderAnnouncer.prototype.stop = function () {
    this._running = false;
    if (this._pumpTimer) {
      clearTimeout(this._pumpTimer);
      this._pumpTimer = null;
    }
    if (this._isSpeaking) {
      this._cancelCurrentSpeech('stop');
    }
    this._persistPrefs();
    this._emitStatus();
    return this;
  };

  OrderAnnouncer.prototype.setLang = function (lang) {
    var next = normalizeLang(lang);
    var changed = next !== this.lang;
    this.lang = next;
    this._persistPrefs();
    this._emit('voices', {
      lang: this.lang,
      voices: this.voices(this.lang),
      statusByLang: this._getStatusSnapshot().statusByLang,
    });
    this._emitStatus();

    // If an order is currently speaking and language changed, cancel and replay immediately in new language.
    if (changed && this._isSpeaking && this._currentBatch && !this._currentBatch.isTest) {
      this._replayCurrentBatch();
    }
    return this;
  };

  OrderAnnouncer.prototype.setVoice = function (voiceOrURI) {
    if (!voiceOrURI) {
      delete this._voiceURIByLang[this.lang];
    } else if (typeof voiceOrURI === 'string' && /^(female|male)$/i.test(voiceOrURI.trim())) {
      this.preferredGender = voiceOrURI.trim().toLowerCase();
      delete this._voiceURIByLang[this.lang];
    } else if (typeof voiceOrURI === 'string') {
      this._voiceURIByLang[this.lang] = voiceOrURI;
    } else if (voiceOrURI.voiceURI || voiceOrURI.name) {
      this._voiceURIByLang[this.lang] = voiceOrURI.voiceURI || voiceOrURI.name;
    }
    this._persistPrefs();
    this._emitStatus();

    // If an order is currently speaking, cancel and replay with the new voice without losing it.
    if (this._isSpeaking && this._currentBatch && !this._currentBatch.isTest) {
      this._replayCurrentBatch();
    }
    return this;
  };

  OrderAnnouncer.prototype.setRate = function (rate) {
    var n = Number(rate);
    if (Number.isFinite(n) && n > 0) {
      this.rate = Math.min(2.5, Math.max(0.5, n));
      this._persistPrefs();
      this._emitStatus();
    }
    return this;
  };

  /**
   * Updates the announcement repeat interval (in ms, minimum 5000ms).
   * Reschedules active pending reminders so shorter intervals take effect promptly.
   */
  OrderAnnouncer.prototype.setRepeatMs = function (ms) {
    var n = Number(ms);
    if (!Number.isFinite(n) || n < 5000) {
      n = Math.max(5000, n || 60000);
    }
    this.repeatMs = Math.round(n);

    var now = Date.now();
    var effective = this._getEffectiveRepeatMs();
    this._orders.forEach(function (order) {
      if (order.lastAttemptAt > 0) {
        var targetAt = order.lastAttemptAt + effective;
        order.nextAnnounceAt = Math.max(now, targetAt);
      }
    });

    this._persistOrders();
    this._emitOrders();
    this._emitQueue();
    this._emitStatus();

    if (this._running && !this._isSpeaking) {
      this._schedulePump(0);
    }
    return this;
  };

  /**
   * Speaks a quick test announcement in the active language & voice.
   */
  OrderAnnouncer.prototype.test = function (customText) {
    this._needsUserGesture = false;
    var tpl = TEMPLATES[this.lang] || TEMPLATES.en;
    var text = typeof customText === 'string' && customText.trim()
      ? customText.trim()
      : tpl.testText;

    if (this._isSpeaking) {
      // Cancel current speech; any uncompleted order remains in _orders and re-pumps right after test.
      this._cancelCurrentSpeech('test');
    }

    this._speakUtterance({
      orders: [],
      isRepeat: false,
      isMerged: false,
      isTest: true,
      retryCount: 0,
      text: text,
    });
    return this;
  };

  OrderAnnouncer.prototype._replayCurrentBatch = function () {
    if (!this._currentBatch) return;
    var orders = this._currentBatch.orders.filter(this._isActiveOrder.bind(this));
    var isRepeat = this._currentBatch.isRepeat;
    this._cancelCurrentSpeech('reconfigure');
    if (orders.length > 0 && this._running) {
      this._speakBatch(orders, isRepeat, 0);
    }
  };

  OrderAnnouncer.prototype._isActiveOrder = function (order) {
    return Boolean(order && this._orders.has(order.id) && !this._servedSet.has(order.id));
  };

  OrderAnnouncer.prototype._getDueQueue = function (now) {
    var newOrders = [];
    var repeatOrders = [];
    this._orders.forEach(function (order) {
      if (order.nextAnnounceAt > now) return;
      if (order.announcedCount === 0) {
        newOrders.push(order);
      } else {
        repeatOrders.push(order);
      }
    });

    newOrders.sort(function (a, b) {
      return a.addedAt - b.addedAt || a.seq - b.seq;
    });
    repeatOrders.sort(function (a, b) {
      return a.nextAnnounceAt - b.nextAnnounceAt || a.addedAt - b.addedAt || a.seq - b.seq;
    });

    return newOrders.concat(repeatOrders);
  };

  OrderAnnouncer.prototype._emitQueue = function () {
    var due = this._getDueQueue(Date.now());
    this._emit('queue', {
      queue: due.map(function (o) { return o.id; }),
      waitingCount: due.length,
    });
  };

  OrderAnnouncer.prototype._schedulePump = function (delayMs) {
    if (this._pumpTimer) {
      clearTimeout(this._pumpTimer);
      this._pumpTimer = null;
    }
    if (!this._running) return;
    var self = this;
    this._pumpTimer = setTimeout(function () {
      self._pumpTimer = null;
      self._pump();
    }, Math.max(0, delayMs || 0));
  };

  OrderAnnouncer.prototype._pump = function () {
    if (!this._running || this._isSpeaking) return;
    if (this._orders.size === 0) return;

    var now = Date.now();
    var due = this._getDueQueue(now);

    if (due.length === 0) {
      // Schedule next wake-up at earliest nextAnnounceAt
      var earliest = Infinity;
      this._orders.forEach(function (o) {
        if (o.nextAnnounceAt < earliest) earliest = o.nextAnnounceAt;
      });
      if (Number.isFinite(earliest)) {
        this._schedulePump(Math.max(100, earliest - now));
      }
      return;
    }

    // Offline without any local voice for selected lang -> wait until back online
    var selectedVoice = this.getSelectedVoice(this.lang);
    if (!this._online && selectedVoice && selectedVoice.localService === false && this.voices(this.lang).every(function (v) { return !v.localService; })) {
      return;
    }

    // Priority: new orders before repeat reminders.
    // During a spike (> 10 waiting), merge up to 5 orders into one utterance.
    var batchOrders;
    if (due.length > this.spikeThreshold) {
      batchOrders = due.slice(0, this.maxMerge);
    } else {
      batchOrders = [due[0]];
    }

    var isRepeat = batchOrders.every(function (o) { return o.announcedCount > 0; });
    this._speakBatch(batchOrders, isRepeat, 0);
  };

  OrderAnnouncer.prototype._speakBatch = function (orders, isRepeat, retryCount) {
    var activeOrders = orders.filter(this._isActiveOrder.bind(this));
    if (activeOrders.length === 0) {
      this._schedulePump(0);
      return;
    }

    var text = this.formatMergedText(activeOrders, this.lang);
    this._speakUtterance({
      orders: activeOrders,
      isRepeat: Boolean(isRepeat),
      isMerged: activeOrders.length > 1,
      isTest: false,
      retryCount: retryCount || 0,
      text: text,
    });
  };

  OrderAnnouncer.prototype._clearWatchdog = function () {
    if (this._watchdogTimer) {
      clearTimeout(this._watchdogTimer);
      this._watchdogTimer = null;
    }
    if (this._retryTimer) {
      clearTimeout(this._retryTimer);
      this._retryTimer = null;
    }
  };

  OrderAnnouncer.prototype._cancelCurrentSpeech = function (reason) {
    this._clearWatchdog();
    if (this._currentBatch) {
      this._currentBatch.cancelReason = reason || 'cancel';
    }
    this._utteranceSeq += 1;
    this._isSpeaking = false;
    this._currentBatch = null;
    this._currentUtterance = null;
    if (this._speech && typeof this._speech.cancel === 'function') {
      try {
        this._speech.cancel();
      } catch (_err) {
        // Ignore cancel errors
      }
    }
  };

  OrderAnnouncer.prototype._speakUtterance = function (batch) {
    var self = this;
    var runId = ++this._utteranceSeq;
    batch.runId = runId;
    batch.cancelReason = null;

    var voice = this.getSelectedVoice(this.lang);
    var langMeta = LANG_META[this.lang] || LANG_META.en;
    var bcpLang = (voice && voice.lang) || langMeta.bcp47[0];

    this._isSpeaking = true;
    this._currentBatch = batch;

    this._emit('speaking', {
      utteranceText: batch.text,
      orders: batch.orders.slice(),
      lang: this.lang,
      voice: voice,
      isMerged: batch.isMerged,
      isRepeat: batch.isRepeat,
      isTest: batch.isTest,
    });
    this._emitStatus();

    if (!this._speech || !this._Utterance) {
      this._handleUtteranceFailure(batch, runId, new Error('Web Speech API (speechSynthesis) is not supported in this environment.'));
      return;
    }

    var utt = new this._Utterance(batch.text);
    utt.lang = bcpLang;
    utt.rate = this.rate;
    utt.pitch = this.pitch;
    if (voice) {
      utt.voice = voice;
    }

    // Retain strong reference so Chrome does not GC utterance before onend fires.
    this._currentUtterance = utt;

    var settled = false;
    var finishSuccess = function () {
      if (settled || runId !== self._utteranceSeq || batch.cancelReason) return;
      settled = true;
      self._clearWatchdog();
      self._isSpeaking = false;
      self._currentBatch = null;
      self._currentUtterance = null;

      if (!batch.isTest) {
        var now = Date.now();
        var effectiveRepeat = self._getEffectiveRepeatMs();
        var completedOrders = [];
        for (var i = 0; i < batch.orders.length; i++) {
          var o = self._orders.get(batch.orders[i].id);
          if (!o) continue;
          o.announcedCount += 1;
          o.lastAttemptAt = now;
          o.nextAnnounceAt = now + effectiveRepeat;
          completedOrders.push(o);
        }
        self._persistOrders();
        self._emit('announced', {
          orders: completedOrders,
          lang: self.lang,
          voice: voice,
          isMerged: batch.isMerged,
          isRepeat: batch.isRepeat,
        });
        self._emitOrders();
        self._emitQueue();
      }
      self._emitStatus();
      if (self._running) {
        self._schedulePump(50);
      }
    };

    var finishError = function (err) {
      if (settled || runId !== self._utteranceSeq || batch.cancelReason) return;
      settled = true;
      self._clearWatchdog();
      self._handleUtteranceFailure(batch, runId, err);
    };

    utt.onend = function () {
      finishSuccess();
    };
    utt.onerror = function (ev) {
      var errName = (ev && ev.error) || 'speech-error';
      if (errName === 'canceled' || errName === 'interrupted') {
        if (batch.cancelReason) return;
      }
      finishError(ev || new Error(errName));
    };

    var timeoutMs = this.watchdogMs > 0
      ? this.watchdogMs
      : Math.max(12000, Math.min(45000, batch.text.length * 180));

    this._watchdogTimer = setTimeout(function () {
      if (settled || runId !== self._utteranceSeq || batch.cancelReason) return;
      settled = true;
      if (self._speech && typeof self._speech.cancel === 'function') {
        try {
          self._speech.cancel();
        } catch (_err) {
          // Ignore
        }
      }
      self._handleUtteranceFailure(batch, runId, new Error('watchdog-timeout'));
    }, timeoutMs);

    try {
      this._speech.speak(utt);
    } catch (err) {
      finishError(err);
    }
  };

  OrderAnnouncer.prototype._handleUtteranceFailure = function (batch, runId, err) {
    if (runId !== this._utteranceSeq) return;

    this._isSpeaking = false;
    this._currentBatch = null;
    this._currentUtterance = null;

    var errCode = err && (err.error || err.message || String(err));

    if (errCode === 'not-allowed') {
      this._needsUserGesture = true;
      this._emit('warn', {
        message: 'Audio playback blocked until a user click ("Enable announcements" or "Test voice").',
        code: 'not-allowed',
      });
      this._emitStatus();
      return;
    }

    if (batch.isTest) {
      this._emit('failed', {
        orders: [],
        error: errCode,
        retryCount: batch.retryCount,
        gaveUpRound: true,
        isTest: true,
      });
      this._emitStatus();
      if (this._running) this._schedulePump(50);
      return;
    }

    // Retry up to maxRetries (default 2) before giving up for this round.
    if (batch.retryCount < this.maxRetries) {
      this._emit('failed', {
        orders: batch.orders.slice(),
        error: errCode,
        retryCount: batch.retryCount + 1,
        gaveUpRound: false,
      });
      this._emitStatus();
      var self = this;
      var retryDelay = this.watchdogMs > 0 ? Math.min(50, this.watchdogMs) : 250;
      this._retryTimer = setTimeout(function () {
        self._retryTimer = null;
        if (!self._running) return;
        self._speakBatch(batch.orders, batch.isRepeat, batch.retryCount + 1);
      }, retryDelay);
      return;
    }

    // Exhausted retries for this round: keep orders active and re-schedule for next round.
    var now = Date.now();
    var effectiveRepeat = this._getEffectiveRepeatMs();
    for (var i = 0; i < batch.orders.length; i++) {
      var o = this._orders.get(batch.orders[i].id);
      if (!o) continue;
      o.lastAttemptAt = now;
      o.nextAnnounceAt = now + effectiveRepeat;
    }
    this._failedCount += batch.orders.length;
    this._persistOrders();

    this._emit('failed', {
      orders: batch.orders.slice(),
      error: errCode,
      retryCount: batch.retryCount,
      gaveUpRound: true,
    });
    this._emitOrders();
    this._emitQueue();
    this._emitStatus();

    if (this._running) {
      this._schedulePump(100);
    }
  };

  return OrderAnnouncer;
});
