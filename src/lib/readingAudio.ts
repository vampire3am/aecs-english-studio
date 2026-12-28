export const tokens = (s: string) => s.toLowerCase().match(/[a-z']+/g) || [];

// Global alignment keeps missing words separate from substitutions and extra sounds.
export function compareReading(reference: string, heard: string, unclear: string[]) {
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
        cost[i - 1][j - 1] + Number(words[i - 1] !== spoken[j - 1]),
      );
  const missing: string[] = [],
    review: string[] = [];
  const uncertain = new Set(unclear.flatMap(tokens));
  let matches = 0,
    extras = 0;
  for (let i = m, j = n; i || j;) {
    const same = i && j && words[i - 1] === spoken[j - 1];
    if (same) {
      i--;
      j--;
      matches++;
      if (uncertain.has(words[i])) review.unshift(words[i]);
    } else if (j && cost[i][j] === cost[i][j - 1] + 1) {
      j--;
      extras++;
    } else if (i && cost[i][j] === cost[i - 1][j] + 1) missing.unshift(words[--i]);
    else {
      review.unshift(words[--i]);
      j--;
    }
  }
  if (!m || matches / m < 0.3) return null;
  const attempted = m - missing.length;
  return {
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
