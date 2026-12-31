import { Header, Footer, Title } from '@/components/Site';

export const metadata = { title: 'Privacy & Data Protection | AECS English Studio' };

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
            test results, plans, saved words, mistakes, tutor conversations and submitted
            transcripts in the studio database until you delete your account. Temporary practice and
            verification records are also stored. Staff with reporting access can see activity
            summaries.
          </p>
          <h2>Practice tools</h2>
          <p>
            When enabled, Gemini processes lesson prompts, age, practice history, conversation text
            and writing to produce exercises and feedback. Recordings stay local unless an adult
            confirms submission to Google Gemini for read-aloud feedback. The studio saves returned
            scores and short word-level sound estimates without retaining raw audio. During
            dictation the browser or its speech provider may process audio when you enable the
            microphone. You can use typed practice instead. Email verification and password reset
            messages use Resend when configured.
          </p>
          <h2>Families and deletion</h2>
          <p>
            Guardian enrolment requires a separate email and an approved regional policy. Following
            a link verifies control of that mailbox only. It cannot establish legal guardianship. A
            guardian may request a withdrawal link from /guardian to suspend access. Cloud AI and
            microphone-based coaching are disabled for children under 13. A student can share work
            with a class by explicitly submitting it. Staff can see submitted classwork. Graded
            responses and revision history remain until account deletion. Temporary login and
            generation events expire separately. Contact the school for deletion of suspended
            accounts. Open Account to edit your name, change your level or delete saved data.
            Deleting the account does not control copies retained by third-party services or
            backups.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
