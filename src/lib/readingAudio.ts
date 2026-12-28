export const tokens = (s: string) => s.toLowerCase().match(/[a-z']+/g) || [];

// Common connected-speech forms are not pronunciation errors.
const reductions: Record<string, string[]> = {
  to: ['tuh', 'ta', 'too'],
  the: ['thuh', 'thee', 'tha'],
};
function equivalent(word: string, sound: string) {
  return word === sound || (Object.hasOwn(reductions, word) && reductions[word].includes(sound));
}
// Resolve alignment ties in favour of similar word stems rather than unrelated words.
function distance(word: string, sound: string) {
  if (equivalent(word, sound)) return 0;
  return word.length >= 4 &&
    sound.length >= 4 &&
    (word.slice(0, 3) === sound.slice(0, 3) ||
      word.replace(/[aeiou]/g, '').slice(0, 3) === sound.replace(/[aeiou]/g, '').slice(0, 3))
    ? 0.5
    : 1;
}
// Global alignment keeps missing words separate from substitutions and extra sounds.
export function compareReading(
  reference: string,
  heard: string,
  unclear: string[],
  findings: { position: number; word: string; sound: string }[] = [],
) {
  const words = tokens(reference),
    spoken = tokens(heard),
    m = words.length,
    n = spoken.length;
  const cost = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => i + j),
  );
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      cost[i][j] = Math.min(
        cost[i - 1][j] + 1,
        cost[i][j - 1] + 1,
        cost[i - 1][j - 1] + distance(words[i - 1], spoken[j - 1]),
      );
  const substitutions = new Map<number, string>();
  const omitted = new Set<number>();
  const missing: string[] = [],
    review: string[] = [];
  const uncertain = new Set(unclear.flatMap(tokens));
  let matches = 0,
    extras = 0;
  for (let i = m, j = n; i || j;) {
    const same = i && j && equivalent(words[i - 1], spoken[j - 1]);
    if (same) {
      i--;
      j--;
      matches++;
      if (uncertain.has(words[i])) substitutions.set(i, '');
    } else if (j && cost[i][j] === cost[i][j - 1] + 1) {
      j--;
      extras++;
    } else if (i && cost[i][j] === cost[i - 1][j] + 1) omitted.add(--i);
    else {
      substitutions.set(--i, spoken[--j]);
    }
  }
  if (!m || matches / m < 0.3) return null;
  for (const f of findings) {
    const index = f.position - 1;
    if (!words[index] || words[index] !== f.word.toLowerCase().trim() || omitted.has(index))
      continue;
    const sound = f.sound.trim().toLowerCase();
    if (
      sound &&
      !equivalent(words[index], sound) &&
      /^[a-z '’-]{1,40}$/.test(sound) &&
      sound.split(/\s+/).length <= 4
    )
      substitutions.set(index, sound);
  }
  const details = words.map((word, index) => {
    const status = omitted.has(index)
      ? ('missing' as const)
      : substitutions.has(index)
        ? ('review' as const)
        : ('clear' as const);
    if (status === 'missing') missing.push(word);
    if (status === 'review') review.push(word);
    return { word, status, heard: substitutions.get(index)?.slice(0, 40) };
  });
  const attempted = m - missing.length;
  return {
    details,
    review,
    missing,
    extras,
    completeness: Math.round((100 * attempted) / m),
    clarityCap: Math.round((100 * (attempted - review.length)) / (attempted + extras)),
  };
}

// 20 ms RMS frames. Exclude silence before and after speech.
export function pauses(pcm: Buffer) {
  const frames: number[] = [];
  for (let i = 0; i + 640 <= pcm.length; i += 640) {
    let power = 0;
    for (let j = i; j < i + 640; j += 2) power += pcm.readInt16LE(j) ** 2;
    frames.push(Math.sqrt(power / 320));
  }
  const threshold = Math.max(100, Math.max(...frames) * 0.035);
  let last = -1,
    longest = 0,
    total = 0;
  frames.forEach((power, i) => {
    if (power < threshold) return;
    const gap = i - last - 1;
    if (last >= 0 && gap >= 60) {
      longest = Math.max(gap, longest);
      total += gap;
    }
    last = i;
  });
  return {
    pauseSeconds: Math.round(longest / 5) / 10,
    fluencyCap: Math.max(
      0,
      100 -
        Math.round(
          (100 * total) /
            Math.max(
              1,
              frames.findLastIndex((v) => v >= threshold) -
                frames.findIndex((v) => v >= threshold) +
                1,
            ),
        ),
    ),
  };
}
