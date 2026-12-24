import { Header, Footer, Title } from '@/components/Site';
import { GrammarExplorer } from '@/components/GrammarExplorer';
export default function Grammar() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Title label="Reference" title="Grammar in practice.">
          Explore sentence structures, examples and common patterns, then practise in your studio.
        </Title>
        <GrammarExplorer />
      </main>
      <Footer />
    </>
  );
}
