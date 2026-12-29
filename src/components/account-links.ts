import { CalendarDays, Inbox, MessageSquareText, type LucideIcon } from 'lucide-react';

/** A person's own pages. */
export const ACCOUNT_LINKS: { path: string; label: string; Icon: LucideIcon }[] = [
  { path: '/matters', label: 'account.matters', Icon: MessageSquareText },
  { path: '/meetings', label: 'account.meetings', Icon: CalendarDays },
  { path: '/desk', label: 'account.desk', Icon: Inbox },
];
