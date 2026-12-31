import type { Metadata } from 'next';
import { LearningSession } from '@/components/LearningSession';

export const metadata: Metadata = {
  title: 'Student Studio | AECS English Studio',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LearningSession>{children}</LearningSession>;
}
