import Access from './Access';
import { Header, Footer } from './Site';

export default function StudentAccess({
  mode,
  googlePending,
}: {
  mode: 'login' | 'register';
  googlePending?: { email: string; fullName: string };
}) {
  return (
    <>
      <Header />
      <main className={'entry ' + mode}>
        <div className="wrap">
          <div className="entryArt">
            <span className="stamp">AECS English Studio</span>
            <h2>
              {mode === 'login' ? 'Pick up where' : 'Your journey'}
              <br />
              <em>{mode === 'login' ? 'you left off.' : 'starts here.'}</em>
            </h2>
            <p>
              {mode === 'login'
                ? 'Return to your study plan, saved words and recent feedback.'
                : 'Choose a goal, practise all four skills and track your progress as you go.'}
            </p>
          </div>
          <Access mode={mode} googlePending={googlePending} />
        </div>
      </main>
      <Footer />
    </>
  );
}
