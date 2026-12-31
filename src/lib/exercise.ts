import type { GrammarTopic } from '@/data/curriculum';
import type { GeneratedQuestion } from './gemini';

export function shuffled<T>(items: T[]) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function localQuestion(
  topic: GrammarTopic,
  index: number,
  type: GeneratedQuestion['type'],
): GeneratedQuestion {
  const example = topic.examples[index % topic.examples.length].trim();
  const words = example.split(/\s+/);
  const base = {
    id: crypto.randomUUID(),
    topicSlug: topic.slug,
    difficulty: topic.difficulty,
    aiPowered: false,
    explanation: topic.shortRule,
  };
  if (type === 'multiple_choice' || type === 'fill_blank') {
    const targetIdx = Math.floor(words.length / 2);
    const target = words[targetIdx];
    const cleanTarget = target.replace(/^[\s"'“”‘’]+|[\s"'“”‘’.,!?;:]+$/g, '');
    const promptWords = words.map((w, idx) => {
      if (idx !== targetIdx) return w;
      const trail = w.match(/[.,!?;:]+$/)?.[0] ?? '';
      return '____' + trail;
    });
    const options = shuffled([
      ...new Set([
        cleanTarget,
        ...shuffled(words.map((w) => w.replace(/^[\s"'“”‘’]+|[\s"'“”‘’.,!?;:]+$/g, '')).filter((w) => w && w !== cleanTarget)).slice(0, 3),
      ]),
    ]);
    return {
      ...base,
      type: 'multiple_choice',
      prompt: promptWords.join(' '),
      instruction: 'Complete the example from the reference.',
      options,
      correctAnswer: cleanTarget,
    };
  }
  return {
    ...base,
    type: 'tile_builder',
    prompt: topic.title,
    instruction: 'Arrange the words into a sentence.',
    tiles: shuffled(words),
    correctAnswer: example,
  };
}
