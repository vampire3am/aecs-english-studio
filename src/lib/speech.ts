'use client';
import { listeningTurns } from './listening';

type Accent = 'en-US' | 'en-GB' | 'en-AU';

export interface SpeakOptions {
  dialogue?: boolean;
  accent?: Accent;
  rate?: number;
  allowAi?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

const NEURAL_FEMALE_NAMES = [
  'sarah',
  'siri female',
  'aria online',
  'jenny online',
  'ava online',
  'emma online',
  'michelle online',
  'libby online',
  'sonia online',
  'maisie online',
  'natasha online',
  'google uk english female',
  'google us english',
  'samantha',
  'ava',
  'zoe',
  'serena',
  'karen',
  'kate',
  'moira',
  'tessa',
  'allison',
  'susan',
  'victoria',
  'stephanie',
];

const STANDARD_FEMALE_NAMES = [
  'zira',
  'hazel',
  'linda',
  'catherine',
  'heather',
  'female',
  'jenny',
  'aria',
  'emma',
  'sonia',
  'libby',
  'natasha',
  'fiona',
  'veena',
  'nicky',
];

const MALE_NAMES = [
  'james',
  'aaron',
  'arthur',
  'oliver',
  'tom',
  'liam',
  'luke',
  'reed',
  'evan',
  'christopher',
  'ravi',
  'david',
  'mark',
  'george',
  'daniel',
  'guy',
  'ryan',
  'chris',
  'eric',
  'roger',
  'steffan',
  'andrew',
  'brian',
  'william',
  'oliver',
  'male',
  'rishi',
  'alex',
  'fred',
  'thomas',
];

let activeAudio: HTMLAudioElement | null = null;
let playSeq = 0;
const audioCache = new Map<string, string>();

function scoreVoice(v: SpeechSynthesisVoice, preferredLang: string): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  const target = preferredLang.toLowerCase();
  if (!lang.startsWith('en')) return -1000;

  let score = 0;
  if (lang === target) score += 45;
  else if (lang.startsWith(target.slice(0, 2))) score += 20;

  if (name.includes('natural') || name.includes('neural') || name.includes('online')) score += 60;
  if (NEURAL_FEMALE_NAMES.some((n) => name.includes(n))) score += 90;
  else if (STANDARD_FEMALE_NAMES.some((n) => name.includes(n))) score += 50;

  if (MALE_NAMES.some((n) => new RegExp(`\\b${n}\\b`, 'i').test(name))) score -= 120;
  if (!v.localService) score += 15;
  return score;
}

export function pickFemaleVoices(lang = 'en-US'): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  return voices
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => scoreVoice(b, lang) - scoreVoice(a, lang));
}

export function listeningPair(voices: SpeechSynthesisVoice[], lang = 'en-GB') {
  const male = (v: SpeechSynthesisVoice) =>
    MALE_NAMES.some((n) => new RegExp('\\b' + n + '\\b', 'i').test(v.name));
  const english = voices.filter((v) => /^en/i.test(v.lang));
  const natural = (v: SpeechSynthesisVoice) =>
    (/natural|neural|online|google/i.test(v.name) ? 200 : 0) +
    (v.lang === lang ? 20 : 0) +
    (!v.localService ? 5 : 0);
  const sarah =
    english.filter((v) => !male(v)).sort((a, b) => scoreVoice(b, lang) - scoreVoice(a, lang))[0] ||
    english[0];
  const james =
    english.filter((v) => male(v)).sort((a, b) => natural(b) - natural(a))[0] ||
    english.find(
      (v) =>
        v !== sarah &&
        ![...STANDARD_FEMALE_NAMES, ...NEURAL_FEMALE_NAMES].some((n) =>
          v.name.toLowerCase().includes(n),
        ),
    ) ||
    sarah;
  return { Sarah: sarah, James: james };
}

export function stopSpeaking() {
  playSeq++;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = '';
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakBrowser(text: string, opts: SpeakOptions = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onError?.();
    return false;
  }
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  const seq = ++playSeq;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  window.speechSynthesis.cancel();

  const lang = opts.accent || 'en-US';
  const rate = opts.rate ?? 0.96;

  const run = () => {
    if (seq !== playSeq) return;
    const voices = listeningPair(window.speechSynthesis.getVoices(), lang);
    const turns = opts.dialogue
      ? listeningTurns(text)
      : [{ text: clean, speaker: 'Sarah' as const }];
    const chunks = turns.flatMap((t) =>
      (t.text.match(/.{1,165}(?:\s|$)/g) || [t.text]).map((chunk) => ({
        chunk,
        speaker: t.speaker,
      })),
    );
    let started = false;
    chunks.forEach(({ chunk, speaker }, idx) => {
      const chosen = voices[speaker];
      const u = new SpeechSynthesisUtterance(chunk);
      u.lang = chosen?.lang || lang;
      u.rate = rate;
      u.pitch = voices.Sarah === voices.James ? (speaker === 'James' ? 0.84 : 1.06) : 1;
      if (chosen) u.voice = chosen;
      if (idx === 0) {
        u.onstart = () => {
          if (seq === playSeq && !started) {
            started = true;
            opts.onStart?.();
          }
        };
      }
      if (idx === chunks.length - 1) {
        u.onend = () => {
          if (seq === playSeq) opts.onEnd?.();
        };
      }
      u.onerror = () => {
        if (seq === playSeq) opts.onError?.();
      };
      window.speechSynthesis.speak(u);
    });
  };

  if (window.speechSynthesis.getVoices().length > 0) {
    run();
  } else {
    let done = false;
    const once = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener('voiceschanged', once);
      run();
    };
    window.speechSynthesis.addEventListener('voiceschanged', once);
    setTimeout(once, 180);
  }
  return true;
}

export async function speakRealistic(text: string, opts: SpeakOptions = {}) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return;

  const seq = ++playSeq;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  const accent = opts.accent || 'en-US';
  const rate = opts.rate ?? 0.96;

  if (opts.allowAi && clean.length <= 1150) {
    const cacheKey = `${accent}|${rate.toFixed(2)}|${clean}`;
    try {
      let src = audioCache.get(cacheKey);
      if (!src) {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: clean, accent, rate }),
        });
        if (res.ok) {
          const data = (await res.json()) as { audio?: string };
          if (data.audio) {
            if (audioCache.size > 40) {
              const firstKey = audioCache.keys().next().value;
              if (firstKey) audioCache.delete(firstKey);
            }
            audioCache.set(cacheKey, data.audio);
            src = data.audio;
          }
        }
      }
      if (seq !== playSeq) return;
      if (src) {
        const audio = new Audio(src);
        activeAudio = audio;
        audio.onplay = () => {
          if (seq === playSeq) opts.onStart?.();
        };
        audio.onended = () => {
          if (activeAudio === audio) activeAudio = null;
          if (seq === playSeq) opts.onEnd?.();
        };
        audio.onerror = () => {
          if (activeAudio === audio) activeAudio = null;
          if (seq === playSeq) speakBrowser(clean, opts);
        };
        await audio.play();
        return;
      }
    } catch {
      // Fall back transparently to natural female browser voice
    }
  }

  if (seq === playSeq) {
    speakBrowser(clean, opts);
  }
}
