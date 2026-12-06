// Synthesised sound: short WebAudio bleeps, no audio files. The context
// is created on the first user gesture (browsers block sound before one),
// and the mute toggle silences everything until it is pressed again.

/** A fresh sound board, silent until the first gesture unlocks audio. */
export function createAudio() {
  return { context: null, muted: false };
}

/** Unlock audio after a gesture; safe to call on every gesture. */
export function unlockAudio(audio) {
  if (audio.context !== null) {
    if (audio.context.state === 'suspended') audio.context.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (Ctor === undefined) return;
    audio.context = new Ctor();
  } catch {
    audio.context = null;
  }
}

function tone(audio, frequency, seconds, type, gainValue, when = 0) {
  if (audio.context === null || audio.muted) return;
  try {
    const start = audio.context.currentTime + when;
    const osc = audio.context.createOscillator();
    const gain = audio.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(audio.context.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  } catch {
    // Sound is garnish: a failure here never stops the game.
  }
}

/** A soft click for buttons. */
export function playClick(audio) {
  tone(audio, 740, 0.07, 'triangle', 0.12);
}

/** The beam winding up when a scan starts. */
export function playScanStart(audio) {
  tone(audio, 520, 0.16, 'sine', 0.14);
  tone(audio, 780, 0.2, 'sine', 0.1, 0.08);
}

/** Two rising notes when a discovery lands. */
export function playDiscovery(audio) {
  tone(audio, 880, 0.18, 'triangle', 0.16);
  tone(audio, 1318, 0.3, 'triangle', 0.14, 0.12);
}

/** A low warning when fuel runs low. */
export function playLowFuel(audio) {
  tone(audio, 220, 0.25, 'square', 0.07);
  tone(audio, 180, 0.25, 'square', 0.07, 0.18);
}

/** A bright arpeggio when the survey is complete. */
export function playWin(audio) {
  tone(audio, 660, 0.16, 'triangle', 0.15);
  tone(audio, 880, 0.16, 'triangle', 0.15, 0.12);
  tone(audio, 1108, 0.3, 'triangle', 0.15, 0.24);
}

/** Flip the mute flag; returns the new state. */
export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
