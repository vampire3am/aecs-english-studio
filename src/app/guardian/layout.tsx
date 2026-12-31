import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Guardian Consent | AECS English Studio',
  robots: { index: false, follow: false },
};

export default function GuardianLayout({ children }: { children: React.ReactNode }) {
  return children;
}
