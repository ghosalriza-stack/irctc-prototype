/**
 * SAMPLE DATA FOR DESIGN-REDESIGN PROTOTYPE
 * Note: All data here is synthetic sample data for prototype demonstration.
 * Labeled as "Sample data" throughout the application.
 */

export const SAMPLE_STATIONS = [
  { code: 'VAK', name: 'Varkala Sivagiri', city: 'Varkala', state: 'Kerala', lat: 8.7335, lng: 76.7164 },
  { code: 'QLN', name: 'Kollam Junction', city: 'Kollam', state: 'Kerala', lat: 8.8872, lng: 76.5956 },
  { code: 'TVC', name: 'Thiruvananthapuram Central', city: 'Trivandrum', state: 'Kerala', lat: 8.4875, lng: 76.9525 },
  { code: 'ERS', name: 'Ernakulam Junction', city: 'Kochi', state: 'Kerala', lat: 9.9676, lng: 76.2909 },
  { code: 'CLT', name: 'Kozhikode', city: 'Calicut', state: 'Kerala', lat: 11.2480, lng: 75.7844 },
  { code: 'SBC', name: 'KSR Bengaluru City', city: 'Bengaluru', state: 'Karnataka', lat: 12.9781, lng: 77.5696 },
  { code: 'MAS', name: 'Chennai Central', city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { code: 'HWH', name: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal', lat: 22.5830, lng: 88.3426 },
  { code: 'SDAH', name: 'Sealdah', city: 'Kolkata', state: 'West Bengal', lat: 22.5670, lng: 88.3712 },
  { code: 'PUNE', name: 'Pune Junction', city: 'Pune', state: 'Maharashtra', lat: 18.5289, lng: 73.8744 },
  { code: 'CSMT', name: 'Mumbai CSMT', city: 'Mumbai', state: 'Maharashtra', lat: 18.9400, lng: 72.8353 },
  { code: 'NDLS', name: 'New Delhi', city: 'New Delhi', state: 'Delhi', lat: 28.6430, lng: 77.2194 },
  { code: 'MAO', name: 'Madgaon Junction', city: 'Goa', state: 'Goa', lat: 15.2736, lng: 73.9788 },
  { code: 'HYB', name: 'Hyderabad Deccan', city: 'Hyderabad', state: 'Telangana', lat: 17.3924, lng: 78.4682 },
  { code: 'ADI', name: 'Ahmedabad Junction', city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.6006 }
];

// Helper mapping for city-level matching (e.g. Kolkata includes HWH and SDAH)
export const CITY_STATION_MAP = {
  'Kolkata': ['HWH', 'SDAH'],
  'HWH': ['HWH', 'SDAH'],
  'SDAH': ['HWH', 'SDAH'],
  'Mumbai': ['CSMT'],
  'Trivandrum': ['TVC'],
  'Kollam': ['QLN'],
  'Varkala': ['VAK'],
  'Bengaluru': ['SBC'],
  'Pune': ['PUNE']
};

/**
 * Sample Trains
 * daysOfWeek: 0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu, 5 = Fri, 6 = Sat
 */
export const SAMPLE_TRAINS = [
  // 1. Direct Train from Varkala to Kolkata (Runs ONLY on Saturdays)
  {
    trainNumber: '12659',
    trainName: 'GURUDEV SF EXPRESS',
    fromStation: 'VAK',
    toStation: 'HWH',
    departureTime: '06:05',
    arrivalTime: '13:45',
    duration: '55h 40m',
    daysOfWeek: [6], // Saturday only! (Wednesday has NO direct train)
    fares: { SL: 845, '3A': 2225, '2A': 3240 },
    classes: ['SL', '3A', '2A']
  },

  // 2. Direct Train from Nearby Station Kollam (QLN) to Kolkata (Runs Mon, Wed, Fri)
  {
    trainNumber: '22641',
    trainName: 'SHALIMAR SF EXPRESS',
    fromStation: 'QLN',
    toStation: 'HWH',
    departureTime: '18:10',
    arrivalTime: '00:30',
    duration: '54h 20m',
    daysOfWeek: [1, 3, 5], // Monday, Wednesday, Friday!
    fares: { SL: 835, '3A': 2195, '2A': 3190 },
    classes: ['SL', '3A', '2A']
  },

  // 3. Direct Train from Nearby Station Trivandrum (TVC) to Kolkata (Runs Tue, Thu, Sun)
  {
    trainNumber: '12512',
    trainName: 'RAPTISAGAR SUPERFAST',
    fromStation: 'TVC',
    toStation: 'HWH',
    departureTime: '06:15',
    arrivalTime: '12:35',
    duration: '54h 20m',
    daysOfWeek: [0, 2, 4], // Sun, Tue, Thu
    fares: { SL: 855, '3A': 2250, '2A': 3280 },
    classes: ['SL', '3A', '2A']
  },

  // 4. Connecting Leg 1: Varkala (VAK) to Bengaluru (SBC) (Runs Daily!)
  {
    trainNumber: '16525',
    trainName: 'KANYAKUMARI BENGALURU EXP',
    fromStation: 'VAK',
    toStation: 'SBC',
    departureTime: '07:30',
    arrivalTime: '21:15',
    duration: '13h 45m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6], // Daily
    fares: { SL: 395, '3A': 1080, '2A': 1540 },
    classes: ['SL', '3A', '2A']
  },

  // 5. Connecting Leg 2: Bengaluru (SBC) to Kolkata (HWH) (Runs Daily!)
  {
    trainNumber: '12864',
    trainName: 'HOWRAH SUPERFAST EXPRESS',
    fromStation: 'SBC',
    toStation: 'HWH',
    departureTime: '23:55',
    arrivalTime: '06:55',
    duration: '31h 00m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6], // Daily
    fares: { SL: 685, '3A': 1810, '2A': 2630 },
    classes: ['SL', '3A', '2A']
  },

  // 6. Direct Reference Train: Pune (PUNE) to Sealdah (SDAH) / Howrah (Daily)
  {
    trainNumber: '12129',
    trainName: 'AZAD HIND EXP',
    fromStation: 'PUNE',
    toStation: 'SDAH',
    departureTime: '18:35',
    arrivalTime: '05:25',
    duration: '34h 50m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6], // Daily
    fares: { SL: 760, '3A': 2010, '2A': 2930 },
    classes: ['SL', '3A', '2A']
  },

  // 7. Alternative Pune to Howrah: Duronto Exp
  {
    trainNumber: '12221',
    trainName: 'PUNE HOWRAH DURONTO',
    fromStation: 'PUNE',
    toStation: 'HWH',
    departureTime: '15:15',
    arrivalTime: '19:50',
    duration: '28h 35m',
    daysOfWeek: [1, 6], // Mon, Sat
    fares: { SL: 820, '3A': 2350, '2A': 3450 },
    classes: ['SL', '3A', '2A']
  },

  // 8. New Delhi to Kolkata (NDLS -> HWH) Rajdhani
  {
    trainNumber: '12302',
    trainName: 'HOWRAH RAJDHANI',
    fromStation: 'NDLS',
    toStation: 'HWH',
    departureTime: '16:55',
    arrivalTime: '09:55',
    duration: '17h 00m',
    daysOfWeek: [0, 1, 2, 3, 5, 6],
    fares: { '3A': 2550, '2A': 3650 },
    classes: ['3A', '2A']
  },

  // 9. Mumbai to Goa (CSMT -> MAO) Mandovi Exp
  {
    trainNumber: '10103',
    trainName: 'MANDOVI EXPRESS',
    fromStation: 'CSMT',
    toStation: 'MAO',
    departureTime: '07:10',
    arrivalTime: '19:10',
    duration: '12h 00m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 375, '3A': 1020, '2A': 1460 },
    classes: ['SL', '3A', '2A']
  },

  // 10. Ernakulam to Bengaluru (ERS -> SBC) Intercity
  {
    trainNumber: '12678',
    trainName: 'ERNAKULAM BENGALURU EXP',
    fromStation: 'ERS',
    toStation: 'SBC',
    departureTime: '09:10',
    arrivalTime: '19:50',
    duration: '10h 40m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 345, '3A': 920, '2A': 1320 },
    classes: ['SL', '3A', '2A']
  },

  // 11. Chennai to New Delhi (MAS -> NDLS) Tamil Nadu Express
  {
    trainNumber: '12621',
    trainName: 'TAMIL NADU EXPRESS',
    fromStation: 'MAS',
    toStation: 'NDLS',
    departureTime: '22:00',
    arrivalTime: '06:30',
    duration: '32h 30m',
    daysOfWeek: [1, 3, 5, 6], // Mon, Wed, Fri, Sat
    fares: { SL: 790, '3A': 2080, '2A': 3040 },
    classes: ['SL', '3A', '2A']
  },

  // 12. Chennai to New Delhi (MAS -> NDLS) Grand Trunk Express
  {
    trainNumber: '12615',
    trainName: 'GRAND TRUNK EXPRESS',
    fromStation: 'MAS',
    toStation: 'NDLS',
    departureTime: '17:40',
    arrivalTime: '05:05',
    duration: '35h 25m',
    daysOfWeek: [0, 2, 4], // Sun, Tue, Thu
    fares: { SL: 780, '3A': 2050, '2A': 2990 },
    classes: ['SL', '3A', '2A']
  },

  // 13. New Delhi to Chennai (NDLS -> MAS) Tamil Nadu Express
  {
    trainNumber: '12622',
    trainName: 'TAMIL NADU EXPRESS',
    fromStation: 'NDLS',
    toStation: 'MAS',
    departureTime: '21:05',
    arrivalTime: '06:15',
    duration: '33h 10m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 790, '3A': 2080, '2A': 3040 },
    classes: ['SL', '3A', '2A']
  },

  // 14. Chennai to Bengaluru (MAS -> SBC) Brindavan Express
  {
    trainNumber: '12639',
    trainName: 'BRINDAVAN EXPRESS',
    fromStation: 'MAS',
    toStation: 'SBC',
    departureTime: '07:40',
    arrivalTime: '13:40',
    duration: '06h 00m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 190, '3A': 540, '2A': 780 },
    classes: ['SL', '3A', '2A']
  },

  // 15. Bengaluru to New Delhi (SBC -> NDLS) Karnataka Express
  {
    trainNumber: '12627',
    trainName: 'KARNATAKA EXPRESS',
    fromStation: 'SBC',
    toStation: 'NDLS',
    departureTime: '19:20',
    arrivalTime: '09:00',
    duration: '37h 40m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 840, '3A': 2210, '2A': 3230 },
    classes: ['SL', '3A', '2A']
  },

  // 16. Mumbai to New Delhi (CSMT -> NDLS) Rajdhani
  {
    trainNumber: '12951',
    trainName: 'MUMBAI RAJDHANI',
    fromStation: 'CSMT',
    toStation: 'NDLS',
    departureTime: '17:00',
    arrivalTime: '08:32',
    duration: '15h 32m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { '3A': 2450, '2A': 3550 },
    classes: ['3A', '2A']
  },

  // 17. Pune to New Delhi (PUNE -> NDLS) Goa Express
  {
    trainNumber: '12779',
    trainName: 'GOA EXPRESS',
    fromStation: 'PUNE',
    toStation: 'NDLS',
    departureTime: '04:30',
    arrivalTime: '06:25',
    duration: '25h 55m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 650, '3A': 1720, '2A': 2510 },
    classes: ['SL', '3A', '2A']
  },

  // 18. Hyderabad to New Delhi (HYB -> NDLS) Telangana Exp
  {
    trainNumber: '12723',
    trainName: 'TELANGANA EXPRESS',
    fromStation: 'HYB',
    toStation: 'NDLS',
    departureTime: '06:00',
    arrivalTime: '07:40',
    duration: '25h 40m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 670, '3A': 1770, '2A': 2590 },
    classes: ['SL', '3A', '2A']
  },

  // 19. Ahmedabad to New Delhi (ADI -> NDLS) Ashram Exp
  {
    trainNumber: '12915',
    trainName: 'ASHRAM EXPRESS',
    fromStation: 'ADI',
    toStation: 'NDLS',
    departureTime: '19:15',
    arrivalTime: '10:00',
    duration: '14h 45m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 440, '3A': 1180, '2A': 1710 },
    classes: ['SL', '3A', '2A']
  },

  // 20. Mumbai to Kolkata (CSMT -> HWH) Gitanjali Exp
  {
    trainNumber: '12859',
    trainName: 'GITANJALI EXPRESS',
    fromStation: 'CSMT',
    toStation: 'HWH',
    departureTime: '06:00',
    arrivalTime: '12:30',
    duration: '30h 30m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 710, '3A': 1880, '2A': 2750 },
    classes: ['SL', '3A', '2A']
  },

  // 21. Trivandrum to Chennai (TVC -> MAS) Chennai Mail
  {
    trainNumber: '12624',
    trainName: 'CHENNAI MAIL',
    fromStation: 'TVC',
    toStation: 'MAS',
    departureTime: '15:00',
    arrivalTime: '07:45',
    duration: '16h 45m',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    fares: { SL: 460, '3A': 1220, '2A': 1770 },
    classes: ['SL', '3A', '2A']
  }
];

/**
 * Deterministic Sample Seat Status Generator for the next 30 days
 * Generates realistic "Available 24", "Waiting list 6", or "Not available"
 * guarantees consistency without random jitter across re-renders.
 */
export function getSampleSeatStatus(trainNumber, dateStr, trainClass) {
  // Hash function for repeatable pseudo-random status
  const key = `${trainNumber}-${dateStr}-${trainClass}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash << 5) - hash + key.charCodeAt(i);
    hash |= 0;
  }
  const positiveHash = Math.abs(hash);
  const mod = positiveHash % 100;

  if (mod < 60) {
    const seats = (positiveHash % 42) + 5;
    return {
      statusType: 'AVAILABLE',
      text: `Available ${seats}`,
      shortText: `AVL ${seats}`,
      numericValue: seats,
      code: 'AVL',
      isAvailable: true
    };
  } else if (mod < 88) {
    const wl = (positiveHash % 19) + 1;
    return {
      statusType: 'WAITING_LIST',
      text: `Waiting list ${wl}`,
      shortText: `WL ${wl}`,
      numericValue: wl,
      code: 'WL',
      isAvailable: false
    };
  } else {
    return {
      statusType: 'REGRET',
      text: 'Not available',
      shortText: 'NOT AVL',
      numericValue: 0,
      code: 'REGRET',
      isAvailable: false
    };
  }
}

/**
 * Distance & Drive Time Estimation
 * Uses Haversine distance with road winding coefficient (1.25x)
 * and 45 km/h average local speed.
 */
export function calculateStationDistance(fromStationCode, toStationCode) {
  const s1 = SAMPLE_STATIONS.find(s => s.code === fromStationCode);
  const s2 = SAMPLE_STATIONS.find(s => s.code === toStationCode);
  if (!s1 || !s2) return { distanceKm: 0, travelMinutes: 0, travelTimeFormatted: '0 mins' };

  if (s1.code === s2.code) {
    return { distanceKm: 0, travelMinutes: 0, travelTimeFormatted: '0 mins' };
  }

  const R = 6371; // Earth radius in km
  const dLat = (s2.lat - s1.lat) * (Math.PI / 180);
  const dLng = (s2.lng - s1.lng) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(s1.lat * (Math.PI / 180)) * Math.cos(s2.lat * (Math.PI / 180)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightLineDistance = R * c;

  // Road factor approx 1.25 for Indian highways / local roads
  const roadKm = Math.round(straightLineDistance * 1.25);
  // Estimate travel time: ~45 km/h avg road speed for nearby transfers
  const minutes = Math.max(15, Math.round((roadKm / 45) * 60));

  let timeString = '';
  if (minutes < 60) {
    timeString = `${minutes} minutes`;
  } else {
    const hrs = Math.floor(minutes / 60);
    const rem = minutes % 60;
    timeString = rem > 0 ? `${hrs}h ${rem}m` : `${hrs} hours`;
  }

  return {
    distanceKm: roadKm,
    travelMinutes: minutes,
    travelTimeFormatted: timeString
  };
}

/**
 * Predefined Nearby Station clusters
 * For realistic prototype recommendations
 */
export const NEARBY_STATIONS_MAP = {
  'VAK': [
    { code: 'QLN', name: 'Kollam Junction', note: 'Nearest major junction north' },
    { code: 'TVC', name: 'Thiruvananthapuram Central', note: 'Capital junction south' }
  ],
  'QLN': [
    { code: 'VAK', name: 'Varkala Sivagiri', note: 'Coastal station south' },
    { code: 'TVC', name: 'Thiruvananthapuram Central', note: 'Capital junction' }
  ],
  'TVC': [
    { code: 'VAK', name: 'Varkala Sivagiri', note: 'Coastal station north' },
    { code: 'QLN', name: 'Kollam Junction', note: 'Major junction north' }
  ],
  'MAS': [
    { code: 'SBC', name: 'KSR Bengaluru City', note: 'Major junction west' },
    { code: 'HYB', name: 'Hyderabad Deccan', note: 'Connected hub' }
  ],
  'PUNE': [
    { code: 'CSMT', name: 'Mumbai CSMT', note: 'Major terminal 3 hrs away' }
  ],
  'CSMT': [
    { code: 'PUNE', name: 'Pune Junction', note: 'Major hub 3 hrs away' }
  ],
  'SDAH': [
    { code: 'HWH', name: 'Howrah Junction', note: 'Twin terminal across the river' }
  ],
  'HWH': [
    { code: 'SDAH', name: 'Sealdah', note: 'Twin terminal across the river' }
  ]
};

/**
 * Returns nearby stations for any station code, falling back to closest coordinates
 */
export function getNearbyStations(stationCode) {
  if (NEARBY_STATIONS_MAP[stationCode] && NEARBY_STATIONS_MAP[stationCode].length > 0) {
    return NEARBY_STATIONS_MAP[stationCode];
  }

  const current = SAMPLE_STATIONS.find(s => s.code === stationCode);
  if (!current) return [];

  const others = SAMPLE_STATIONS
    .filter(s => s.code !== stationCode)
    .map(s => {
      const dist = calculateStationDistance(stationCode, s.code);
      return {
        code: s.code,
        name: s.name,
        distanceKm: dist.distanceKm,
        travelTimeFormatted: dist.travelTimeFormatted,
        travelMinutes: dist.travelMinutes
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return others.slice(0, 2).map(o => ({
    code: o.code,
    name: o.name,
    note: `${o.travelTimeFormatted} away`
  }));
}

