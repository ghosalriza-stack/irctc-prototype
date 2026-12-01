/**
 * IRCTC APP CLONE CONTROLLER (2026 EDITION)
 * Preserves 100% of the existing flow while cloning the official IRCTC UI:
 * - Screen 1: Home Train Squircles Grid (Image 1)
 * - Screen 2: Train Search with Station Cards & Date Box (Image 2)
 * - Screen 3: Results with Pill Bar, Direct Train Cards & Alternate Paths (Image 3)
 * - Screen 4: Passenger Details with Loyalty & Passenger Bottom Sheet (Image 4)
 */

import { SAMPLE_STATIONS, getStationByCode, getNearbyDistanceDetails, getLogicalNearbyStationCode, SAMPLE_SCHEDULES } from './data.js';
import {
  fetchOpenAiAlternatePaths,
  getStoredOpenAiKey,
  saveOpenAiKey,
  hasOpenAiKey
} from './openai.js';
import { renderHorizontalDateStrip, openCalendarDropdownModal } from './calendar.js';
import { speakText, stopSpeaking, isCurrentlySpeaking } from './speech.js';
import { renderStudentMap } from './map.js';

// --- Global State ---
let currentScreen = 'screen-home';
let currentSliderVal = 2.0;
let lastRouteResult = null;
let selectedFromStation = null;
let selectedToStation = null;
let selectedDate = new Date();
let showChoice3Expanded = false;
let showMoreTodayExpanded = false;
let currentBookingData = null;

// Initialize to Monday (so Pune -> Howrah triggers 0 direct trains alternate paths)
function initSearchDate() {
  const d = new Date();
  const day = d.getDay();
  const diff = (1 - day + 7) % 7 || 7; // Next Monday
  d.setDate(d.getDate() + diff);
  selectedDate = d;
}

function formatDateDisplay(d) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

// --- Screen Navigation ---
export function navigateTo(screenId) {
  document.querySelectorAll('.app-screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
    currentScreen = screenId;
    window.scrollTo(0, 0);
  }

  document.querySelectorAll('.nav-tab-item').forEach(item => {
    item.classList.remove('active');
  });
  if (screenId === 'screen-home') {
    document.querySelector('.nav-tab-item:nth-child(1)')?.classList.add('active');
  }

  if (screenId !== 'screen-results') {
    stopSpeaking();
  }
}

// --- Smooth Slider Spectrum Color Interpolation ---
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
  if (val <= 2.0) {
    const t = Math.max(0, Math.min(1, (val - 1.0) / 1.0));
    return interpolateColor('#8b5cf6', '#f97316', t);
  } else if (val <= 3.5) {
    const t = Math.max(0, Math.min(1, (val - 2.0) / 1.5));
    return interpolateColor('#f97316', '#0284c7', t);
  } else {
    const t = Math.max(0, Math.min(1, (val - 3.5) / 1.5));
    return interpolateColor('#0284c7', '#0369a1', t);
  }
}

function updateSliderVisuals(val) {
  const slider = document.getElementById('main-stage-slider');
  const labelFirst = document.getElementById('slider-label-first');
  const labelLast = document.getElementById('slider-label-last');

  const pct = Math.max(0, Math.min(100, ((val - 1) / 4) * 100));
  const currentColor = getSpectrumColor(val);

  if (slider) {
    slider.style.background = `linear-gradient(to right, ${currentColor} ${pct}%, #e5e7eb ${pct}%)`;
    slider.style.setProperty('--thumb-border-color', currentColor);
  }

  if (labelFirst) {
    labelFirst.classList.toggle('active', val <= 1.8);
    labelFirst.style.color = val <= 1.8 ? '#0f172a' : '#64748b';
  }
  if (labelLast) {
    labelLast.classList.toggle('active', val >= 4.2);
    labelLast.style.color = val >= 4.2 ? '#0f172a' : '#64748b';
  }
}

function getProblemTextForVal(val, fromName, dayName) {
  if (val <= 2.8) {
    return `There is no direct train from ${fromName} on ${dayName}. Here is the next direct train, plus more ways to travel today:`;
  } else if (val <= 3.8) {
    return `No direct trains from ${fromName} on ${dayName}. Next direct train first, followed by today's alternatives:`;
  } else if (val < 4.5) {
    return `0 Direct trains for ${fromName} on ${dayName}. Compare next direct train vs. today's routes & map:`;
  } else {
    return `Explorer Mode: Next direct train + live seats & halts for today's alternatives:`;
  }
}

function updateResultsHeaderSticky() {
  const header = document.querySelector('#screen-results .screen-header-gradient');
  const stagePanel = document.getElementById('results-stage-slider-panel');
  if (header && stagePanel) {
    const h = header.offsetHeight;
    if (h > 0) {
      stagePanel.style.top = `${h}px`;
    }
  }
}

// --- Smooth Continuous Morphing for Alternate Paths ---
function applyContinuousMorph(val) {
  if (!lastRouteResult) return;
  updateResultsHeaderSticky();

  const { fromStation, dayName } = {
    fromStation: selectedFromStation,
    dayName: formatDateDisplay(selectedDate).split(',')[0]
  };

  // 1. Problem text
  const problemEl = document.getElementById('morph-problem-text');
  if (problemEl && fromStation) {
    problemEl.textContent = getProblemTextForVal(val, fromStation.name, dayName);
  }

  // 2. Speech button
  const speechBtn = document.getElementById('btn-speech-trigger');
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

  // 3. Date strip slider
  const calWrapper = document.getElementById('morph-calendar-wrapper');
  if (calWrapper) {
    if (val <= 2.0) {
      calWrapper.style.maxHeight = '0px';
      calWrapper.style.opacity = '0';
      calWrapper.style.marginBottom = '0px';
      calWrapper.style.pointerEvents = 'none';
    } else if (val <= 3.0) {
      const t = (val - 2.0) / 1.0;
      calWrapper.style.maxHeight = `${Math.round(t * 115)}px`;
      calWrapper.style.opacity = Math.min(1, t * 1.4).toString();
      calWrapper.style.marginBottom = `${Math.round(t * 12)}px`;
      calWrapper.style.pointerEvents = t > 0.2 ? 'auto' : 'none';
    } else {
      calWrapper.style.maxHeight = '120px';
      calWrapper.style.opacity = '1';
      calWrapper.style.marginBottom = '12px';
      calWrapper.style.pointerEvents = 'auto';
    }
  }

  // 4. Card 2 (Next Direct Train - ALWAYS FIRST & VISIBLE from 1.0 to 5.0)
  const card2 = document.getElementById('morph-card-2');
  if (card2) {
    card2.style.maxHeight = 'none';
    card2.style.opacity = '1';
    card2.style.marginBottom = '12px';
    card2.style.pointerEvents = 'auto';
    card2.style.overflow = 'visible';
  }

  // 5. "More Options to Travel Today" Section (Nearby Station + Break Journey)
  const moreTodaySection = document.getElementById('more-today-options-section');
  const toggleMoreTodayBtn = document.getElementById('btn-toggle-more-today');
  if (moreTodaySection) {
    if (val <= 1.2 && !showMoreTodayExpanded) {
      moreTodaySection.style.maxHeight = '0px';
      moreTodaySection.style.opacity = '0';
      moreTodaySection.style.marginBottom = '0px';
      moreTodaySection.style.pointerEvents = 'none';
      moreTodaySection.style.overflow = 'hidden';
      if (toggleMoreTodayBtn) toggleMoreTodayBtn.style.display = 'flex';
    } else if (val < 2.0 && !showMoreTodayExpanded) {
      const t = (val - 1.2) / 0.8;
      moreTodaySection.style.maxHeight = `${Math.round(t * 950)}px`;
      moreTodaySection.style.opacity = t.toString();
      moreTodaySection.style.marginBottom = '12px';
      moreTodaySection.style.pointerEvents = t > 0.25 ? 'auto' : 'none';
      moreTodaySection.style.overflow = 'hidden';
      if (toggleMoreTodayBtn) toggleMoreTodayBtn.style.display = 'none';
    } else {
      moreTodaySection.style.maxHeight = 'none';
      moreTodaySection.style.opacity = '1';
      moreTodaySection.style.marginBottom = '16px';
      moreTodaySection.style.pointerEvents = 'auto';
      moreTodaySection.style.overflow = 'visible';
      if (toggleMoreTodayBtn) toggleMoreTodayBtn.style.display = 'none';
    }
  }

  // 6. Card 3 (Break the Journey via Connecting Hub)
  const card3 = document.getElementById('morph-card-3');
  const toggleBtn = document.getElementById('btn-toggle-choice-3');
  if (card3) {
    if (val >= 3.8) {
      card3.style.display = 'flex';
      card3.style.maxHeight = 'none';
      card3.style.overflow = 'visible';
      if (toggleBtn) toggleBtn.style.display = 'none';
    } else {
      if (toggleBtn) toggleBtn.style.display = 'flex';
      if (!showChoice3Expanded) {
        card3.style.display = 'none';
      } else {
        card3.style.display = 'flex';
        card3.style.maxHeight = 'none';
        card3.style.overflow = 'visible';
      }
    }
  }

  // 6. Map wrapper
  const mapWrapper = document.getElementById('morph-map-wrapper');
  if (mapWrapper) {
    if (val <= 3.0) {
      mapWrapper.style.maxHeight = '0px';
      mapWrapper.style.opacity = '0';
      mapWrapper.style.marginBottom = '0px';
      mapWrapper.style.pointerEvents = 'none';
    } else if (val <= 4.2) {
      const t = (val - 3.0) / 1.2;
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

  // 7. Typography scaling
  let headlineSize = 16;
  let cardPad = 15;
  let btnPad = 12;
  let btnFont = 14;

  if (val <= 2.0) {
    const t = (val - 1.0) / 1.0;
    headlineSize = Math.round(20 - 3 * t);
    cardPad = Math.round(18 - 3 * t);
    btnPad = Math.round(15 - 2 * t);
    btnFont = Math.round(15 - 1 * t);
  } else if (val <= 3.0) {
    const t = (val - 2.0) / 1.0;
    headlineSize = Math.round(17 - 1 * t);
    cardPad = Math.round(16 - 1 * t);
    btnPad = Math.round(13 - 1 * t);
    btnFont = Math.round(14);
  }

  document.querySelectorAll('.morph-card-headline').forEach(el => {
    el.style.fontSize = `${headlineSize}px`;
  });
  document.querySelectorAll('.morph-card').forEach(el => {
    el.style.padding = `${cardPad}px`;
  });
  document.querySelectorAll('.btn-morph-book').forEach(el => {
    el.style.padding = `${btnPad}px`;
    el.style.fontSize = `${btnFont}px`;
  });

  // 8. Level 5 Explorer Mode: Multi-Class Matrix & Halts Timeline (val >= 4.4)
  const isExplorerLevel5 = val >= 4.4;

  document.querySelectorAll('.explorer-class-matrix').forEach(matrixEl => {
    if (isExplorerLevel5) {
      matrixEl.classList.add('open');
      matrixEl.style.maxHeight = '380px';
      matrixEl.style.opacity = '1';
      matrixEl.style.pointerEvents = 'auto';
    } else {
      matrixEl.classList.remove('open');
      matrixEl.style.maxHeight = '0px';
      matrixEl.style.opacity = '0';
      matrixEl.style.pointerEvents = 'none';
    }
  });

  document.querySelectorAll('.explorer-timetable-halts').forEach(haltsEl => {
    if (isExplorerLevel5) {
      haltsEl.style.maxHeight = '140px';
      haltsEl.style.opacity = '1';
      haltsEl.style.pointerEvents = 'auto';
    } else {
      haltsEl.style.maxHeight = '0px';
      haltsEl.style.opacity = '0';
      haltsEl.style.pointerEvents = 'none';
    }
  });
}

// --- Render Direct Trains List (When direct trains run - Image 3 Clone) ---
function renderDirectTrainsList(container) {
  const stagePanel = document.getElementById('results-stage-slider-panel');
  if (stagePanel) stagePanel.style.display = 'none';

  const bottomFareBar = document.querySelector('.results-bottom-action-bar');
  if (bottomFareBar) bottomFareBar.style.display = 'flex';

  container.innerHTML = `
    <div style="padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;">
      <!-- Train 1: HOWRAH DURONTO (12221) -->
      <div class="irctc-train-card">
        <div class="train-card-top-row">
          <span class="train-name-bold">HOWRAH DURONTO (12221)</span>
          <span>🤍</span>
        </div>
        <div class="train-schedule-timing-row">
          <div>
            <div class="time-large">15:15</div>
            <div class="time-substation">Pune Jn.</div>
            <div class="time-substation">Mon, 04 Jan 2027</div>
          </div>
          <div class="duration-line-block">
            <div class="duration-text-small">— 29h:25m —</div>
            <div class="running-days-row">
              <span class="active">M</span> <s>T</s> <s>W</s> <s>T</s> <s>F</s> <span class="active">S</span> <s>S</s>
            </div>
          </div>
          <div style="text-align: right;">
            <div class="time-large">20:40</div>
            <div class="time-substation">Howrah</div>
            <div class="time-substation">Tue, 05 Jan 2027</div>
          </div>
        </div>
        <div class="class-avail-chips-row">
          <div class="class-avail-chip">
            <div class="chip-class-name">3A</div>
            <div class="chip-status-text" style="color: #6b7280;">Refresh 🔄</div>
          </div>
          <div class="class-avail-chip">
            <div class="chip-class-name">2A</div>
            <div class="chip-status-text" style="color: #6b7280;">Refresh 🔄</div>
          </div>
          <div class="class-avail-chip">
            <div class="chip-class-name">1A</div>
            <div class="chip-status-text" style="color: #6b7280;">Refresh 🔄</div>
          </div>
        </div>
      </div>

      <!-- Train 2: PUNE SRC HUMSAFR (20821) -->
      <div class="irctc-train-card">
        <div class="train-card-top-row">
          <span class="train-name-bold">PUNE SRC HUMSAFR (20821)</span>
          <span>📍</span>
        </div>
        <div class="train-schedule-timing-row">
          <div>
            <div class="time-large">10:40</div>
            <div class="time-substation">Pune Jn.</div>
            <div class="time-substation">Mon, 04 Jan 2027</div>
          </div>
          <div class="duration-line-block">
            <div class="duration-text-small">— 32h:20m —</div>
            <div class="running-days-row">
              <span class="active">M</span> <s>T</s> <s>W</s> <s>T</s> <s>F</s> <s>S</s> <s>S</s>
            </div>
          </div>
          <div style="text-align: right;">
            <div class="time-large">19:00</div>
            <div class="time-substation">Santragachi Jn</div>
            <div class="time-substation">Tue, 05 Jan 2027</div>
          </div>
        </div>
        <div class="class-avail-chips-row">
          <div class="class-avail-chip">
            <div class="chip-class-name">3A</div>
            <div class="chip-status-text" style="color: #6b7280;">Refresh 🔄</div>
          </div>
        </div>
      </div>

      <!-- Train 3: AZAD HIND EXP (12129) - Selected as in Image 3 -->
      <div class="irctc-train-card" style="border: 1.5px solid #f97316;">
        <div class="train-card-top-row">
          <span class="train-name-bold">AZAD HIND EXP (12129)</span>
          <div style="display: flex; gap: 8px;">
            <span>🤍</span>
            <span>📍</span>
          </div>
        </div>
        <div class="train-schedule-timing-row">
          <div>
            <div class="time-large">18:35</div>
            <div class="time-substation">Pune Jn.</div>
            <div class="time-substation">Mon, 04 Jan 2027</div>
          </div>
          <div class="duration-line-block">
            <div class="duration-text-small">— 34h:50m —</div>
            <div class="running-days-row">
              <span class="active">M</span> <span class="active">T</span> <span class="active">W</span> <span class="active">T</span> <span class="active">F</span> <span class="active">S</span> <span class="active">S</span>
            </div>
          </div>
          <div style="text-align: right;">
            <div class="time-large">05:25</div>
            <div class="time-substation">Howrah</div>
            <div class="time-substation">Wed, 06 Jan 2027</div>
          </div>
        </div>
        <div class="class-avail-chips-row">
          <div class="class-avail-chip">
            <div class="chip-class-name">SL <span class="chip-fare">₹850</span></div>
            <div class="chip-status-text rac">RAC 12</div>
          </div>
          <div class="class-avail-chip selected">
            <div class="chip-class-name">3A <span class="chip-fare">₹2150</span></div>
            <div class="chip-status-text available">AVL 0093</div>
          </div>
          <div class="class-avail-chip">
            <div class="chip-class-name">2A <span class="chip-fare">₹3065</span></div>
            <div class="chip-status-text available">AVL 0003</div>
          </div>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 11px; margin-top: 8px; color: #0284c7; font-weight: 700;">
          <a href="#" style="color: #0284c7; text-decoration: none;">Other Dates</a>
          <a href="#" style="color: #0284c7; text-decoration: none;">Refresh Availability 🔄</a>
        </div>
      </div>
    </div>
  `;
}

// --- Dynamic Route Intelligence Helpers for Level 5 Explorer ---
function getDynamicClassMatrix(choice, choiceNum) {
  if (!choice) return [];
  const baseFare = choice.fare || 1000;
  if (choiceNum === 1) {
    if (baseFare < 700) {
      return [
        { code: '2S', fare: Math.round(baseFare * 0.35), status: 'AVL 0142', type: 'available' },
        { code: 'CC', fare: baseFare, status: 'AVL 0054', type: 'available', selected: true },
        { code: 'EC', fare: Math.round(baseFare * 2.1), status: 'AVL 0008', type: 'available' }
      ];
    } else {
      return [
        { code: 'SL', fare: Math.round(baseFare * 0.45), status: 'AVL 0064', type: 'available' },
        { code: '3A', fare: baseFare, status: 'AVL 0032', type: 'available', selected: true },
        { code: '2A', fare: Math.round(baseFare * 1.55), status: 'AVL 0014', type: 'available' }
      ];
    }
  } else if (choiceNum === 2) {
    const slFare = Math.round(baseFare * 0.45);
    const hasSeats = choice.hasSeats !== false;
    return [
      { code: 'SL', fare: slFare, status: hasSeats ? 'AVL 0084' : (choice.seatStatus || 'WL 19'), type: hasSeats ? 'available' : 'wl', selected: !hasSeats },
      { code: '3A', fare: baseFare, status: hasSeats ? (choice.seatStatus || 'AVL 0042') : 'WL 08', type: hasSeats ? 'available' : 'wl', selected: hasSeats },
      { code: '2A', fare: Math.round(baseFare * 1.45), status: 'RAC 04', type: 'rac' },
      { code: '1A', fare: Math.round(baseFare * 2.45), status: 'WL 02', type: 'wl' }
    ];
  } else {
    return [
      { code: 'SL + SL', fare: Math.round(baseFare * 0.52), status: 'AVL 0038', type: 'available' },
      { code: '3A + 3A', fare: baseFare, status: 'AVL 0086', type: 'available', selected: true },
      { code: '2A + 2A', fare: Math.round(baseFare * 1.58), status: 'AVL 0015', type: 'available' }
    ];
  }
}

function getDynamicTimetableHalts(choiceNum, fromSt, toSt, choice) {
  if (!choice || !fromSt || !toSt) return { title: 'Halts', time: '', stops: [] };
  if (choiceNum === 1) {
    const nearbyName = choice.stationName || 'Nearby Station';
    if (fromSt.code === 'PUNE') {
      return {
        title: '⏱️ Intermediate Express Halts',
        time: '3h 17m',
        stops: ['Pune (17:15)', 'Lonavala (18:10)', 'Kalyan (19:48)', `${nearbyName} (21:30)`]
      };
    } else if (fromSt.code === 'CLT') {
      return {
        title: '⏱️ Intermediate Highway / Rail Route',
        time: '4h 10m',
        stops: ['Kozhikode (16:30)', 'Tirur (17:15)', 'Shoranur (18:10)', 'Thrissur (19:05)', `${nearbyName} (21:40)`]
      };
    } else if (fromSt.code === 'VAK') {
      return {
        title: '⏱️ Coastal Rail Link',
        time: '50 min',
        stops: ['Varkala (17:30)', 'Paravur (17:42)', `${nearbyName} (18:20)`]
      };
    } else {
      return {
        title: '⏱️ Intermediate Route Halts',
        time: choice.roadTravelFormatted || '1h 30m',
        stops: [`${fromSt.name} (Dep)`, 'Intermediate Junction', `${nearbyName} (Arr)`]
      };
    }
  } else if (choiceNum === 2) {
    const trainName = choice.trainName || 'Direct Express';
    if (fromSt.code === 'PUNE') {
      return {
        title: `⏱️ ${trainName} Timetable Halts`,
        time: choice.duration || '29h 00m',
        stops: ['Pune (15:15)', 'Daund (16:25)', 'Manmad (19:35)', 'Bhusaval (22:15)', 'Nagpur (04:15)', 'Bilaspur (09:40)', `${toSt.name} (20:40)`]
      };
    } else if (fromSt.code === 'CLT') {
      return {
        title: `⏱️ ${trainName} Timetable Halts`,
        time: choice.duration || '55h 40m',
        stops: ['Kozhikode (06:05)', 'Shoranur (07:35)', 'Palakkad (08:40)', 'Coimbatore (10:15)', 'Vijayawada (23:40)', 'Bhubaneswar (12:20)', `${toSt.name} (17:45)`]
      };
    } else if (fromSt.code === 'VAK') {
      return {
        title: `⏱️ ${trainName} Timetable Halts`,
        time: choice.duration || '48h 00m',
        stops: ['Varkala (04:30)', 'Kollam (05:10)', 'Kottayam (06:45)', 'Vijayawada (01:20)', 'Bhubaneswar (15:30)', `${toSt.name} (20:10)`]
      };
    } else {
      return {
        title: `⏱️ ${trainName} Timetable Halts`,
        time: choice.duration || '30h 00m',
        stops: [`${fromSt.name} (Dep)`, 'Major Junction 1', 'Major Junction 2', `${toSt.name} (Arr)`]
      };
    }
  } else {
    const hub = choice.hubName || (fromSt.code === 'PUNE' ? 'Nagpur Junction' : 'KSR Bengaluru City');
    const layover = choice.layoverDesc || '2h 30m layover';
    if (fromSt.code === 'PUNE') {
      return {
        title: '⏱️ Guaranteed Connecting Transfer',
        badge: 'Guaranteed Connection',
        stops: ['Pune (17:35)', `Nagpur [Arr 07:15 • ${layover}]`, 'Nagpur (09:30)', `${toSt.name} (23:45)`]
      };
    } else if (fromSt.code === 'CLT') {
      return {
        title: '⏱️ Guaranteed Connecting Transfer',
        badge: 'Guaranteed Connection',
        stops: ['Kozhikode (13:20)', 'Palakkad (15:30)', `KSR Bengaluru [Arr 21:10 • ${layover}]`, 'Bengaluru (23:50)', `${toSt.name} (07:15)`]
      };
    } else {
      return {
        title: '⏱️ Guaranteed Connecting Transfer',
        badge: 'Guaranteed Connection',
        stops: [`${fromSt.name} (Dep)`, `${hub} [${layover}]`, `${toSt.name} (Arr)`]
      };
    }
  }
}

// --- Render Alternate Paths Results (When 0 direct trains run) ---
function renderContinuousResultsDOM(container, routeResult) {
  const stagePanel = document.getElementById('results-stage-slider-panel');
  if (stagePanel) stagePanel.style.display = 'block';

  const bottomFareBar = document.querySelector('.results-bottom-action-bar');
  if (bottomFareBar) bottomFareBar.style.display = 'none';

  const { problemStatement, readAloudScript, choice1, choice2, choice3, monthDirectDays } = routeResult;

  // Accurately match nearby station and distance
  let nearbyStationMatch = null;
  if (choice1 && choice1.stationName) {
    const sName = choice1.stationName.toLowerCase();
    nearbyStationMatch = SAMPLE_STATIONS.find(s =>
      sName.includes(s.city.toLowerCase()) ||
      sName.includes(s.name.toLowerCase()) ||
      sName.includes(s.code.toLowerCase())
    );
  }
  const targetNearbyCode = nearbyStationMatch ? nearbyStationMatch.code : getLogicalNearbyStationCode(selectedFromStation.code);
  const distDetails = getNearbyDistanceDetails(selectedFromStation.code, targetNearbyCode);

  const displayDistKm = choice1?.distanceKm || distDetails.distanceKm;
  const displayDistTime = choice1?.roadTravelFormatted || distDetails.travelTimeFormatted;
  const displayDistVia = choice1?.routeVia || distDetails.routeVia;

  const c1Matrix = getDynamicClassMatrix(choice1, 1);
  const c2Matrix = getDynamicClassMatrix(choice2, 2);
  const c3Matrix = getDynamicClassMatrix(choice3, 3);

  const c1Halts = getDynamicTimetableHalts(1, selectedFromStation, selectedToStation, choice1);
  const c2Halts = getDynamicTimetableHalts(2, selectedFromStation, selectedToStation, choice2);
  const c3Halts = getDynamicTimetableHalts(3, selectedFromStation, selectedToStation, choice3);

  let html = `
    <div class="morph-results-container" id="morph-results-container">
      <!-- 1. Problem Statement Banner & Speech -->
      <div class="morph-banner-box" id="morph-banner-box">
        <div class="morph-problem-text" id="morph-problem-text">
          ${problemStatement || `0 Direct trains found for ${selectedFromStation.name} on ${formatDateDisplay(selectedDate).split(',')[0]}. Alternative routing paths:`}
        </div>
        <div style="margin-top: 6px;">
          <button class="btn-speech-trigger" id="btn-speech-trigger" title="Read choices aloud">
            <span>🔊</span>
            <span id="speech-btn-label">Read choices aloud</span>
          </button>
        </div>
      </div>

      <!-- 2. Interactive Leaflet Route Map (Unfolds at > 3.0) -->
      <div class="morph-peek-element" id="morph-map-wrapper" style="max-height: 0px; opacity: 0; margin-bottom: 0px;">
        <div style="background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 1px 3px rgba(0,0,0,0.06);">
          <div id="student-interactive-map" style="height: 180px; width: 100%;"></div>
        </div>
      </div>

      <!-- 3. Horizontal Date Strip Slider (Unfolds at > 2.0) -->
      <div class="morph-peek-element" id="morph-calendar-wrapper" style="max-height: 0px; opacity: 0; margin-bottom: 0px;">
        <div id="results-date-strip-mount"></div>
      </div>

      <!-- 4. PRIMARY CARD (FIRST): Next Direct Train from Requested Station -->
      ${choice2 ? `
        <div class="morph-card morph-card-primary" id="morph-card-2">
          <span class="morph-peek-badge" style="background: #e0f2fe; color: #0369a1;">
            ★ Recommended • Next Direct Train
          </span>

          <div class="morph-card-headline">
            ${choice2.dayDate || 'Thursday, 5 Nov 2026'}
          </div>

          <div class="same-route-pill">
            <span>🚆</span>
            <span>Same stations (${selectedFromStation.code} → ${selectedToStation.code}) • No station change</span>
          </div>

          <div class="morph-card-desc">
            <strong>${choice2.trainName || 'Direct Express'}</strong> direct from ${selectedFromStation.name} at <strong>${choice2.departureTime || '15:15'}</strong> (${choice2.duration || '29h 00m'})
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin: 4px 0 6px 0;">
            <span style="background: ${choice2.hasSeats ? '#dcfce7' : '#fef3c7'}; color: ${choice2.hasSeats ? '#166534' : '#92400e'}; font-size: 12px; font-weight: 700; padding: 4px 8px; border-radius: 6px;">
              ${choice2.seatStatus || '✓ Seats Available'}
            </span>
            <div class="morph-fare-display" id="card-2-fare-display">₹${choice2.fare || 1890}</div>
          </div>

          <!-- Level 5 Explorer: Coach Class Matrix & Halts -->
          <div class="explorer-class-matrix">
            <div class="explorer-matrix-title">
              <span>Coach Availability & Fare</span>
              <span style="font-size: 10px; color: #0284c7;">Tap class to select</span>
            </div>
            <div class="explorer-chips-grid">
              ${c2Matrix.map(m => `
                <div class="explorer-class-chip ${m.selected ? 'selected' : ''}" data-choice="2" data-fare="${m.fare}" data-class="${m.code}">
                  <div class="exp-class-name">${m.code}</div>
                  <div class="exp-fare">₹${m.fare}</div>
                  <div class="exp-avail ${m.type}">${m.status}</div>
                </div>
              `).join('')}
            </div>

            <div class="explorer-timetable-halts">
              <div class="halts-title-row">
                <span>${c2Halts.title}</span>
                <span style="font-size: 9.5px; color: #64748b;">${c2Halts.time}</span>
              </div>
              <div class="halts-stops-pills">
                ${c2Halts.stops.map((stop, i) => `
                  ${i > 0 ? '<span class="stop-arrow">→</span>' : ''}
                  <span class="${i === 0 || i === c2Halts.stops.length - 1 ? 'stop-node' : ''}">${stop}</span>
                `).join('')}
              </div>
            </div>
          </div>

          <button class="btn-morph-book" data-choice="2" style="margin-top: 8px;">
            Book for ${choice2.dayDate ? choice2.dayDate.split(',')[0] : 'Saturday'}
          </button>
        </div>
      ` : ''}

      <!-- Toggle button shown at Level 1.0 to reveal "More Options Today" -->
      <button id="btn-toggle-more-today" style="background: #ffffff; border: 1.5px dashed #cbd5e1; border-radius: 12px; padding: 12px 14px; font-size: 13px; font-weight: 700; color: #334155; width: 100%; cursor: pointer; display: none; justify-content: center; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
        <span>+ Need to travel today? More options (Nearby Station / Break Journey)</span>
      </button>

      <!-- 5. "MORE OPTIONS TO TRAVEL TODAY" SECTION (Clear Distinction) -->
      <div id="more-today-options-section" style="display: flex; flex-direction: column; gap: 12px;">
        <div class="more-options-divider">
          <div class="more-options-title-row">
            <span class="more-options-title">Need to travel today? More Options</span>
          </div>
          <div class="more-options-subtitle">
            Since no direct train runs today, choose how you want to adjust your trip:
          </div>
          <div class="distinction-pills-row">
            <span class="distinction-pill nearby">📍 Nearby Boarding Station</span>
            <span class="distinction-pill break-journey">🔀 Break the Journey (2 Trains)</span>
          </div>
        </div>

        <!-- Option A: Nearby Boarding Station -->
        ${choice1 ? `
          <div class="morph-card" id="morph-card-1">
            <span class="morph-peek-badge" style="background: #dcfce7; color: #15803d;">
              Option 2 • Nearby Station (Leaves Today)
            </span>

            <div class="morph-card-headline">
              Board from ${choice1.stationName || 'Nearby Station'}
            </div>

            <!-- CLEAN DISTANCE CALLOUT -->
            <div class="distance-callout-pill">
              <span>📍</span>
              <span><strong>${displayDistKm} km away</strong> • ${displayDistTime} via ${displayDistVia}</span>
            </div>

            <div class="morph-card-desc">
              <strong>${choice1.trainName || 'Connect Express'}</strong> leaves today at <strong>${choice1.departureTime || '17:15'}</strong>.
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin: 4px 0 6px 0;">
              <span style="background: #dcfce7; color: #166534; font-size: 12px; font-weight: 800; padding: 4px 8px; border-radius: 6px;">
                ${choice1.seatStatus || '✓ Seats Available'}
              </span>
              <div class="morph-fare-display" id="card-1-fare-display">₹${choice1.fare || 440}</div>
            </div>

            <!-- Level 5 Explorer: Coach Class Matrix & Halts -->
            <div class="explorer-class-matrix">
              <div class="explorer-matrix-title">
                <span>Coach Availability & Fare</span>
                <span style="font-size: 10px; color: #0284c7;">Tap class to select</span>
              </div>
              <div class="explorer-chips-grid">
                ${c1Matrix.map(m => `
                  <div class="explorer-class-chip ${m.selected ? 'selected' : ''}" data-choice="1" data-fare="${m.fare}" data-class="${m.code}">
                    <div class="exp-class-name">${m.code}</div>
                    <div class="exp-fare">₹${m.fare}</div>
                    <div class="exp-avail ${m.type}">${m.status}</div>
                  </div>
                `).join('')}
              </div>

              <div class="explorer-timetable-halts">
                <div class="halts-title-row">
                  <span>${c1Halts.title}</span>
                  <span style="font-size: 9.5px; color: #64748b;">${c1Halts.time}</span>
                </div>
                <div class="halts-stops-pills">
                  ${c1Halts.stops.map((stop, i) => `
                    ${i > 0 ? '<span class="stop-arrow">→</span>' : ''}
                    <span class="${i === 0 || i === c1Halts.stops.length - 1 ? 'stop-node' : ''}">${stop}</span>
                  `).join('')}
                </div>
              </div>
            </div>

            <button class="btn-morph-book" data-choice="1" style="margin-top: 8px;">
              Book from ${choice1.stationName || 'Nearby Station'} (Today)
            </button>
          </div>
        ` : ''}

        <!-- Option B: Break the Journey (Connecting Route via Hub) -->
        ${choice3 ? `
          <div id="morph-card-3-wrapper" style="margin-bottom: 24px;">
            <button id="btn-toggle-choice-3" style="background: #ffffff; border: 1.5px dashed #cbd5e1; border-radius: 12px; padding: 12px 14px; font-size: 13px; font-weight: 700; color: #475569; width: 100%; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
              <span>+ Break the journey (2 trains via ${choice3.hubName || 'Connecting Hub'})</span>
            </button>

            <div class="morph-card" id="morph-card-3" style="margin-top: 10px; display: none;">
              <span class="morph-peek-badge" style="background: #f3e8ff; color: #6b21a8;">
                Option 3 • Break the Journey (2 Trains)
              </span>

              <div class="morph-card-headline">
                Via ${choice3.hubName || 'Connecting Hub'}
              </div>

              <div class="morph-card-desc">
                ${choice3.trainsDesc || 'Two-train route through hub'} • <strong>${choice3.layoverDesc || '2h 30m comfortable layover'}</strong>
              </div>

              <div style="display: flex; justify-content: space-between; align-items: center; margin: 4px 0 6px 0;">
                <span style="background: #dcfce7; color: #166534; font-size: 12px; font-weight: 700; padding: 4px 8px; border-radius: 6px;">
                  ${choice3.seatStatus || '✓ Seats on Both Trains'}
                </span>
                <div class="morph-fare-display" id="card-3-fare-display">₹${choice3.fare || 1620}</div>
              </div>

              <!-- Level 5 Explorer: Coach Class Matrix & Halts -->
              <div class="explorer-class-matrix">
                <div class="explorer-matrix-title">
                  <span>Connecting Fares & Classes</span>
                  <span style="font-size: 10px; color: #0284c7;">Both Trains Included</span>
                </div>
                <div class="explorer-chips-grid">
                  ${c3Matrix.map(m => `
                    <div class="explorer-class-chip ${m.selected ? 'selected' : ''}" data-choice="3" data-fare="${m.fare}" data-class="${m.code}">
                      <div class="exp-class-name">${m.code}</div>
                      <div class="exp-fare">₹${m.fare}</div>
                      <div class="exp-avail ${m.type}">${m.status}</div>
                    </div>
                  `).join('')}
                </div>

                <div class="explorer-timetable-halts">
                  <div class="halts-title-row">
                    <span>${c3Halts.title}</span>
                    <span style="font-size: 9.5px; color: #16a34a; font-weight: 700;">${c3Halts.badge || 'Guaranteed Connection'}</span>
                  </div>
                  <div class="halts-stops-pills">
                    ${c3Halts.stops.map((stop, i) => `
                      ${i > 0 ? '<span class="stop-arrow">→</span>' : ''}
                      <span class="${i === 0 || i === c3Halts.stops.length - 1 ? 'stop-node' : ''}">${stop}</span>
                    `).join('')}
                  </div>
                </div>
              </div>

              <button class="btn-morph-book" data-choice="3" style="margin-top: 8px;">
                Book Break Journey (2 Trains)
              </button>
            </div>
          </div>
        ` : ''}
      </div>

    </div>
  `;

  container.innerHTML = html;

  // Mount Horizontal Date Slider with side calendar symbol (📅)
  renderHorizontalDateStrip(
    'results-date-strip-mount',
    monthDirectDays || [],
    selectedDate,
    dayData => handleDateSelectedOnResults(dayData),
    () => triggerResultsCalendarPopover()
  );

  // Initialize Leaflet Map
  renderStudentMap('student-interactive-map', {
    fromStation: selectedFromStation,
    toStation: selectedToStation,
    choice1,
    choice3
  });

  // Bind Listeners
  const speechBtn = document.getElementById('btn-speech-trigger');
  if (speechBtn) {
    speechBtn.addEventListener('click', () => {
      const scriptToRead = readAloudScript || problemStatement;
      const labelSpan = document.getElementById('speech-btn-label');
      speakText(
        scriptToRead,
        () => {
          speechBtn.classList.add('speaking');
          if (labelSpan) labelSpan.textContent = 'Speaking... Tap to stop';
        },
        () => {
          speechBtn.classList.remove('speaking');
          if (labelSpan) labelSpan.textContent = 'Read this aloud';
        }
      );
    });
  }

  document.getElementById('btn-toggle-more-today')?.addEventListener('click', () => {
    showMoreTodayExpanded = true;
    applyContinuousMorph(currentSliderVal);
  });

  document.getElementById('btn-toggle-choice-3')?.addEventListener('click', () => {
    showChoice3Expanded = true;
    const card3 = document.getElementById('morph-card-3');
    const toggleBtn = document.getElementById('btn-toggle-choice-3');
    if (card3) card3.style.display = 'flex';
    if (toggleBtn) toggleBtn.style.display = 'none';
  });

  // Interactive Level 5 Explorer Class Chips
  container.querySelectorAll('.explorer-class-chip').forEach(chip => {
    chip.addEventListener('click', e => {
      const parentGrid = e.currentTarget.parentElement;
      parentGrid.querySelectorAll('.explorer-class-chip').forEach(c => c.classList.remove('selected'));
      e.currentTarget.classList.add('selected');

      const choiceNum = e.currentTarget.getAttribute('data-choice');
      const newFare = e.currentTarget.getAttribute('data-fare');
      const newClass = e.currentTarget.getAttribute('data-class');

      const fareEl = document.getElementById(`card-${choiceNum}-fare-display`);
      if (fareEl) fareEl.textContent = `₹${newFare}`;

      if (choiceNum === '1' && lastRouteResult?.choice1) {
        lastRouteResult.choice1.fare = parseInt(newFare, 10);
        lastRouteResult.choice1.selectedClass = newClass;
      } else if (choiceNum === '2' && lastRouteResult?.choice2) {
        lastRouteResult.choice2.fare = parseInt(newFare, 10);
        lastRouteResult.choice2.selectedClass = newClass;
      } else if (choiceNum === '3' && lastRouteResult?.choice3) {
        lastRouteResult.choice3.fare = parseInt(newFare, 10);
        lastRouteResult.choice3.selectedClass = newClass;
      }
    });
  });

  container.querySelectorAll('.btn-morph-book').forEach(btn => {
    btn.addEventListener('click', e => {
      const choiceId = e.currentTarget.getAttribute('data-choice');
      handleBookingSelect(choiceId);
    });
  });

  applyContinuousMorph(currentSliderVal);
}

function triggerResultsCalendarPopover() {
  if (!lastRouteResult) return;
  openCalendarDropdownModal({
    title: `30-Day Direct Trains (${selectedFromStation.code} → ${selectedToStation.code})`,
    baseDate: selectedDate,
    monthDirectDays: lastRouteResult.monthDirectDays || [],
    onDateSelected: (newDate, dayData) => {
      selectedDate = newDate;
      renderHorizontalDateStrip(
        'results-date-strip-mount',
        lastRouteResult.monthDirectDays || [],
        selectedDate,
        d => handleDateSelectedOnResults(d),
        () => triggerResultsCalendarPopover()
      );
      if (dayData) handleDateSelectedOnResults(dayData);
    }
  });
}

function handleDateSelectedOnResults(dayData) {
  if (dayData.hasDirect) {
    handleBookingSelect('2', dayData);
  } else {
    alert(`No direct train on this date. Choice 1 (Nearby Station) or Choice 3 (Connecting Route) is available today.`);
  }
}

// --- Booking Screen Setup (Image 4 Clone) ---
function handleBookingSelect(choiceId, customDirectDay = null) {
  let trainName = 'AZAD HIND EXP (12129)';
  let departure = '18:35';
  let arrival = '05:25';
  let duration = '34h:50m';
  let fare = 2150;
  let fromName = `${selectedFromStation.name.toUpperCase()} (${selectedFromStation.code})`;
  let toName = `${selectedToStation.name.toUpperCase()} (${selectedToStation.code})`;
  let classPill = 'AC 3 Tier (3A) | General';

  const distInfo = getNearbyDistanceDetails(
    selectedFromStation.code,
    selectedFromStation.code === 'PUNE' ? 'CSMT' : 'QLN'
  );

  if (customDirectDay) {
    trainName = `${customDirectDay.trainName || 'DIRECT DURONTO EXP'} (12221)`;
    departure = customDirectDay.departureTime || '15:15';
    arrival = '20:40';
    duration = '29h:25m';
    fare = customDirectDay.fare || 1890;
    classPill = 'Sleeper (SL) | General';
  } else if (choiceId === '1' && lastRouteResult?.choice1) {
    const c1 = lastRouteResult.choice1;
    trainName = `${c1.trainName || 'CSMT CONNECT EXPRESS'} (Leaves Today)`;
    departure = c1.departureTime || '17:15';
    arrival = '21:30';
    duration = '4h:15m';
    fare = c1.fare || 440;
    fromName = `${c1.stationName.toUpperCase()} (${distInfo.distanceKm} km away • ${distInfo.travelTimeFormatted})`;
    classPill = `${c1.selectedClass || 'CC'} | General`;
  } else if (choiceId === '2' && lastRouteResult?.choice2) {
    const c2 = lastRouteResult.choice2;
    trainName = `${c2.trainName || 'PUNE HOWRAH DURONTO EXP'} (12221)`;
    departure = c2.departureTime || '15:15';
    arrival = '20:40';
    duration = c2.duration || '29h:00m';
    fare = c2.fare || 1890;
    classPill = `${c2.selectedClass || '3A'} | General`;
  } else if (choiceId === '3' && lastRouteResult?.choice3) {
    const c3 = lastRouteResult.choice3;
    trainName = `CONNECTING: ${selectedFromStation.code} → NGP → ${selectedToStation.code}`;
    departure = '17:35';
    arrival = '23:45';
    duration = '30h:10m';
    fare = c3.fare || 1620;
    fromName = `${selectedFromStation.name.toUpperCase()} (Via ${c3.hubName || 'Nagpur'})`;
    classPill = `${c3.selectedClass || '3A + 3A'} | General`;
  }

  // Update Image 4 Clone UI Elements
  document.getElementById('summary-train-name').textContent = trainName;
  document.getElementById('summary-dep-time').textContent = departure;
  document.getElementById('summary-arr-time').textContent = arrival;
  document.getElementById('summary-duration').textContent = `— ${duration} —`;
  document.getElementById('summary-from-station').textContent = fromName;
  document.getElementById('summary-to-station').textContent = toName;
  document.getElementById('summary-dep-date').textContent = formatDateDisplay(selectedDate);
  document.getElementById('summary-class-pill').textContent = classPill;
  document.getElementById('summary-boarding-station').textContent = `${selectedFromStation.name.toUpperCase()} - ${selectedFromStation.code}`;
  document.getElementById('booking-header-subtitle').textContent = `${selectedFromStation.code} To ${selectedToStation.code} | ${formatDateDisplay(selectedDate)}`;

  // Show bottom passenger sheet as shown in Image 4
  const sheet = document.getElementById('existing-passenger-sheet');
  if (sheet) sheet.style.display = 'block';

  navigateTo('screen-booking');
}

// --- Execute Search Flow ---
async function executeSearch() {
  const fromCode = document.getElementById('search-from-station').value;
  const toCode = document.getElementById('search-to-station').value;

  selectedFromStation = getStationByCode(fromCode);
  selectedToStation = getStationByCode(toCode);

  document.getElementById('results-header-title').textContent = `${selectedFromStation.name.toUpperCase()} TO ${selectedToStation.name.toUpperCase()}`;

  navigateTo('screen-results');
  setTimeout(updateResultsHeaderSticky, 50);

  const container = document.getElementById('results-content-area');

  // If this is Sealdah to Pune (Preset 2), show the normal direct train results screen from Image 3!
  if (fromCode === 'SDAH' && toCode === 'PUNE') {
    renderDirectTrainsList(container);
    return;
  }

  // Otherwise, run Route Intelligence for the Alternate Paths redesign moment
  container.innerHTML = `
    <div style="padding: 40px 20px; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px;">
      <div style="width: 44px; height: 44px; border: 4px solid #e5e7eb; border-top-color: #ff5252; border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
      <div>
        <div style="font-size: 15px; font-weight: 800; color: #111827; margin-bottom: 4px;">
          Checking Realtime Trains...
        </div>
        <div style="font-size: 12px; color: #6b7280; max-width: 280px; line-height: 1.4;">
          ${hasOpenAiKey() ? 'OpenAI (gpt-4o-mini) is calculating alternative stations and routes...' : 'Calculating alternative stations, distance, and routes...'}
        </div>
      </div>
    </div>
    <style>
      @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    </style>
  `;

  try {
    const result = await fetchOpenAiAlternatePaths(selectedFromStation, selectedToStation, selectedDate, currentSliderVal);
    lastRouteResult = result;
    showChoice3Expanded = false;
    showMoreTodayExpanded = false;
    renderContinuousResultsDOM(container, result);
  } catch (err) {
    console.error('Search execution error:', err);
    if (container) {
      container.innerHTML = `<div style="padding: 24px; text-align: center; color: red;">Error searching routes. Please try again.</div>`;
    }
  }
}

// --- Populate Station Selection Cards & Modal Picker ---
let stationPickerTargetMode = 'from'; // 'from' or 'to'

function renderStationPickerItems(stations) {
  const listEl = document.getElementById('station-picker-list');
  if (!listEl) return;
  listEl.innerHTML = '';

  if (stations.length === 0) {
    listEl.innerHTML = `<div style="text-align: center; color: #94a3b8; padding: 24px 10px; font-size: 13px;">No stations found. Try another city or code.</div>`;
    return;
  }

  stations.forEach(s => {
    const item = document.createElement('div');
    item.className = 'station-picker-item';
    item.innerHTML = `
      <div class="station-item-left">
        <div class="station-item-icon">🚉</div>
        <div>
          <div class="station-item-code">${s.code}</div>
          <div class="station-item-fullname">${s.name}</div>
        </div>
      </div>
      <div class="station-item-badge">${s.state}</div>
    `;

    item.addEventListener('click', () => {
      const curFrom = document.getElementById('search-from-station').value;
      const curTo = document.getElementById('search-to-station').value;

      if (stationPickerTargetMode === 'from') {
        const nextTo = curTo === s.code ? (s.code === 'PUNE' ? 'HWH' : 'PUNE') : curTo;
        updateStationCardDisplays(s.code, nextTo);
      } else {
        const nextFrom = curFrom === s.code ? (s.code === 'HWH' ? 'PUNE' : 'HWH') : curFrom;
        updateStationCardDisplays(nextFrom, s.code);
      }
      closeStationPickerModal();
    });

    listEl.appendChild(item);
  });
}

function openStationPickerModal(mode) {
  stationPickerTargetMode = mode;
  const modal = document.getElementById('station-picker-modal');
  const title = document.getElementById('station-picker-modal-title');
  const input = document.getElementById('station-search-input');

  if (title) {
    title.textContent = mode === 'from' ? 'Select Origin Station (From)' : 'Select Destination Station (To)';
  }
  if (input) {
    input.value = '';
  }

  renderStationPickerItems(SAMPLE_STATIONS);
  if (modal) modal.classList.add('open');
  if (input) setTimeout(() => input.focus(), 150);
}

function closeStationPickerModal() {
  const modal = document.getElementById('station-picker-modal');
  if (modal) modal.classList.remove('open');
}

function updateStationCardDisplays(fromCode, toCode) {
  const fromSt = getStationByCode(fromCode);
  const toSt = getStationByCode(toCode);

  document.getElementById('display-from-code').textContent = fromSt.code;
  document.getElementById('display-from-name').textContent = fromSt.name;

  document.getElementById('display-to-code').textContent = toSt.code;
  document.getElementById('display-to-name').textContent = toSt.name;

  document.getElementById('search-from-station').value = fromCode;
  document.getElementById('search-to-station').value = toCode;
}

function populateStationSelects() {
  const fromSelect = document.getElementById('search-from-station');
  const toSelect = document.getElementById('search-to-station');
  if (!fromSelect || !toSelect) return;

  fromSelect.innerHTML = '';
  toSelect.innerHTML = '';

  SAMPLE_STATIONS.forEach(s => {
    const opt1 = document.createElement('option');
    opt1.value = s.code;
    opt1.textContent = `${s.name} (${s.code})`;
    fromSelect.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = s.code;
    opt2.textContent = `${s.name} (${s.code})`;
    toSelect.appendChild(opt2);
  });

  updateStationCardDisplays('PUNE', 'HWH');
}

// --- Search Screen Date Selector & Side Chips (Image 2 Clone) ---
function updateDateDisplayAndChips() {
  const dateDisplay = document.getElementById('search-date-display');
  if (dateDisplay) {
    const d = selectedDate;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dateDisplay.textContent = `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
  }

  const chipsRow = document.getElementById('date-chips-row');
  if (!chipsRow) return;

  chipsRow.innerHTML = '';
  const daysFull = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Render 3 chips on the right matching Image 2 reference (e.g. 6 Nov Friday, 7 Nov Saturday, 8 Nov Sunday)
  for (let i = 1; i <= 3; i++) {
    const chipDate = new Date(selectedDate);
    chipDate.setDate(chipDate.getDate() + i);

    const chip = document.createElement('div');
    chip.className = 'date-side-chip';
    chip.innerHTML = `
      <div class="chip-day-date">${chipDate.getDate()} ${months[chipDate.getMonth()]}</div>
      <div class="chip-dow">${daysFull[chipDate.getDay()]}</div>
    `;

    chip.addEventListener('click', () => {
      selectedDate = chipDate;
      updateDateDisplayAndChips();
    });

    chipsRow.appendChild(chip);
  }
}

// --- OpenAI Key Modal ---
function updateApiKeyHeaderBadge() {
  const badgeButtons = document.querySelectorAll('.btn-header-key');
  badgeButtons.forEach(badgeBtn => {
    if (hasOpenAiKey()) {
      badgeBtn.innerHTML = `✨ OpenAI Active`;
      badgeBtn.style.background = 'rgba(22, 163, 74, 0.45)';
      badgeBtn.style.borderColor = 'rgba(255, 255, 255, 0.6)';
    } else {
      badgeBtn.innerHTML = `🔑 AI Key`;
      badgeBtn.style.background = 'rgba(255, 255, 255, 0.22)';
      badgeBtn.style.borderColor = 'rgba(255, 255, 255, 0.45)';
    }
  });
}

function openApiKeyModal() {
  const modal = document.getElementById('api-key-modal');
  const input = document.getElementById('openai-api-key-input');
  const statusSpan = document.getElementById('api-key-status-text');

  if (modal && input) {
    input.value = getStoredOpenAiKey();
    if (statusSpan) {
      if (hasOpenAiKey()) {
        statusSpan.innerHTML = `<span style="color: #16a34a; font-weight: 700;">✓ Connected to OpenAI (gpt-4o-mini active)</span>`;
      } else {
        statusSpan.innerHTML = `<span style="color: #64748b;">No API key saved yet. App uses realistic built-in fallback.</span>`;
      }
    }
    modal.classList.add('open');
  }
}

function closeApiKeyModal() {
  const modal = document.getElementById('api-key-modal');
  if (modal) modal.classList.remove('open');
}

// --- App Initialization on DOM Ready ---
document.addEventListener('DOMContentLoaded', () => {
  initSearchDate();
  populateStationSelects();
  updateDateDisplayAndChips();
  updateApiKeyHeaderBadge();
  window.addEventListener('resize', updateResultsHeaderSticky);

  // Interactive Origin & Destination station selectors
  document.getElementById('btn-select-from-station')?.addEventListener('click', () => {
    openStationPickerModal('from');
  });

  document.getElementById('btn-select-to-station')?.addEventListener('click', () => {
    openStationPickerModal('to');
  });

  document.getElementById('btn-close-station-picker')?.addEventListener('click', closeStationPickerModal);

  document.getElementById('station-picker-modal')?.addEventListener('click', e => {
    if (e.target.id === 'station-picker-modal') {
      closeStationPickerModal();
    }
  });

  document.getElementById('station-search-input')?.addEventListener('input', e => {
    const q = e.target.value.toLowerCase().trim();
    const filtered = SAMPLE_STATIONS.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q) ||
      s.city.toLowerCase().includes(q) ||
      s.state.toLowerCase().includes(q)
    );
    renderStationPickerItems(filtered);
  });

  // Swap Stations button
  document.getElementById('btn-swap-stations')?.addEventListener('click', () => {
    const curFrom = document.getElementById('search-from-station').value;
    const curTo = document.getElementById('search-to-station').value;
    updateStationCardDisplays(curTo, curFrom);
  });

  // Calendar Box on Search Screen: Click -> pops up -> select date -> disappears!
  document.getElementById('btn-search-calendar-pop')?.addEventListener('click', () => {
    openCalendarDropdownModal({
      title: 'Select Departure Date',
      baseDate: selectedDate,
      onDateSelected: newDate => {
        selectedDate = newDate;
        updateDateDisplayAndChips();
      }
    });
  });

  // Pill Bar Calendar button on Results screen
  document.getElementById('pill-open-calendar')?.addEventListener('click', () => {
    triggerResultsCalendarPopover();
  });

  // Preset 1: Pune to Kolkata (Monday) -> Demonstrates 148 km distance & Alternate paths
  document.getElementById('recent-search-pune')?.addEventListener('click', () => {
    updateStationCardDisplays('PUNE', 'HWH');
    initSearchDate();
    updateDateDisplayAndChips();
    executeSearch();
  });

  // Preset 2: Sealdah to Pune (Direct train scenario - Image 3 clone)
  document.getElementById('recent-search-sdah-direct')?.addEventListener('click', () => {
    updateStationCardDisplays('SDAH', 'PUNE');
    initSearchDate();
    updateDateDisplayAndChips();
    executeSearch();
  });

  // Preset 3: Varkala to Howrah (Wednesday)
  document.getElementById('recent-search-varkala')?.addEventListener('click', () => {
    updateStationCardDisplays('VAK', 'HWH');
    const d = new Date();
    const day = d.getDay();
    const diff = (3 - day + 7) % 7 || 7;
    d.setDate(d.getDate() + diff);
    selectedDate = d;
    updateDateDisplayAndChips();
    executeSearch();
  });

  // Search button
  document.getElementById('btn-execute-search')?.addEventListener('click', executeSearch);

  // Home service button (Book Ticket)
  document.getElementById('service-train-btn')?.addEventListener('click', () => {
    navigateTo('screen-search');
  });

  // Back buttons
  document.getElementById('back-from-search')?.addEventListener('click', () => navigateTo('screen-home'));
  document.getElementById('back-from-results')?.addEventListener('click', () => navigateTo('screen-search'));
  document.getElementById('back-from-booking')?.addEventListener('click', () => navigateTo('screen-results'));

  // Bottom action bar proceed to passenger details
  document.getElementById('bottom-bar-proceed-btn')?.addEventListener('click', () => {
    handleBookingSelect('direct');
  });

  // Passenger Modal Sheet Buttons (Image 4 Clone)
  document.getElementById('btn-modal-select-pass')?.addEventListener('click', () => {
    document.getElementById('existing-passenger-sheet').style.display = 'none';
  });
  document.getElementById('btn-modal-skip-pass')?.addEventListener('click', () => {
    document.getElementById('existing-passenger-sheet').style.display = 'none';
  });

  // Confirm booking dummy button
  document.getElementById('btn-complete-booking')?.addEventListener('click', () => {
    alert('Thank you! Booking confirmed (Simulated Prototype — No payment was charged).');
    navigateTo('screen-home');
  });

  // Smooth Range Slider Listener
  const mainSlider = document.getElementById('main-stage-slider');
  if (mainSlider) {
    mainSlider.value = currentSliderVal;
    updateSliderVisuals(currentSliderVal);

    mainSlider.addEventListener('input', e => {
      currentSliderVal = parseFloat(e.target.value);
      updateSliderVisuals(currentSliderVal);
      applyContinuousMorph(currentSliderVal);
    });
  }

  // End Labels Click
  document.getElementById('slider-label-first')?.addEventListener('click', () => {
    currentSliderVal = 1.0;
    if (mainSlider) mainSlider.value = 1.0;
    updateSliderVisuals(1.0);
    applyContinuousMorph(1.0);
  });

  document.getElementById('slider-label-last')?.addEventListener('click', () => {
    currentSliderVal = 5.0;
    if (mainSlider) mainSlider.value = 5.0;
    updateSliderVisuals(5.0);
    applyContinuousMorph(5.0);
  });

  // API Key Modal Listeners
  document.querySelectorAll('.btn-header-key').forEach(btn => {
    btn.addEventListener('click', openApiKeyModal);
  });
  document.getElementById('btn-close-api-modal')?.addEventListener('click', closeApiKeyModal);
  document.getElementById('btn-cancel-api-key')?.addEventListener('click', closeApiKeyModal);

  document.getElementById('btn-save-api-key')?.addEventListener('click', () => {
    const val = document.getElementById('openai-api-key-input')?.value || '';
    saveOpenAiKey(val);
    updateApiKeyHeaderBadge();
    closeApiKeyModal();
    if (hasOpenAiKey()) {
      alert('OpenAI Key saved! Live route intelligence is active.');
    } else {
      alert('Key cleared. App will use built-in route intelligence.');
    }
  });

  document.getElementById('btn-clear-api-key')?.addEventListener('click', () => {
    saveOpenAiKey('');
    document.getElementById('openai-api-key-input').value = '';
    updateApiKeyHeaderBadge();
    closeApiKeyModal();
    alert('OpenAI key removed.');
  });
});
