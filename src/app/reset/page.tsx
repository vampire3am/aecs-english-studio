import Access from '@/components/Access';
import { Header, Footer } from '@/components/Site';

export const metadata = {
  title: 'Reset Password | AECS English Studio',
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <>
      <Header />
      <main className="auth-bg">
        <Access mode="reset" />
      </main>
      <Footer />
    </>
  );
}
