export interface PictureAsset {
  id: string;
  exam: 'PTE' | 'DET';
  kind: 'diagram' | 'photo';
  src: string;
  alt: string;
  level: 'A2' | 'B1' | 'B2' | 'C1';
  licence: string;
  keyPoints: string[];
}

/**
 * 20 original diagrams/charts/maps for PTE Describe Image and analytical speaking.
 * Note for B19: DET curated photographic bank requires 30 owner-supplied licensed photos;
 * local vector scenes below serve only as safe verified placeholders until licensed photos are added.
 */
export const PTE_DIAGRAMS: PictureAsset[] = [
  ['pte-01', 'Library Visitor Hours (bar chart)', 'B1', ['Monthly visits peaked in April at 41,000 before falling to 29,000 in May.', 'Visits rose steadily from January (18k) to April.']],
  ['pte-02', 'Solar Microgrid Output (line chart)', 'B2', ['Output grew from 120 kWh in March to 230 kWh in August.', 'A slight dip occurred in July at 185 kWh.']],
  ['pte-03', 'Campus Commute Modes (bar chart)', 'A2', ['Buses carry 44% of commuters, the largest share.', 'Walking and cycling combined account for 45%, while cars are only 11%.']],
  ['pte-04', 'Rainwater Harvesting Cycle (process diagram)', 'B1', ['Water flows from the roof catchment through a mesh filter into storage.', 'Stored water is directed to garden irrigation taps.']],
  ['pte-05', 'Greenway Park Layout (map)', 'B1', ['Visitors enter via the North Gate and follow the Botanical Trail.', 'A footbridge crosses the stream to reach the lakeside café.']],
  ['pte-06', 'Municipal Recycling Rates (bar chart)', 'B2', ['Quarterly recycling rose continuously from 52 tonnes in Q1 to 88 tonnes in Q4.', 'The largest single jump happened between Q3 and Q4.']],
  ['pte-07', 'River Sediment Levels (line chart)', 'C1', ['Post-monsoon turbidity dropped sharply from 85 NTU in September to 22 NTU in January.', 'Water clarity improved most rapidly during autumn.']],
  ['pte-08', 'Paper Recycling Workflow (process diagram)', 'B1', ['Used paper is sorted by fibre grade before washing and pulping.', 'Water is screened out and clean pulp is pressed into new sheets.']],
  ['pte-09', 'Weekly Reading Habits (bar chart)', 'B1', ['Learners aged 16–18 read the longest at 11 hours per week.', 'Hours rise across school cohorts and ease slightly to 9 hours for adults.']],
  ['pte-10', 'Town Transit Corridor (map)', 'B1', ['The feeder bus connects Central Rail through Market Square and the Civic Clinic.', 'Public Library sits at the eastern terminus of the corridor.']],
  ['pte-11', 'Workshop Enrolment Growth (line chart)', 'B2', ['Enrolment climbed from 1,400 in 2022 to 4,800 in 2026.', 'Growth accelerated noticeably between 2024 and 2026.']],
  ['pte-12', 'Compost Soil Production (process diagram)', 'B1', ['Organics are layered with carbon-rich leaves before aeration.', 'Finished compost is sieved into usable garden loam.']],
  ['pte-13', 'Energy Use by Building (bar chart)', 'B2', ['Laboratories consume 95 MWh annually, more than double the dormitories (38 MWh).', 'Library and Admin buildings sit in the mid-range at 68 and 54 MWh.']],
  ['pte-14', 'Museum Ground Floor Plan (map)', 'B1', ['The recommended route begins at the central Atrium.', 'Visitors walk through the Textile Hall and Fossil Wing to the Courtyard.']],
  ['pte-15', 'Night Air Cooling Trial (line chart)', 'C1', ['Street temperature drops from 33°C at 18:00 to 25°C by 02:00.', 'Cooling is steepest between 20:00 and 22:00.']],
  ['pte-16', 'Potable Water Filtration (process diagram)', 'B2', ['Reservoir intake passes coarse screening and slow sand beds.', 'UV disinfection completes treatment prior to distribution.']],
  ['pte-17', 'Exam Module Scores (bar chart)', 'B2', ['Listening recorded the highest class average at 81%, followed by Speaking at 78%.', 'Writing averaged 69%, indicating the primary area for review.']],
  ['pte-18', 'Harbour Cycle Path Map (map)', 'B1', ['The coastal bikeway links Ferry Pier, Light Tower, and Dune Lookout.', 'Cyclists terminate at Bay Park along the eastern shore.']],
  ['pte-19', 'Pollinator Species Count (line chart)', 'B2', ['Flower visits climbed from 18 in Week 1 to a peak of 52 in Week 4.', 'Activity eased to 39 visits in Week 5.']],
  ['pte-20', 'Academic Peer Review (process diagram)', 'C1', ['A draft manuscript undergoes independent peer critique before data revision.', 'Approved revisions proceed to journal issue publication.']],
].map(([id, alt, level, keyPoints]) => ({
  id: String(id),
  exam: 'PTE' as const,
  kind: 'diagram' as const,
  src: `/diagrams/${id}.svg`,
  alt: String(alt),
  level: level as PictureAsset['level'],
  licence: 'Original AECS SVG diagram (no external attribution required)',
  keyPoints: keyPoints as string[],
}));

export const DET_SCENE_FALLBACKS: PictureAsset[] = [
  {
    id: 'scene-mountain-sunrise',
    exam: 'DET',
    kind: 'photo',
    src: '/range.svg',
    alt: 'Warm sunlight rising above layered mountain ridges.',
    level: 'B1',
    licence: 'Original AECS vector scene (awaiting 30 licensed real-world DET photos from owner)',
    keyPoints: ['Layered blue mountain silhouettes against a soft sunrise sky.', 'Describe colour contrast, light direction, and calm atmosphere.'],
  },
  {
    id: 'scene-study-horizon',
    exam: 'DET',
    kind: 'photo',
    src: '/student-horizon.svg',
    alt: 'Open horizon landscape symbolizing study pathways and distant peaks.',
    level: 'B1',
    licence: 'Original AECS vector scene (awaiting 30 licensed real-world DET photos from owner)',
    keyPoints: ['Wide horizon view overlooking foothills.', 'Describe distance, foreground texture, and travel possibilities.'],
  },
  {
    id: 'scene-summit-ridge',
    exam: 'DET',
    kind: 'photo',
    src: '/summit.svg',
    alt: 'High mountain ridge overlooking a bright sunlit valley.',
    level: 'B2',
    licence: 'Original AECS vector scene (awaiting 30 licensed real-world DET photos from owner)',
    keyPoints: ['Steep ridge contrasting shadow and light across the valley.', 'Discuss terrain elevation, clarity, and preparation.'],
  },
];

export const DET_PHOTO_BANK_REQUIRED = 30;
export const DET_VERIFIED_PHOTO_COUNT = 0;

export function selectPictureAsset(
  trackOrPath: string,
  recentIds: string[] = [],
  variant = 0,
): PictureAsset {
  const useDiagrams = trackOrPath.includes('PTE');
  const pool = useDiagrams ? PTE_DIAGRAMS : DET_SCENE_FALLBACKS;
  const blocked = new Set(recentIds.slice(-10));
  const unseen = pool.filter((item) => !blocked.has(item.id));
  const candidates = unseen.length ? unseen : pool;
  return candidates[Math.abs(variant) % candidates.length];
}
