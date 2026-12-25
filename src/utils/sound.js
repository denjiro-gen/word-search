/**
 * Lightweight Web Audio synthesizer for optional crisp game sound effects.
 * Zero external audio asset downloads needed; gracefully no-ops when unsupported.
 */

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone({ freq, endFreq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0 }) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Fail silently if audio is blocked
  }
}

export function playClickSound(enabled) {
  if (!enabled) return;
  playTone({ freq: 520, endFreq: 420, duration: 0.055, type: 'triangle', volume: 0.045 });
}

export function playWordFoundSound(enabled, streak = 1) {
  if (!enabled) return;
  const boost = Math.min(streak - 1, 5) * 40;
  playTone({ freq: 523.25 + boost, duration: 0.12, type: 'sine', volume: 0.07, delay: 0 });
  playTone({ freq: 659.25 + boost, duration: 0.14, type: 'sine', volume: 0.07, delay: 0.07 });
  playTone({ freq: 783.99 + boost, duration: 0.22, type: 'triangle', volume: 0.06, delay: 0.14 });
}

export function playInvalidSound(enabled) {
  if (!enabled) return;
  playTone({ freq: 220, endFreq: 165, duration: 0.15, type: 'sawtooth', volume: 0.035 });
}

export function playHintSound(enabled) {
  if (!enabled) return;
  playTone({ freq: 698.46, duration: 0.1, type: 'sine', volume: 0.06, delay: 0 });
  playTone({ freq: 880, duration: 0.18, type: 'sine', volume: 0.06, delay: 0.08 });
}

export function playCompletionSound(enabled) {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone({
      freq,
      duration: idx === notes.length - 1 ? 0.42 : 0.16,
      type: idx === notes.length - 1 ? 'triangle' : 'sine',
      volume: 0.075,
      delay: idx * 0.09,
    });
  });
}
