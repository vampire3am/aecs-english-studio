import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './tokens.css';
import './globals.css';
import './studio.css';
import './english.css';
import './learn/loader.css';
import './atlas.css';
import './student.css';
import './cabin.css';

const spaceGrotesk = localFont({
  src: './fonts/space-grotesk.woff2',
  variable: '--font-display',
  weight: '300 700',
  display: 'swap',
});

const jakarta = localFont({
  src: './fonts/plus-jakarta-sans.woff2',
  variable: '--font-jakarta',
  weight: '200 800',
  display: 'swap',
});

const jetbrainsMono = localFont({
  src: './fonts/jetbrains-mono.woff2',
  variable: '--font-mono',
  weight: '100 800',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AECS English Studio | Abroad Education Consultancy Services',
  description:
    'Guiding Your Career — Global English practice and assessment platform by AECS (Abroad Education Consultancy Services). Train across Reading, Writing, Speaking, Listening, and Grammar for IELTS, PTE, Duolingo, and Master’s admissions.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-[family-name:var(--font-jakarta)]">
        {children}
      </body>
    </html>
  );
}
