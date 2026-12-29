import {
  BookOpen,
  PenLine,
  Mic,
  Headphones,
  SpellCheck,
  Languages,
  ClipboardCheck,
  Award,
  Library,
  BookMarked,
  GraduationCap,
  Telescope,
  CalendarClock,
  History,
  MessageCircle,
  Compass,
} from 'lucide-react';
const icons: Record<string, typeof BookOpen> = {
  Reading: BookOpen,
  Writing: PenLine,
  Speaking: Mic,
  Listening: Headphones,
  Grammar: SpellCheck,
  Vocabulary: Languages,
  Conversation: MessageCircle,
  'Study advice': Compass,
};
export function SkillIcon({ name }: { name: string }) {
  const Icon = icons[name] || BookOpen;
  return <Icon aria-hidden />;
}
export function ResourceIcon({ index }: { index: number }) {
  const Icon =
    [
      BookOpen,
      PenLine,
      Mic,
      Headphones,
      SpellCheck,
      Languages,
      ClipboardCheck,
      Award,
      Library,
      BookMarked,
      GraduationCap,
      Telescope,
      CalendarClock,
      History,
    ][index] || BookOpen;
  return <Icon aria-hidden />;
}
