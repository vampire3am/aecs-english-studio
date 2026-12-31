import Access from '@/components/Access';
import { Header, Footer } from '@/components/Site';

export const metadata = {
  title: 'Recover Account | AECS English Studio',
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <>
      <Header />
      <main className="auth-bg">
        <Access mode="recover" />
      </main>
      <Footer />
    </>
  );
}
