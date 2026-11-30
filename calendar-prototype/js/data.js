/**
 * INDIAN RAILWAYS STATIONS & ROUTING KNOWLEDGE BASE
 * Includes precise coordinates, road distances between key station pairs,
 * and 30-day direct train schedules.
 */

export const SAMPLE_STATIONS = [
  // Maharashtra
  { code: 'PUNE', name: 'Pune Junction', city: 'Pune', state: 'Maharashtra', lat: 18.5289, lng: 73.8744 },
  { code: 'CSMT', name: 'Mumbai CSMT', city: 'Mumbai', state: 'Maharashtra', lat: 18.9401, lng: 72.8353 },
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', lat: 18.9696, lng: 72.8193 },
  { code: 'LTT', name: 'Lokmanya Tilak Terminus', city: 'Mumbai', state: 'Maharashtra', lat: 19.0691, lng: 72.8906 },

  // Kerala
  { code: 'VAK', name: 'Varkala Sivagiri', city: 'Varkala', state: 'Kerala', lat: 8.7335, lng: 76.7164 },
  { code: 'QLN', name: 'Kollam Junction', city: 'Kollam', state: 'Kerala', lat: 8.8853, lng: 76.5960 },
  { code: 'TVC', name: 'Thiruvananthapuram Central', city: 'Trivandrum', state: 'Kerala', lat: 8.4870, lng: 76.9528 },
  { code: 'ERS', name: 'Ernakulam Junction', city: 'Kochi', state: 'Kerala', lat: 9.9678, lng: 76.2898 },
  { code: 'CLT', name: 'Kozhikode Main', city: 'Calicut', state: 'Kerala', lat: 11.2483, lng: 75.7839 },

  // West Bengal
  { code: 'HWH', name: 'Howrah Junction (Kolkata)', city: 'Kolkata', state: 'West Bengal', lat: 22.5839, lng: 88.3426 },
  { code: 'SDAH', name: 'Sealdah (Kolkata)', city: 'Kolkata', state: 'West Bengal', lat: 22.5675, lng: 88.3712 },
  { code: 'SHM', name: 'Shalimar (Kolkata)', city: 'Kolkata', state: 'West Bengal', lat: 22.5562, lng: 88.3182 },

  // Karnataka & Central Hubs
  { code: 'SBC', name: 'KSR Bengaluru City', city: 'Bengaluru', state: 'Karnataka', lat: 12.9784, lng: 77.5694 },
  { code: 'NGP', name: 'Nagpur Junction', city: 'Nagpur', state: 'Maharashtra', lat: 21.1528, lng: 79.0882 },

  // Delhi NCR & Tamil Nadu
  { code: 'NDLS', name: 'New Delhi', city: 'Delhi', state: 'Delhi', lat: 28.6429, lng: 77.2195 },
  { code: 'MAS', name: 'Mgr Chennai Central', city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2757 }
];

/**
 * Verified Road Distances & Travel Times between Nearby Hub Stations
 */
export const NEARBY_STATION_DISTANCES = {
  // Pune to Mumbai
  'PUNE_CSMT': {
    distanceKm: 148,
    travelTimeFormatted: '3h 17m',
    routeVia: 'Mumbai–Pune Expressway',
    description: '148 km away • 3h 17m via Mumbai–Pune Expressway'
  },
  'PUNE_MMCT': {
    distanceKm: 152,
    travelTimeFormatted: '3h 25m',
    routeVia: 'Mumbai–Pune Expressway',
    description: '152 km away • 3h 25m via Mumbai–Pune Expressway'
  },
  'PUNE_LTT': {
    distanceKm: 142,
    travelTimeFormatted: '3h 05m',
    routeVia: 'Mumbai–Pune Expressway',
    description: '142 km away • 3h 05m via Mumbai–Pune Expressway'
  },

  // Varkala to Kollam & Trivandrum
  'VAK_QLN': {
    distanceKm: 36,
    travelTimeFormatted: '50 min',
    routeVia: 'NH 66',
    description: '36 km away • 50 min via NH 66'
  },
  'VAK_TVC': {
    distanceKm: 44,
    travelTimeFormatted: '1h 10m',
    routeVia: 'NH 66',
    description: '44 km away • 1h 10m via NH 66'
  },

  // Kozhikode to Ernakulam & Kollam
  'CLT_ERS': {
    distanceKm: 178,
    travelTimeFormatted: '4h 10m',
    routeVia: 'NH 66',
    description: '178 km away • 4h 10m via NH 66'
  },
  'CLT_QLN': {
    distanceKm: 240,
    travelTimeFormatted: '5h 30m',
    routeVia: 'NH 66',
    description: '240 km away • 5h 30m via NH 66'
  },
  'ERS_QLN': {
    distanceKm: 140,
    travelTimeFormatted: '3h 20m',
    routeVia: 'NH 66',
    description: '140 km away • 3h 20m via NH 66'
  },

  // Kolkata Hubs
  'SDAH_HWH': {
    distanceKm: 5,
    travelTimeFormatted: '20 min',
    routeVia: 'MG Road',
    description: '5 km away • 20 min via MG Road'
  },
  'HWH_SHM': {
    distanceKm: 6,
    travelTimeFormatted: '22 min',
    routeVia: 'Foreshore Road',
    description: '6 km away • 22 min via Foreshore Road'
  }
};

/**
 * Get logical nearby major station code for an origin
 */
export function getLogicalNearbyStationCode(originCode) {
  const map = {
    PUNE: 'CSMT',
    CSMT: 'PUNE',
    MMCT: 'CSMT',
    LTT: 'CSMT',
    VAK: 'QLN',
    QLN: 'VAK',
    TVC: 'QLN',
    CLT: 'ERS',
    ERS: 'QLN',
    HWH: 'SDAH',
    SDAH: 'HWH',
    SHM: 'HWH',
    NDLS: 'CSMT',
    SBC: 'MAS',
    MAS: 'SBC',
    NGP: 'PUNE'
  };
  return map[originCode.toUpperCase()] || 'CSMT';
}

/**
 * Get station metadata
 */
export function getStationByCode(code) {
  return SAMPLE_STATIONS.find(s => s.code.toUpperCase() === code.toUpperCase()) || {
    code: code.toUpperCase(),
    name: code.toUpperCase(),
    city: code.toUpperCase(),
    state: 'India',
    lat: 19.0,
    lng: 75.0
  };
}

/**
 * Search stations by code, name, or city
 */
export function searchStations(query) {
  if (!query) return SAMPLE_STATIONS.slice(0, 8);
  const q = query.toLowerCase().trim();
  return SAMPLE_STATIONS.filter(s =>
    s.name.toLowerCase().includes(q) ||
    s.code.toLowerCase().includes(q) ||
    s.city.toLowerCase().includes(q)
  );
}

/**
 * Get distance and travel time details between two stations
 */
export function getNearbyDistanceDetails(originCode, nearbyCode) {
  const o = originCode.toUpperCase();
  const n = nearbyCode.toUpperCase();
  const key = `${o}_${n}`;
  const reverseKey = `${n}_${o}`;

  if (NEARBY_STATION_DISTANCES[key]) return NEARBY_STATION_DISTANCES[key];
  if (NEARBY_STATION_DISTANCES[reverseKey]) return NEARBY_STATION_DISTANCES[reverseKey];

  const st1 = getStationByCode(o);
  const st2 = getStationByCode(n);

  if (st1.lat && st2.lat) {
    const R = 6371;
    const dLat = (st2.lat - st1.lat) * Math.PI / 180;
    const dLon = (st2.lng - st1.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(st1.lat * Math.PI / 180) * Math.cos(st2.lat * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const km = Math.round(R * c * 1.3);
    const hours = Math.floor(km / 45);
    const mins = Math.round((km % 45) * 1.3);
    const timeFormatted = hours > 0 ? `${hours}h ${mins}m` : `${mins} min`;
    return {
      distanceKm: km,
      travelTimeFormatted: timeFormatted,
      routeVia: 'State / National Highway',
      description: `${km} km away • ${timeFormatted} via Highway`
    };
  }

  return {
    distanceKm: 48,
    travelTimeFormatted: '1h 10m',
    routeVia: 'Main Highway',
    description: '48 km away • 1h 10m via Main Highway'
  };
}

/**
 * Known train schedules for generating accurate 30-day calendar
 */
export const SAMPLE_SCHEDULES = {
  // Varkala to Howrah: ONLY Saturday
  'VAK_HWH': {
    directDays: [6], // 6 = Saturday (0=Sun, 1=Mon, ..., 6=Sat)
    trainNumber: '12660',
    trainName: 'GURUDEV SF EXPRESS',
    departureTime: '06:05',
    arrivalTime: '13:45',
    duration: '55h 40m',
    fare: 845,
    nearbyStation: 'QLN',
    nearbyTrain: 'SHALIMAR SF EXPRESS',
    nearbyDeparture: '18:10',
    nearbyFare: 835,
    hubStation: 'SBC'
  },
  // Pune to Howrah: Tuesday, Thursday, Saturday (No train on Monday!)
  'PUNE_HWH': {
    directDays: [2, 4, 6], // Tue, Thu, Sat
    trainNumber: '12221',
    trainName: 'PUNE HOWRAH DURONTO EXP',
    departureTime: '15:15',
    arrivalTime: '20:15',
    duration: '29h 00m',
    fare: 1890,
    nearbyStation: 'CSMT',
    nearbyTrain: 'CSMT CONNECT EXPRESS',
    nearbyDeparture: '17:15',
    nearbyFare: 440,
    hubStation: 'NGP'
  },
  'PUNE_SDAH': {
    directDays: [2, 4, 6],
    trainNumber: '12221',
    trainName: 'PUNE HOWRAH DURONTO EXP',
    departureTime: '15:15',
    arrivalTime: '20:15',
    duration: '29h 00m',
    fare: 1890,
    nearbyStation: 'CSMT',
    nearbyTrain: 'CSMT CONNECT EXPRESS',
    nearbyDeparture: '17:15',
    nearbyFare: 440,
    hubStation: 'NGP'
  }
};
