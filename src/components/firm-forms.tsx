'use client';

import { useRef, useState } from 'react';

import { ask, book, callOff, reply, setStatus } from '@/actions/firm';
import { cn } from '@/lib/cn';
import { type Area, daysOf, type Lawyer, type Slot, type Status } from '@/lib/firm';
import { useLanguage } from '@/lib/words-context';
import { ActionForm, Button, Dialog, Field, SelectField, SubmitButton, TextField, useFormState } from '@/ui';

type Choice = Pick<Area, 'slug' | 'title'>;

export function AskForm({ areas, name, area }: { areas: Choice[]; name: string; area?: string }) {
  const { t, lang } = useLanguage();
  return (
    <ActionForm action={ask} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <TextField name="question" label={t('ask.question')} dir="auto" rows={4} maxLength={4000} required />
      <div className="grid gap-4 sm:grid-cols-2">
        {area ? (
          <input type="hidden" name="area" value={area} />
        ) : (
          <SelectField name="area" label={t('ask.area')} defaultValue="" required>
            <option value="">{t('ask.choose')}</option>
            {areas.map(({ slug, title }) => (
              <option key={slug} value={slug}>
                {title}
              </option>
            ))}
          </SelectField>
        )}
        <Field name="name" label={t('ask.name')} dir="auto" autoComplete="name" required defaultValue={name} />
      </div>
      <SubmitButton size="lg">{t('ask.send')}</SubmitButton>
    </ActionForm>
  );
}

/** The half hours of a day, as buttons. The ones that are gone stay in their places. */
function Slots({ slots }: { slots: Slot[] }) {
  const { t, formats } = useLanguage();
  const { errors } = useFormState();
  const days = daysOf(slots);
  const [day, setDay] = useState(days[0]?.day);
  const shown = days.find((each) => each.day === day) ?? days[0];
  return (
    <fieldset aria-describedby="slot-note" className="min-w-0">
      <legend className="mb-2 text-lg font-semibold">{t('book.when')}</legend>
      <div className="-mx-1 scrollbar-none flex gap-1.5 overflow-x-auto p-1">
        {days.map((each) => (
          <button
            key={each.day}
            type="button"
            aria-pressed={each === shown}
            onClick={() => setDay(each.day)}
            className={cn(
              'h-14 shrink-0 cursor-pointer rounded-sm border-2 px-3 text-start text-base leading-tight whitespace-nowrap focus-ring transition-colors',
              each === shown ? 'border-fg bg-fg text-canvas' : 'border-border-strong hover:border-fg',
            )}
          >
            {formats.date(each.day, 'weekday')}
          </button>
        ))}
      </div>
      <div key={shown?.day} className="mt-2 grid animate-in grid-cols-3 gap-1.5 fade-in sm:grid-cols-5">
        {shown?.hours.map(({ at, isFree }) => (
          <label
            key={at}
            className={cn(
              'flex h-12 items-center justify-center rounded-sm border-2 text-lg tabular-nums transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
              isFree
                ? 'cursor-pointer border-border-strong bg-surface hover:border-fg has-checked:border-accent has-checked:bg-accent has-checked:text-accent-fg'
                : 'border-transparent text-fg-muted line-through',
            )}
          >
            <input type="radio" name="slot" value={`${shown.day} ${at}`} disabled={!isFree} className="sr-only" />
            <bdi>{at}</bdi>
          </label>
        ))}
      </div>
      <p id="slot-note" className={cn('mt-2 text-base text-danger', !errors?.slot && 'hidden')}>
        {errors?.slot && t(errors.slot)}
      </p>
    </fieldset>
  );
}

export function BookForm({
  lawyer,
  areas,
  slots,
  name,
  area,
}: {
  lawyer: Lawyer;
  areas: Choice[];
  slots: Slot[];
  name: string;
  area?: string;
}) {
  const { t, lang } = useLanguage();
  return (
    <ActionForm action={book} className="flex flex-col gap-6">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="who" value={lawyer.slug} />
      <Slots slots={slots} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="area" label={t('book.about')} defaultValue={area ?? lawyer.areas[0]}>
          {areas
            .filter(({ slug }) => lawyer.areas.includes(slug))
            .map(({ slug, title }) => (
              <option key={slug} value={slug}>
                {title}
              </option>
            ))}
        </SelectField>
        <Field name="name" label={t('ask.name')} dir="auto" autoComplete="name" required defaultValue={name} />
      </div>
      <TextField name="note" label={t('book.note')} hint={t('book.noteHint')} dir="auto" rows={3} maxLength={500} />
      <SubmitButton size="lg" className="w-fit">
        {t('book.go')}
      </SubmitButton>
    </ActionForm>
  );
}

export function CallOff({ id }: { id: string }) {
  const { t } = useLanguage();
  return (
    <Dialog
      trigger={<Button variant="outline">{t('meetings.callOff')}</Button>}
      title={t('meetings.offTitle')}
      text={t('meetings.offText')}
    >
      <ActionForm action={callOff} className="flex justify-end">
        <input type="hidden" name="id" value={id} />
        <SubmitButton variant="danger">{t('meetings.offYes')}</SubmitButton>
      </ActionForm>
    </Dialog>
  );
}

type ReplyProps = { matter: string; from: 'firm' | 'client'; author: string; people?: string[]; starts?: string[] };
export function ReplyForm({ matter, from, author, people, starts }: ReplyProps) {
  const { t } = useLanguage();
  const form = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const handleStart = (text: string) => {
    const box = form.current?.querySelector('textarea');
    if (!box) return;
    box.value = box.value ? `${box.value}\n\n${text}` : text;
    box.focus();
  };
  return (
    <div ref={form}>
      <ActionForm key={round} action={reply} onDone={() => setRound((now) => now + 1)} className="flex flex-col gap-3">
        <input type="hidden" name="matter" value={matter} />
        <input type="hidden" name="from" value={from} />
        <TextField
          name="body"
          label={t(from === 'firm' ? 'thread.answer' : 'thread.more')}
          dir="auto"
          rows={from === 'firm' ? 7 : 4}
          maxLength={4000}
          required
        />
        {starts && (
          <div className="flex flex-wrap gap-1.5">
            {starts.map((each) => (
              <button
                key={each}
                type="button"
                onClick={() => handleStart(each)}
                className="cursor-pointer rounded-sm border border-border-strong px-2.5 py-1 text-start text-base focus-ring hover:bg-hover"
              >
                {each}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-end gap-3">
          {people ? (
            <SelectField name="author" label={t('thread.signed')} defaultValue={author} className="min-w-48">
              {people.map((each) => (
                <option key={each}>{each}</option>
              ))}
            </SelectField>
          ) : (
            <input type="hidden" name="author" value={author} />
          )}
          <SubmitButton size="lg">{t('thread.send')}</SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}

export function StatusButton({ matter, status }: { matter: string; status: Status }) {
  const { t } = useLanguage();
  const isClosed = status === 'closed';
  return (
    <ActionForm action={setStatus}>
      <input type="hidden" name="matter" value={matter} />
      <input type="hidden" name="status" value={isClosed ? 'answered' : 'closed'} />
      <SubmitButton variant="outline">{t(isClosed ? 'desk.reopen' : 'desk.close')}</SubmitButton>
    </ActionForm>
  );
}
