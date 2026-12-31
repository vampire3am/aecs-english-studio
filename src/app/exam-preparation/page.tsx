import { PublicPage, Intro, More } from '@/components/PublicStudio';
import { listings } from '@/lib/catalog';
import { exams } from '@/data/journey';
export const metadata = { title: 'Exam preparation | AECS English Studio' };
const info = [
  ['det', 'Decide whether a word is real, type what you hear and describe a picture.'],
  ['pte', 'Practise sentence order, dictation and accurate reading under time pressure.'],
  ['ielts', 'Compare figures, describe a trend and develop an argument for an academic reader.'],
  [
    'general',
    'Write a letter for a particular reader, choose the right tone and practise an essay.',
  ],
  ['toefl', 'Build sentences and write clear emails with a purpose and an appropriate closing.'],
  [
    'cefr',
    'Check your skills across reading, listening, speaking and writing at your chosen level.',
  ],
];
export default function Exams() {
  return (
    <PublicPage>
      <Intro label="Exam preparation" title="Practise for your exam.">
        Explore the task types, then try a single question or a timed rehearsal. These are original
        practice exercises. Scores are unofficial estimates.
      </Intro>
      <section className="wrap blockAir">
        <div className="jump">
          {exams.slice(1).map((e, i) => (
            <a key={e} href={'#' + info[i][0]}>
              {e}
            </a>
          ))}
        </div>
        {exams.slice(1).map((e, i) => {
          const bank = listings.filter((t) => t.path === e);
          return (
            <article className="courseLine" id={info[i][0]} key={e}>
              <div>
                <span className="stamp">{bank.length} practice tasks</span>
                <h2>{e}</h2>
                <p>{info[i][1]}</p>
                <More href={'/learn/practice?path=' + encodeURIComponent(e)}>
                  Open question bank
                </More>
              </div>
              <div>
                <h3>Try a task</h3>
                <div className="jump">
                  {Array.from(new Set(bank.map((q) => q.type))).map((type) => (
                    <More
                      key={type}
                      href={'/learn/practice?item=' + bank.find((q) => q.type === type)!.id}
                    >
                      {type}
                    </More>
                  ))}
                </div>
                <More href={'/learn/rehearsal?path=' + encodeURIComponent(e)}>
                  Start timed rehearsal
                </More>
              </div>
            </article>
          );
        })}
      </section>
    </PublicPage>
  );
}
