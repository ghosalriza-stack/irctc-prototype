/**
 * INTERNATIONALIZATION (i18n) MODULE - BILINGUAL HINDI & ENGLISH
 * Powers real-time language switching across all screens,
 * dynamic text replacement, and multilingual speech synthesis.
 */

const STORAGE_LANG_KEY = 'irctc_app_language';

export const TRANSLATIONS = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',

    // Language Selector
    chooseLanguageTitle: '🌐 Choose Language / भाषा चुनें',
    langEnglish: 'English',
    langHindi: 'हिन्दी',

    // Screen 1: Home
    trainServiceTitle: 'TRAIN',
    bookTicket: 'Book Ticket',
    myBookings: 'My Bookings',
    pnrEnquiry: 'PNR Enquiry',
    lastTransaction: 'Last Transaction',
    upcomingJourney: 'Upcoming Journey',
    cancelTicket: 'Cancel Ticket',
    fileTdr: 'File TDR',
    refundHistory: 'Refund History',
    irctcEWallet: 'IRCTC E-Wallet',
    chartVacancy: 'Chart Vacancy',
    trainSchedule: 'Train Schedule',
    trackYourTrain: 'Track Your Train',
    delhiMetro: 'Delhi Metro',
    luggageBooking: 'Luggage Booking',
    dogCatBooking: 'Dog/Cats Booking',
    infoTitle: 'INFORMATION',
    infoDesc: 'Check arrival/departure time of booked train from <a href="https://www.indianrail.gov.in" target="_blank" style="color: #0284c7; text-decoration: underline;">www.indianrail.gov.in</a>, NTES or 139 for any changes.',

    // Bottom Navigation
    navHome: 'Home',
    navAccount: 'Account',
    navShop: 'Shop',
    navTransactions: 'Transactions',
    navMore: 'More',

    // Screen 2: Search
    trainSearchTitle: 'TRAIN SEARCH',
    fromLabel: 'From',
    toLabel: 'To',
    changeBadge: 'Change ▾',
    classLabel: 'Class',
    quotaLabel: 'Quota',
    allClasses: 'All Classes',
    generalQuota: 'GENERAL',
    depDateLabel: 'Departure Date',
    flexibleWithDate: 'Flexible with Date',
    connectingJourney: 'Connecting Journey Booking',
    concessionLabel: 'Concession | None',
    searchTrainsBtn: 'SEARCH TRAINS',
    recentSearchesTitle: 'Recent Searches',
    favouriteJourneyTitle: 'Favourite Journey',
    viewAllLink: 'View All',
    trainNo: 'Train NO. 12986',
    quotaGn: 'Quota GN',
    mondayDirect: 'Monday (0 Direct)',
    wednesdayDirect: 'Wednesday (0 Direct)',

    // Screen 3: Results
    resultsTitle: 'PUNE JN. TO HOWRAH',
    resultsDirectTitle: 'SEALDAH TO PUNE JN.',
    sliderLabelFirst: '1: Voice',
    sliderLabelLast: '5: Explorer',
    problemStatement: (from, day) => `0 Direct trains found for ${from} on ${day}. Alternative routing paths:`,
    readAloudBtn: 'Read choices aloud',
    readAloudSpeaking: 'Speaking... Tap to stop',
    directTrainsFoundCount: '0 Direct Trains Found',

    // Choices
    choice1Badge: 'Choice 1 • Nearest Available Station',
    choice1Sub: 'Leaves Today with Seats Available',
    choice1Cta: (st) => `Book from ${st}`,
    distanceExpressway: (km, time) => `📍 ${km} km away (${time} via Expressway)`,

    choice2Badge: 'Choice 2 • Next Direct Train',
    choice2Cta: (day) => `Book for ${day}`,
    waitingList: (num) => `Waiting list ${num}`,
    seatsAvailable: (num) => `Seats Available (${num})`,

    choice3Badge: 'Choice 3 • Connecting Route',
    choice3Cta: 'Book Connecting Journey',
    seatsBothTrains: 'Seats on Both Trains',
    connectingSub: (hub, time) => `Two-train route through ${hub} • ${time} comfortable layover`,

    // Class Matrix & Halts
    coachAvailHeader: 'COACH AVAILABILITY & FARE',
    tapClassToSelect: 'TAP CLASS TO SELECT',
    bothTrainsIncluded: 'BOTH TRAINS INCLUDED',
    transferMilestones: 'Connecting Transfer Milestones',
    guaranteedConnection: 'Guaranteed Connection',
    intermediateHalts: 'Intermediate Route Halts',

    // Bottom Fare Bar
    passengerDetailsBtn: 'PASSENGERS DETAILS',
    fareBreakup: 'Fare Breakup ▲',

    // Screen 4: Booking
    passengerDetailsTitle: 'PASSENGER DETAILS',
    unchangedScreenNotice: '🔒 Unchanged screen — Identical for every user',
    boardingStationLabel: 'Boarding Station',
    changeLink: 'Change',
    loyaltyCardTitle: 'IRCTC Co-branded Card Benefits',
    loyaltyCardDesc: '(Pay Less, Earn More: 1% PG Waiver + upto 10% Reward Points)',
    earnPoints: 'Earn Loyalty Points',
    payPoints: 'Pay with Loyalty Points',
    skipPoints: 'Skip',
    selectPassengerTitle: 'Select Passenger',
    addNewPass: '+ Add New',
    addExistingPass: '+ Add Existing',
    childFareNotice: '*Children under 5 years of age shall be carried free and no purchase of any ticket is required.',
    paymentWarning: '⚠️ Payment not connected (Concept Prototype)',
    confirmBookingBtn: 'Confirm Booking',
    selectExistingPassModalTitle: 'SELECT EXISTING PASSENGER',
    selectPassBtn: 'Select Passenger',
    skipPassBtn: 'Skip',

    // Calendar Modal
    calendarModalTitle: (from, to) => `30-Day Direct Trains (${from} → ${to})`,
    calendarHint: 'Tap any date to select',
    blueDirectLegend: 'Blue = Direct train',
    directPill: '● Direct',

    // Voice Script
    spokenScript: (from, day, nearby, nearbyTime, distKm, otherDay, otherTime) =>
      `There is no direct train from ${from} on ${day}. Here are two simple choices. Choice 1: Leave today from nearby ${nearby} at ${nearbyTime}. It is ${distKm} kilometers away, and seats are available. Choice 2: Direct train leaves on ${otherDay} at ${otherTime}.`
  },

  hi: {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',

    // Language Selector
    chooseLanguageTitle: '🌐 Choose Language / भाषा चुनें',
    langEnglish: 'English',
    langHindi: 'हिन्दी',

    // Screen 1: Home
    trainServiceTitle: 'ट्रेन सेवाएँ',
    bookTicket: 'टिकट बुक करें',
    myBookings: 'मेरी बुकिंग',
    pnrEnquiry: 'पीएनआर पूछताछ',
    lastTransaction: 'अंतिम लेन-देन',
    upcomingJourney: 'आगामी यात्रा',
    cancelTicket: 'टिकट रद्द करें',
    fileTdr: 'टीडीआर दाखिल करें',
    refundHistory: 'धनवापसी स्थिति',
    irctcEWallet: 'IRCTC ई-वॉलेट',
    chartVacancy: 'चार्ट रिक्ति',
    trainSchedule: 'ट्रेन समय-सारणी',
    trackYourTrain: 'ट्रेन ट्रैक करें',
    delhiMetro: 'दिल्ली मेट्रो',
    luggageBooking: 'लगेज बुकिंग',
    dogCatBooking: 'पालतू बुकिंग',
    infoTitle: 'आवश्यक सूचना',
    infoDesc: 'बुक की गई ट्रेन के आगमन/प्रस्थान समय की जानकारी <a href="https://www.indianrail.gov.in" target="_blank" style="color: #0284c7; text-decoration: underline;">www.indianrail.gov.in</a>, NTES या 139 पर सत्यापित करें।',

    // Bottom Navigation
    navHome: 'होम',
    navAccount: 'खाता',
    navShop: 'शॉप',
    navTransactions: 'लेन-देन',
    navMore: 'अधिक',

    // Screen 2: Search
    trainSearchTitle: 'ट्रेन खोजें',
    fromLabel: 'कहाँ से',
    toLabel: 'कहाँ तक',
    changeBadge: 'बदलें ▾',
    classLabel: 'श्रेणी (Class)',
    quotaLabel: 'कोटा (Quota)',
    allClasses: 'सभी श्रेणियां',
    generalQuota: 'सामान्य (GENERAL)',
    depDateLabel: 'यात्रा की तारीख',
    flexibleWithDate: 'तारीख में लचीलापन',
    connectingJourney: 'कनेक्टिंग यात्रा बुकिंग',
    concessionLabel: 'रियायत | कोई नहीं',
    searchTrainsBtn: 'ट्रेन खोजें',
    recentSearchesTitle: 'हाल की खोजें',
    favouriteJourneyTitle: 'पसंदीदा यात्रा',
    viewAllLink: 'सभी देखें',
    trainNo: 'ट्रेन संख्या 12986',
    quotaGn: 'कोटा GN',
    mondayDirect: 'सोमवार (0 सीधी ट्रेन)',
    wednesdayDirect: 'बुधवार (0 सीधी ट्रेन)',

    // Screen 3: Results
    resultsTitle: 'पुणे जं. से हावड़ा',
    resultsDirectTitle: 'सियालदह से पुणे जं.',
    sliderLabelFirst: '1: आवाज़ (Voice)',
    sliderLabelLast: '5: एक्सप्लोरर (Explorer)',
    problemStatement: (from, day) => `${day} को ${from} से कोई सीधी ट्रेन नहीं है। 3 वैकल्पिक यात्रा मार्ग:`,
    readAloudBtn: 'विकल्प पढ़कर सुनाएं',
    readAloudSpeaking: 'बोल रहा है... रोकने के लिए टैप करें',
    directTrainsFoundCount: '0 सीधी ट्रेनें मिलीं',

    // Choices
    choice1Badge: 'विकल्प 1 • निकटतम उपलब्ध स्टेशन',
    choice1Sub: 'आज ही रवाना • कन्फ़र्म सीटें उपलब्ध',
    choice1Cta: (st) => `${st} से बुक करें`,
    distanceExpressway: (km, time) => `📍 ${km} किमी दूर (${time} एक्सप्रेसवे द्वारा)`,

    choice2Badge: 'विकल्प 2 • अगली सीधी ट्रेन',
    choice2Cta: (day) => `${day} के लिए बुक करें`,
    waitingList: (num) => `वेटिंग लिस्ट ${num}`,
    seatsAvailable: (num) => `सीटें उपलब्ध (${num})`,

    choice3Badge: 'विकल्प 3 • कनेक्टिंग ट्रेन मार्ग',
    choice3Cta: 'कनेक्टिंग यात्रा बुक करें',
    seatsBothTrains: 'दोनों ट्रेनों में सीटें उपलब्ध',
    connectingSub: (hub, time) => `${hub} होकर दो-ट्रेन मार्ग • ${time} का सुविधाजनक लेओवर`,

    // Class Matrix & Halts
    coachAvailHeader: 'कोच उपलब्धता व किराया',
    tapClassToSelect: 'श्रेणी चुनने के लिए टैप करें',
    bothTrainsIncluded: 'दोनों ट्रेनें शामिल हैं',
    transferMilestones: 'कनेक्टिंग स्टेशन व लेओवर',
    guaranteedConnection: 'गारंटीकृत कनेक्शन',
    intermediateHalts: 'मध्यवर्ती ठहराव (Stops)',

    // Bottom Fare Bar
    passengerDetailsBtn: 'यात्री विवरण भरें',
    fareBreakup: 'किराया विवरण ▲',

    // Screen 4: Booking
    passengerDetailsTitle: 'यात्री विवरण',
    unchangedScreenNotice: '🔒 अपरिवर्तित स्क्रीन — सभी यात्रियों के लिए समान',
    boardingStationLabel: 'बोर्डिंग स्टेशन',
    changeLink: 'बदलें',
    loyaltyCardTitle: 'IRCTC सह-ब्रांडेड कार्ड लाभ',
    loyaltyCardDesc: '(कम खर्च करें, अधिक पाएं: 1% पीजी छूट + 10% तक रिवॉर्ड पॉइंट्स)',
    earnPoints: 'रिवॉर्ड पॉइंट्स कमाएं',
    payPoints: 'रिवॉर्ड पॉइंट्स से भुगतान करें',
    skipPoints: 'छोड़ें (Skip)',
    selectPassengerTitle: 'यात्री का चयन करें',
    addNewPass: '+ नया जोड़ें',
    addExistingPass: '+ मौजूद यात्री जोड़ें',
    childFareNotice: '*5 वर्ष से कम उम्र के बच्चे निःशुल्क यात्रा करेंगे और उनके लिए किसी टिकट की आवश्यकता नहीं है।',
    paymentWarning: '⚠️ भुगतान गेटवे कनेक्ट नहीं है (अवधारणा प्रोटोटाइप)',
    confirmBookingBtn: 'बुकिंग की पुष्टि करें',
    selectExistingPassModalTitle: 'मौजूदा यात्री का चयन करें',
    selectPassBtn: 'यात्री चुनें',
    skipPassBtn: 'छोड़ें (Skip)',

    // Calendar Modal
    calendarModalTitle: (from, to) => `30-दिवसीय सीधी ट्रेनें (${from} → ${to})`,
    calendarHint: 'तारीख चुनने के लिए किसी भी दिन पर टैप करें',
    blueDirectLegend: 'नीला = सीधी ट्रेन उपलब्ध',
    directPill: '● सीधी ट्रेन',

    // Voice Script
    spokenScript: (from, day, nearby, nearbyTime, distKm, otherDay, otherTime) =>
      `${day} को ${from} से कोई सीधी ट्रेन नहीं है। आपके लिए दो सरल विकल्प हैं। पहला विकल्प: आज ही पास के ${nearby} स्टेशन से शाम ${nearbyTime} बजे रवाना हों, जो सड़क मार्ग से ${distKm} किलोमीटर दूर है, इसमें सीटें उपलब्ध हैं। दूसरा विकल्प: ${otherDay} को सीधी ट्रेन सुबह ${otherTime} बजे रवाना होगी।`
  }
};

let currentLanguage = localStorage.getItem(STORAGE_LANG_KEY) || 'en';

export function getLanguage() {
  return currentLanguage;
}

export function setLanguage(lang) {
  if (lang === 'hi' || lang === 'en') {
    currentLanguage = lang;
    localStorage.setItem(STORAGE_LANG_KEY, lang);
  }
}

export function t(key, ...args) {
  const dict = TRANSLATIONS[currentLanguage] || TRANSLATIONS.en;
  const val = dict[key] !== undefined ? dict[key] : (TRANSLATIONS.en[key] || key);
  if (typeof val === 'function') {
    return val(...args);
  }
  return val;
}

export function getStationDisplayName(station) {
  if (!station) return '';
  if (currentLanguage === 'hi') {
    const HINDI_STATION_NAMES = {
      'PUNE': 'पुणे जंक्शन',
      'CSMT': 'मुंबई सीएसएमटी',
      'MMCT': 'मुंबई सेंट्रल',
      'LTT': 'लोकमान्य तिलक टर्मिनस',
      'VAK': 'वरकला शिवगिरी',
      'QLN': 'कोल्लम जंक्शन',
      'TVC': 'तिरुवनंतपुरम सेंट्रल',
      'ERS': 'एर्नाकुलम जंक्शन',
      'CLT': 'कोझिकोड मेन',
      'HWH': 'हावड़ा जंक्शन',
      'SDAH': 'सियालदह (कोलकाता)',
      'SHM': 'शालीमार',
      'SBC': 'केएसआर बेंगलुरु',
      'NGP': 'नागपुर जंक्शन',
      'NDLS': 'नई दिल्ली',
      'MAS': 'चेन्नई सेंट्रल',
      'MAO': 'मडगाँव जंक्शन (गोवा)',
      'HYB': 'हैदराबाद डेक्कन',
      'ADI': 'अहमदाबाद जंक्शन'
    };
    return HINDI_STATION_NAMES[station.code] || station.name;
  }
  return station.name;
}

export function getDayNameDisplay(dateObj) {
  const dayIndex = dateObj.getDay();
  if (currentLanguage === 'hi') {
    const DAYS_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
    return DAYS_HI[dayIndex];
  }
  const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return DAYS_EN[dayIndex];
}

export function getMonthNameDisplay(monthIndex) {
  if (currentLanguage === 'hi') {
    const MONTHS_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
    return MONTHS_HI[monthIndex];
  }
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return MONTHS_EN[monthIndex];
}
