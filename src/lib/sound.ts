const STORAGE_KEY = 'aecs:sound';

let ctx: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!ctx) ctx = new AudioCtor();
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

export function isSoundMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(STORAGE_KEY) === 'muted';
  } catch {
    return false;
  }
}

export function toggleSoundMuted(): boolean {
  const next = !isSoundMuted();
  try {
    localStorage.setItem(STORAGE_KEY, next ? 'muted' : 'on');
  } catch {}
  return next;
}

function tone(
  freq: number,
  startOffset: number,
  duration: number,
  gain = 0.08,
  type: OscillatorType = 'sine',
) {
  if (isSoundMuted()) return;
  const audio = context();
  if (!audio) return;
  try {
    const now = audio.currentTime + startOffset;
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env);
    env.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio context restrictions
  }
}

export function playTileSound() {
  tone(540, 0, 0.06, 0.04, 'triangle');
}

export function playCorrectSound(combo = 1) {
  const boost = Math.min(4, Math.max(0, combo - 1)) * 24;
  tone(523.25 + boost, 0, 0.14, 0.08, 'sine');
  tone(659.25 + boost, 0.08, 0.2, 0.09, 'sine');
}

export function playWrongSound() {
  tone(260, 0, 0.14, 0.06, 'triangle');
  tone(210, 0.11, 0.2, 0.06, 'triangle');
}

export function playRoundCompleteSound() {
  tone(523.25, 0, 0.14, 0.08, 'sine');
  tone(659.25, 0.09, 0.14, 0.08, 'sine');
  tone(783.99, 0.18, 0.16, 0.08, 'sine');
  tone(1046.5, 0.28, 0.3, 0.1, 'sine');
}
