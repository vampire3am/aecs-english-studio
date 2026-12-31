import Access from '@/components/Access';
import { Header, Footer } from '@/components/Site';

export const metadata = {
  title: 'Verify Email | AECS English Studio',
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <>
      <Header />
      <main className="auth-bg">
        <Access mode="verify" />
      </main>
      <Footer />
    </>
  );
}
