export type Area = {
  slug: string;
  title: string;
  line: string;
  prices: { text: string; cents: number }[];
  asked: { question: string; answer: string }[];
  bring: string[];
};
export type Lawyer = { slug: string; name: string; areas: string[]; text: string };
export type Slot = { day: string; at: string; isFree: boolean };
export const STATUSES = ['new', 'answered', 'closed'] as const;
export type Status = (typeof STATUSES)[number];
export type Message = { id: string; isFirm: boolean; author: string; body: string; sentAt: string };
export type Matter = {
  code: string;
  area: string;
  name: string;
  status: Status;
  askedAt: string;
  isSample: boolean;
  messages: Message[];
};

/** The diary, a day at a time, without the days that are full. */
export const daysOf = (slots: Slot[]) =>
  [...Map.groupBy(slots, ({ day }) => day)]
    .map(([day, hours]) => ({ day, hours }))
    .filter(({ hours }) => hours.some(({ isFree }) => isFree));
/** The letters a name is cut into stone with. */
export const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((part) => part.slice(0, 1))
    .slice(0, 2)
    .join('\u200C');
export const lastOf = ({ messages }: Pick<Matter, 'messages'>) => messages.at(-1);

/* The arch: seven stones over half a circle, on a sheet 620 wide. The middle one stands taller. */
const [CX, CY, INNER, OUTER, COUNT] = [310, 330, 210, 310, 7];
const [WIDE, NARROW] = [1.16, 0.97];
const round = (value: number) => Number(value.toFixed(1));
export const stonesOf = () => {
  const shares = Array.from({ length: COUNT }, (_, index) => (index === 3 ? WIDE : NARROW));
  const whole = shares.reduce((sum, share) => sum + share, 0);
  let from = 0;
  return shares.map((share, index) => {
    const isKey = index === 3;
    const [start, end] = [from, from + share];
    from = end;
    const [low, high] = [isKey ? INNER - 14 : INNER, isKey ? OUTER + 26 : OUTER];
    const at = (part: number, radius: number) => {
      const turn = Math.PI * (1 - part / whole);
      return `${round(CX + Math.cos(turn) * radius)} ${round(CY - Math.sin(turn) * radius)}`;
    };
    const middle = Math.PI * (1 - (start + end) / 2 / whole);
    const radius = (low + high) / 2;
    return {
      isKey,
      path: `M${at(start, low)}L${at(start, high)}A${high} ${high} 0 0 1 ${at(end, high)}L${at(end, low)}A${low} ${low} 0 0 0 ${at(start, low)}z`,
      x: round(CX + Math.cos(middle) * radius),
      y: round(CY - Math.sin(middle) * radius),
      // Which way it moves when it is pulled.
      outX: round(Math.cos(middle) * 9),
      outY: round(-Math.sin(middle) * 9),
    };
  });
};
