import type { Metadata } from 'next';
import { Space_Grotesk, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import './studio.css';
import './english.css';
import './learn/loader.css';
import './atlas.css';
import './student.css';
import './cabin.css';

const spaceGrotesk = Space_Grotesk({
  variable: '--font-display',
  subsets: ['latin'],
  weight: 'variable',
});

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: 'variable',
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  preload: false,
  subsets: ['latin'],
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
