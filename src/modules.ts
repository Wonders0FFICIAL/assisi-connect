import type { IconName } from "./ui/primitives";
import type { Tone } from "./theme";

export type Module = { id: string; label: string; href: string; icon: IconName; tone: Tone; keywords: string; /** false = searchable but not on the Home grid */ home?: boolean };

/** Every section of the app. Home grid + Search are driven from this single list. */
export const MODULES: Module[] = [
  { id: "circulars", label: "Circulars", href: "/circulars", icon: "megaphone-outline", tone: "gold", keywords: "notice announcement news" },
  { id: "timetable", label: "Timetable", href: "/timetable", icon: "grid-outline", tone: "plum", keywords: "periods schedule classes subjects teacher special class" },
  { id: "homework", label: "Homework", href: "/homework", icon: "book-outline", tone: "sage", keywords: "diary assignment tasks due" },
  { id: "leave", label: "Leave", href: "/leave", icon: "walk-outline", tone: "rose", keywords: "absence apply sick holiday request" },
  { id: "calendar", label: "Calendar", href: "/calendar", icon: "calendar-outline", tone: "sage", keywords: "events holidays dates" },
  { id: "performance", label: "Performance", href: "/performance", icon: "stats-chart-outline", tone: "sky", keywords: "marks grades report attendance" },
  { id: "exams", label: "Exams", href: "/exams", icon: "document-text-outline", tone: "terracotta", keywords: "test timetable results" },
  { id: "transport", label: "Transport", href: "/transport", icon: "bus-outline", tone: "terracotta", keywords: "bus route attendant stops" },
  { id: "fees", label: "Fees", href: "/fees", icon: "receipt-outline", tone: "gold", keywords: "payment dues receipt" },
  { id: "gallery", label: "Gallery", href: "/gallery", icon: "images-outline", tone: "rose", keywords: "photos albums" },
  { id: "birthdays", label: "Birthdays", href: "/birthdays", icon: "gift-outline", tone: "plum", keywords: "celebrate" },
  { id: "resources", label: "Resources", href: "/resources", icon: "library-outline", tone: "sky", keywords: "study material syllabus worksheets" },
  { id: "school", label: "School Info", href: "/school", icon: "school-outline", tone: "gold", keywords: "contact address phone" },
  { id: "about", label: "About App", href: "/about", icon: "information-circle-outline", tone: "sage", keywords: "version credits", home: false },
  { id: "meetings", label: "Meetings", href: "/meetings", icon: "people-outline", tone: "sky", keywords: "parent teacher meeting ptm book slot class teacher" },
  { id: "gatepass", label: "Gate pass", href: "/gatepass", icon: "exit-outline", tone: "terracotta", keywords: "early pickup collect child leave school code" },
  { id: "consent", label: "Consent", href: "/consent", icon: "create-outline", tone: "sage", keywords: "permission slip trip event sign" },
  { id: "feedback", label: "Feedback", href: "/feedback", icon: "chatbubble-ellipses-outline", tone: "plum", keywords: "suggest report bug", home: false },
];
