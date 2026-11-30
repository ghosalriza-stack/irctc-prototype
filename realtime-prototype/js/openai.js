/**
 * OPENAI REALTIME ROUTE INTELLIGENCE ENGINE
 * Powers dynamic alternative route discovery and Generative UI adaptation.
 */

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
 * Call OpenAI Chat Completions API with structured JSON output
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

  const prompt = `You are an Indian Railways routing engine and Generative UI assistant.
The user searched for a train from ${fromStation.name} (${fromStation.code}) to ${toStation.name} (${toStation.code}) on ${dateStr} (${dayName}).
There is NO direct train running on this day.

Generate realistic Indian Railways alternative paths and clear wording.
The user's slider assistance level is ${sliderVal.toFixed(1)} out of 5.0 (where 1-2 is for less confident users who want simple choices, 3 is balanced, 4-5 is detailed).

Requirements:
1. "problemStatement": Exactly 1 calm, reassuring sentence stating there is no direct train on ${dayName} and giving 2 simple choices.
2. "readAloudScript": Conversational, clear spoken script for Web Speech API reading aloud to an older user (under 35 words).
3. "choice1_nearby": A real nearby railway station (within 30-80 km). Road travel time by taxi (e.g. "36 min taxi away"), train name, departure time today, fare in INR (approx 400-900), seat status ("Seats Available").
4. "choice2_anotherDay": The nearest date direct train (e.g. Saturday or Sunday), train name, departure time, duration, fare in INR, seat status ("Seats Available" or "Waiting list 12").
5. "choice3_connecting": Two-train connecting journey through a logical junction/hub (e.g. Bengaluru, Vijayawada, or Nagpur), layover time, total fare, seat availability note.
6. "calendarDirectDays": An array of next 7 days, indicating which days have a direct train.

Return ONLY a valid JSON object matching this schema:
{
  "problemStatement": "There is no direct train from Varkala on Wednesday. Here are 2 simple ways to travel:",
  "readAloudScript": "There is no direct train today. Choice 1: Leave today from Kollam at 6:10 PM with seats available. Choice 2: Direct train leaves on Saturday at 6:05 AM.",
  "choice1": {
    "badge": "★ Choice 1 • Nearby Station",
    "stationName": "Kollam Junction",
    "roadTravelFormatted": "36 min taxi away",
    "trainName": "Shalimar SF Express",
    "departureTime": "18:10",
    "fare": 835,
    "seatStatus": "✓ Seats Available",
    "hasSeats": true
  },
  "choice2": {
    "badge": "Choice 2 • Next Direct Train",
    "dayDate": "Saturday, 7 Nov 2026",
    "trainName": "Gurudev SF Express",
    "departureTime": "06:05",
    "duration": "55h 40m",
    "fare": 845,
    "seatStatus": "Waiting list 19",
    "hasSeats": false
  },
  "choice3": {
    "badge": "Choice 3 • Connecting Route",
    "hubName": "KSR Bengaluru City",
    "layoverDesc": "2h 40m comfortable layover",
    "trainsDesc": "Two-train route through Bengaluru",
    "departureTime": "13:20",
    "fare": 1460,
    "seatStatus": "✓ Seats on Both Trains",
    "hasSeats": true
  },
  "calendarDirectDays": [
    { "offset": 1, "hasDirect": false },
    { "offset": 2, "hasDirect": false },
    { "offset": 3, "hasDirect": true, "trainName": "Gurudev Express" },
    { "offset": 4, "hasDirect": false },
    { "offset": 5, "hasDirect": false },
    { "offset": 6, "hasDirect": false },
    { "offset": 7, "hasDirect": false }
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
    return parsed;
  } catch (error) {
    console.warn('Error fetching from OpenAI, falling back:', error);
    return generateLocalFallbackPaths(fromStation, toStation, dateObj, sliderVal);
  }
}

/**
 * Intelligent Local Fallback Engine (when offline or no OpenAI key)
 */
function generateLocalFallbackPaths(fromStation, toStation, dateObj, sliderVal) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = days[dateObj.getDay()];

  return {
    isLiveAi: false,
    problemStatement: `There is no direct train from ${fromStation.name} on ${dayName}. Here are 2 simple ways to travel:`,
    readAloudScript: `There is no direct train from ${fromStation.name} on ${dayName}. Choice 1: Leave today from a nearby station, seats are available. Choice 2: Travel on Saturday by direct train.`,
    choice1: {
      badge: '★ Choice 1 • Nearby Station',
      stationName: fromStation.code === 'VAK' ? 'Kollam Junction' : 'Nearby Junction Station',
      roadTravelFormatted: '36 min taxi away',
      trainName: 'Shalimar SF Express',
      departureTime: '18:10',
      fare: 835,
      seatStatus: '✓ Seats Available',
      hasSeats: true
    },
    choice2: {
      badge: 'Choice 2 • Next Direct Train',
      dayDate: 'Saturday, 7 Nov 2026',
      trainName: 'Gurudev SF Express',
      departureTime: '06:05',
      duration: '55h 40m',
      fare: 845,
      seatStatus: 'Waiting list 19',
      hasSeats: false
    },
    choice3: {
      badge: 'Choice 3 • Connecting Route',
      hubName: 'KSR Bengaluru City',
      layoverDesc: '2h 40m comfortable layover',
      trainsDesc: 'Two-train route through Bengaluru',
      departureTime: '13:20',
      fare: 1460,
      seatStatus: '✓ Seats on Both Trains',
      hasSeats: true
    },
    calendarDirectDays: [
      { offset: 1, hasDirect: false },
      { offset: 2, hasDirect: false },
      { offset: 3, hasDirect: true, trainName: 'Gurudev SF Express' },
      { offset: 4, hasDirect: false },
      { offset: 5, hasDirect: false },
      { offset: 6, hasDirect: false },
      { offset: 7, hasDirect: false }
    ]
  };
}
