import Access from '@/components/Access';
import { Header, Footer } from '@/components/Site';
export default function Page() {
  return (
    <>
      <Header />
      <main className="auth-bg">
        <Access mode="register" />
      </main>
      <Footer />
    </>
  );
}
