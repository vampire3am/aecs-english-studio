export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

/**
 * Reviewed CEFR-tagged real English word list for Read and Select and vocabulary grading.
 */
export const REVIEWED_WORDS: Record<CefrLevel, string[]> = {
  A1: [
    'apple', 'bread', 'chair', 'clock', 'cloud', 'family', 'friend', 'garden', 'green', 'happy',
    'house', 'kitchen', 'letter', 'market', 'morning', 'music', 'paper', 'river', 'school', 'shoes',
    'station', 'student', 'summer', 'table', 'teacher', 'ticket', 'train', 'water', 'window', 'winter',
  ],
  A2: [
    'airport', 'bicycle', 'bridge', 'camera', 'cinema', 'collect', 'college', 'customer', 'decide', 'desert',
    'dinner', 'driver', 'envelope', 'evening', 'festival', 'flight', 'forest', 'guest', 'hobby', 'hotel',
    'island', 'journey', 'library', 'luggage', 'museum', 'neighbour', 'package', 'passenger', 'platform', 'weather',
  ],
  B1: [
    'achieve', 'advice', 'arrange', 'article', 'audience', 'budget', 'career', 'challenge', 'climate', 'compare',
    'complain', 'confirm', 'context', 'culture', 'debate', 'deliver', 'describe', 'design', 'develop', 'device',
    'economy', 'energy', 'episode', 'evidence', 'example', 'explain', 'explore', 'feature', 'habitat', 'schedule',
  ],
  B2: [
    'accurate', 'adequate', 'allocate', 'alter', 'ambitious', 'analyse', 'apparent', 'approach', 'assemble', 'assess',
    'assume', 'benefit', 'capable', 'cohesion', 'colleague', 'combine', 'complex', 'compromise', 'conclude', 'criteria',
    'decade', 'decline', 'derived', 'distinct', 'diverse', 'domestic', 'emerge', 'enhance', 'factor', 'mitigate',
  ],
  C1: [
    'abstract', 'advocate', 'allocate', 'ambiguous', 'analogy', 'arbitrary', 'assert', 'attain', 'coherent', 'coincide',
    'compel', 'concede', 'confound', 'consensus', 'constrain', 'converse', 'corroborate', 'criterion', 'curtail', 'deduce',
    'empirical', 'endorse', 'equitable', 'explicit', 'implicit', 'inhibit', 'integrity', 'minimal', 'plausible', 'precede',
  ],
  C2: [
    'acumen', 'alleviate', 'anomaly', 'auspicious', 'candour', 'circumvent', 'cogent', 'complacent', 'conciliatory', 'conspicuous',
    'contentious', 'corollary', 'deference', 'discrepancy', 'disparate', 'dubious', 'ephemeral', 'equivocal', 'exacerbate', 'fastidious',
    'hedged', 'impartial', 'inadvertent', 'inconclusive', 'intrinsic', 'ostensibly', 'pragmatic', 'reticent', 'scrutiny', 'vellicate',
  ],
};

// Broad open-licence base root dictionary + regular English inflection expansion for B18 checks.
const EXTRA_BASE_WORDS = [
  'about', 'above', 'accept', 'access', 'accord', 'account', 'across', 'action', 'active', 'actual',
  'adapt', 'adjust', 'admit', 'adopt', 'adult', 'advance', 'affect', 'afford', 'after', 'again',
  'against', 'agency', 'agent', 'agree', 'ahead', 'allow', 'almost', 'alone', 'along', 'already',
  'always', 'among', 'amount', 'ancient', 'animal', 'annual', 'answer', 'appear', 'apply', 'argue',
  'around', 'arrive', 'aspect', 'assist', 'attend', 'author', 'avenue', 'avoid', 'award', 'aware',
  'balance', 'barrier', 'basic', 'become', 'before', 'begin', 'behind', 'belief', 'believe', 'belong',
  'below', 'better', 'beyond', 'board', 'border', 'bottle', 'bottom', 'branch', 'bright', 'bring',
  'broad', 'budget', 'build', 'burden', 'campus', 'cancel', 'candid', 'canvas', 'careful', 'carry',
  'cause', 'centre', 'certain', 'chance', 'change', 'chapter', 'charge', 'chart', 'check', 'choice',
  'choose', 'circle', 'citizen', 'claim', 'clarify', 'class', 'clean', 'clear', 'client', 'close',
  'coach', 'coast', 'column', 'comfort', 'commit', 'common', 'community', 'compact', 'company', 'complete',
  'concept', 'concern', 'conduct', 'connect', 'consent', 'consider', 'consist', 'consult', 'contact', 'contain',
  'content', 'contest', 'continue', 'contract', 'contrast', 'control', 'convert', 'convey', 'copper', 'corner',
  'correct', 'council', 'count', 'country', 'course', 'cover', 'create', 'credit', 'crisis', 'critic',
  'crowd', 'crucial', 'culture', 'current', 'custom', 'cycle', 'daily', 'damage', 'danger', 'debate',
  'decade', 'decide', 'declare', 'decline', 'defend', 'define', 'degree', 'delay', 'demand', 'depend',
  'deposit', 'derive', 'detail', 'detect', 'direct', 'discuss', 'display', 'dispute', 'distant', 'divide',
  'doctor', 'domain', 'double', 'doubt', 'draft', 'drama', 'dream', 'during', 'early', 'earth',
  'easily', 'edit', 'effect', 'effort', 'either', 'elder', 'elect', 'element', 'embrace', 'employ',
  'enable', 'encode', 'encourage', 'ending', 'energy', 'engage', 'engine', 'enough', 'ensure', 'enter',
  'entire', 'equal', 'equip', 'error', 'escape', 'essay', 'estate', 'ethic', 'event', 'every',
  'exact', 'exam', 'exceed', 'except', 'exchange', 'excite', 'exclude', 'excuse', 'exempt', 'exist',
  'expand', 'expect', 'expert', 'export', 'expose', 'extend', 'extra', 'fabric', 'factor', 'fail',
  'fairly', 'faith', 'false', 'famous', 'father', 'fault', 'favour', 'feasible', 'feature', 'federal',
  'feedback', 'fellow', 'female', 'fewer', 'field', 'figure', 'filter', 'final', 'finance', 'finish',
  'first', 'fiscal', 'fixed', 'flight', 'floor', 'focus', 'follow', 'force', 'foreign', 'forest',
  'formal', 'format', 'former', 'forum', 'found', 'frame', 'frank', 'fresh', 'front', 'fruit',
  'fully', 'function', 'future', 'gallery', 'gather', 'general', 'gentle', 'global', 'govern', 'grade',
  'grain', 'grant', 'graph', 'great', 'ground', 'group', 'growth', 'guard', 'guide', 'habit',
  'handle', 'happen', 'harbour', 'hardly', 'health', 'heavy', 'height', 'helpful', 'hence', 'hidden',
  'highly', 'history', 'holder', 'honest', 'honour', 'horizon', 'human', 'humble', 'ideal', 'identify',
  'ignore', 'image', 'impact', 'imply', 'import', 'impose', 'improve', 'include', 'income', 'increase',
  'index', 'indicate', 'indoor', 'induce', 'infant', 'inform', 'initial', 'injury', 'inner', 'input',
  'insert', 'inside', 'insight', 'insist', 'inspect', 'install', 'instead', 'insure', 'intact', 'intake',
  'intend', 'intent', 'invest', 'invite', 'involve', 'issue', 'itself', 'joint', 'journal', 'judge',
  'junior', 'justice', 'justify', 'keeper', 'kernel', 'labour', 'ladder', 'large', 'later', 'latest',
  'latter', 'launch', 'lawyer', 'layer', 'leader', 'league', 'learn', 'lease', 'least', 'leave',
  'lecture', 'legal', 'length', 'lesson', 'level', 'liable', 'likely', 'limit', 'linear', 'liquid',
  'listen', 'little', 'local', 'locate', 'logic', 'loose', 'loyal', 'luxury', 'machine', 'mainly',
  'maintain', 'major', 'maker', 'manage', 'manner', 'manual', 'margin', 'marine', 'marker', 'master',
  'match', 'matter', 'mature', 'maybe', 'meaning', 'measure', 'medium', 'member', 'memory', 'mental',
  'mentor', 'merely', 'merge', 'method', 'middle', 'mighty', 'minor', 'minute', 'mirror', 'mobile',
  'model', 'modern', 'modest', 'modify', 'module', 'moment', 'monitor', 'month', 'moral', 'mostly',
  'mother', 'motion', 'motive', 'mountain', 'mouth', 'moving', 'mutual', 'narrow', 'nation', 'native',
  'nature', 'nearby', 'nearly', 'neither', 'neutral', 'newly', 'night', 'noise', 'normal', 'north',
  'notice', 'notion', 'novel', 'number', 'object', 'observe', 'obtain', 'occupy', 'occur', 'ocean',
  'offer', 'office', 'offset', 'often', 'online', 'option', 'orange', 'order', 'organ', 'origin',
  'other', 'ought', 'output', 'outside', 'overall', 'overcome', 'owner', 'packet', 'panel', 'parent',
  'partly', 'partner', 'party', 'passage', 'passive', 'patent', 'patient', 'pattern', 'pause', 'payment',
  'peace', 'people', 'pepper', 'percent', 'perfect', 'perform', 'perhaps', 'period', 'permit', 'person',
  'phrase', 'place', 'plain', 'planet', 'plant', 'plate', 'player', 'please', 'plenty', 'pocket',
  'point', 'policy', 'polish', 'polite', 'poorly', 'portal', 'portion', 'portrait', 'possess', 'possible',
  'postpone', 'potter', 'power', 'practice', 'praise', 'predict', 'prefer', 'prepare', 'present', 'preserve',
  'press', 'pretty', 'prevent', 'previous', 'price', 'pride', 'primary', 'prime', 'print', 'prior',
  'private', 'prize', 'problem', 'proceed', 'process', 'produce', 'product', 'profile', 'profit', 'program',
  'project', 'promise', 'promote', 'prompt', 'proper', 'propose', 'protect', 'protein', 'protest', 'provide',
  'public', 'publish', 'purpose', 'pursue', 'puzzle', 'quality', 'quarter', 'queen', 'query', 'quick',
  'quiet', 'quite', 'quote', 'radio', 'raise', 'random', 'range', 'rapid', 'rarely', 'rather',
  'ratio', 'reach', 'react', 'reader', 'ready', 'really', 'reason', 'recall', 'receive', 'recent',
  'reckon', 'record', 'recover', 'reduce', 'refer', 'reflect', 'reform', 'refuse', 'regard', 'regime',
  'region', 'regret', 'regular', 'relate', 'release', 'relief', 'rely', 'remain', 'remark', 'remedy',
  'remind', 'remote', 'remove', 'render', 'renew', 'repair', 'repeat', 'replace', 'reply', 'report',
  'request', 'require', 'rescue', 'research', 'reserve', 'reside', 'resign', 'resist', 'resolve', 'resort',
  'resource', 'respect', 'respond', 'restore', 'result', 'retail', 'retain', 'retire', 'return', 'reveal',
  'review', 'revise', 'reward', 'rhythm', 'ribbon', 'right', 'rigid', 'river', 'robust', 'routine',
  'royal', 'rural', 'safety', 'salary', 'sample', 'saving', 'scale', 'scarcely', 'scene', 'scheme',
  'school', 'science', 'scope', 'score', 'screen', 'script', 'search', 'season', 'second', 'secret',
  'sector', 'secure', 'select', 'seller', 'senior', 'sense', 'sentence', 'series', 'serious', 'serve',
  'session', 'settle', 'several', 'severe', 'shadow', 'shake', 'shape', 'share', 'sharp', 'sheet',
  'shelf', 'shelter', 'shift', 'shine', 'shirt', 'shock', 'shoot', 'short', 'should', 'shout',
  'sight', 'signal', 'silent', 'silver', 'simple', 'simply', 'since', 'single', 'sister', 'situate',
  'skill', 'sleep', 'slice', 'slight', 'slowly', 'small', 'smart', 'smile', 'smoke', 'smooth',
  'social', 'socket', 'softly', 'solar', 'solely', 'solid', 'solve', 'someone', 'somewhat', 'soon',
  'sorry', 'sound', 'source', 'south', 'space', 'spare', 'speak', 'special', 'species', 'speech',
  'speed', 'spend', 'sphere', 'spirit', 'split', 'spoken', 'sport', 'spread', 'spring', 'square',
  'stable', 'staff', 'stage', 'stand', 'standard', 'start', 'state', 'station', 'status', 'stay',
  'steady', 'steel', 'steep', 'stick', 'still', 'stock', 'stone', 'store', 'storm', 'story',
  'strain', 'strand', 'strange', 'street', 'stress', 'strict', 'strike', 'string', 'strong', 'struck',
  'studio', 'study', 'stuff', 'style', 'subject', 'submit', 'subtle', 'succeed', 'success', 'sudden',
  'suffer', 'sugar', 'suggest', 'suit', 'summer', 'summit', 'supply', 'support', 'suppose', 'surely',
  'surface', 'survey', 'survive', 'suspect', 'sustain', 'sweet', 'switch', 'symbol', 'system', 'table',
  'tackle', 'talent', 'target', 'taught', 'teach', 'temple', 'tenant', 'tender', 'tennis', 'tenure',
  'terrible', 'thank', 'their', 'theme', 'theory', 'there', 'these', 'thick', 'thing', 'think',
  'third', 'thirst', 'those', 'though', 'thought', 'thread', 'threat', 'three', 'thrive', 'through',
  'throw', 'thrust', 'ticket', 'tight', 'timber', 'timing', 'tissue', 'title', 'today', 'together',
  'tomorrow', 'tongue', 'tonight', 'topic', 'total', 'touch', 'tough', 'tower', 'track', 'trade',
  'train', 'trait', 'transfer', 'transit', 'travel', 'treat', 'trend', 'trial', 'tribe', 'trick',
  'trigger', 'triple', 'trophy', 'trouble', 'truck', 'truly', 'trust', 'truth', 'tutor', 'twice',
  'under', 'unfair', 'unify', 'union', 'unique', 'unit', 'united', 'unless', 'unlike', 'until',
  'update', 'uphold', 'upper', 'upset', 'urban', 'urgent', 'usage', 'useful', 'usual', 'vacant',
  'valid', 'valley', 'value', 'various', 'vector', 'vendor', 'venue', 'verbal', 'verify', 'version',
  'versus', 'vessel', 'veteran', 'viable', 'victim', 'video', 'view', 'village', 'virtue', 'vision',
  'visit', 'visual', 'vital', 'vivid', 'vocal', 'voice', 'volume', 'voter', 'wages', 'waste',
  'watch', 'water', 'wealth', 'weapon', 'weather', 'weigh', 'welcome', 'welfare', 'western', 'whereas',
  'whereby', 'whether', 'which', 'while', 'white', 'whole', 'whose', 'wider', 'widely', 'widget',
  'wildly', 'window', 'winner', 'winter', 'within', 'without', 'witness', 'woman', 'wonder', 'wooden',
  'worker', 'world', 'worry', 'worse', 'worth', 'would', 'wound', 'write', 'writer', 'wrong',
  'yield', 'young', 'youth',
];

const DICT = new Set<string>();
function addWordForms(w: string) {
  const lower = w.toLowerCase();
  DICT.add(lower);
  DICT.add(lower + 's');
  if (lower.endsWith('e')) {
    DICT.add(lower + 'd');
    DICT.add(lower + 'r');
    DICT.add(lower.slice(0, -1) + 'ing');
  } else {
    DICT.add(lower + 'ed');
    DICT.add(lower + 'ing');
    DICT.add(lower + 'er');
  }
  DICT.add(lower + 'ly');
}

for (const list of Object.values(REVIEWED_WORDS)) list.forEach(addWordForms);
EXTRA_BASE_WORDS.forEach(addWordForms);

const REAL_CURATED_SET = new Set(Object.values(REVIEWED_WORDS).flat().map((w) => w.toLowerCase()));

export function isReviewedRealWord(word: string): boolean {
  return REAL_CURATED_SET.has(word.trim().toLowerCase());
}

export function isKnownDictionaryWord(word: string): boolean {
  return DICT.has(word.trim().toLowerCase());
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function withinEditOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 2) return false;
  if (a === b) return true;
  if (a.length >= 7 && b.length >= 7 && a.slice(0, 6) === b.slice(0, 6) && editDistance(a, b) <= 2) {
    return true;
  }
  if (Math.abs(a.length - b.length) > 1) return false;
  return editDistance(a, b) <= 1;
}

/**
 * Checks whether an invented candidate word for Read and Select is safe to use
 * (alphabetic, >= 4 chars, not in the English dictionary, and not edit-distance 1 from any known word).
 */
export function isValidInventedWord(word: string): boolean {
  const clean = word.trim().toLowerCase();
  if (!/^[a-z]{4,20}$/.test(clean)) return false;
  if (DICT.has(clean)) return false;
  for (const known of DICT) {
    if (withinEditOne(clean, known)) return false;
  }
  return true;
}

export function pickReviewedWord(level: string, exclude: Set<string> = new Set()): string {
  const key = (level in REVIEWED_WORDS ? level : 'B2') as CefrLevel;
  const pool = REVIEWED_WORDS[key].filter((w) => !exclude.has(w.toLowerCase()));
  const source = pool.length ? pool : REVIEWED_WORDS[key];
  return source[Math.floor(Math.random() * source.length)];
}
