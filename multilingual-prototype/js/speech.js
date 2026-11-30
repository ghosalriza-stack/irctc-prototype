/**
 * SPEECH READ-ALOUD HELPER (BILINGUAL HINDI & ENGLISH)
 * Uses the browser's built-in Web Speech API (speechSynthesis).
 * Dynamically picks natural Hindi or English voice based on active language.
 */

let currentUtterance = null;
let isSpeaking = false;

export function speakText(text, lang = 'en', onStart, onEnd) {
  if (!('speechSynthesis' in window)) {
    alert('Speech synthesis is not supported in this browser.');
    return;
  }

  // Toggle off if currently speaking
  if (isSpeaking) {
    window.speechSynthesis.cancel();
    isSpeaking = false;
    if (onEnd) onEnd();
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  currentUtterance = utterance;

  // Set appropriate language tag
  utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';

  // Gentle, calm rate suited for older or less-confident users
  utterance.rate = lang === 'hi' ? 0.85 : 0.9;
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();
  if (lang === 'hi') {
    const hindiVoice = voices.find(v => v.lang.startsWith('hi') || v.name.includes('Hindi') || v.name.includes('Lekha'));
    if (hindiVoice) utterance.voice = hindiVoice;
  } else {
    const englishVoice = voices.find(v => (v.lang.startsWith('en') || v.lang.includes('IN')) && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Rishi')));
    if (englishVoice) utterance.voice = englishVoice;
  }

  utterance.onstart = () => {
    isSpeaking = true;
    if (onStart) onStart();
  };

  utterance.onend = () => {
    isSpeaking = false;
    if (onEnd) onEnd();
  };

  utterance.onerror = () => {
    isSpeaking = false;
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    isSpeaking = false;
  }
}

export function isCurrentlySpeaking() {
  return isSpeaking;
}
