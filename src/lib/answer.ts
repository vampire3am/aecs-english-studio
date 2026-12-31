const UK_US_PAIRS: [string, string][] = [
  ['colour', 'color'],
  ['colours', 'colors'],
  ['favourite', 'favorite'],
  ['favour', 'favor'],
  ['honour', 'honor'],
  ['neighbour', 'neighbor'],
  ['neighbours', 'neighbors'],
  ['centre', 'center'],
  ['centres', 'centers'],
  ['theatre', 'theater'],
  ['theatres', 'theaters'],
  ['metre', 'meter'],
  ['metres', 'meters'],
  ['kilometre', 'kilometer'],
  ['kilometres', 'kilometers'],
  ['litre', 'liter'],
  ['litres', 'liters'],
  ['organise', 'organize'],
  ['organised', 'organized'],
  ['organisation', 'organization'],
  ['realise', 'realize'],
  ['realised', 'realized'],
  ['recognise', 'recognize'],
  ['recognised', 'recognized'],
  ['analyse', 'analyze'],
  ['analysed', 'analyzed'],
  ['catalogue', 'catalog'],
  ['dialogue', 'dialog'],
  ['programme', 'program'],
  ['programmes', 'programs'],
  ['travelling', 'traveling'],
  ['travelled', 'traveled'],
  ['cancelled', 'canceled'],
  ['cancelling', 'canceling'],
  ['labelled', 'labeled'],
  ['practise', 'practice'],
  ['defence', 'defense'],
  ['offence', 'offense'],
  ['licence', 'license'],
  ['cheque', 'check'],
  ['grey', 'gray'],
  ['enquire', 'inquire'],
  ['enquiry', 'inquiry'],
  ['aeroplane', 'airplane'],
  ['pyjamas', 'pajamas'],
  ['jewellery', 'jewelry'],
  ['aluminium', 'aluminum'],
];

const VARIANT_MAP = new Map<string, string>();
for (const [uk, us] of UK_US_PAIRS) {
  VARIANT_MAP.set(uk, uk);
  VARIANT_MAP.set(us, uk);
}

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const TENS: Record<number, string> = {
  20: 'twenty',
  30: 'thirty',
  40: 'forty',
  50: 'fifty',
  60: 'sixty',
  70: 'seventy',
  80: 'eighty',
  90: 'ninety',
};

const NUMBER_WORDS = new Map<string, string>();
ONES.forEach((word, n) => NUMBER_WORDS.set(word, String(n)));
for (const [tVal, tWord] of Object.entries(TENS)) {
  const tensNum = Number(tVal);
  NUMBER_WORDS.set(tWord, String(tensNum));
  for (let u = 1; u <= 9; u++) {
    NUMBER_WORDS.set(`${tWord} ${ONES[u]}`, String(tensNum + u));
    NUMBER_WORDS.set(`${tWord}${ONES[u]}`, String(tensNum + u));
  }
}
NUMBER_WORDS.set('hundred', '100');
NUMBER_WORDS.set('one hundred', '100');
NUMBER_WORDS.set('a hundred', '100');

export function tokenizeWords(input: string): string[] {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[-–—]/g, ' ')
    .replace(/[^a-z0-9'\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const stripped = w.replace(/^'+|'+$/g, '');
      const num = NUMBER_WORDS.get(stripped) ?? stripped;
      return VARIANT_MAP.get(num) ?? num;
    })
    .filter(Boolean);
}

export interface WordAlignment {
  matched: number;
  total: number;
  missed: string[];
  changed: string[];
  exact: boolean;
}

export function alignWords(expectedText: string, actualText: string): WordAlignment {
  const expected = tokenizeWords(expectedText);
  const actual = tokenizeWords(actualText);
  const m = expected.length;
  const n = actual.length;
  if (m === 0) {
    return { matched: 0, total: 0, missed: [], changed: actual, exact: n === 0 };
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        expected[i - 1] === actual[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  const matchedExp = new Set<number>();
  const matchedAct = new Set<number>();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (expected[i - 1] === actual[j - 1]) {
      matchedExp.add(i - 1);
      matchedAct.add(j - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  const missed = expected.filter((_, idx) => !matchedExp.has(idx));
  const changed = actual.filter((_, idx) => !matchedAct.has(idx));
  const matched = dp[m][n];
  return {
    matched,
    total: m,
    missed,
    changed,
    exact: matched === m && missed.length === 0 && changed.length === 0,
  };
}

export function normalizeShortForm(input: string): string {
  const cleaned = input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[-–—]/g, ' ')
    .replace(/^[.,!?;:'"()[\]]+|[.,!?;:'"()[\]]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';
  if (NUMBER_WORDS.has(cleaned)) return NUMBER_WORDS.get(cleaned)!;

  return cleaned
    .split(' ')
    .map((tok) => {
      const bare = tok.replace(/^[.,!?;:()[\]]+|[.,!?;:()[\]]+$/g, '');
      return NUMBER_WORDS.get(bare) ?? VARIANT_MAP.get(bare) ?? bare;
    })
    .filter(Boolean)
    .join(' ');
}

export function matchShortAnswer(response: string, accepted: string | string[]): boolean {
  const normResponse = normalizeShortForm(response);
  if (!normResponse) return false;
  const list = Array.isArray(accepted) ? accepted : [accepted];
  return list.some((candidate) => {
    const normCandidate = normalizeShortForm(candidate);
    return normCandidate !== '' && normCandidate === normResponse;
  });
}
