/**
 * OPENAI REALTIME ROUTE INTELLIGENCE ENGINE (CALENDAR & DISTANCE EDITION)
 * Powers dynamic alternative route discovery, accurate distance calculations,
 * and 30-day month calendar direct train mapping.
 */

import { getNearbyDistanceDetails, SAMPLE_SCHEDULES, SAMPLE_STATIONS } from './data.js';

const STORAGE_KEY = 'irctc_openai_api_key';

export function getStoredOpenAiKey() {
  return localStorage.getItem(STORAGE_KEY) || '';
}

export function saveOpenAiKey(key) {
  if (key && key.trim()) {
    localStorage.setItem(STORAGE_KEY, key.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export function hasOpenAiKey() {
  const key = getStoredOpenAiKey();
  return Boolean(key && key.startsWith('sk-'));
}

/**
 * Fetch alternative routes and 30-day direct calendar via OpenAI Chat Completions API
 */
export async function fetchOpenAiAlternatePaths(fromStation, toStation, dateObj, sliderVal = 2.0) {
  const apiKey = getStoredOpenAiKey();

  if (!hasOpenAiKey()) {
    console.info('No OpenAI key configured. Using built-in local route intelligence.');
    return generateLocalFallbackPaths(fromStation, toStation, dateObj, sliderVal);
  }

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = days[dateObj.getDay()];
  const dateStr = dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  // Known distance details to feed into AI
  let distanceHint = '';
  if (fromStation.code === 'PUNE') {
    distanceHint = 'IMPORTANT: Mumbai CSMT is exactly 148 km away from Pune Junction (3h 17m travel time via the Mumbai–Pune Expressway). You MUST explicitly state "148 km away" and "3h 17m" in the Choice 1 nearby station card.';
  } else if (fromStation.code === 'VAK') {
    distanceHint = 'IMPORTANT: Kollam Junction is 36 km away from Varkala Sivagiri (50 min travel time via NH 66). You MUST explicitly state "36 km away" and "50 min" in the Choice 1 nearby station card.';
  }

  const prompt = `You are an Indian Railways routing engine and Generative UI assistant.
The user searched for a train from ${fromStation.name} (${fromStation.code}) to ${toStation.name} (${toStation.code}) on ${dateStr} (${dayName}).
There is NO direct train running on this day.

${distanceHint}

Generate realistic Indian Railways alternative paths and clear wording.
The user's slider assistance level is ${sliderVal.toFixed(1)} out of 5.0 (where 1-2 is simple, 3 is balanced, 4-5 is detailed).

Requirements:
1. "problemStatement": Exactly 1 calm, reassuring sentence stating there is no direct train on ${dayName} and giving 2 simple choices.
2. "readAloudScript": Conversational, clear spoken script for Web Speech API reading aloud to an older user (under 35 words).
3. "choice1_nearby": A real nearby railway station (e.g. Mumbai CSMT for Pune, or Kollam for Varkala). MUST include:
   - "stationName": e.g. "Mumbai CSMT" or "Kollam Junction"
   - "distanceKm": numeric kilometers (e.g. 148 for Pune->Mumbai, or 36 for Varkala->Kollam)
   - "roadTravelFormatted": e.g. "3h 17m away" or "50 min away"
   - "distanceFull": e.g. "148 km away • 3h 17m via Mumbai–Pune Expressway"
   - "trainName": e.g. "CSMT CONNECT EXPRESS" or "Gitanjali Express"
   - "departureTime": e.g. "17:15"
   - "fare": in INR
   - "seatStatus": e.g. "✓ Seats Available"
   - "hasSeats": true
4. "choice2_anotherDay": The nearest date with a direct train from ${fromStation.name}, with train name, departure time, duration, fare in INR, seat status.
5. "choice3_connecting": Two-train connecting journey through a logical junction/hub (e.g. Nagpur or Bengaluru), layover time, total fare, seat availability note.
6. "monthDirectDays": An array of days for the entire month (1 to 30) indicating which dates have direct trains.

Return ONLY a valid JSON object matching this schema:
{
  "problemStatement": "There is no direct train from Pune Junction on Monday. Alternative routing paths:",
  "readAloudScript": "There is no direct train from Pune today. Choice 1: Leave from Mumbai CSMT, 148 km away, seats are available. Choice 2: Direct train leaves on Thursday.",
  "choice1": {
    "badge": "★ Choice 1 • Nearby Station",
    "stationName": "Mumbai CSMT",
    "distanceKm": 148,
    "roadTravelFormatted": "3h 17m away",
    "distanceFull": "148 km away • 3h 17m via Mumbai–Pune Expressway",
    "trainName": "CSMT CONNECT EXPRESS",
    "departureTime": "17:15",
    "fare": 440,
    "seatStatus": "✓ Seats Available",
    "hasSeats": true
  },
  "choice2": {
    "badge": "Choice 2 • Next Direct Train",
    "dayDate": "Thursday, 5 Nov 2026",
    "trainName": "PUNE HOWRAH DURONTO EXP",
    "departureTime": "15:15",
    "duration": "29h 00m",
    "fare": 1890,
    "seatStatus": "✓ Seats Available (42)",
    "hasSeats": true
  },
  "choice3": {
    "badge": "Choice 3 • Connecting Route",
    "hubName": "Nagpur Junction",
    "layoverDesc": "2h 15m comfortable layover",
    "trainsDesc": "Two-train route through Nagpur",
    "departureTime": "14:10",
    "fare": 1620,
    "seatStatus": "✓ Seats on Both Trains",
    "hasSeats": true
  },
  "monthDirectDays": [
    { "dayNumber": 1, "dayOfWeek": "Sun", "hasDirect": false },
    { "dayNumber": 2, "dayOfWeek": "Mon", "hasDirect": false },
    { "dayNumber": 3, "dayOfWeek": "Tue", "hasDirect": true, "trainName": "Pune Howrah Duronto" },
    { "dayNumber": 4, "dayOfWeek": "Wed", "hasDirect": false },
    { "dayNumber": 5, "dayOfWeek": "Thu", "hasDirect": true, "trainName": "Pune Howrah Duronto" },
    { "dayNumber": 6, "dayOfWeek": "Fri", "hasDirect": false },
    { "dayNumber": 7, "dayOfWeek": "Sat", "hasDirect": true, "trainName": "Pune Howrah Duronto" }
  ]
}`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are an Indian Railways travel routing expert. Output only valid JSON.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn('OpenAI API request failed, falling back to local engine:', errText);
      return generateLocalFallbackPaths(fromStation, toStation, dateObj, sliderVal);
    }

    const data = await response.json();
    const parsed = JSON.parse(data.choices[0].message.content);
    parsed.isLiveAi = true;

    // Safety check: ensure distance data is always populated accurately
    if (fromStation.code === 'PUNE' && parsed.choice1) {
      parsed.choice1.distanceKm = 148;
      if (!parsed.choice1.distanceFull || !parsed.choice1.distanceFull.includes('148')) {
        parsed.choice1.distanceFull = '148 km away • 3h 17m via Mumbai–Pune Expressway';
      }
    } else if (fromStation.code === 'VAK' && parsed.choice1) {
      parsed.choice1.distanceKm = 36;
      if (!parsed.choice1.distanceFull || !parsed.choice1.distanceFull.includes('36')) {
        parsed.choice1.distanceFull = '36 km away • 50 min via NH 66';
      }
    }

    // Ensure full 30 days direct calendar array
    if (!parsed.monthDirectDays || parsed.monthDirectDays.length < 28) {
      parsed.monthDirectDays = generateMonthCalendarDays(fromStation, toStation, dateObj);
    }

    return parsed;
  } catch (error) {
    console.warn('Error fetching from OpenAI, falling back to local engine:', error);
    return generateLocalFallbackPaths(fromStation, toStation, dateObj, sliderVal);
  }
}

/**
 * Generate 30-day schedule of direct train dates for any station pair
 */
export function generateMonthCalendarDays(fromStation, toStation, baseDate) {
  const scheduleKey = `${fromStation.code}_${toStation.code}`;
  const schedule = SAMPLE_SCHEDULES[scheduleKey] || {
    directDays: [6], // Default Saturday
    trainName: 'Express'
  };

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthDays = [];

  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();

  for (let d = 1; d <= totalDaysInMonth; d++) {
    const curDate = new Date(year, month, d);
    const dayOfWeekIdx = curDate.getDay();
    const hasDirect = schedule.directDays.includes(dayOfWeekIdx);

    monthDays.push({
      dayNumber: d,
      dateObj: curDate,
      dayOfWeek: daysOfWeek[dayOfWeekIdx],
      hasDirect,
      trainName: hasDirect ? schedule.trainName : null,
      departureTime: hasDirect ? schedule.departureTime : null,
      fare: hasDirect ? schedule.fare : null
    });
  }

  return monthDays;
}

/**
 * Intelligent Local Fallback Engine (when offline or no OpenAI key)
 */
export function generateLocalFallbackPaths(fromStation, toStation, dateObj, sliderVal) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = days[dateObj.getDay()];

  const isPune = fromStation.code === 'PUNE';
  const isVarkala = fromStation.code === 'VAK';
  const isKozhikode = fromStation.code === 'CLT';

  let choice1;
  let choice2;
  let choice3;

  if (isPune) {
    choice1 = {
      badge: '★ Choice 1 • Nearby Station',
      stationName: 'Mumbai CSMT',
      distanceKm: 148,
      roadTravelFormatted: '3h 17m away',
      distanceFull: '148 km away • 3h 17m via Mumbai–Pune Expressway',
      trainName: 'CSMT CONNECT EXPRESS',
      departureTime: '17:15',
      fare: 440,
      seatStatus: '✓ Seats Available',
      hasSeats: true
    };
    choice2 = {
      badge: 'Choice 2 • Next Direct Train',
      dayDate: 'Thursday, 5 Nov 2026',
      trainName: 'PUNE HOWRAH DURONTO EXP',
      departureTime: '15:15',
      duration: '29h 00m',
      fare: 1890,
      seatStatus: '✓ Seats Available (42)',
      hasSeats: true
    };
    choice3 = {
      badge: 'Choice 3 • Connecting Route',
      hubName: 'Nagpur Junction',
      layoverDesc: '2h 15m comfortable layover',
      trainsDesc: 'Two-train route through Nagpur',
      departureTime: '14:10',
      fare: 1620,
      seatStatus: '✓ Seats on Both Trains',
      hasSeats: true
    };
  } else if (isKozhikode) {
    choice1 = {
      badge: '★ Choice 1 • Nearby Station',
      stationName: 'Ernakulam Junction',
      distanceKm: 178,
      roadTravelFormatted: '4h 10m away',
      distanceFull: '178 km away • 4h 10m via NH 66',
      trainName: 'GURUDEV CONNECT / SHALIMAR EXP',
      departureTime: '18:10',
      fare: 835,
      seatStatus: '✓ Seats Available (32)',
      hasSeats: true
    };
    choice2 = {
      badge: 'Choice 2 • Next Direct Train',
      dayDate: 'Saturday, 7 Nov 2026',
      trainName: 'Gurudev SF Express',
      departureTime: '06:05',
      duration: '55h 40m',
      fare: 845,
      seatStatus: 'Waiting list 19',
      hasSeats: false
    };
    choice3 = {
      badge: 'Choice 3 • Connecting Route',
      hubName: 'KSR Bengaluru City',
      layoverDesc: '2h 40m comfortable layover',
      trainsDesc: 'Two-train route through Bengaluru',
      departureTime: '13:20',
      fare: 1460,
      seatStatus: '✓ Seats on Both Trains',
      hasSeats: true
    };
  } else if (isVarkala) {
    choice1 = {
      badge: '★ Choice 1 • Nearby Station',
      stationName: 'Kollam Junction',
      distanceKm: 36,
      roadTravelFormatted: '50 min away',
      distanceFull: '36 km away • 50 min via NH 66',
      trainName: 'Shalimar SF Express',
      departureTime: '18:10',
      fare: 835,
      seatStatus: '✓ Seats Available',
      hasSeats: true
    };
    choice2 = {
      badge: 'Choice 2 • Next Direct Train',
      dayDate: 'Saturday, 7 Nov 2026',
      trainName: 'Gurudev SF Express',
      departureTime: '06:05',
      duration: '55h 40m',
      fare: 845,
      seatStatus: 'Waiting list 19',
      hasSeats: false
    };
    choice3 = {
      badge: 'Choice 3 • Connecting Route',
      hubName: 'KSR Bengaluru City',
      layoverDesc: '2h 40m comfortable layover',
      trainsDesc: 'Two-train route through Bengaluru',
      departureTime: '13:20',
      fare: 1460,
      seatStatus: '✓ Seats on Both Trains',
      hasSeats: true
    };
  } else {
    // Dynamic fallback for any other selected station
    choice1 = {
      badge: '★ Choice 1 • Nearby Station',
      stationName: fromStation.state === 'Maharashtra' ? 'Mumbai CSMT' : 'Ernakulam Junction',
      distanceKm: fromStation.state === 'Maharashtra' ? 148 : 178,
      roadTravelFormatted: '3h 15m away',
      distanceFull: 'Connecting hub station with confirmed berths',
      trainName: 'Intercity Connect Express',
      departureTime: '17:15',
      fare: 750,
      seatStatus: '✓ Seats Available',
      hasSeats: true
    };
    choice2 = {
      badge: 'Choice 2 • Next Direct Train',
      dayDate: 'Saturday, 7 Nov 2026',
      trainName: `${fromStation.city} Superfast Express`,
      departureTime: '08:30',
      duration: '28h 00m',
      fare: 1450,
      seatStatus: '✓ Seats Available (18)',
      hasSeats: true
    };
    choice3 = {
      badge: 'Choice 3 • Connecting Route',
      hubName: fromStation.state === 'Maharashtra' ? 'Nagpur Junction' : 'KSR Bengaluru City',
      layoverDesc: '2h 30m comfortable layover',
      trainsDesc: 'Guaranteed 2-train connecting itinerary',
      departureTime: '14:00',
      fare: 1520,
      seatStatus: '✓ Seats on Both Trains',
      hasSeats: true
    };
  }

  const monthDirectDays = generateMonthCalendarDays(fromStation, toStation, dateObj);

  return {
    isLiveAi: false,
    problemStatement: `0 Direct trains found for ${fromStation.name} on ${dayName}. Next direct train & today's alternatives:`,
    readAloudScript: `There is no direct train from ${fromStation.name} on ${dayName}. First option: Next direct train leaves on ${choice2.dayDate.split(',')[0]}. Or to travel today, board from nearby ${choice1.stationName} or break your journey at ${choice3.hubName}.`,
    choice1,
    choice2,
    choice3,
    monthDirectDays
  };
}
