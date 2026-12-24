import type { Difficulty } from './curriculum';

export interface BookChapter {
  number: number;
  title: string;
  content: string;
  vocabulary: { word: string; meaning: string }[];
}

export interface BookItem {
  slug: string;
  title: string;
  author: string;
  difficulty: Difficulty;
  minAge: number; // 6 = Youth (<13), 13 = Teen/General, 18 = Adult/Master's/IELTS
  ageTag: string;
  genre: string;
  coverAccent: string;
  summary: string;
  chapters: BookChapter[];
}

export const BOOKS_LIBRARY: BookItem[] = [
  // ================= ADULT / MASTER'S / IELTS / PTE (18+) =================
  {
    slug: 'ethics-in-age-of-ai',
    title: 'Algorithmic Governance & Epistemic Agency',
    author: 'Dr. Elena Vance',
    difficulty: 'hard',
    minAge: 18,
    ageTag: 'Master’s / IELTS 8.5+',
    genre: 'Academic Discourse',
    coverAccent: 'from-[#192b6b] to-[#2546b0]',
    summary:
      'An analytical essay examining automated decision-making, institutional accountability, and critical literacy in graduate research.',
    chapters: [
      {
        number: 1,
        title: 'Delegated Judgment & Cognitive Offloading',
        content:
          'As generative architectures permeate jurisprudence, clinical triage, and university admissions, institutions confront a subtle epistemic paradox: the more fluently an automated system simulates comprehension, the more tempting it becomes for human evaluators to conflate linguistic polish with empirical validity. When efficiency is prioritized over interpretability, subtle biases embedded within historical training corpora can harden into unexamined policy.',
        vocabulary: [
          { word: 'epistemic', meaning: 'Relating to knowledge, justification, and the degree of its validation.' },
          { word: 'conflate', meaning: 'To combine two distinct concepts into one, often mistakenly.' },
          { word: 'corpora', meaning: 'Large, structured collections of texts used for linguistic or statistical analysis.' },
        ],
      },
      {
        number: 2,
        title: 'Preserving Institutional Accountability',
        content:
          'Were universities or regulatory bodies to abdicate oversight entirely, operational speed would come at the expense of procedural fairness. Consequently, contemporary graduate literacy demands not merely technical fluency, but the disciplined skepticism required to interrogate automated syntheses, verify primary citations, and articulate defensible ethical boundaries.',
        vocabulary: [
          { word: 'abdicate', meaning: 'To renounce or fail to fulfill an essential responsibility.' },
          { word: 'procedural fairness', meaning: 'Transparency and impartiality in the processes used to reach decisions.' },
        ],
      },
    ],
  },
  {
    slug: 'rhetoric-of-modern-science',
    title: 'The Rhetoric of Peer-Reviewed Science',
    author: 'Prof. Marcus Sterling',
    difficulty: 'hard',
    minAge: 18,
    ageTag: 'PTE 80+ / TOEFL / GRE',
    genre: 'Scholarly Writing',
    coverAccent: 'from-slate-800 to-[#192b6b]',
    summary:
      'Deconstruct how researchers use calibrated hedging, nominalization, and syntactic precision to build credible arguments.',
    chapters: [
      {
        number: 1,
        title: 'The Discipline of Calibrated Hedging',
        content:
          'Novice academic writers frequently mistake categorical certainty for intellectual authority. Seasoned researchers, by contrast, employ calibrated hedging—"the longitudinal data suggests," "correlates inversely with," "under controlled boundary conditions"—precisely because scientific rigor demands acknowledging the limits of inference. Overstating a preliminary finding invites immediate scrutiny during peer review.',
        vocabulary: [
          { word: 'categorical', meaning: 'Unambiguously explicit and absolute, leaving no room for qualification.' },
          { word: 'calibrated', meaning: 'Carefully adjusted and measured to match available evidence.' },
          { word: 'longitudinal', meaning: 'Involving repeated observations of the same variables over extended periods.' },
        ],
      },
      {
        number: 2,
        title: 'Syntactic Compression & Nominalization',
        content:
          'Inverted conditionals and nominalized clauses allow scholars to compress dense causal relationships into balanced, readable prose. Rather than writing "Because cities expanded rapidly, transit systems became strained," an academic author writes, "The rapid expansion of urban corridors has strained municipal transit infrastructure," shifting focus from narrative actors to measurable phenomena.',
        vocabulary: [
          { word: 'nominalized', meaning: 'Converted from a verb or adjective into a noun phrase to create formal register.' },
          { word: 'municipal', meaning: 'Relating to a city or town and its local governing body.' },
        ],
      },
    ],
  },
  {
    slug: 'macroeconomics-global-education',
    title: 'Global Higher Education & Labor Mobility',
    author: 'AECS Research Advisory',
    difficulty: 'intermediate',
    minAge: 18,
    ageTag: 'IELTS 7.0+ / Master’s SOP',
    genre: 'Policy & Economics',
    coverAccent: 'from-[#2546b0] to-[#ea6a1b]',
    summary:
      'Explore how cross-border university enrollment, skill shortages, and immigration frameworks shape modern graduate careers.',
    chapters: [
      {
        number: 1,
        title: 'Human Capital Across Borders',
        content:
          'Over the past two decades, international higher education has evolved from an elite cultural exchange into a central pillar of global labor mobility. Host economies facing demographic aging increasingly rely on STEM and healthcare graduates to sustain innovation, while sending nations benefit from knowledge transfer and transnational professional networks.',
        vocabulary: [
          { word: 'demographic', meaning: 'Relating to the statistical structure of human populations.' },
          { word: 'transnational', meaning: 'Extending or operating across national boundaries.' },
        ],
      },
      {
        number: 2,
        title: 'Articulating Purpose in Admissions',
        content:
          'Admissions committees and visa officers evaluate applicants not on generic enthusiasm, but on coherent alignment: how a candidate’s prior academic foundation logically necessitates specialized graduate training, and how that training translates into measurable career outcomes.',
        vocabulary: [
          { word: 'coherent', meaning: 'Logically connected, consistent, and easy to follow.' },
          { word: 'necessitates', meaning: 'Makes something necessary as a logical result or condition.' },
        ],
      },
    ],
  },
  {
    slug: 'across-the-himalayan-pass',
    title: 'Decision-Making Under High-Altitude Pressure',
    author: 'AECS Editorial Press',
    difficulty: 'intermediate',
    minAge: 13,
    ageTag: 'IELTS 6.5+ / B2',
    genre: 'Case Study',
    coverAccent: 'from-amber-600 to-[#ea6a1b]',
    summary:
      'An analytical narrative on crisis communication, risk assessment, and unambiguous leadership in extreme environments.',
    chapters: [
      {
        number: 1,
        title: 'Before Dawn at Base Camp',
        content:
          'By the time the expedition team secured their harnesses at 3:00 AM, katabatic winds had driven the ambient temperature below minus fifteen degrees Celsius. Under such physiological strain, every radio instruction had to be concise and unambiguous; passive phrasing or hesitant qualifiers could cost critical minutes.',
        vocabulary: [
          { word: 'ambiguous', meaning: 'Open to more than one interpretation; lacking precision.' },
          { word: 'physiological', meaning: 'Relating to the normal physical functions of living organisms.' },
        ],
      },
      {
        number: 2,
        title: 'The Ridge of Decision',
        content:
          'Had the team ignored the sudden barometric drop, they would have been stranded on the exposed ridge before midday. Instead, the expedition leader made the disciplined call to descend—demonstrating that sound risk governance outweighs premature ambition.',
        vocabulary: [
          { word: 'barometric', meaning: 'Relating to atmospheric pressure used to forecast weather shifts.' },
          { word: 'premature', meaning: 'Occurring or done before the proper or safe time.' },
        ],
      },
    ],
  },
  {
    slug: 'art-of-persuasive-speaking',
    title: 'Structured Argumentation & Executive Speaking',
    author: 'AECS Communication Lab',
    difficulty: 'easy',
    minAge: 13,
    ageTag: 'B1–B2 / Career Prep',
    genre: 'Communication',
    coverAccent: 'from-[#2546b0] to-sky-600',
    summary:
      'Build clarity in interviews, presentations, and credibility statements using structured English transitions.',
    chapters: [
      {
        number: 1,
        title: 'Ethos, Pathos, and Logos',
        content:
          'Effective speakers rarely rely on volume; they rely on structure. When you open a presentation or an academic interview, your listener evaluates three unspoken criteria: Can I trust your evidence? Why does this matter now? Does your reasoning hold together from start to finish?',
        vocabulary: [
          { word: 'criteria', meaning: 'Principles or standards by which something is judged or decided.' },
          { word: 'reasoning', meaning: 'The process of forming conclusions in a logical, structured way.' },
        ],
      },
      {
        number: 2,
        title: 'Cohesive Signposting',
        content:
          'Transitional markers such as "consequently," "nevertheless," and "by contrast" function as signposts for your audience, transforming isolated points into a cohesive, persuasive narrative.',
        vocabulary: [
          { word: 'cohesive', meaning: 'United and working together smoothly as a logical whole.' },
          { word: 'isolated', meaning: 'Separated from other parts; lacking connection.' },
        ],
      },
    ],
  },

  // ================= YOUTH / UNDER-13 TRACK (minAge: 6) =================
  {
    slug: 'whispering-tree-mystery',
    title: 'Mystery of the Whispering Tree',
    author: 'Aarav Sharma',
    difficulty: 'easy',
    minAge: 6,
    ageTag: 'Youth Track (Ages 9–12)',
    genre: 'Mystery',
    coverAccent: 'from-sky-500 to-blue-600',
    summary:
      'Two friends follow clues hidden inside an ancient banyan tree to uncover a lost 1995 time capsule.',
    chapters: [
      {
        number: 1,
        title: 'Voices in the Wind',
        content:
          'Every afternoon after school, Leo and Tara sat beneath the old banyan tree. On Tuesday, the wind blew through the hollow trunk and made a strange whistling sound. Tara reached inside and pulled out a dusty tin box wrapped in faded ribbon.',
        vocabulary: [
          { word: 'hollow', meaning: 'Having an empty space inside.' },
          { word: 'faded', meaning: 'Having lost brightness or color over time.' },
        ],
      },
      {
        number: 2,
        title: 'The 1995 Letter',
        content:
          'Inside the tin box was a hand-drawn map of their town and a letter dated 1995. It had been written by students who planted the tree thirty years earlier. Leo and Tara wrote their own letter to preserve for future students.',
        vocabulary: [
          { word: 'capsule', meaning: 'A sealed container used to preserve items for the future.' },
          { word: 'preserve', meaning: 'To keep something safe from harm or decay.' },
        ],
      },
    ],
  },
  {
    slug: 'mayas-magic-pencil',
    title: "Maya's Magic Pencil",
    author: 'AECS Youth Studio',
    difficulty: 'beginner',
    minAge: 6,
    ageTag: 'Youth Track (Ages 6–11)',
    genre: 'Adventure',
    coverAccent: 'from-emerald-500 to-teal-600',
    summary:
      'Every descriptive word Maya writes in her notebook comes to life, teaching her the power of adjectives.',
    chapters: [
      {
        number: 1,
        title: 'The Golden Box',
        content:
          'Maya found a small golden box in her grandmother’s attic. Inside lay a bright yellow pencil. When Maya wrote the word "butterfly" on her paper, a real blue butterfly fluttered off the page in amazement.',
        vocabulary: [
          { word: 'attic', meaning: 'A room or space just below the roof of a house.' },
          { word: 'fluttered', meaning: 'Flew with quick, light wing movements.' },
        ],
      },
      {
        number: 2,
        title: 'Words Have Power',
        content:
          'Maya realized that describing words changed everything. When she wrote "a tiny, cheerful puppy," a playful puppy bounded onto her rug. She learned that clear, kind words create wonderful things.',
        vocabulary: [
          { word: 'cheerful', meaning: 'Noticeably happy and optimistic.' },
          { word: 'bounded', meaning: 'Walked or ran with leaping strides.' },
        ],
      },
    ],
  },
  {
    slug: 'clever-little-fox',
    title: 'The Clever Little Fox',
    author: 'AECS Youth Studio',
    difficulty: 'beginner',
    minAge: 6,
    ageTag: 'Youth Track (Ages 6–10)',
    genre: 'Fable',
    coverAccent: 'from-emerald-500 to-green-600',
    summary:
      'Pip the fox uses teamwork and smart thinking to help his forest friends cross a flooded stream.',
    chapters: [
      {
        number: 1,
        title: 'The Big Rain',
        content:
          'One morning, Pip the fox woke up to steady rain. Soon, the small stream near the oak tree grew wide and fast. Little Rabbit stood on the bank looking worried. "Together we can solve this," Pip said.',
        vocabulary: [
          { word: 'stream', meaning: 'A small, narrow river.' },
          { word: 'worried', meaning: 'Feeling anxious or afraid about something.' },
        ],
      },
      {
        number: 2,
        title: 'The Stepping Stones',
        content:
          'Pip found five flat stones near the hill. Together with Beaver, they placed the stones into the shallow water to form a safe bridge across the stream.',
        vocabulary: [
          { word: 'shallow', meaning: 'Not deep; easy to stand in.' },
          { word: 'bridge', meaning: 'A path built to cross over water.' },
        ],
      },
    ],
  },
];
