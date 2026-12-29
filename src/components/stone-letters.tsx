import { cn } from '@/lib/cn';
import { initialsOf } from '@/lib/firm';

/** Somebody at the firm: two letters on a cut stone. */
export const StoneLetters = ({ name, className }: { name: string; className?: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      'flex aspect-square items-center justify-center bg-[#7a1626] font-display text-4xl font-bold text-[#f3b3b6] [clip-path:polygon(0_0,100%_0,88%_100%,12%_100%)]',
      className,
    )}
  >
    {initialsOf(name)}
  </span>
);
