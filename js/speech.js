/**
 * SPEECH READ-ALOUD HELPER
 * Uses the browser's built-in Web Speech API (speechSynthesis).
 * No external API key or network required.
 */

let currentUtterance = null;
let isSpeaking = false;

export function speakText(text, onStart, onEnd) {
  if (!('speechSynthesis' in window)) {
    alert('Sorry, speech synthesis is not supported in this browser.');
    return;
  }

  // If already speaking, stop and cancel
  if (isSpeaking) {
    window.speechSynthesis.cancel();
    isSpeaking = false;
    if (onEnd) onEnd();
    return;
  }

  // Stop any active utterance before starting a new one
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  currentUtterance = utterance;

  // Gentle, clear speech rate (0.9x) suited for older or less-confident users
  utterance.rate = 0.9;
  utterance.pitch = 1.0;

  // Pick an English voice if available
  const voices = window.speechSynthesis.getVoices();
  const englishVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')));
  if (englishVoice) {
    utterance.voice = englishVoice;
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
