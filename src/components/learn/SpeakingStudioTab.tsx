'use client';

import { useEffect, useState } from 'react';
import { Loader2, MessageSquare, Mic, MicOff, Send, Sparkles, Volume2 } from 'lucide-react';
import { speakRealistic, stopSpeaking } from '@/lib/speech';

interface SpeakingStudioTabProps {
  age: number;
  onStatsUpdate: (stats: { xp: number }) => void;
}

import { KID_PHRASES, MASTER_PHRASES } from '@/data/drills';

const KID_SCENARIOS = [
  'Making a new friend on the school playground',
  'Ordering ice cream and fruit juice at a sunny cafe',
];

const MASTER_SCENARIOS = [
  'AECS University & Visa Credibility Interview',
  'Checking in at London Heathrow Airport Immigration',
  'Graduate Research / Tech Job Interview',
];

export function SpeakingStudioTab({ age, onStatsUpdate }: SpeakingStudioTabProps) {
  const [notice, notify] = useState('');
  async function credit(index: number, text: string) {
    try {
      const start = await fetch('/api/drill', {
        method: 'POST',
        body: JSON.stringify({ action: 'start', kind: 'speak', index }),
      });
      if (!start.ok) throw Error();
      const { ticket } = await start.json();
      const r = await fetch('/api/drill', {
        method: 'POST',
        body: JSON.stringify({ kind: 'speak', index, text, ticket }),
      });
      if (!r.ok) throw Error();
      const { student } = await r.json();
      if (student) onStatsUpdate(student);
      notify(student ? 'Saved · +15 XP' : 'Already credited today');
    } catch {
      notify('Unable to save. Please retry.');
    }
  }
  const isKid = age < 13;
  const phrases = isKid ? KID_PHRASES : MASTER_PHRASES;
  const scenarios = isKid ? KID_SCENARIOS : MASTER_SCENARIOS;

  const [accent, setAccent] = useState<'en-US' | 'en-GB' | 'en-AU'>('en-US');
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [speechError, setSpeechError] = useState('');

  const [scenario, setScenario] = useState(scenarios[0]);
  const [messages, setMessages] = useState<
    Array<{ role: 'user' | 'assistant'; text: string; tip?: string; suggestion?: string }>
  >([
    {
      role: 'assistant',
      text: isKid
        ? 'Hello! Say hi and tell me what you did today!'
        : 'Welcome to your AECS speaking session. Please introduce your academic or career goal.',
    },
  ]);
  const [latestMetrics, setLatestMetrics] = useState<{
    fluency: number;
    grammaticalRange: number;
    taskResponse: number;
    cohesion: number;
  } | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  const speakText = (text: string, rate = 1.0) => {
    void speakRealistic(text, {
      accent,
      rate,
      allowAi: age >= 13,
    });
  };

  const startVoiceCheck = () => {
    if (age < 13) {
      setSpeechError('Microphone use is unavailable for this age group. Practise aloud or type.');
      return;
    }
    if (
      !window.confirm(
        'Your browser may send audio to its speech provider for transcription. Continue?',
      )
    )
      return;
    setSpeechError('');
    setSpokenText('');
    setAccuracy(null);

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechError(
        'Microphone recognition works in Chrome/Edge browsers. You can still listen to US/UK/AU accents and practice aloud!',
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = accent;
    rec.interimResults = false;
    setListening(true);

    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSpokenText(transcript);

      const clean = (s: string) =>
        s
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .split(/\s+/)
          .filter(Boolean);
      const targetWords = clean(phrases[phraseIdx]);
      const spokenWords = clean(transcript);
      const matches = targetWords.filter((w) => spokenWords.includes(w)).length;
      const pct = Math.round((matches / Math.max(1, targetWords.length)) * 100);
      setAccuracy(pct);
      if (pct >= 70) credit(phraseIdx, transcript);
    };

    rec.onerror = () => {
      setSpeechError('Could not capture audio. Please allow microphone access and try again.');
      setListening(false);
    };

    rec.onend = () => setListening(false);
    rec.start();
  };

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? chatInput).trim();
    if (!content || sending) return;

    const updatedHistory = [...messages, { role: 'user' as const, text: content }];
    setMessages(updatedHistory);
    setChatInput('');
    setSending(true);

    try {
      const res = await fetch('/api/ai/conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario,
          age,
          history: updatedHistory.slice(-12).map((m) => ({ role: m.role, text: m.text })),
          userMessage: content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => prev.slice(0, -1));
        setChatInput(content);
        notify(data.error);
        return;
      }
      const reply = data.reply || 'Could you elaborate on that point?';
      if (data.metrics) {
        setLatestMetrics(data.metrics);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: reply,
          tip: data.coachingTip,
          suggestion: data.suggestedReply,
        },
      ]);
      if (data.student) onStatsUpdate(data.student);
      if (!data.aiPowered) {
        setLatestMetrics(null);
        notify('Offline conversation practice · ungraded');
      } else notify('AI conversation practice');
      if (data.student)
        notify((data.aiPowered ? 'AI' : 'Offline') + ' conversation · +10 participation XP');
      if (autoSpeak) speakText(reply, 1.0);
    } catch {
      notify('Unable to send. Please retry.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {notice && (
        <p className="col-span-full" role="status">
          {notice}
        </p>
      )}
      {/* Left: Pronunciation & Accent Lab */}
      <div className="min-w-0 lg:col-span-5 rounded-2xl border border-[#d8e4f0] bg-white p-6 folio-shadow space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-[#225be7]">
              <Volume2 className="h-4 w-4 shrink-0" /> Read aloud · word matching
            </span>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[#141926]">
              Accent, Stress &amp; Voice Check
            </h2>
          </div>

          <select
            value={accent}
            onChange={(e) => setAccent(e.target.value as 'en-US' | 'en-GB' | 'en-AU')}
            className="shrink-0 rounded-lg border border-[#d8e4f0] bg-[#f2f7fc] px-2.5 py-1.5 text-xs font-bold text-[#141926]"
          >
            <option value="en-US">US English</option>
            <option value="en-GB">UK English</option>
            <option value="en-AU">AU English</option>
          </select>
        </div>

        <div className="rounded-xl border border-[#d8e4f0] bg-[#f2f7fc] p-4 space-y-3">
          <p className="text-sm sm:text-base font-bold text-[#141926] leading-snug">
            &ldquo;{phrases[phraseIdx]}&rdquo;
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => speakText(phrases[phraseIdx], 1.0)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1754d8] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#1a3385]"
            >
              <Volume2 className="h-3.5 w-3.5" /> Natural (1.0x)
            </button>
            <button
              type="button"
              onClick={() => speakText(phrases[phraseIdx], 0.72)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d8e4f0] bg-white px-3 py-2 text-xs font-extrabold text-[#1754d8] hover:bg-blue-50"
            >
              Slow (0.72x)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={startVoiceCheck}
            disabled={listening}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold text-white transition ${
              listening ? 'bg-rose-600 animate-pulse' : 'bg-[#1754d8] hover:bg-[#11399d]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {listening ? 'Listening... Speak Now' : 'Compare transcript'}
          </button>

          <button
            type="button"
            onClick={() => {
              setPhraseIdx((i) => (i + 1) % phrases.length);
              setSpokenText('');
              setAccuracy(null);
            }}
            className="text-xs font-extrabold text-[#1754d8] hover:underline"
          >
            Next Phrase &rarr;
          </button>
        </div>

        {speechError && (
          <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
            {speechError}
          </p>
        )}

        {spokenText && (
          <div className="rounded-xl border border-[#d8e4f0] bg-[#f2f7fc] p-4 space-y-1.5">
            <p className="text-xs font-bold text-slate-500">Transcript:</p>
            <p className="text-sm font-bold text-[#141926]">&ldquo;{spokenText}&rdquo;</p>
            {accuracy !== null && (
              <p
                className={`text-xs font-extrabold tabular-nums ${
                  accuracy >= 75 ? 'text-emerald-700' : 'text-[#1754d8]'
                }`}
              >
                Transcript match: {accuracy}%
              </p>
            )}
          </div>
        )}
      </div>

      {/* Right: Live Conversation Roleplay + Sub-Scores */}
      <div className="min-w-0 lg:col-span-7 rounded-2xl border border-[#d8e4f0] bg-white p-6 folio-shadow flex flex-col justify-between space-y-4">
        <div className="space-y-3 border-b border-[#d8e4f0] pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1754d8]">
              <MessageSquare className="h-4 w-4" /> Live Conversation Roleplay
            </span>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="accent-[#1754d8]"
              />
              Auto-speak replies
            </label>
          </div>

          <select
            value={scenario}
            onChange={(e) => {
              setScenario(e.target.value);
              setMessages([
                {
                  role: 'assistant',
                  text: `Scenario: "${e.target.value}". Please begin when ready.`,
                },
              ]);
            }}
            className="w-full max-w-full rounded-xl border border-[#d8e4f0] bg-[#f2f7fc] px-3 py-2 text-xs font-extrabold text-[#141926] outline-none focus:border-[#1754d8]"
          >
            {scenarios.map((sc) => (
              <option key={sc} value={sc}>
                {sc}
              </option>
            ))}
          </select>

          {latestMetrics && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 tabular-nums">
              {[
                { label: 'Text flow (AI estimate)', val: latestMetrics.fluency },
                { label: 'Grammar', val: latestMetrics.grammaticalRange },
                { label: 'Task', val: latestMetrics.taskResponse },
                { label: 'Cohesion', val: latestMetrics.cohesion },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg border border-[#d8e4f0] bg-[#f2f7fc] px-2.5 py-1.5 flex items-center justify-between text-xs font-bold"
                >
                  <span className="text-slate-600">{m.label}</span>
                  <span className="text-[#1754d8]">{m.val}%</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm font-medium ${
                  m.role === 'user'
                    ? 'bg-[#122c59] text-white'
                    : 'bg-[#f2f7fc] border border-[#d8e4f0] text-[#141926]'
                }`}
              >
                <p>{m.text}</p>
                {m.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => speakText(m.text)}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#1754d8] hover:underline"
                  >
                    <Volume2 className="h-3 w-3" /> Replay audio
                  </button>
                )}
              </div>

              {m.tip && (
                <p className="mt-1 text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-lg px-2.5 py-1">
                  <Sparkles className="inline h-3 w-3 mr-1" />
                  {m.tip}
                </p>
              )}

              {m.suggestion && idx === messages.length - 1 && (
                <button
                  type="button"
                  onClick={() => sendMessage(m.suggestion)}
                  className="mt-1.5 text-xs font-bold text-[#1754d8] hover:underline"
                >
                  Suggested reply: &ldquo;{m.suggestion}&rdquo;
                </button>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2 pt-2 border-t border-[#d8e4f0]"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Type your spoken response..."
            className="flex-1 rounded-xl border border-[#d8e4f0] bg-[#f2f7fc] px-4 py-2.5 text-sm font-medium text-[#141926] outline-none focus:border-[#1754d8] focus:bg-white"
          />
          <button
            type="submit"
            disabled={sending || !chatInput.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1754d8] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#1a3385] disabled:opacity-40 transition"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
