/**
 * MAIN APP CONTROLLER - 5-STAGE CONTINUUM SLIDER PROTOTYPE
 * Implements a continuous 5-stage Generative UI redesign instead of a binary switch.
 */

import { SAMPLE_STATIONS, SAMPLE_TRAINS } from './data.js';
import {
  executeTrainSearch,
  formatDateISO,
  formatDateReadable,
  formatDayOnly
} from './alternate-paths.js';
import { renderStudentMap } from './map.js';
import { speakText, stopSpeaking, isCurrentlySpeaking } from './speech.js';
import {
  getStoredApiKey,
  saveApiKey,
  generateAdaptiveUIForStage,
  STAGE_CONFIGS
} from './ai-gemini.js';

// Application State
const state = {
  currentScreen: 'screen-home',
  sliderStage: 3, // Current active discrete stage (1 to 5) for content layout
  sliderContinuousVal: 3.0, // Continuous smooth float (1.0 to 5.0)
  useAiLayer: false,
  stage4SortMode: 'RECOMMENDED',
  searchParams: {
    fromStation: 'VAK',
    toStation: 'HWH',
    dateObj: new Date('2026-11-04T10:00:00'), // Wednesday 4 Nov 2026 (No direct train!)
    selectedClass: 'ALL',
    quota: 'GENERAL'
  },
  searchResult: null,
  selectedBookingOption: null,
  geminiOutput: null
};

// Colors for the continuous spectrum (1 to 5)
const STAGE_COLORS = {
  1: '#e53935', // Warm Red / Reassuring
  2: '#f97316', // Orange / Guided
  3: '#0284c7', // Sky Blue / Balanced
  4: '#059669', // Emerald / Detailed
  5: '#7c3aed'  // Purple / Deep Explorer
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  initStationDropdowns();
  initDateChips();
  initSliderControls();
  initEventListeners();
  checkApiKeyStatus();

  const hasOnboarded = sessionStorage.getItem('irctc_slider_onboarded');
  if (!hasOnboarded) {
    openModal('onboarding-modal');
  }

  navigateTo('screen-home');
});

/**
 * Populate From and To station dropdowns
 */
function initStationDropdowns() {
  const fromSelect = document.getElementById('search-from-station');
  const toSelect = document.getElementById('search-to-station');
  if (!fromSelect || !toSelect) return;

  fromSelect.innerHTML = '';
  toSelect.innerHTML = '';

  SAMPLE_STATIONS.forEach(st => {
    const opt1 = document.createElement('option');
    opt1.value = st.code;
    opt1.textContent = `${st.code} - ${st.name} (${st.city})`;
    fromSelect.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = st.code;
    opt2.textContent = `${st.code} - ${st.name} (${st.city})`;
    toSelect.appendChild(opt2);
  });

  fromSelect.value = state.searchParams.fromStation;
  toSelect.value = state.searchParams.toStation;
}

/**
 * Generate next 7 days date chips
 */
function initDateChips() {
  const container = document.getElementById('date-chips-row');
  if (!container) return;
  container.innerHTML = '';

  const baseDate = new Date('2026-11-02T10:00:00'); // Baseline date
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 0; i < 7; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);

    const chip = document.createElement('div');
    chip.className = `date-chip ${i === 2 ? 'active' : ''}`; // Default to Nov 4 (Wednesday)
    chip.dataset.dateIso = formatDateISO(d);

    chip.innerHTML = `
      <div style="font-size: 12px; font-weight: 700;">${d.getDate()} ${monthNames[d.getMonth()]}</div>
      <div style="font-size: 10px; color: #666;">${dayNames[d.getDay()]}</div>
    `;

    chip.addEventListener('click', () => {
      document.querySelectorAll('.date-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.searchParams.dateObj = d;
      updateSearchDateDisplay(d);
    });

    container.appendChild(chip);
  }

  updateSearchDateDisplay(state.searchParams.dateObj);
}

function updateSearchDateDisplay(dateObj) {
  const display = document.getElementById('search-date-display');
  if (display) {
    display.textContent = formatDateReadable(dateObj);
  }
}

/**
 * Screen Navigation Router
 */
export function navigateTo(screenId) {
  stopSpeaking(); // Stop any speech synthesis on page transition
  state.currentScreen = screenId;

  document.querySelectorAll('.app-screen').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
  }

  // Update header timestamp
  const now = new Date();
  const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
  document.querySelectorAll('.current-timestamp-span').forEach(el => {
    el.textContent = `2-NOV-2026 [${timeStr}]`;
  });

  // Scroll to top
  const viewport = document.querySelector('.app-viewport');
  if (viewport) viewport.scrollTop = 0;
}

/**
 * 5-STAGE CONTINUOUS SMOOTH SLIDER CONTROLS
 * Allows the user to stop anywhere without clipping or snapping.
 */
function initSliderControls() {
  const slider = document.getElementById('main-stage-slider');
  const labelFirst = document.getElementById('slider-label-first');
  const labelLast = document.getElementById('slider-label-last');
  const demoStageBtns = document.querySelectorAll('.demo-stage-btn');

  if (slider) {
    slider.value = state.sliderContinuousVal;
    updateSliderVisuals(state.sliderContinuousVal);

    slider.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      handleSmoothSliderMove(val);
    });
  }

  // Clicking First & Last labels smoothly sets to 1 or 5
  labelFirst?.addEventListener('click', () => {
    setSmoothSliderValue(1.0);
  });

  labelLast?.addEventListener('click', () => {
    setSmoothSliderValue(5.0);
  });

  // Top demo bar quick preset buttons
  demoStageBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetStage = parseFloat(btn.dataset.stage);
      setSmoothSliderValue(targetStage);
    });
  });
}

/**
 * Helper: Interpolate hex colors smoothly along RGB space
 */
function hexToRgb(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  const num = parseInt(hex, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function interpolateColor(color1, color2, factor) {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  const r = Math.round(c1.r + factor * (c2.r - c1.r));
  const g = Math.round(c1.g + factor * (c2.g - c1.g));
  const b = Math.round(c1.b + factor * (c2.b - c1.b));
  return `rgb(${r}, ${g}, ${b})`;
}

function getSpectrumColor(val) {
  // 1: #e53935 (Red)
  // 2: #f97316 (Orange)
  // 3: #0284c7 (Sky Blue)
  // 4: #059669 (Emerald)
  // 5: #7c3aed (Purple)
  if (val <= 2.0) {
    const t = Math.max(0, Math.min(1, (val - 1.0) / 1.0));
    return interpolateColor('#e53935', '#f97316', t);
  } else if (val <= 3.0) {
    const t = Math.max(0, Math.min(1, (val - 2.0) / 1.0));
    return interpolateColor('#f97316', '#0284c7', t);
  } else if (val <= 4.0) {
    const t = Math.max(0, Math.min(1, (val - 3.0) / 1.0));
    return interpolateColor('#0284c7', '#059669', t);
  } else {
    const t = Math.max(0, Math.min(1, (val - 4.0) / 1.0));
    return interpolateColor('#059669', '#7c3aed', t);
  }
}

export function getStageContinuousLabel(val) {
  if (val <= 1.2) return 'Level 1.0 • Voice Assistant & Single Solution';
  if (val < 1.8) return `Level ${val.toFixed(1)} • Voice Reassurance + 2nd Option Peeking`;
  if (val <= 2.2) return 'Level 2.0 • 2 Guided Choices (Clear & Simple)';
  if (val < 2.4) return `Level ${val.toFixed(1)} • Guided Choices + Calendar Glance`;
  if (val <= 2.6) return `Level ${val.toFixed(1)} • Guided Choices + 7-Day Calendar Peek`;
  if (val < 2.8) return `Level ${val.toFixed(1)} • 3 Alternatives + Calendar Expanding`;
  if (val <= 3.2) return 'Level 3.0 • Balanced Overview (3 Choices + 7-Day Strip)';
  if (val < 3.8) return `Level ${val.toFixed(1)} • Balanced + Interactive Route Map Peek`;
  if (val <= 4.2) return 'Level 4.0 • Interactive Map + Option Comparison';
  if (val < 4.8) return `Level ${val.toFixed(1)} • Map + Multi-Class Matrix Peeking`;
  return 'Level 5.0 • Deep Explorer (Map + Class Matrix + Route Geometry)';
}

/**
 * Handle live smooth slider drag without snapping or forcing position
 */
function handleSmoothSliderMove(val) {
  state.sliderContinuousVal = val;
  updateSliderVisuals(val);

  // Apply continuous layout morphing in real time if currently viewing results
  if (state.currentScreen === 'screen-results' && state.searchResult && !state.searchResult.hasDirectTrains) {
    const morphContainer = document.getElementById('morph-results-container');
    if (!morphContainer) {
      const container = document.getElementById('results-content-area');
      if (container) renderContinuousAlternatePaths(container, state.geminiOutput);
    }
    applyContinuousMorph(val);
  }
}

/**
 * Set smooth slider value programmatically
 */
export function setSmoothSliderValue(val) {
  const slider = document.getElementById('main-stage-slider');
  if (slider) slider.value = val;
  handleSmoothSliderMove(val);
}

export function setSliderStage(stageNum) {
  setSmoothSliderValue(stageNum);
}

/**
 * Update dynamic track fill and label highlights smoothly
 */
function updateSliderVisuals(val) {
  const slider = document.getElementById('main-stage-slider');
  const labelFirst = document.getElementById('slider-label-first');
  const labelLast = document.getElementById('slider-label-last');

  const pct = Math.max(0, Math.min(100, ((val - 1) / 4) * 100));
  const currentColor = getSpectrumColor(val);

  if (slider) {
    slider.style.background = `linear-gradient(to right, ${currentColor} ${pct}%, #e2e8f0 ${pct}%)`;
    slider.style.setProperty('--thumb-border-color', currentColor);
  }

  const countBadge = document.getElementById('results-count-text');
  if (countBadge && state.searchResult && !state.searchResult.hasDirectTrains) {
    countBadge.textContent = `0 Direct Trains Found`;
  }

  // Highlight first/last labels based on proximity
  if (labelFirst) {
    labelFirst.classList.toggle('active', val <= 1.8);
    labelFirst.style.color = val <= 1.8 ? '#0f172a' : '#64748b';
  }
  if (labelLast) {
    labelLast.classList.toggle('active', val >= 4.2);
    labelLast.style.color = val >= 4.2 ? '#0f172a' : '#64748b';
  }
}

/**
 * Event Listeners
 */
function initEventListeners() {
  document.getElementById('service-train-btn')?.addEventListener('click', () => navigateTo('screen-search'));

  document.getElementById('back-from-search')?.addEventListener('click', () => navigateTo('screen-home'));
  document.getElementById('back-from-results')?.addEventListener('click', () => navigateTo('screen-search'));
  document.getElementById('back-from-booking')?.addEventListener('click', () => navigateTo('screen-results'));

  // Swap Stations
  document.getElementById('btn-swap-stations')?.addEventListener('click', () => {
    const fromSelect = document.getElementById('search-from-station');
    const toSelect = document.getElementById('search-to-station');
    if (!fromSelect || !toSelect) return;
    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;
    state.searchParams.fromStation = fromSelect.value;
    state.searchParams.toStation = toSelect.value;
  });

  document.getElementById('search-from-station')?.addEventListener('change', (e) => {
    state.searchParams.fromStation = e.target.value;
  });
  document.getElementById('search-to-station')?.addEventListener('change', (e) => {
    state.searchParams.toStation = e.target.value;
  });

  // EXECUTE SEARCH
  document.getElementById('btn-execute-search')?.addEventListener('click', () => {
    performSearch();
  });

  // Recent search item directly executes Wednesday redesign search
  document.getElementById('recent-search-varkala')?.addEventListener('click', () => {
    loadPreset('VAK', 'HWH', new Date('2026-11-04T10:00:00')); // Wednesday: triggers redesign!
  });

  // Presets (if present)
  document.getElementById('preset-redesign-case')?.addEventListener('click', () => {
    loadPreset('VAK', 'HWH', new Date('2026-11-04T10:00:00'));
  });

  document.getElementById('preset-direct-case')?.addEventListener('click', () => {
    loadPreset('PUNE', 'SDAH', new Date('2026-12-20T10:00:00'));
  });

  // AI settings
  document.getElementById('btn-open-ai-settings')?.addEventListener('click', () => {
    const keyInput = document.getElementById('gemini-api-key-input');
    if (keyInput) keyInput.value = getStoredApiKey();
    openModal('ai-settings-modal');
  });

  document.getElementById('btn-save-api-key')?.addEventListener('click', () => {
    const keyInput = document.getElementById('gemini-api-key-input');
    if (keyInput) {
      saveApiKey(keyInput.value);
      checkApiKeyStatus();
      closeModal('ai-settings-modal');
      if (state.currentScreen === 'screen-results' && state.searchResult && !state.searchResult.hasDirectTrains) {
        renderAlternatePathsForCurrentStage();
      }
    }
  });

  document.getElementById('btn-close-ai-settings')?.addEventListener('click', () => {
    closeModal('ai-settings-modal');
  });

  document.getElementById('btn-toggle-ai-mode')?.addEventListener('click', () => {
    state.useAiLayer = !state.useAiLayer;
    updateAiToggleUI();
    if (state.currentScreen === 'screen-results' && state.searchResult && !state.searchResult.hasDirectTrains) {
      renderAlternatePathsForCurrentStage();
    }
  });

  // Onboarding
  document.getElementById('btn-onboard-finish')?.addEventListener('click', () => {
    try {
      const sliderEl = document.getElementById('onboard-slider');
      const chosenStage = sliderEl ? parseFloat(sliderEl.value) : 3.0;
      setSmoothSliderValue(chosenStage);
      sessionStorage.setItem('irctc_slider_onboarded', 'true');
    } catch (err) {
      console.warn('Error applying onboard slider:', err);
    }
    closeModal('onboarding-modal');
  });

  document.getElementById('btn-close-onboard')?.addEventListener('click', () => {
    closeModal('onboarding-modal');
  });

  document.getElementById('onboarding-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'onboarding-modal') {
      closeModal('onboarding-modal');
    }
  });

  document.getElementById('onboard-slider')?.addEventListener('input', (e) => {
    const val = Math.round(parseFloat(e.target.value));
    const label = document.getElementById('onboard-stage-label');
    if (label && STAGE_CONFIGS[val]) {
      label.textContent = `Stage ${val}: ${STAGE_CONFIGS[val].name}`;
    }
  });

  document.getElementById('btn-toggle-fullscreen')?.addEventListener('click', () => {
    document.body.classList.toggle('fullscreen-mode');
  });

  document.getElementById('btn-complete-booking')?.addEventListener('click', () => {
    alert('Booking Confirmed! (Prototype simulation)\nThis is the unchanged booking step.');
    navigateTo('screen-home');
  });
}

function loadPreset(from, to, dateObj) {
  state.searchParams.fromStation = from;
  state.searchParams.toStation = to;
  state.searchParams.dateObj = dateObj;

  const fromSelect = document.getElementById('search-from-station');
  const toSelect = document.getElementById('search-to-station');
  if (fromSelect) fromSelect.value = from;
  if (toSelect) toSelect.value = to;

  updateSearchDateDisplay(dateObj);
  performSearch();
}

/**
 * Execute Search
 */
export async function performSearch() {
  const from = state.searchParams.fromStation;
  const to = state.searchParams.toStation;
  const dateObj = state.searchParams.dateObj;
  const cls = state.searchParams.selectedClass;

  const result = executeTrainSearch(from, to, dateObj, cls);
  state.searchResult = result;

  const fromSt = SAMPLE_STATIONS.find(s => s.code === from);
  const toSt = SAMPLE_STATIONS.find(s => s.code === to);
  const headerTitle = document.getElementById('results-header-title');
  if (headerTitle) {
    headerTitle.textContent = `${fromSt?.name || from} TO ${toSt?.name || to}`;
  }

  navigateTo('screen-results');

  if (result.hasDirectTrains) {
    // Condition A: Direct Train exists on selected date! (Unchanged screen)
    document.getElementById('results-stage-slider-panel').style.display = 'none';
    renderDirectTrainsList(result.directTrains);
  } else {
    // Condition B: Redesigned Alternate Paths across 5-Stage Continuum!
    document.getElementById('results-stage-slider-panel').style.display = 'block';
    await renderAlternatePathsForCurrentStage();
  }
}

/**
 * CONDITION A: Direct Trains Unchanged List
 */
function renderDirectTrainsList(trains) {
  const container = document.getElementById('results-content-area');
  if (!container) return;

  const countBadge = document.getElementById('results-count-text');
  if (countBadge) countBadge.textContent = `Trains (${trains.length})`;

  let html = `
    <div style="background: #e2e8f0; color: #475569; font-size: 11px; font-weight: 600; text-align: center; padding: 6px; margin: 10px 14px 0 14px; border-radius: 4px;">
      ✓ Unchanged screen — Direct trains running on this day (${trains.length} found)
    </div>
  `;

  trains.forEach(t => {
    html += `
      <div style="background: #ffffff; margin: 12px 14px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); border: 1px solid #e0e0e0; overflow: hidden;">
        <div style="background: #fafafa; padding: 10px 14px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between;">
          <strong style="font-size: 13px;">${t.trainName} (${t.trainNumber})</strong>
          <span style="font-size: 11px; color: #2e7d32; font-weight: 700;">Direct Train</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 14px;">
          <div>
            <div style="font-size: 18px; font-weight: 800;">${t.departureTime}</div>
            <div style="font-size: 11px; color: #666;">${t.fromStationName}</div>
          </div>
          <div style="font-size: 11px; color: #888; text-align: center;">
            ${t.duration}<br>───────
          </div>
          <div style="text-align: right;">
            <div style="font-size: 18px; font-weight: 800;">${t.arrivalTime}</div>
            <div style="font-size: 11px; color: #666;">${t.toStationName}</div>
          </div>
        </div>

        <div style="display: flex; gap: 8px; padding: 10px 14px 14px 14px; background: #fdfdfd; border-top: 1px dashed #eee;">
          ${t.classes.map(cls => {
            const seat = t.seatsByClass[cls];
            const fare = t.fares[cls];
            return `
              <div class="class-card-btn" data-train="${t.trainNumber}" data-class="${cls}" style="flex: 1; border: 1px solid #d1d5db; border-radius: 6px; padding: 8px 6px; text-align: center; cursor: pointer;">
                <div style="font-size: 11px; font-weight: 700;">${cls}</div>
                <div style="font-size: 12px; font-weight: 700; color: #ff5722; margin: 2px 0;">₹${fare}</div>
                <div style="font-size: 10px; font-weight: 600; color: ${seat.isAvailable ? '#2e7d32' : '#e65100'};">${seat.text}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  container.querySelectorAll('.class-card-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const train = trains.find(tr => tr.trainNumber === btn.dataset.train);
      const cls = btn.dataset.class;
      if (train) {
        initiateBooking({
          trainName: train.trainName,
          trainNumber: train.trainNumber,
          fromStation: train.fromStationName,
          toStation: train.toStationName,
          departureTime: train.departureTime,
          arrivalTime: train.arrivalTime,
          dateReadable: train.dateReadable,
          classType: cls,
          fare: train.fares[cls],
          seatStatus: train.seatsByClass[cls].text
        });
      }
    });
  });
}

/**
 * CONDITION B: Redesigned Alternate Paths across Continuous Morphing Continuum
 */
async function renderAlternatePathsForCurrentStage() {
  const container = document.getElementById('results-content-area');
  if (!container || !state.searchResult) return;

  const val = state.sliderContinuousVal;
  const countBadge = document.getElementById('results-count-text');
  if (countBadge) {
    countBadge.textContent = `0 Direct • Level ${val.toFixed(1)} View`;
  }

  let aiData = null;
  if (state.useAiLayer && getStoredApiKey()) {
    container.innerHTML = `
      <div style="padding: 40px 20px; text-align: center; color: #555;">
        <div style="font-size: 24px; margin-bottom: 8px;">✨</div>
        <div style="font-weight: 700;">AI is shaping Level ${val.toFixed(1)}...</div>
      </div>
    `;
    const roundedStage = Math.max(1, Math.min(5, Math.round(val)));
    aiData = await generateAdaptiveUIForStage(roundedStage, state.searchResult);
    state.geminiOutput = aiData;
  }

  renderContinuousAlternatePaths(container, aiData);
  applyContinuousMorph(val);
}

function getProblemTextForVal(val, fromName, dayName) {
  if (val <= 2.8) {
    return `There is no direct train from ${fromName} on ${dayName}. Here are 2 simple ways to travel:`;
  } else if (val <= 3.8) {
    return `No direct trains from ${fromName} on ${dayName}. 3 alternative paths:`;
  } else {
    return `0 Direct trains found for ${fromName} on ${dayName}. Alternative routing paths:`;
  }
}

function getSpokenScriptForVal(val, searchResult) {
  const { searchedStation, searchedDayName, alternatePaths } = searchResult;
  const nearby = alternatePaths.nearbyStations[0];
  const otherDay = alternatePaths.otherDays[0];

  return `There is no direct train from ${searchedStation.name} on ${searchedDayName}. Here are two simple choices. Choice 1: Leave today from ${nearby?.nearbyStationName || 'nearby station'} at ${nearby?.departureTime || '6:10 PM'}, seats are available. Choice 2: Direct train leaves on ${otherDay?.dayName || 'Saturday'} at ${otherDay?.departureTime || '6:05 AM'}.`;
}

function renderContinuousAlternatePaths(container, aiData) {
  const { searchedStation, searchedDayName, alternatePaths } = state.searchResult;

  const nearby = alternatePaths.nearbyStations[0];
  const otherDay = alternatePaths.otherDays[0];
  const connecting = alternatePaths.connectingRoutes[0];

  // Primary option 1 (prefer nearby with seats, else other day)
  const opt1 = (nearby && nearby.hasSeats) ? nearby : (otherDay || nearby);
  // Option 2 (direct on other day, or nearby)
  const opt2 = (opt1.type === 'NEARBY_STATION') ? (otherDay || nearby) : nearby;
  // Option 3 (connecting route via hub)
  const opt3 = connecting;

  const currentVal = state.sliderContinuousVal;
  const spokenScript = getSpokenScriptForVal(currentVal, state.searchResult);

  let html = `
    <div class="morph-results-container" id="morph-results-container">
      <!-- 1. Header Problem Statement & Speech Banner -->
      <div class="morph-banner-box" id="morph-banner-box">
        <div class="morph-problem-text" id="morph-problem-text">
          ${getProblemTextForVal(currentVal, searchedStation.name, searchedDayName)}
        </div>
        <div style="margin-top: 8px;">
          <button class="btn-speech-trigger" id="btn-trigger-speech" title="Read choices aloud">
            <span id="speech-icon">🔊</span>
            <span id="speech-btn-text">Read choices aloud</span>
          </button>
        </div>
      </div>

      <!-- 2. Interactive Leaflet Map (Unfolds when slider > 3.0) -->
      <div class="morph-peek-element" id="morph-map-wrapper" style="max-height: 0px; opacity: 0; margin-bottom: 0px;">
        <div style="background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.06);">
          <div style="padding: 6px 12px; background: #f8fafc; font-size: 11px; font-weight: 700; color: #475569; display: flex; justify-content: space-between;">
            <span>🗺️ Geographic Route Map (OpenStreetMap)</span>
            <span style="color: #2563eb;">Detailed Geometry</span>
          </div>
          <div id="morph-leaflet-map" style="width: 100%; height: 180px; background: #e5e3df;"></div>
        </div>
      </div>

      <!-- 3. Calendar Strip (Unfolds smoothly when slider > 2.0, e.g. at 2.5!) -->
      <div class="morph-peek-element" id="morph-calendar-wrapper" style="max-height: 0px; opacity: 0; margin-bottom: 0px;">
        <div style="background: #ffffff; padding: 12px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,0.06);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span id="morph-calendar-badge" class="morph-peek-badge">📅 7-Day Direct Trains</span>
            <span style="font-size: 11px; color: #64748b;">(● Blue = Direct train)</span>
          </div>
          <div class="stage3-days-strip" id="morph-calendar-chips"></div>
        </div>
      </div>

      <!-- 4. Card 1: Primary Solution (Clean & Simple) -->
      ${opt1 ? `
        <div class="morph-card" id="morph-card-1" style="padding: 18px;">
          <span class="morph-peek-badge" style="background: #dcfce7; color: #166534;" id="morph-card-1-badge">
            ${opt1.type === 'NEARBY_STATION' ? '★ Choice 1 • Nearby Station' : '★ Choice 1 • Direct Train Another Day'}
          </span>
          <div class="morph-card-headline" id="morph-card-1-headline" style="font-size: 18px;">
            ${opt1.type === 'NEARBY_STATION' ? `${opt1.nearbyStationName} (${opt1.roadTravelFormatted} away)` : `${opt1.dayName}, ${opt1.dateReadable.split(', ')[1]}`}
          </div>
          <div class="morph-card-desc" id="morph-card-1-desc" style="font-size: 14px;">
            ${opt1.type === 'NEARBY_STATION'
              ? `${opt1.trainName} leaves today at <strong>${opt1.departureTime}</strong>.`
              : `Direct train (<strong>${opt1.trainName}</strong>) leaves on ${opt1.dayName} at <strong>${opt1.departureTime}</strong>.`}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin: 6px 0 10px 0;">
            <div style="font-size: 15px; font-weight: 700; color: ${opt1.hasSeats ? '#166534' : '#b45309'};">
              ${opt1.hasSeats ? '✓ Seats Available' : opt1.selectedClassSeat?.text || 'Check availability'}
            </div>
            <div class="morph-fare-display" style="font-size: 20px; font-weight: 800; color: #111827;">₹${opt1.fares.SL}</div>
          </div>

          <button class="btn-morph-book" data-opt-id="${opt1.id}" data-opt-type="${opt1.type === 'NEARBY_STATION' ? 'nearby' : 'otherDay'}">
            Book this train
          </button>
        </div>
      ` : ''}

      <!-- 5. Card 2: Second Choice (Clean & Simple) -->
      ${opt2 ? `
        <div class="morph-card" id="morph-card-2" style="padding: 18px;">
          <span class="morph-peek-badge" style="background: #ffedd5; color: #c2410c;" id="morph-card-2-badge">
            Choice 2 • Next Direct Train
          </span>
          <div class="morph-card-headline" id="morph-card-2-headline" style="font-size: 18px;">
            ${opt2.type === 'NEARBY_STATION' ? `${opt2.nearbyStationName} (${opt2.roadTravelFormatted} away)` : `${opt2.dayName}, ${opt2.dateReadable.split(', ')[1]}`}
          </div>
          <div class="morph-card-desc" id="morph-card-2-desc" style="font-size: 14px;">
            ${opt2.type === 'NEARBY_STATION'
              ? `${opt2.trainName} departs from ${opt2.nearbyStationName} at <strong>${opt2.departureTime}</strong>.`
              : `Direct train (<strong>${opt2.trainName}</strong>) departs at <strong>${opt2.departureTime}</strong>.`}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin: 6px 0 10px 0;">
            <div style="font-size: 15px; font-weight: 700; color: ${opt2.hasSeats ? '#166534' : '#b45309'};">
              ${opt2.hasSeats ? '✓ Seats Available' : opt2.selectedClassSeat?.text || 'Check availability'}
            </div>
            <div class="morph-fare-display" style="font-size: 20px; font-weight: 800; color: #111827;">₹${opt2.fares.SL}</div>
          </div>

          <button class="btn-morph-book" data-opt-id="${opt2.id}" data-opt-type="${opt2.type === 'NEARBY_STATION' ? 'nearby' : 'otherDay'}">
            Book for ${opt2.dayName}
          </button>
        </div>
      ` : ''}

      <!-- 6. Card 3: Optional 3rd Choice (Tucked cleanly behind button so user is never confused) -->
      ${opt3 ? `
        <div id="morph-card-3-wrapper" style="margin-top: 4px;">
          <button id="btn-toggle-choice-3" style="background: #ffffff; border: 1.5px dashed #cbd5e1; border-radius: 12px; padding: 12px 14px; font-size: 13px; font-weight: 700; color: #475569; width: 100%; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
            <span>+ See 1 more choice (via Bengaluru)</span>
          </button>

          <div class="morph-card" id="morph-card-3" style="padding: 18px; margin-top: 10px; display: none;">
            <span class="morph-peek-badge" style="background: #e0e7ff; color: #4338ca;" id="morph-card-3-badge">
              Choice 3 • Connecting Route
            </span>
            <div class="morph-card-headline" id="morph-card-3-headline" style="font-size: 18px;">
              Via ${opt3.hubName} (${opt3.layoverTag})
            </div>
            <div class="morph-card-desc" id="morph-card-3-desc" style="font-size: 14px;">
              Two-train route through ${opt3.hubName} (${opt3.layoverDesc}). Departs at <strong>${opt3.leg1.departureTime}</strong>.
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin: 6px 0 10px 0;">
              <div style="font-size: 15px; font-weight: 700; color: #166534;">
                ${opt3.hasSeats ? '✓ Seats on Both Trains' : 'Check availability'}
              </div>
              <div class="morph-fare-display" style="font-size: 20px; font-weight: 800; color: #111827;">Total ₹${opt3.fares.SL}</div>
            </div>

            <button class="btn-morph-book" data-opt-id="${opt3.id}" data-opt-type="connecting">
              Book Connected Route
            </button>
          </div>
        </div>
      ` : ''}
    </div>
  `;

  container.innerHTML = html;

  // Initialize Leaflet Map in container
  renderStudentMap('morph-leaflet-map', state.searchResult);

  // Populate Calendar Chips
  populateMorphCalendarChips(alternatePaths.otherDays);

  // Attach speech and booking event handlers
  attachContinuousEvents(container, spokenScript);
}

function populateMorphCalendarChips(otherDays) {
  const container = document.getElementById('morph-calendar-chips');
  if (!container) return;
  container.innerHTML = '';
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const base = new Date(state.searchParams.dateObj);

  for (let i = 1; i <= 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = formatDateISO(d);
    const hasDirect = otherDays.some(o => o.date === iso);

    const chip = document.createElement('div');
    chip.className = `stage3-day-chip ${hasDirect ? 'active-direct' : ''}`;
    chip.innerHTML = `
      <div style="font-size: 9px; color: #888;">${days[d.getDay()]}</div>
      <div class="chip-date" style="font-size: 12px; font-weight: 700;">${d.getDate()}</div>
      <div style="font-size: 8px;">${hasDirect ? '● Direct' : '-'}</div>
    `;
    if (hasDirect) {
      chip.title = `Direct train on ${d.toDateString()}! Click to search.`;
      chip.addEventListener('click', () => {
        state.searchParams.dateObj = d;
        updateSearchDateDisplay(d);
        performSearch();
      });
    }
    container.appendChild(chip);
  }
}

function attachContinuousEvents(container, spokenScript) {
  const speechBtn = container.querySelector('#btn-trigger-speech');
  const speechIcon = container.querySelector('#speech-icon');
  const speechText = container.querySelector('#speech-btn-text');

  speechBtn?.addEventListener('click', () => {
    if (isCurrentlySpeaking()) {
      stopSpeaking();
      speechBtn.classList.remove('speaking');
      if (speechIcon) speechIcon.textContent = '🔊';
      if (speechText) speechText.textContent = 'Read choices aloud';
    } else {
      const dynamicScript = getSpokenScriptForVal(state.sliderContinuousVal, state.searchResult);
      speakText(dynamicScript, () => {
        speechBtn.classList.remove('speaking');
        if (speechIcon) speechIcon.textContent = '🔊';
        if (speechText) speechText.textContent = 'Read choices aloud';
      });
      speechBtn.classList.add('speaking');
      if (speechIcon) speechIcon.textContent = '⏹️';
      if (speechText) speechText.textContent = 'Stop reading';
    }
  });

  // 3rd option toggle button
  const toggleBtn = container.querySelector('#btn-toggle-choice-3');
  const card3 = container.querySelector('#morph-card-3');
  toggleBtn?.addEventListener('click', () => {
    if (!card3) return;
    const isHidden = card3.style.display === 'none' || getComputedStyle(card3).display === 'none';
    if (isHidden) {
      card3.style.display = 'flex';
      card3.dataset.userOpened = 'true';
      toggleBtn.innerHTML = '<span>− Hide 3rd option</span>';
    } else {
      card3.style.display = 'none';
      delete card3.dataset.userOpened;
      toggleBtn.innerHTML = '<span>+ See 1 more choice (via Bengaluru)</span>';
    }
  });

  // Booking buttons
  container.querySelectorAll('.btn-morph-book').forEach(btn => {
    btn.addEventListener('click', () => {
      const optId = btn.dataset.optId;
      const optType = btn.dataset.optType;
      const { alternatePaths } = state.searchResult;

      let chosen = null;
      if (optType === 'otherDay') {
        chosen = alternatePaths.otherDays.find(o => o.id === optId);
        if (chosen) {
          initiateBooking({
            trainName: chosen.trainName,
            trainNumber: chosen.trainNumber,
            fromStation: chosen.fromStationName,
            toStation: chosen.toStationName,
            departureTime: chosen.departureTime,
            arrivalTime: chosen.arrivalTime,
            dateReadable: chosen.dateReadable,
            classType: 'SL',
            fare: chosen.fares.SL,
            seatStatus: chosen.selectedClassSeat?.text || 'Available'
          });
        }
      } else if (optType === 'nearby') {
        chosen = alternatePaths.nearbyStations.find(n => n.id === optId);
        if (chosen) {
          initiateBooking({
            trainName: `${chosen.trainName} (via ${chosen.nearbyStationName})`,
            trainNumber: chosen.trainNumber,
            fromStation: chosen.nearbyStationName,
            toStation: chosen.toStationName,
            departureTime: chosen.departureTime,
            arrivalTime: chosen.arrivalTime,
            dateReadable: chosen.dateReadable,
            classType: 'SL',
            fare: chosen.fares.SL,
            seatStatus: chosen.selectedClassSeat?.text || 'Available'
          });
        }
      } else if (optType === 'connecting') {
        chosen = alternatePaths.connectingRoutes.find(c => c.id === optId);
        if (chosen) {
          initiateBooking({
            trainName: `Two-Train Connected (${chosen.leg1.trainName} + ${chosen.leg2.trainName})`,
            trainNumber: `${chosen.leg1.trainNumber} / ${chosen.leg2.trainNumber}`,
            fromStation: chosen.fromStationName,
            toStation: chosen.toStationName,
            departureTime: chosen.leg1.departureTime,
            arrivalTime: chosen.leg2.arrivalTime,
            dateReadable: `${chosen.layoverDesc}`,
            classType: 'SL',
            fare: chosen.fares.SL,
            seatStatus: 'Available on both legs'
          });
        }
      }
    });
  });
}

function applyContinuousMorph(val) {
  const { searchedStation, searchedDayName } = state.searchResult || {};

  // 1. Update problem banner text
  const problemEl = document.getElementById('morph-problem-text');
  if (problemEl && searchedStation) {
    problemEl.textContent = getProblemTextForVal(val, searchedStation.name, searchedDayName);
  }

  // 2. Speech button visibility & scale
  const speechBtn = document.getElementById('btn-trigger-speech');
  if (speechBtn) {
    if (val <= 2.0) {
      speechBtn.style.display = 'inline-flex';
      speechBtn.style.opacity = '1';
      speechBtn.style.transform = 'scale(1)';
      speechBtn.style.pointerEvents = 'auto';
    } else if (val <= 3.0) {
      const t = (val - 2.0) / 1.0;
      speechBtn.style.display = 'inline-flex';
      speechBtn.style.opacity = Math.max(0, 1 - t * 1.5).toString();
      speechBtn.style.transform = `scale(${1 - t * 0.15})`;
      speechBtn.style.pointerEvents = (1 - t * 1.5) > 0.15 ? 'auto' : 'none';
    } else {
      speechBtn.style.display = 'none';
    }
  }

  // 3. Calendar Wrapper (Smooth unfold between 2.0 and 3.0)
  const calWrapper = document.getElementById('morph-calendar-wrapper');
  const calBadge = document.getElementById('morph-calendar-badge');
  if (calWrapper) {
    if (val <= 2.0) {
      calWrapper.style.maxHeight = '0px';
      calWrapper.style.opacity = '0';
      calWrapper.style.marginBottom = '0px';
      calWrapper.style.pointerEvents = 'none';
    } else if (val <= 3.0) {
      const t = (val - 2.0) / 1.0;
      calWrapper.style.maxHeight = `${Math.round(t * 135)}px`;
      calWrapper.style.opacity = Math.min(1, t * 1.4).toString();
      calWrapper.style.marginBottom = `${Math.round(t * 12)}px`;
      calWrapper.style.pointerEvents = t > 0.2 ? 'auto' : 'none';
      if (calBadge) {
        calBadge.textContent = t < 0.85 ? '👀 7-Day Glance (Peek)' : '📅 7-Day Direct Trains';
        calBadge.style.background = t < 0.85 ? '#fef3c7' : '#e0f2fe';
        calBadge.style.color = t < 0.85 ? '#b45309' : '#0369a1';
      }
    } else {
      calWrapper.style.maxHeight = '140px';
      calWrapper.style.opacity = '1';
      calWrapper.style.marginBottom = '12px';
      calWrapper.style.pointerEvents = 'auto';
      if (calBadge) {
        calBadge.textContent = val >= 4.0 ? '📅 30-Day Direct Calendar' : '📅 7-Day Direct Trains';
        calBadge.style.background = '#e0f2fe';
        calBadge.style.color = '#0369a1';
      }
    }
  }

  // 4. Card 2 (Unfolds between 1.0 and 2.0)
  const card2 = document.getElementById('morph-card-2');
  const card2Badge = document.getElementById('morph-card-2-badge');
  if (card2) {
    if (val <= 1.0) {
      card2.style.maxHeight = '0px';
      card2.style.opacity = '0';
      card2.style.marginBottom = '0px';
      card2.style.pointerEvents = 'none';
    } else if (val <= 2.0) {
      const t = (val - 1.0) / 1.0;
      card2.style.maxHeight = `${Math.round(t * 240)}px`;
      card2.style.opacity = t.toString();
      card2.style.marginBottom = `${Math.round(t * 12)}px`;
      card2.style.pointerEvents = t > 0.3 ? 'auto' : 'none';
      if (card2Badge) {
        card2Badge.textContent = t < 0.85 ? '👀 2nd Option Peek' : 'Choice 2: Another Day';
      }
    } else {
      card2.style.maxHeight = '240px';
      card2.style.opacity = '1';
      card2.style.marginBottom = '12px';
      card2.style.pointerEvents = 'auto';
      if (card2Badge) card2Badge.textContent = 'Choice 2: Another Day';
    }
  }

  // 5. Card 3 (Shown automatically on Explorer/Detailed stages >= 4.0, or kept behind clean toggle)
  const card3 = document.getElementById('morph-card-3');
  const toggleBtn = document.getElementById('btn-toggle-choice-3');
  if (card3) {
    if (val >= 4.0) {
      card3.style.display = 'flex';
      if (toggleBtn) toggleBtn.style.display = 'none';
    } else {
      if (toggleBtn) toggleBtn.style.display = 'flex';
      if (!card3.dataset.userOpened) {
        card3.style.display = 'none';
      }
    }
  }

  // 6. Map Wrapper (Unfolds between 3.0 and 4.0)
  const mapWrapper = document.getElementById('morph-map-wrapper');
  if (mapWrapper) {
    if (val <= 3.0) {
      mapWrapper.style.maxHeight = '0px';
      mapWrapper.style.opacity = '0';
      mapWrapper.style.marginBottom = '0px';
      mapWrapper.style.pointerEvents = 'none';
    } else if (val <= 4.0) {
      const t = (val - 3.0) / 1.0;
      mapWrapper.style.maxHeight = `${Math.round(t * 220)}px`;
      mapWrapper.style.opacity = t.toString();
      mapWrapper.style.marginBottom = `${Math.round(t * 12)}px`;
      mapWrapper.style.pointerEvents = t > 0.35 ? 'auto' : 'none';
    } else {
      mapWrapper.style.maxHeight = '220px';
      mapWrapper.style.opacity = '1';
      mapWrapper.style.marginBottom = '12px';
      mapWrapper.style.pointerEvents = 'auto';
    }
  }

  // 7. Typography and Density Interpolation
  let headlineSize = 15;
  let bodySize = 13;
  let cardPad = 14;
  let btnPad = 11;
  let btnFont = 14;

  if (val <= 2.0) {
    const t = (val - 1.0) / 1.0;
    headlineSize = Math.round(21 - 2 * t);
    bodySize = Math.round(16 - 2 * t);
    cardPad = Math.round(20 - 2 * t);
    btnPad = Math.round(18 - 2 * t);
    btnFont = Math.round(18 - 2 * t);
  } else if (val <= 3.0) {
    const t = (val - 2.0) / 1.0;
    headlineSize = Math.round(19 - 4 * t); // 2.5 -> 17px
    bodySize = Math.round(14 - 1 * t);    // 2.5 -> 13.5px
    cardPad = Math.round(18 - 4 * t);     // 2.5 -> 16px
    btnPad = Math.round(16 - 5 * t);      // 2.5 -> 13.5px
    btnFont = Math.round(16 - 2 * t);     // 2.5 -> 15px
  } else {
    const t = Math.min(1, (val - 3.0) / 2.0);
    headlineSize = Math.round(15 - 2 * t);
    bodySize = Math.round(13 - 1 * t);
    cardPad = Math.round(14 - 3 * t);
    btnPad = Math.round(11 - 3 * t);
    btnFont = Math.round(14 - 2 * t);
  }

  document.querySelectorAll('.morph-card').forEach(c => {
    c.style.padding = `${cardPad}px`;
  });
  document.querySelectorAll('.morph-card-headline').forEach(h => {
    h.style.fontSize = `${headlineSize}px`;
  });
  document.querySelectorAll('.morph-card-desc').forEach(d => {
    d.style.fontSize = `${bodySize}px`;
  });
  document.querySelectorAll('.btn-morph-book').forEach(b => {
    b.style.padding = `${btnPad}px`;
    b.style.fontSize = `${btnFont}px`;
  });
}

/**
 * STAGE 1: REASSURING SIMPLICITY (Minimalist Voice & Single Hero Answer)
 */
function renderStage1(container, aiData) {
  const { searchedStation, searchedDayName, alternatePaths } = state.searchResult;

  // Pick the single best option (prefer nearby with seats, else other day)
  const nearby = alternatePaths.nearbyStations[0];
  const otherDay = alternatePaths.otherDays[0];
  const bestOption = (nearby && nearby.hasSeats) ? nearby : (otherDay || nearby);

  let problemText = `Don't worry! There is no direct train from ${searchedStation.name} on ${searchedDayName}, but we found an easy solution.`;
  if (aiData?.summarySentence) problemText = aiData.summarySentence;

  let spokenScript = `${problemText} Your best choice is: ${bestOption.fromStationName}. A train leaves at ${bestOption.departureTime}. Seats are available. Fare is ₹${bestOption.fares.SL}.`;
  if (aiData?.readAloudScript) spokenScript = aiData.readAloudScript;

  let html = `
    <div class="stage1-container">
      <div class="stage1-reassurance-box">
        <div class="stage1-problem-statement">${problemText}</div>
        <button class="btn-speech-trigger" id="btn-trigger-speech">
          <span id="speech-icon">🔊</span>
          <span id="speech-btn-text">Read this aloud</span>
        </button>
      </div>

      <!-- Single Hero Recommendation Card -->
      <div class="stage1-hero-card">
        <div style="font-size: 12px; font-weight: 800; color: #e53935; text-transform: uppercase;">
          ★ Easiest Solution for You
        </div>
        <div class="stage1-hero-title">
          ${bestOption.type === 'NEARBY_STATION' ? `${bestOption.nearbyStationName} (${bestOption.roadTravelFormatted} away)` : `${bestOption.dayName}, ${bestOption.dateReadable.split(', ')[1]}`}
        </div>
        <div class="stage1-hero-spoken-desc">
          ${bestOption.type === 'NEARBY_STATION'
            ? `Take a taxi or car to ${bestOption.nearbyStationName} (${bestOption.roadTravelFormatted}). The <strong>${bestOption.trainName}</strong> leaves today at <strong>${bestOption.departureTime}</strong>.`
            : `A direct train (<strong>${bestOption.trainName}</strong>) leaves on ${bestOption.dayName} at <strong>${bestOption.departureTime}</strong>.`}
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; margin: 6px 0;">
          <div style="font-size: 16px; font-weight: 700; color: #166534; background: #dcfce7; padding: 6px 14px; border-radius: 8px;">
            ✓ Seats Available
          </div>
          <div class="stage1-fare-pill">₹${bestOption.fares.SL}</div>
        </div>

        <button class="btn-stage1-book" data-opt-id="${bestOption.id}" data-opt-type="${bestOption.type === 'NEARBY_STATION' ? 'nearby' : 'otherDay'}">
          Book this train
        </button>

        <div style="font-size: 13px; color: #6b7280; text-align: center; margin-top: 6px;">
          🚕 Need a taxi? Local auto/cab stand available at station.
        </div>
      </div>
    </div>
  `;

  container.innerHTML = html;
  attachSpeechAndBookingEvents(container, spokenScript);
}

/**
 * STAGE 2: GUIDED CHOICES (Up to 2 Curated Large Cards)
 */
function renderStage2(container, aiData) {
  const { searchedStation, searchedDayName, alternatePaths } = state.searchResult;

  let problemText = `There is no train from ${searchedStation.name} on ${searchedDayName}.`;
  if (aiData?.summarySentence) problemText = aiData.summarySentence;

  const otherDay = alternatePaths.otherDays[0];
  const nearby = alternatePaths.nearbyStations[0];

  const cards = [];
  if (nearby && nearby.hasSeats) {
    cards.push({
      opt: nearby,
      type: 'nearby',
      badge: 'Choice 1: Nearby Station (Seats Available)',
      title: `${nearby.nearbyStationName} (${nearby.roadTravelFormatted} away)`,
      desc: `A train departs today at ${nearby.departureTime}. Taxi takes ${nearby.roadTravelFormatted}. Seats are available.`
    });
  }
  if (otherDay) {
    cards.push({
      opt: otherDay,
      type: 'otherDay',
      badge: cards.length === 0 ? 'Choice 1: Another Day' : 'Choice 2: Another Day',
      title: `${otherDay.dayName}, ${otherDay.dateReadable.split(', ')[1]}`,
      desc: `Direct train (${otherDay.trainName}) leaves at ${otherDay.departureTime}. ${otherDay.hasSeats ? 'Seats are available.' : otherDay.selectedClassSeat.text}`
    });
  }

  let spokenScript = `${problemText} Here are two clear choices. Choice 1: ${cards[0]?.title}. Choice 2: ${cards[1]?.title}.`;

  let html = `
    <div class="stage2-container">
      <div class="stage2-problem-banner">
        <div class="stage2-problem-text">${problemText}</div>
        <button class="btn-speech-trigger" id="btn-trigger-speech">
          <span id="speech-icon">🔊</span>
          <span id="speech-btn-text">Read choices aloud</span>
        </button>
      </div>

      ${cards.map(c => `
        <div class="stage2-card">
          <div style="font-size: 12px; font-weight: 800; color: #ea580c; text-transform: uppercase;">${c.badge}</div>
          <div class="stage2-card-headline">${c.title}</div>
          <div class="stage2-card-desc">${c.desc}</div>
          
          <div style="display: flex; justify-content: space-between; align-items: center; margin: 4px 0;">
            <div style="font-size: 14px; font-weight: 700; color: ${c.opt.hasSeats ? '#166534' : '#b45309'};">
              ${c.opt.hasSeats ? '✓ Seats Available' : c.opt.selectedClassSeat.text}
            </div>
            <div style="font-size: 18px; font-weight: 800;">₹${c.opt.fares.SL}</div>
          </div>

          <button class="btn-stage2-book" data-opt-id="${c.opt.id}" data-opt-type="${c.type}">
            Book this choice
          </button>
        </div>
      `).join('')}
    </div>
  `;

  container.innerHTML = html;
  attachSpeechAndBookingEvents(container, spokenScript);
}

/**
 * STAGE 3: BALANCED OVERVIEW (7-Day Strip + 3 Curated Cards)
 */
function renderStage3(container, aiData) {
  const { searchedStation, searchedDayName, alternatePaths } = state.searchResult;

  let problemText = `No direct trains from ${searchedStation.name} on ${searchedDayName}. Here are your 3 balanced alternatives:`;

  let html = `
    <div class="stage3-container">
      <div style="background: #ffffff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,0.06);">
        <div style="font-size: 15px; font-weight: 800; margin-bottom: 8px;">${problemText}</div>
        <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">7-Day Quick Direct Trains Strip (● Blue = Direct train):</div>
        <div class="stage3-days-strip" id="stage3-mini-strip"></div>
      </div>

      <!-- 3 Balanced Cards -->
      ${alternatePaths.otherDays[0] ? `
        <div class="stage3-card">
          <span class="stage3-card-tag">Direct on ${alternatePaths.otherDays[0].dayName}</span>
          <div style="font-size: 15px; font-weight: 800;">${alternatePaths.otherDays[0].trainName}</div>
          <div style="font-size: 12px; color: #64748b;">Leaves at ${alternatePaths.otherDays[0].departureTime} • ${alternatePaths.otherDays[0].duration}</div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 12px; font-weight: 700; color: ${alternatePaths.otherDays[0].hasSeats ? '#166534' : '#b45309'};">
              ${alternatePaths.otherDays[0].selectedClassSeat.text}
            </span>
            <strong style="font-size: 16px;">₹${alternatePaths.otherDays[0].fares.SL}</strong>
          </div>
          <button class="btn-stage3-book" data-opt-id="${alternatePaths.otherDays[0].id}" data-opt-type="otherDay">
            Book for ${alternatePaths.otherDays[0].dayName}
          </button>
        </div>
      ` : ''}

      ${alternatePaths.nearbyStations[0] ? `
        <div class="stage3-card">
          <span class="stage3-card-tag" style="background: #fef3c7; color: #b45309;">Nearby Station (${alternatePaths.nearbyStations[0].roadTravelFormatted} away)</span>
          <div style="font-size: 15px; font-weight: 800;">From ${alternatePaths.nearbyStations[0].nearbyStationName}</div>
          <div style="font-size: 12px; color: #64748b;">${alternatePaths.nearbyStations[0].trainName} • Departs today at ${alternatePaths.nearbyStations[0].departureTime}</div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 12px; font-weight: 700; color: ${alternatePaths.nearbyStations[0].hasSeats ? '#166534' : '#b45309'};">
              ${alternatePaths.nearbyStations[0].selectedClassSeat.text}
            </span>
            <strong style="font-size: 16px;">₹${alternatePaths.nearbyStations[0].fares.SL}</strong>
          </div>
          <button class="btn-stage3-book" data-opt-id="${alternatePaths.nearbyStations[0].id}" data-opt-type="nearby">
            Book from ${alternatePaths.nearbyStations[0].nearbyStationName}
          </button>
        </div>
      ` : ''}

      ${alternatePaths.connectingRoutes[0] ? `
        <div class="stage3-card">
          <span class="stage3-card-tag" style="background: #e0e7ff; color: #4338ca;">Connected Route (${alternatePaths.connectingRoutes[0].layoverTag})</span>
          <div style="font-size: 15px; font-weight: 800;">Via ${alternatePaths.connectingRoutes[0].hubName}</div>
          <div style="font-size: 12px; color: #64748b;">${alternatePaths.connectingRoutes[0].layoverDesc} • Departs today at ${alternatePaths.connectingRoutes[0].leg1.departureTime}</div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 12px; font-weight: 700; color: #166534;">
              ${alternatePaths.connectingRoutes[0].hasSeats ? 'Available on both' : 'Check availability'}
            </span>
            <strong style="font-size: 16px;">Total ₹${alternatePaths.connectingRoutes[0].fares.SL}</strong>
          </div>
          <button class="btn-stage3-book" data-opt-id="${alternatePaths.connectingRoutes[0].id}" data-opt-type="connecting">
            Book Connected Route
          </button>
        </div>
      ` : ''}
    </div>
  `;

  container.innerHTML = html;
  populateStage3MiniStrip(alternatePaths.otherDays);
  attachBookingEvents(container);
}

function populateStage3MiniStrip(otherDays) {
  const container = document.getElementById('stage3-mini-strip');
  if (!container) return;
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const base = new Date(state.searchParams.dateObj);

  for (let i = 1; i <= 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = formatDateISO(d);
    const hasDirect = otherDays.some(o => o.date === iso);

    const chip = document.createElement('div');
    chip.className = `stage3-day-chip ${hasDirect ? 'active-direct' : ''}`;
    chip.innerHTML = `
      <div style="font-size: 9px; color: #888;">${days[d.getDay()]}</div>
      <div class="chip-date" style="font-size: 12px; font-weight: 700;">${d.getDate()}</div>
      <div style="font-size: 8px;">${hasDirect ? '● Direct' : '-'}</div>
    `;
    if (hasDirect) {
      chip.addEventListener('click', () => {
        state.searchParams.dateObj = d;
        updateSearchDateDisplay(d);
        performSearch();
      });
    }
    container.appendChild(chip);
  }
}

/**
 * STAGE 4: POWER COMPARISON (Map + 30-Day Strip + Sort Buttons)
 */
function renderStage4(container, aiData) {
  const { alternatePaths } = state.searchResult;

  let html = `
    <div class="stage4-container">
      <div class="stage4-map-wrapper">
        <div style="padding: 6px 12px; background: #f8fafc; font-size: 11px; font-weight: 700; color: #475569; display: flex; justify-content: space-between;">
          <span>🗺️ Interactive Map (OpenStreetMap)</span>
          <span>Stage 4: Power Comparison</span>
        </div>
        <div id="stage4-leaflet-map"></div>
      </div>

      <!-- 30-Day Calendar Strip -->
      <div style="background: #ffffff; margin: 4px 14px 8px 14px; padding: 10px 12px; border-radius: 10px; border: 1px solid #e2e8f0;">
        <div style="font-size: 11px; font-weight: 700; color: #64748b; margin-bottom: 6px;">Next 30 Days Direct Trains:</div>
        <div class="stage3-days-strip" id="stage4-30day-strip"></div>
      </div>

      <!-- Sort Bar -->
      <div class="stage4-sort-strip">
        <button class="stage4-sort-btn ${state.stage4SortMode === 'RECOMMENDED' ? 'active' : ''}" data-sort="RECOMMENDED">Recommended</button>
        <button class="stage4-sort-btn ${state.stage4SortMode === 'CHEAPEST' ? 'active' : ''}" data-sort="CHEAPEST">Cheapest</button>
        <button class="stage4-sort-btn ${state.stage4SortMode === 'EARLIEST' ? 'active' : ''}" data-sort="EARLIEST">Earliest</button>
      </div>

      <!-- Option Cards -->
      ${alternatePaths.otherDays.slice(0, 2).map(o => `
        <div class="stage3-card" style="margin: 6px 14px;">
          <div style="display: flex; justify-content: space-between;">
            <span class="stage3-card-tag">Direct on ${o.dayName}</span>
            <strong>From ₹${o.fares.SL}</strong>
          </div>
          <div style="font-size: 14px; font-weight: 700;">${o.trainName} (${o.trainNumber})</div>
          <div style="font-size: 12px; color: #666;">${o.dateReadable} • Departs ${o.departureTime} → Arrives ${o.arrivalTime}</div>
          <button class="btn-stage3-book" data-opt-id="${o.id}" data-opt-type="otherDay">Book ${o.dayName}</button>
        </div>
      `).join('')}

      ${alternatePaths.nearbyStations.slice(0, 1).map(n => `
        <div class="stage3-card" style="margin: 6px 14px;">
          <div style="display: flex; justify-content: space-between;">
            <span class="stage3-card-tag" style="background: #fef3c7; color: #b45309;">🚗 ${n.roadTravelFormatted} away</span>
            <strong>From ₹${n.fares.SL}</strong>
          </div>
          <div style="font-size: 14px; font-weight: 700;">From ${n.nearbyStationName}</div>
          <div style="font-size: 12px; color: #666;">${n.trainName} • Departs today at ${n.departureTime}</div>
          <button class="btn-stage3-book" data-opt-id="${n.id}" data-opt-type="nearby">Book from ${n.nearbyStationName}</button>
        </div>
      `).join('')}
    </div>
  `;

  container.innerHTML = html;
  renderStudentMap('stage4-leaflet-map', state.searchResult);
  populate30DayStrip('stage4-30day-strip', alternatePaths.otherDays);
  attachBookingEvents(container);

  container.querySelectorAll('.stage4-sort-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      state.stage4SortMode = e.target.dataset.sort;
      renderStage4(container, aiData);
    });
  });
}

function populate30DayStrip(containerId, otherDays) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const base = new Date(state.searchParams.dateObj);

  for (let i = 1; i <= 30; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = formatDateISO(d);
    const hasDirect = otherDays.some(o => o.date === iso);

    const chip = document.createElement('div');
    chip.className = `stage3-day-chip ${hasDirect ? 'active-direct' : ''}`;
    chip.innerHTML = `
      <div style="font-size: 8px; color: #888;">${days[d.getDay()]}</div>
      <div class="chip-date" style="font-size: 11px; font-weight: 700;">${d.getDate()}</div>
      <div style="font-size: 8px;">${hasDirect ? '●' : '-'}</div>
    `;
    if (hasDirect) {
      chip.addEventListener('click', () => {
        state.searchParams.dateObj = d;
        updateSearchDateDisplay(d);
        performSearch();
      });
    }
    container.appendChild(chip);
  }
}

/**
 * STAGE 5: DEEP EXPLORER (Full Analytical / Class Matrix / Transit Metrics)
 */
function renderStage5(container, aiData) {
  const { alternatePaths } = state.searchResult;

  let html = `
    <div class="stage5-container">
      <div class="stage4-map-wrapper">
        <div style="padding: 6px 12px; background: #f8fafc; font-size: 11px; font-weight: 700; color: #475569; display: flex; justify-content: space-between;">
          <span>🗺️ Full Geographic Route Geometry</span>
          <span style="color: #7c3aed;">Stage 5: Deep Explorer</span>
        </div>
        <div id="stage5-leaflet-map"></div>
      </div>

      <div style="padding: 0 14px; margin-bottom: 6px;">
        <span class="stage5-tech-pill">Engine: Haversine Road Winding (1.25x) + Multi-Leg Layover Analysis</span>
      </div>

      <!-- Stage 5 Options with Full Class Matrix -->
      ${alternatePaths.otherDays.slice(0, 2).map(o => `
        <div class="stage5-detail-card">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <strong style="font-size: 14px;">${o.trainName} (#${o.trainNumber})</strong>
            <span class="stage5-tech-pill">Days ahead: +${o.daysAhead}</span>
          </div>
          <div style="font-size: 12px; color: #64748b; margin: 4px 0;">
            ${o.dateReadable} • ${o.departureTime} → ${o.arrivalTime} (${o.duration})
          </div>

          <!-- Class Matrix -->
          <div class="stage5-class-matrix-row">
            ${o.classes.map(cls => `
              <div class="stage5-matrix-item">
                <div style="font-size: 11px; font-weight: 700;">${cls}</div>
                <div style="font-size: 12px; font-weight: 800; color: #ff5722;">₹${o.fares[cls]}</div>
                <div style="font-size: 9px; font-weight: 600; color: ${o.seatsByClass[cls]?.isAvailable ? '#166534' : '#b45309'};">
                  ${o.seatsByClass[cls]?.text}
                </div>
              </div>
            `).join('')}
          </div>

          <button class="btn-stage3-book" data-opt-id="${o.id}" data-opt-type="otherDay">
            Book Class on ${o.dayName}
          </button>
        </div>
      `).join('')}

      ${alternatePaths.nearbyStations.slice(0, 1).map(n => `
        <div class="stage5-detail-card">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <strong style="font-size: 14px;">Via ${n.nearbyStationName} (${n.nearbyStationCode})</strong>
            <span class="stage5-tech-pill">Road: ~${n.roadDistanceKm}km (${n.roadTravelFormatted})</span>
          </div>
          <div style="font-size: 12px; color: #64748b; margin: 4px 0;">
            Train: ${n.trainName} • Departs ${n.departureTime} • Duration: ${n.duration}
          </div>

          <div class="stage5-class-matrix-row">
            ${n.classes.map(cls => `
              <div class="stage5-matrix-item">
                <div style="font-size: 11px; font-weight: 700;">${cls}</div>
                <div style="font-size: 12px; font-weight: 800; color: #ff5722;">₹${n.fares[cls]}</div>
                <div style="font-size: 9px; font-weight: 600; color: ${n.seatsByClass[cls]?.isAvailable ? '#166534' : '#b45309'};">
                  ${n.seatsByClass[cls]?.text}
                </div>
              </div>
            `).join('')}
          </div>

          <button class="btn-stage3-book" data-opt-id="${n.id}" data-opt-type="nearby">
            Book from ${n.nearbyStationName}
          </button>
        </div>
      `).join('')}
    </div>
  `;

  container.innerHTML = html;
  renderStudentMap('stage5-leaflet-map', state.searchResult);
  attachBookingEvents(container);
}

/**
 * Speech Helper
 */
function attachSpeechAndBookingEvents(container, spokenScript) {
  const speechBtn = container.querySelector('#btn-trigger-speech');
  const speechIcon = container.querySelector('#speech-icon');
  const speechText = container.querySelector('#speech-btn-text');

  speechBtn?.addEventListener('click', () => {
    if (isCurrentlySpeaking()) {
      stopSpeaking();
      speechBtn.classList.remove('speaking');
      speechIcon.textContent = '🔊';
      speechText.textContent = 'Read aloud';
    } else {
      speakText(
        spokenScript,
        () => {
          speechBtn.classList.add('speaking');
          speechIcon.textContent = '⏹️';
          speechText.textContent = 'Stop reading';
        },
        () => {
          speechBtn.classList.remove('speaking');
          speechIcon.textContent = '🔊';
          speechText.textContent = 'Read aloud';
        }
      );
    }
  });

  attachBookingEvents(container);
}

function attachBookingEvents(container) {
  container.querySelectorAll('button[data-opt-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const optId = btn.dataset.optId;
      const optType = btn.dataset.optType;
      handleBookingClick(optId, optType);
    });
  });
}

function handleBookingClick(optId, optType) {
  const { alternatePaths } = state.searchResult;
  let opt = null;

  if (optType === 'otherDay') {
    opt = alternatePaths.otherDays.find(o => o.id === optId);
  } else if (optType === 'nearby') {
    opt = alternatePaths.nearbyStations.find(n => n.id === optId);
  } else if (optType === 'connecting') {
    opt = alternatePaths.connectingRoutes.find(c => c.id === optId);
  }

  if (opt) {
    initiateBooking({
      trainName: opt.trainName || `${opt.leg1.trainName} + ${opt.leg2.trainName}`,
      trainNumber: opt.trainNumber || `${opt.leg1.trainNumber}/${opt.leg2.trainNumber}`,
      fromStation: opt.fromStationName || opt.nearbyStationName || state.searchResult.searchedStation.name,
      toStation: opt.toStationName || state.searchResult.destinationStation.name,
      departureTime: opt.departureTime || opt.leg1?.departureTime,
      arrivalTime: opt.arrivalTime || opt.leg2?.arrivalTime,
      dateReadable: opt.dateReadable,
      classType: 'SL',
      fare: opt.fares.SL,
      seatStatus: opt.selectedClassSeat?.text || 'Available'
    });
  }
}

/**
 * SCREEN 4: Booking (Unchanged Screen)
 */
function initiateBooking(bookingData) {
  state.selectedBookingOption = bookingData;

  const summary = document.getElementById('booking-summary-content');
  if (summary) {
    summary.innerHTML = `
      <div style="font-size: 15px; font-weight: 800; margin-bottom: 6px;">${bookingData.trainName} (${bookingData.trainNumber})</div>
      <div style="font-size: 12px; color: #64748b; margin-bottom: 10px;">Date: <strong>${bookingData.dateReadable}</strong> | Class: <strong>${bookingData.classType}</strong></div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin: 12px 0;">
        <div>
          <div style="font-size: 18px; font-weight: 800;">${bookingData.departureTime}</div>
          <div style="font-size: 12px; color: #666;">${bookingData.fromStation}</div>
        </div>
        <div style="color: #999;">── 🚂 ──</div>
        <div style="text-align: right;">
          <div style="font-size: 18px; font-weight: 800;">${bookingData.arrivalTime}</div>
          <div style="font-size: 12px; color: #666;">${bookingData.toStation}</div>
        </div>
      </div>
      <div style="font-size: 12px; color: #166534; font-weight: 700;">Seat Status: ${bookingData.seatStatus}</div>
    `;
  }

  const baseFare = bookingData.fare || 845;
  document.getElementById('booking-base-fare').textContent = `₹${baseFare}`;
  document.getElementById('booking-total-fare').textContent = `₹${baseFare + 85}`;

  navigateTo('screen-booking');
}

/**
 * AI status helpers
 */
function checkApiKeyStatus() {
  const key = getStoredApiKey();
  const toggleBtn = document.getElementById('btn-toggle-ai-mode');
  const statusSpan = document.getElementById('ai-status-indicator');

  if (key) {
    state.useAiLayer = true;
    if (toggleBtn) toggleBtn.classList.add('active');
    if (statusSpan) statusSpan.textContent = '✨ AI Active (Gemini)';
  } else {
    state.useAiLayer = false;
    if (toggleBtn) toggleBtn.classList.remove('active');
    if (statusSpan) statusSpan.textContent = '📋 Built-in Rule Engine (No Key)';
  }
}

function updateAiToggleUI() {
  const toggleBtn = document.getElementById('btn-toggle-ai-mode');
  const statusSpan = document.getElementById('ai-status-indicator');

  if (state.useAiLayer) {
    if (!getStoredApiKey()) {
      openModal('ai-settings-modal');
      return;
    }
    toggleBtn?.classList.add('active');
    if (statusSpan) statusSpan.textContent = '✨ AI Active (Gemini)';
  } else {
    toggleBtn?.classList.remove('active');
    if (statusSpan) statusSpan.textContent = '📋 Built-in Rule Engine';
  }
}

function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}
