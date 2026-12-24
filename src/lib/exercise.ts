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
    const target = words[Math.floor(words.length / 2)];
    const options = shuffled([
      ...new Set([target, ...shuffled(words.filter((w) => w !== target)).slice(0, 3)]),
    ]);
    return {
      ...base,
      type: 'multiple_choice',
      prompt: example.replace(target, '____'),
      instruction: 'Complete the example from the reference.',
      options,
      correctAnswer: target,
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
