/**
 * GEMINI GENERATIVE UI MODULE
 * Formulates structured prompts with strict data guardrails.
 * Allows the AI to shape layout and wording, while strictly prohibiting
 * hallucination of fares, timings, or seat availability.
 * Transparently falls back to built-in layouts if no key is present or on network error.
 */

const STORAGE_KEY = 'irctc_gemini_api_key';

export function getStoredApiKey() {
  return localStorage.getItem(STORAGE_KEY) || '';
}

export function saveApiKey(key) {
  if (key) {
    localStorage.setItem(STORAGE_KEY, key.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}

/**
 * Generate adaptive UI content using Gemini API
 * Returns null if no API key or on failure, prompting app to use built-in rules.
 */
export async function generateAdaptiveUI(persona, searchResult) {
  const apiKey = getStoredApiKey();
  if (!apiKey) {
    return null; // Silent graceful fallback to built-in layout
  }

  const { searchedStation, destinationStation, searchedDayName, searchedDateReadable, alternatePaths } = searchResult;

  // Prepare factual payload for the prompt
  const availableOptionsSummary = {
    searchedTrip: {
      from: searchedStation.name,
      to: destinationStation.name,
      day: searchedDayName,
      date: searchedDateReadable
    },
    options: {
      otherDays: (alternatePaths.otherDays || []).slice(0, 3).map(o => ({
        id: o.id,
        type: 'OTHER_DAY_DIRECT',
        dayName: o.dayName,
        dateReadable: o.dateReadable,
        trainName: o.trainName,
        trainNumber: o.trainNumber,
        departureTime: o.departureTime,
        arrivalTime: o.arrivalTime,
        fareSL: o.fares.SL,
        seatStatus: o.selectedClassSeat.text,
        isAvailable: o.selectedClassSeat.isAvailable
      })),
      nearbyStations: (alternatePaths.nearbyStations || []).slice(0, 2).map(n => ({
        id: n.id,
        type: 'NEARBY_STATION',
        stationName: n.nearbyStationName,
        roadTravelTime: n.roadTravelFormatted,
        roadDistanceKm: n.roadDistanceKm,
        trainName: n.trainName,
        trainNumber: n.trainNumber,
        departureTime: n.departureTime,
        fareSL: n.fares.SL,
        seatStatus: n.selectedClassSeat.text,
        isAvailable: n.selectedClassSeat.isAvailable
      })),
      connectingRoutes: (alternatePaths.connectingRoutes || []).slice(0, 2).map(c => ({
        id: c.id,
        type: 'CONNECTING_ROUTE',
        hubStation: c.hubName,
        layoverWait: c.layoverDesc,
        layoverTag: c.layoverTag,
        train1: `${c.leg1.trainName} (${c.leg1.departureTime})`,
        train2: `${c.leg2.trainName} (${c.leg2.departureTime})`,
        fareSL: c.fares.SL
      }))
    }
  };

  const systemPrompt = `
You are a Generative UI Engine for a train booking application redesign project.
Your task is to adapt the screen's layout, hierarchy, and wording for the user persona.

CRITICAL GUARDRAIL (WHAT MUST STAY EXACTLY THE SAME):
1. You MUST ONLY use the provided calculated train options. Never invent train names, times, fares, or seat availability.
2. Seat availability is hard factual data. Never change or guess seat numbers.
3. Every option you recommend MUST cite its exact "id" from the provided data.

PERSONA RULES:
If persona is 'OLDER_USER':
- Write one simple, comforting summary sentence naming the problem directly. (e.g., "There is no train from Varkala on Wednesday.")
- Select exactly up to 2 clear choices as large primary cards.
- Choice 1: The best direct train on another day (especially if seats are available) OR the nearest station.
- For each choice, format the wording in plain, clear spoken language:
  Example: "Saturday. A direct train leaves at 6:05 am. Seats are available."
- Provide a clear, natural "readAloudScript" summarizing the situation and the two choices.

If persona is 'STUDENT_USER':
- Provide a crisp, analytical summary with comparisons.
- Emphasize tags (e.g. "Cheapest", "Earliest arrival", "Fastest road connection").
- Suggest the best trade-off between price and travel time.

Return your response strictly as valid JSON without markdown wrapping:
{
  "summarySentence": "One clear sentence explaining the situation",
  "readAloudScript": "Full spoken explanation suitable for speech synthesis",
  "primaryChoiceIds": ["id1", "id2"],
  "recommendedOptionId": "id of the best recommendation",
  "recommendationReason": "Short why this was chosen",
  "displayNotes": {
    "choice1SpokenTitle": "Spoken style card title",
    "choice1Description": "Plain text description",
    "choice2SpokenTitle": "Spoken style card title",
    "choice2Description": "Plain text description"
  }
}
`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: systemPrompt },
              { text: `USER PERSONA: ${persona}\nFACTUAL CALCULATED OPTIONS:\n${JSON.stringify(availableOptionsSummary, null, 2)}` }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2, // Low temperature for high factual accuracy
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) {
      console.warn('Gemini API returned error status:', response.status);
      return null;
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText);
    return parsed;
  } catch (err) {
    console.warn('Gemini Generative UI fallback triggered:', err);
    return null;
  }
}
