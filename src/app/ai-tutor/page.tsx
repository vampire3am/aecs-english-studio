import { PublicPage, Intro, More } from '@/components/PublicStudio';
import Trial from '@/components/Trial';
import { getStudentSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
async function DirectTutor() {
  if (await getStudentSession()) redirect('/learn/tutor');
  return null;
}
export const metadata = { title: 'AI English tutor | AECS English Studio' };
export default function TutorGuide() {
  return (
    <PublicPage>
      <Suspense fallback={null}>
        <DirectTutor />
      </Suspense>
      <Intro label="AI English tutor" title="What would you like to practise?">
        Bring a sentence, a tricky word or a recent mistake. Your Gemini tutor can use your goals
        and recent practice to tailor its explanation.
      </Intro>
      <div className="wrap">
        <More href="/learn/tutor">Sign in to chat with Gemini</More>
      </div>
      <section className="wrap blockAir flow">
        <div>
          <span className="stamp">Example exchange</span>
          <h2>From “why?” to “got it.”</h2>
          <More href="/learn/tutor">Ask your tutor</More>
        </div>
        <div className="exchange">
          <b>Student</b>
          <p>Why is “She go to class every day” incorrect?</p>
          <b>Tutor</b>
          <p>For a routine, use the simple present. With “she”, the verb “go” becomes “goes”.</p>
          <h3>She goes to class every day.</h3>
          <p>
            Now try this one. How would you change “They watch a film” if the subject became “he”?
          </p>
          <details>
            <summary>
              Check your answer <span>+</span>
            </summary>
            <p>He watches a film. Add -es to verbs ending in -ch.</p>
          </details>
        </div>
      </section>
      <Trial start={1} />
      <section className="wrap blockAir">
        <h2>Practise with your own results.</h2>
        <p>
          Sign in to ask about recent mistakes. Tutor conversations are kept separately from
          assessment scores. Avoid sharing personal details and check important answers with a
          teacher.
        </p>
        <More href="/learn/tutor?next=1">Ask what to practise next</More>
      </section>
    </PublicPage>
  );
}
