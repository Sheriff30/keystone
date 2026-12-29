import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';

import { cn } from '@/lib/cn';
import { type Area, stonesOf } from '@/lib/firm';
import { type Lang, to } from '@/lib/lang';

const STONES = stonesOf();
const PIER = [0, 1, 2];
/** The firm as an arch: a stone for every kind of trouble, and the one that holds them all is whoever is asking. */
export const Arch = ({
  areas,
  lang,
  keyLabel,
  children,
}: {
  areas: Area[];
  lang: Lang;
  keyLabel: string;
  children: ReactNode;
}) => (
  <div className="arch relative mx-auto w-full max-w-[38.75rem]">
    <svg viewBox="0 0 620 334" className="block w-full overflow-visible">
      {STONES.map((stone, index) => {
        const area = areas[index > 3 ? index - 1 : index];
        const vars = {
          '--out-x': `${stone.outX}px`,
          '--out-y': `${stone.outY}px`,
          '--n': Math.min(index, 6 - index),
        } as CSSProperties;
        const drawn = (
          <g className="arch-stone" style={vars}>
            <g className={stone.isKey ? 'arch-key-in' : 'arch-stone-in'}>
              <path d={stone.path} className={cn('stone', stone.isKey ? 'stone-key' : `stone-${index % 3}`)} />
              <text
                x={stone.x}
                y={stone.y + 6}
                textAnchor="middle"
                fontSize={stone.isKey ? 22 : 17}
                fontWeight="700"
                className={cn('font-display max-sm:hidden', stone.isKey ? 'fill-[#2a1216]' : 'fill-[#fff]')}
              >
                {stone.isKey ? keyLabel : area?.title}
              </text>
            </g>
          </g>
        );
        return stone.isKey || !area ? (
          <g key={index}>{drawn}</g>
        ) : (
          <Link key={index} href={to(lang, `/areas/${area.slug}`)} aria-label={area.title}>
            {drawn}
          </Link>
        );
      })}
    </svg>
    <div className="grid grid-cols-[16.1%_1fr_16.1%]">
      {[0, 1].map((side) => (
        <div key={side} aria-hidden="true" className={cn('flex flex-col gap-[5px]', side ? 'order-3' : 'order-1')}>
          {PIER.map((block) => (
            <span
              key={block}
              className={cn('min-h-10 grow', ['bg-[#6a1120]', 'bg-[#7a1626]', 'bg-[#8d2435]'][(block + side) % 3])}
            />
          ))}
        </div>
      ))}
      <div className="order-2 -mt-[18%] px-3 pb-4 sm:-mt-[19%] sm:px-8 sm:pb-6">{children}</div>
    </div>
    <div aria-hidden="true" className="mt-[5px] flex justify-between">
      <span className="-ms-[2%] h-5 w-[20%] bg-fg" />
      <span className="-me-[2%] h-5 w-[20%] bg-fg" />
    </div>
  </div>
);
