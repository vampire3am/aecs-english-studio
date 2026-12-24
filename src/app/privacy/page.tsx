import { Header, Footer, Title } from '@/components/Site';
export default function Privacy() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Title label="Student privacy" title="Your work and data.">
          Use fictional examples in lessons. Leave out phone numbers, passport details and other
          sensitive information.
        </Title>
        <div className="sheet max-w-3xl space-y-5">
          <h2>Account and progress</h2>
          <p>
            We keep your name, email, age, level, protected password, exercises, progress, writing
            and test results in the studio database until you delete your account. Temporary
            practice and verification records are also stored. Staff with reporting access can see
            activity summaries.
          </p>
          <h2>Practice tools</h2>
          <p>
            When enabled, Gemini processes lesson prompts, age, practice history, conversation text
            and writing to produce exercises and feedback. The browser or its speech provider may
            process audio when you enable the microphone. You can use typed practice instead. Email
            verification and password reset messages use Resend when configured.
          </p>
          <h2>Families and deletion</h2>
          <p>
            A parent or guardian should set up and supervise accounts for learners under 13. Cloud
            AI is disabled for these accounts. Open Account to edit your name, change your level or
            delete saved data. Deleting the account does not control copies retained by third-party
            services or backups.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
