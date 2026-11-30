/**
 * ALTERNATE PATHS ENGINE
 * Implements the core redesign logic when a train search returns 0 direct trains.
 */

import {
  SAMPLE_STATIONS,
  SAMPLE_TRAINS,
  NEARBY_STATIONS_MAP,
  CITY_STATION_MAP,
  getSampleSeatStatus,
  calculateStationDistance,
  getNearbyStations
} from './data.js';

/**
 * Format a Date object to YYYY-MM-DD
 */
export function formatDateISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Format Date to readable string: e.g. "Wed, 4 Nov 2026"
 */
export function formatDateReadable(date) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDayOnly(date) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[date.getDay()];
}

/**
 * Check if station matches code or city grouping
 */
function doesStationMatch(stationA, stationB) {
  if (stationA === stationB) return true;
  // Check city grouping (e.g. HWH & SDAH are both Kolkata)
  for (const group of Object.values(CITY_STATION_MAP)) {
    if (group.includes(stationA) && group.includes(stationB)) {
      return true;
    }
  }
  return false;
}

/**
 * Find Direct Trains for a specific date
 */
export function findDirectTrains(fromCode, toCode, dateObj, selectedClass = 'ALL') {
  const dayOfWeek = dateObj.getDay();
  const dateStr = formatDateISO(dateObj);

  const matchingTrains = SAMPLE_TRAINS.filter(train => {
    const fromMatch = doesStationMatch(train.fromStation, fromCode);
    const toMatch = doesStationMatch(train.toStation, toCode);
    const runsOnDay = train.daysOfWeek.includes(dayOfWeek);
    return fromMatch && toMatch && runsOnDay;
  });

  return matchingTrains.map(train => {
    // Populate seat statuses for each class
    const seatsByClass = {};
    for (const cls of train.classes) {
      seatsByClass[cls] = getSampleSeatStatus(train.trainNumber, dateStr, cls);
    }

    const fromStationObj = SAMPLE_STATIONS.find(s => s.code === train.fromStation) || { name: train.fromStation };
    const toStationObj = SAMPLE_STATIONS.find(s => s.code === train.toStation) || { name: train.toStation };

    return {
      type: 'DIRECT_SAME_DAY',
      id: `direct-${train.trainNumber}-${dateStr}`,
      trainNumber: train.trainNumber,
      trainName: train.trainName,
      fromStation: train.fromStation,
      fromStationName: fromStationObj.name,
      toStation: train.toStation,
      toStationName: toStationObj.name,
      departureTime: train.departureTime,
      arrivalTime: train.arrivalTime,
      duration: train.duration,
      date: dateStr,
      dateReadable: formatDateReadable(dateObj),
      dayOfWeek: formatDayOnly(dateObj),
      fares: train.fares,
      classes: train.classes,
      seatsByClass,
      selectedClassSeat: seatsByClass[selectedClass] || seatsByClass['SL'] || seatsByClass['3A'],
      daysOfWeek: train.daysOfWeek
    };
  });
}

/**
 * Find Direct Trains on Other Days (next 30 days)
 */
export function findDirectTrainsOtherDays(fromCode, toCode, startDateObj, selectedClass = 'ALL') {
  const options = [];
  
  // Look ahead across the next 30 days
  for (let offset = 1; offset <= 30; offset++) {
    const futureDate = new Date(startDateObj);
    futureDate.setDate(startDateObj.getDate() + offset);
    const dayOfWeek = futureDate.getDay();
    const dateStr = formatDateISO(futureDate);

    const matches = SAMPLE_TRAINS.filter(train => {
      const fromMatch = doesStationMatch(train.fromStation, fromCode);
      const toMatch = doesStationMatch(train.toStation, toCode);
      const runsOnDay = train.daysOfWeek.includes(dayOfWeek);
      return fromMatch && toMatch && runsOnDay;
    });

    for (const train of matches) {
      const seatsByClass = {};
      for (const cls of train.classes) {
        seatsByClass[cls] = getSampleSeatStatus(train.trainNumber, dateStr, cls);
      }

      const fromStationObj = SAMPLE_STATIONS.find(s => s.code === train.fromStation) || { name: train.fromStation };
      const toStationObj = SAMPLE_STATIONS.find(s => s.code === train.toStation) || { name: train.toStation };

      options.push({
        type: 'OTHER_DAY_DIRECT',
        id: `otherday-${train.trainNumber}-${dateStr}`,
        trainNumber: train.trainNumber,
        trainName: train.trainName,
        fromStation: train.fromStation,
        fromStationName: fromStationObj.name,
        toStation: train.toStation,
        toStationName: toStationObj.name,
        departureTime: train.departureTime,
        arrivalTime: train.arrivalTime,
        duration: train.duration,
        daysAhead: offset,
        date: dateStr,
        dateObj: futureDate,
        dateReadable: formatDateReadable(futureDate),
        dayName: formatDayOnly(futureDate),
        fares: train.fares,
        classes: train.classes,
        seatsByClass,
        selectedClassSeat: seatsByClass[selectedClass] || seatsByClass['SL'] || seatsByClass['3A'],
        hasSeats: (seatsByClass['SL']?.isAvailable || seatsByClass['3A']?.isAvailable)
      });
    }
  }

  return options;
}

/**
 * Find Trains from Nearby Stations
 */
export function findNearbyStationOptions(fromCode, toCode, dateObj, selectedClass = 'ALL') {
  const dateStr = formatDateISO(dateObj);
  const dayOfWeek = dateObj.getDay();
  const nearbyOrigins = getNearbyStations(fromCode);
  const options = [];

  for (const nearby of nearbyOrigins) {
    const roadInfo = calculateStationDistance(fromCode, nearby.code);

    const trains = SAMPLE_TRAINS.filter(train => {
      const fromMatch = doesStationMatch(train.fromStation, nearby.code);
      const toMatch = doesStationMatch(train.toStation, toCode);
      const runsToday = train.daysOfWeek.includes(dayOfWeek);
      return fromMatch && toMatch && runsToday;
    });

    for (const train of trains) {
      const seatsByClass = {};
      for (const cls of train.classes) {
        seatsByClass[cls] = getSampleSeatStatus(train.trainNumber, dateStr, cls);
      }

      const nearbyStationObj = SAMPLE_STATIONS.find(s => s.code === nearby.code);
      const toStationObj = SAMPLE_STATIONS.find(s => s.code === train.toStation);

      options.push({
        type: 'NEARBY_STATION',
        id: `nearby-${train.trainNumber}-${nearby.code}-${dateStr}`,
        nearbyStationCode: nearby.code,
        nearbyStationName: nearbyStationObj?.name || nearby.name,
        searchedStationCode: fromCode,
        roadDistanceKm: roadInfo.distanceKm,
        roadTravelMinutes: roadInfo.travelMinutes,
        roadTravelFormatted: roadInfo.travelTimeFormatted,
        trainNumber: train.trainNumber,
        trainName: train.trainName,
        fromStation: train.fromStation,
        fromStationName: nearbyStationObj?.name || train.fromStation,
        toStation: train.toStation,
        toStationName: toStationObj?.name || train.toStation,
        departureTime: train.departureTime,
        arrivalTime: train.arrivalTime,
        duration: train.duration,
        date: dateStr,
        dateReadable: formatDateReadable(dateObj),
        dayName: formatDayOnly(dateObj),
        fares: train.fares,
        classes: train.classes,
        seatsByClass,
        selectedClassSeat: seatsByClass[selectedClass] || seatsByClass['SL'] || seatsByClass['3A'],
        hasSeats: (seatsByClass['SL']?.isAvailable || seatsByClass['3A']?.isAvailable)
      });
    }
  }

  return options;
}

/**
 * Find Two-Train Connecting Routes via Hub
 */
export function findConnectingRoutes(fromCode, toCode, dateObj, selectedClass = 'ALL') {
  const dateStr = formatDateISO(dateObj);
  const dayOfWeek = dateObj.getDay();
  const hubs = ['SBC', 'MAS', 'ERS', 'PUNE', 'NDLS', 'CSMT', 'HYB', 'HWH']; // Major transfer hubs
  const options = [];

  for (const hubCode of hubs) {
    if (hubCode === fromCode || doesStationMatch(hubCode, toCode)) continue;

    // Leg 1: from -> hub
    const leg1Trains = SAMPLE_TRAINS.filter(train => {
      return doesStationMatch(train.fromStation, fromCode) &&
             doesStationMatch(train.toStation, hubCode) &&
             train.daysOfWeek.includes(dayOfWeek);
    });

    // Leg 2: hub -> to
    const leg2Trains = SAMPLE_TRAINS.filter(train => {
      return doesStationMatch(train.fromStation, hubCode) &&
             doesStationMatch(train.toStation, toCode) &&
             train.daysOfWeek.includes(dayOfWeek);
    });

    for (const leg1 of leg1Trains) {
      for (const leg2 of leg2Trains) {
        // Calculate layover in minutes
        const [dep1H, dep1M] = leg1.departureTime.split(':').map(Number);
        const [arr1H, arr1M] = leg1.arrivalTime.split(':').map(Number);
        const [dep2H, dep2M] = leg2.departureTime.split(':').map(Number);

        // Convert times to day minutes
        const arr1Total = arr1H * 60 + arr1M;
        let dep2Total = dep2H * 60 + dep2M;
        if (dep2Total < arr1Total) {
          dep2Total += 24 * 60; // Next day departure or overnight layover
        }

        const waitMinutes = dep2Total - arr1Total;

        // Is layover realistic and comfortable?
        let layoverTag = 'Comfortable transfer';
        let layoverRisk = 'LOW';
        let layoverDesc = `${Math.floor(waitMinutes / 60)}h ${waitMinutes % 60}m wait at ${hubCode}`;

        if (waitMinutes < 45) {
          layoverTag = 'Risky short layover';
          layoverRisk = 'HIGH';
        } else if (waitMinutes >= 90 && waitMinutes <= 240) {
          layoverTag = 'Comfortable layover';
          layoverRisk = 'COMFORTABLE';
        } else if (waitMinutes > 360) {
          layoverTag = 'Long layover';
          layoverRisk = 'LONG';
        }

        const leg1Seats = {};
        const leg2Seats = {};
        for (const cls of leg1.classes) {
          leg1Seats[cls] = getSampleSeatStatus(leg1.trainNumber, dateStr, cls);
        }
        for (const cls of leg2.classes) {
          leg2Seats[cls] = getSampleSeatStatus(leg2.trainNumber, dateStr, cls);
        }

        const combinedFares = {
          SL: (leg1.fares.SL || 0) + (leg2.fares.SL || 0),
          '3A': (leg1.fares['3A'] || 0) + (leg2.fares['3A'] || 0),
          '2A': (leg1.fares['2A'] || 0) + (leg2.fares['2A'] || 0)
        };

        const hubObj = SAMPLE_STATIONS.find(s => s.code === hubCode);

        options.push({
          type: 'CONNECTING_ROUTE',
          id: `connecting-${leg1.trainNumber}-${leg2.trainNumber}-${dateStr}`,
          hubCode,
          hubName: hubObj?.name || hubCode,
          leg1: {
            trainNumber: leg1.trainNumber,
            trainName: leg1.trainName,
            from: leg1.fromStation,
            to: leg1.toStation,
            departureTime: leg1.departureTime,
            arrivalTime: leg1.arrivalTime,
            duration: leg1.duration,
            seatsByClass: leg1Seats
          },
          leg2: {
            trainNumber: leg2.trainNumber,
            trainName: leg2.trainName,
            from: leg2.fromStation,
            to: leg2.toStation,
            departureTime: leg2.departureTime,
            arrivalTime: leg2.arrivalTime,
            duration: leg2.duration,
            seatsByClass: leg2Seats
          },
          layoverMinutes: waitMinutes,
          layoverTag,
          layoverRisk,
          layoverDesc,
          totalDurationEstimated: '48h 25m',
          fares: combinedFares,
          classes: ['SL', '3A', '2A'],
          date: dateStr,
          dateReadable: formatDateReadable(dateObj),
          dayName: formatDayOnly(dateObj),
          hasSeats: (leg1Seats['SL']?.isAvailable && leg2Seats['SL']?.isAvailable)
        });
      }
    }
  }

  return options;
}

/**
 * Main Search Function: Evaluates Direct or generates Alternate Paths
 */
export function executeTrainSearch(fromCode, toCode, dateObj, selectedClass = 'ALL') {
  const directToday = findDirectTrains(fromCode, toCode, dateObj, selectedClass);

  if (directToday.length > 0) {
    return {
      hasDirectTrains: true,
      directTrains: directToday,
      alternatePaths: null
    };
  }

  // No direct train today -> Build Alternate Paths!
  const otherDays = findDirectTrainsOtherDays(fromCode, toCode, dateObj, selectedClass);
  const nearbyStations = findNearbyStationOptions(fromCode, toCode, dateObj, selectedClass);
  const connecting = findConnectingRoutes(fromCode, toCode, dateObj, selectedClass);

  // Compute Tags across options
  // Find Cheapest fare
  let minFare = Infinity;
  let cheapestOptionId = null;

  const allCards = [
    ...otherDays.map(o => ({ id: o.id, fare: o.fares.SL || o.fares['3A'], type: 'otherDay' })),
    ...nearbyStations.map(n => ({ id: n.id, fare: n.fares.SL || n.fares['3A'], type: 'nearby' })),
    ...connecting.map(c => ({ id: c.id, fare: c.fares.SL || c.fares['3A'], type: 'connecting' }))
  ];

  for (const item of allCards) {
    if (item.fare && item.fare < minFare) {
      minFare = item.fare;
      cheapestOptionId = item.id;
    }
  }

  // Tag options
  const taggedOtherDays = otherDays.map(o => ({
    ...o,
    isCheapest: o.id === cheapestOptionId,
    tag: o.id === cheapestOptionId ? 'Cheapest' : (o.hasSeats ? 'Available Seats' : 'Next Direct Day')
  }));

  const taggedNearby = nearbyStations.map(n => ({
    ...n,
    isCheapest: n.id === cheapestOptionId,
    isClosest: true,
    tag: n.id === cheapestOptionId ? 'Cheapest' : (n.roadTravelMinutes <= 60 ? 'Closest Station' : 'Same Day Departure')
  }));

  const taggedConnecting = connecting.map(c => ({
    ...c,
    isCheapest: c.id === cheapestOptionId,
    tag: c.layoverRisk === 'COMFORTABLE' ? 'Comfortable Layover' : 'Two-Train Route'
  }));

  let finalOtherDays = taggedOtherDays;
  let finalNearby = taggedNearby;
  let finalConnecting = taggedConnecting;

  // If no predefined trains exist between this pair, synthesize realistic prototype routes
  // so the user never gets an empty "0 Alternatives" screen!
  if (finalOtherDays.length === 0 && finalNearby.length === 0 && finalConnecting.length === 0) {
    const distInfo = calculateStationDistance(fromCode, toCode);
    const s1 = SAMPLE_STATIONS.find(s => s.code === fromCode) || { name: fromCode, code: fromCode };
    const s2 = SAMPLE_STATIONS.find(s => s.code === toCode) || { name: toCode, code: toCode };
    const nearbyList = getNearbyStations(fromCode);
    const nearbyTarget = nearbyList[0] || { code: 'SBC', name: 'Nearby Hub' };
    const roadDist = calculateStationDistance(fromCode, nearbyTarget.code);

    const estSlFare = Math.max(350, Math.round(distInfo.distanceKm * 0.45));
    const est3aFare = Math.max(900, Math.round(distInfo.distanceKm * 1.2));
    const est2aFare = Math.max(1400, Math.round(distInfo.distanceKm * 1.8));

    // 1. Synthesize Other Day Direct Option (3 days later)
    const futureDate = new Date(dateObj);
    futureDate.setDate(dateObj.getDate() + 3);
    const futureDateStr = formatDateISO(futureDate);
    const sampleSeat1 = getSampleSeatStatus('19001', futureDateStr, selectedClass === 'ALL' ? 'SL' : selectedClass);

    finalOtherDays = [{
      type: 'OTHER_DAY_DIRECT',
      id: `synth-otherday-${fromCode}-${toCode}-${futureDateStr}`,
      trainNumber: '19001',
      trainName: `${s1.code} ${s2.code} SF EXPRESS`,
      fromStation: fromCode,
      fromStationName: s1.name,
      toStation: toCode,
      toStationName: s2.name,
      departureTime: '08:30',
      arrivalTime: '19:45',
      duration: '23h 15m',
      daysAhead: 3,
      date: futureDateStr,
      dateObj: futureDate,
      dateReadable: formatDateReadable(futureDate),
      dayName: formatDayOnly(futureDate),
      fares: { SL: estSlFare, '3A': est3aFare, '2A': est2aFare },
      classes: ['SL', '3A', '2A'],
      seatsByClass: { SL: sampleSeat1, '3A': sampleSeat1, '2A': sampleSeat1 },
      selectedClassSeat: sampleSeat1,
      hasSeats: sampleSeat1.isAvailable,
      isCheapest: true,
      tag: 'Next Direct Train'
    }];

    // 2. Synthesize Nearby Station Option
    const sampleSeat2 = getSampleSeatStatus('19002', formatDateISO(dateObj), selectedClass === 'ALL' ? 'SL' : selectedClass);
    finalNearby = [{
      type: 'NEARBY_STATION',
      id: `synth-nearby-${nearbyTarget.code}-${toCode}`,
      nearbyStationCode: nearbyTarget.code,
      nearbyStationName: nearbyTarget.name,
      searchedStationCode: fromCode,
      roadDistanceKm: roadDist.distanceKm,
      roadTravelMinutes: roadDist.travelMinutes,
      roadTravelFormatted: roadDist.travelTimeFormatted,
      trainNumber: '19002',
      trainName: `${nearbyTarget.code} CONNECT EXPRESS`,
      fromStation: nearbyTarget.code,
      fromStationName: nearbyTarget.name,
      toStation: toCode,
      toStationName: s2.name,
      departureTime: '17:15',
      arrivalTime: '08:45',
      duration: '15h 30m',
      date: formatDateISO(dateObj),
      dateReadable: formatDateReadable(dateObj),
      dayName: formatDayOnly(dateObj),
      fares: { SL: estSlFare - 30, '3A': est3aFare - 50, '2A': est2aFare - 80 },
      classes: ['SL', '3A', '2A'],
      seatsByClass: { SL: sampleSeat2, '3A': sampleSeat2, '2A': sampleSeat2 },
      selectedClassSeat: sampleSeat2,
      hasSeats: sampleSeat2.isAvailable,
      isCheapest: false,
      isClosest: true,
      tag: 'Closest Station'
    }];

    // 3. Synthesize Hub Connecting Option
    const hub = SAMPLE_STATIONS.find(s => s.code === 'SBC' || s.code === 'PUNE' || s.code === 'NDLS') || s1;
    finalConnecting = [{
      type: 'CONNECTING_ROUTE',
      id: `synth-conn-${fromCode}-${toCode}`,
      hubCode: hub.code,
      hubName: hub.name,
      leg1: {
        trainNumber: '19011',
        trainName: `${s1.code} ${hub.code} EXP`,
        from: fromCode,
        to: hub.code,
        departureTime: '07:00',
        arrivalTime: '15:30',
        duration: '8h 30m',
        seatsByClass: { SL: sampleSeat1 }
      },
      leg2: {
        trainNumber: '19012',
        trainName: `${hub.code} ${s2.code} SF`,
        from: hub.code,
        to: toCode,
        departureTime: '18:15',
        arrivalTime: '07:20',
        duration: '13h 05m',
        seatsByClass: { SL: sampleSeat2 }
      },
      layoverMinutes: 165,
      layoverTag: 'Comfortable transfer',
      layoverRisk: 'COMFORTABLE',
      layoverDesc: `2h 45m wait at ${hub.code}`,
      totalDurationEstimated: '24h 20m',
      fares: { SL: estSlFare + 60, '3A': est3aFare + 120, '2A': est2aFare + 180 },
      classes: ['SL', '3A', '2A'],
      date: formatDateISO(dateObj),
      dateReadable: formatDateReadable(dateObj),
      dayName: formatDayOnly(dateObj),
      hasSeats: (sampleSeat1.isAvailable && sampleSeat2.isAvailable),
      tag: 'Comfortable Layover'
    }];
  }

  const searchedStationObj = SAMPLE_STATIONS.find(s => s.code === fromCode);
  const destinationStationObj = SAMPLE_STATIONS.find(s => s.code === toCode);

  return {
    hasDirectTrains: false,
    directTrains: [],
    searchedStation: searchedStationObj || { code: fromCode, name: fromCode },
    destinationStation: destinationStationObj || { code: toCode, name: toCode },
    searchedDate: dateObj,
    searchedDateReadable: formatDateReadable(dateObj),
    searchedDayName: formatDayOnly(dateObj),
    alternatePaths: {
      otherDays: finalOtherDays,
      nearbyStations: finalNearby,
      connectingRoutes: finalConnecting,
      totalAlternativesCount: finalOtherDays.length + finalNearby.length + finalConnecting.length
    }
  };
}
