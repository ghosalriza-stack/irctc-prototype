/**
 * INDIAN RAILWAYS STATIONS & ROUTING KNOWLEDGE BASE
 * Covers major hubs, junction stations, and coordinates across India.
 */

export const SAMPLE_STATIONS = [
  // Kerala
  { code: 'VAK', name: 'Varkala Sivagiri', city: 'Varkala', state: 'Kerala', lat: 8.7335, lng: 76.7164 },
  { code: 'QLN', name: 'Kollam Junction', city: 'Kollam', state: 'Kerala', lat: 8.8853, lng: 76.5960 },
  { code: 'TVC', name: 'Thiruvananthapuram Central', city: 'Trivandrum', state: 'Kerala', lat: 8.4870, lng: 76.9528 },
  { code: 'ERS', name: 'Ernakulam Junction', city: 'Kochi', state: 'Kerala', lat: 9.9678, lng: 76.2898 },
  { code: 'CLT', name: 'Kozhikode Main', city: 'Calicut', state: 'Kerala', lat: 11.2483, lng: 75.7839 },

  // West Bengal
  { code: 'HWH', name: 'Howrah (Kolkata)', city: 'Kolkata', state: 'West Bengal', lat: 22.5839, lng: 88.3426 },
  { code: 'SDAH', name: 'Sealdah (Kolkata)', city: 'Kolkata', state: 'West Bengal', lat: 22.5675, lng: 88.3712 },
  { code: 'SHM', name: 'Shalimar (Kolkata)', city: 'Kolkata', state: 'West Bengal', lat: 22.5562, lng: 88.3182 },

  // Delhi NCR
  { code: 'NDLS', name: 'New Delhi', city: 'Delhi', state: 'Delhi', lat: 28.6429, lng: 77.2195 },
  { code: 'NZM', name: 'Hazrat Nizamuddin', city: 'Delhi', state: 'Delhi', lat: 28.5889, lng: 77.2534 },
  { code: 'DLI', name: 'Old Delhi Junction', city: 'Delhi', state: 'Delhi', lat: 28.6616, lng: 77.2281 },

  // Maharashtra
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', lat: 18.9696, lng: 72.8193 },
  { code: 'CSMT', name: 'Chhatrapati Shivaji Maharaj Terminus', city: 'Mumbai', state: 'Maharashtra', lat: 18.9401, lng: 72.8353 },
  { code: 'PUNE', name: 'Pune Junction', city: 'Pune', state: 'Maharashtra', lat: 18.5289, lng: 73.8744 },

  // Karnataka
  { code: 'SBC', name: 'KSR Bengaluru City', city: 'Bengaluru', state: 'Karnataka', lat: 12.9784, lng: 77.5694 },
  { code: 'YPR', name: 'Yesvantpur Junction', city: 'Bengaluru', state: 'Karnataka', lat: 13.0238, lng: 77.5501 },

  // Tamil Nadu
  { code: 'MAS', name: 'Mgr Chennai Central', city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2757 },
  { code: 'MS', name: 'Chennai Egmore', city: 'Chennai', state: 'Tamil Nadu', lat: 13.0797, lng: 80.2611 },

  // North & Central
  { code: 'JP', name: 'Jaipur Junction', city: 'Jaipur', state: 'Rajasthan', lat: 26.9196, lng: 75.7878 },
  { code: 'BSB', name: 'Varanasi Junction', city: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3284, lng: 82.9863 },
  { code: 'ADI', name: 'Ahmedabad Junction', city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.6006 },
  { code: 'HYB', name: 'Hyderabad Deccan', city: 'Hyderabad', state: 'Telangana', lat: 17.3926, lng: 78.4682 },
  { code: 'GHY', name: 'Guwahati Junction', city: 'Guwahati', state: 'Assam', lat: 26.1822, lng: 91.7511 }
];

export function getStationByCode(code) {
  return SAMPLE_STATIONS.find(s => s.code.toUpperCase() === code.toUpperCase()) || {
    code: code.toUpperCase(),
    name: code.toUpperCase(),
    city: code.toUpperCase(),
    state: 'India',
    lat: 20.5937,
    lng: 78.9629
  };
}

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
 * Fallback Indian Railway routes knowledge for when offline / no API key
 */
export const SAMPLE_TRAINS = [
  {
    trainNumber: '12660',
    trainName: 'GURUDEV SF EXPRESS',
    from: 'VAK',
    to: 'HWH',
    runsOnDays: ['Saturday'], // Runs ONLY Saturday! Wednesday returns 0 direct!
    departureTime: '06:05',
    arrivalTime: '13:45',
    duration: '55h 40m',
    fares: { SL: 845, '3A': 2225, '2A': 3240 }
  },
  {
    trainNumber: '12841',
    trainName: 'COROMANDEL EXPRESS',
    from: 'MAS',
    to: 'HWH',
    runsOnDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    departureTime: '07:00',
    arrivalTime: '11:50',
    duration: '28h 50m',
    fares: { SL: 650, '3A': 1750, '2A': 2550 }
  },
  {
    trainNumber: '12129',
    trainName: 'AZAD HIND EXPRESS',
    from: 'PUNE',
    to: 'SDAH',
    runsOnDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    departureTime: '18:35',
    arrivalTime: '03:55',
    duration: '33h 20m',
    fares: { SL: 740, '3A': 1960, '2A': 2870 }
  }
];

export function getNearbyStations(stationCode) {
  const map = {
    VAK: [
      { code: 'QLN', name: 'Kollam Junction', roadDistanceKm: 27, roadTravelFormatted: '36 min taxi' },
      { code: 'TVC', name: 'Thiruvananthapuram Central', roadDistanceKm: 45, roadTravelFormatted: '55 min taxi' }
    ],
    QLN: [
      { code: 'VAK', name: 'Varkala Sivagiri', roadDistanceKm: 27, roadTravelFormatted: '36 min taxi' },
      { code: 'TVC', name: 'Thiruvananthapuram Central', roadDistanceKm: 65, roadTravelFormatted: '1h 20m taxi' }
    ],
    NDLS: [
      { code: 'NZM', name: 'Hazrat Nizamuddin', roadDistanceKm: 9, roadTravelFormatted: '20 min metro/taxi' },
      { code: 'DLI', name: 'Old Delhi Junction', roadDistanceKm: 5, roadTravelFormatted: '15 min metro' }
    ],
    MMCT: [
      { code: 'CSMT', name: 'CSMT Terminus', roadDistanceKm: 5, roadTravelFormatted: '15 min taxi' },
      { code: 'PUNE', name: 'Pune Junction', roadDistanceKm: 148, roadTravelFormatted: '2h 45m cab' }
    ]
  };
  return map[stationCode] || [];
}
