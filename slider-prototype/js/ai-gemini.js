/**
 * GEMINI GENERATIVE UI MODULE FOR 5-STAGE CONTINUUM
 * Uses Gemini API to dynamically tailor phrasing, layout emphasis, and content
 * across 5 continuous stages of cognitive load and assistance.
 * Preserves strict data guardrails on fares, timings, and seat availability.
 */

const STORAGE_KEY = 'irctc_slider_gemini_api_key';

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
 * Stage Metadata Definitions
 */
export const STAGE_CONFIGS = {
  1: {
    number: 1,
    name: 'Reassuring Simplicity',
    shortLabel: '1: Simple Voice',
    icon: '🧘',
    description: '1 single best answer, conversational words, large text, and read-aloud audio.',
    color: 'var(--slider-color-stage1)',
    fontScale: 'stage1'
  },
  2: {
    number: 2,
    name: 'Guided Choices',
    shortLabel: '2: Guided Choices',
    icon: '🧭',
    description: 'Up to 2 clear large cards, plain problem statement, and large action buttons.',
    color: 'var(--slider-color-stage2)',
    fontScale: 'stage2'
  },
  3: {
    number: 3,
    name: 'Balanced Overview',
    shortLabel: '3: Balanced Overview',
    icon: '⚖️',
    description: '7-day mini calendar, 3 structured choices, and clear comparison tags.',
    color: 'var(--slider-color-stage3)',
    fontScale: 'stage3'
  },
  4: {
    number: 4,
    name: 'Power Comparison',
    shortLabel: '4: Power Comparison',
    icon: '📊',
    description: 'Interactive map, 30-day calendar strip, sort buttons, and layover evaluation.',
    color: 'var(--slider-color-stage4)',
    fontScale: 'stage4'
  },
  5: {
    number: 5,
    name: 'Deep Explorer',
    shortLabel: '5: Deep Explorer',
    icon: '🔬',
    description: 'Full Leaflet route map, class-by-class seat breakdown, and technical transit data.',
    color: 'var(--slider-color-stage5)',
    fontScale: 'stage5'
  }
};

/**
 * Generate adaptive UI content using Gemini API for the selected slider stage
 */
export async function generateAdaptiveUIForStage(stageNum, searchResult) {
  const apiKey = getStoredApiKey();
  if (!apiKey) return null; // Built-in fallback

  const { searchedStation, destinationStation, searchedDayName, searchedDateReadable, alternatePaths } = searchResult;

  const payloadSummary = {
    trip: {
      from: searchedStation.name,
      to: destinationStation.name,
      day: searchedDayName,
      date: searchedDateReadable
    },
    stageRequested: stageNum,
    options: {
      otherDays: (alternatePaths.otherDays || []).slice(0, 4).map(o => ({
        id: o.id,
        dayName: o.dayName,
        dateReadable: o.dateReadable,
        trainName: o.trainName,
        trainNumber: o.trainNumber,
        departureTime: o.departureTime,
        arrivalTime: o.arrivalTime,
        fareSL: o.fares.SL,
        seatText: o.selectedClassSeat.text,
        isAvailable: o.hasSeats
      })),
      nearbyStations: (alternatePaths.nearbyStations || []).slice(0, 3).map(n => ({
        id: n.id,
        stationName: n.nearbyStationName,
        roadTravelFormatted: n.roadTravelFormatted,
        roadDistanceKm: n.roadDistanceKm,
        trainName: n.trainName,
        trainNumber: n.trainNumber,
        departureTime: n.departureTime,
        fareSL: n.fares.SL,
        seatText: n.selectedClassSeat.text,
        isAvailable: n.hasSeats
      })),
      connectingRoutes: (alternatePaths.connectingRoutes || []).slice(0, 3).map(c => ({
        id: c.id,
        hubName: c.hubName,
        layoverDesc: c.layoverDesc,
        layoverTag: c.layoverTag,
        train1: `${c.leg1.trainName} (${c.leg1.departureTime})`,
        train2: `${c.leg2.trainName} (${c.leg2.departureTime})`,
        fareSL: c.fares.SL,
        hasSeats: c.hasSeats
      }))
    }
  };

  const systemPrompt = `
You are a Generative UI Engine for a train booking application redesign project.
Instead of forcing users into binary categories, you adapt the layout and wording along a 5-stage slider:
- Stage 1: Ultra-simple, reassuring, 1 spoken hero card, conversational tone ("Don't worry, here is an easy route.").
- Stage 2: Exactly 2 clear curated choices, plain words, audio support.
- Stage 3: Balanced summary, 3 choices, clear tags (Cheapest, Earliest, Direct), 7-day mini calendar context.
- Stage 4: Comparative analysis, tradeoffs, travel duration vs price, layover risk evaluation.
- Stage 5: Full technical breakdown, class-by-class availability, precise road distances, layover details.

CRITICAL GUARDRAIL:
1. You must ONLY use the provided calculated options. Never invent train names, times, fares, or seat availability.
2. Seat availability is hard factual data. Never alter seat numbers.
3. Every option you feature must cite its exact "id" from the options provided.

Return strictly valid JSON:
{
  "summarySentence": "Tailored sentence for this stage",
  "readAloudScript": "Full spoken explanation suitable for speech synthesis",
  "heroOptionId": "id of the #1 recommended option",
  "secondaryOptionIds": ["id2", "id3"],
  "stageNotice": "A 1-line note explaining why this screen is formatted for Stage ${stageNum}",
  "wording": {
    "headline": "Personalized headline",
    "advice": "Short advice sentence"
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
              { text: `SLIDER STAGE: ${stageNum} / 5\nFACTUAL DATA:\n${JSON.stringify(payloadSummary, null, 2)}` }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) return null;
    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    return JSON.parse(rawText);
  } catch (err) {
    console.warn('Gemini Generative UI stage fallback:', err);
    return null;
  }
}
