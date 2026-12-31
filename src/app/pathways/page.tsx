import { lessons, modules, listings } from '@/lib/catalog';
import { PublicPage, Intro, More } from '@/components/PublicStudio';
import Link from 'next/link';
export const metadata = { title: 'English courses from A1 to C2 | AECS English Studio' };
export default function Pathways() {
  return (
    <PublicPage>
      <Intro label="English courses" title="Find your starting level.">
        Explore the lessons from A1 to C2. Open a level to see its topics and choose a first
        exercise.
      </Intro>
      <section className="wrap blockAir">
        <div className="jump">
          {lessons.map((l) => (
            <a key={l.level} href={'#' + l.level}>
              {l.level}
            </a>
          ))}
        </div>
        {lessons.map((l, i) => (
          <article className="courseLine" id={l.level} key={l.level}>
            <div>
              <span className="stamp">{l.level}</span>
              <h2>
                {
                  [
                    'Beginner',
                    'Elementary',
                    'Intermediate',
                    'Upper intermediate',
                    'Advanced',
                    'Proficient',
                  ][i]
                }
              </h2>
              <p>{l.tip}</p>
            </div>
            <div>
              {[{ name: l.title, ...l }, ...modules.filter((m) => m.level === l.level)].map((m) => (
                <details key={m.prefix}>
                  <summary>
                    {m.name}
                    <span>+</span>
                  </summary>
                  <p>{m.objective}</p>
                  <div className="jump">
                    {listings
                      .filter((t) => t.id.startsWith(m.prefix))
                      .map((q) => (
                        <Link key={q.id} href={'/learn/practice?item=' + q.id}>
                          {q.skill} ↗
                        </Link>
                      ))}
                  </div>
                </details>
              ))}
              <More href={'/learn/practice?path=General%20English&level=' + l.level}>
                All {l.level} practice
              </More>
            </div>
          </article>
        ))}
        <More href="/courses">Browse by skill instead</More>
      </section>
    </PublicPage>
  );
}
