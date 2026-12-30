// Map older mock scripts as well as new named turns. Never pronounce speaker labels.
export function listeningTurns(script: string) {
  const turns: { speaker: 'Sarah' | 'James'; text: string }[] = [];
  let speaker: 'Sarah' | 'James' = 'Sarah';
  let offset = 0;
  const add = (s: string) => {
    const text = s.trim().replace(/\s+/g, ' ');
    if (!text) return;
    const last = turns.at(-1);
    if (last?.speaker === speaker) last.text += ' ' + text;
    else turns.push({ speaker, text });
  };
  for (const match of script.matchAll(
    /(?:^|\s)\**(Sarah|James|Speaker [AB]|Host|Guest)\**:\**\s*/gi,
  )) {
    add(script.slice(offset, match.index));
    speaker = /^(James|Speaker B|Guest)$/i.test(match[1]) ? 'James' : 'Sarah';
    offset = match.index + match[0].length;
  }
  add(script.slice(offset));
  return turns;
}

export function listeningSpeech(script: string, accent = 'natural English') {
  const turns = listeningTurns(script);
  if (turns.length < 2) return 'Read once, naturally, in ' + accent + ': ' + script;
  return (
    'Natural ' +
    accent +
    ' dialogue. Read exactly, omit labels.\n' +
    turns.map((t) => t.speaker + ': ' + t.text).join('\n')
  );
}

export function speechConfig(dialogue: boolean, female: string) {
  const voice = (voiceName: string) => ({ prebuiltVoiceConfig: { voiceName } });
  return dialogue
    ? {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            { speaker: 'Sarah', voiceConfig: voice(female) },
            { speaker: 'James', voiceConfig: voice('Charon') },
          ],
        },
      }
    : { voiceConfig: voice(female) };
}
