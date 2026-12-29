'use server';

import { refresh, revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { STATUSES } from '@/lib/firm';
import { type FormAction, readForm, typedIn } from '@/lib/form';
import { DEFAULT_LANG, isLang, to } from '@/lib/lang';
import { supabase } from '@/server/supabase';
import { ensureUser } from '@/server/user';

const langOf = (form: FormData) => {
  const lang = form.get('lang');
  return typeof lang === 'string' && isLang(lang) ? lang : DEFAULT_LANG;
};
const PROBLEMS: Record<string, string> = { taken: 'errors.taken', too_many: 'errors.tooMany' };
const text = (max: number) => z.string().trim().min(1, 'errors.required').max(max, 'errors.long');

export const ask: FormAction = async (_state, form) => {
  const { data, failed } = readForm(
    z.object({ area: z.string().min(1, 'errors.area'), name: text(80), question: text(4000) }),
    form,
  );
  if (failed) return failed;
  await ensureUser();
  const { data: code, error } = await (await supabase()).rpc('ask', data);
  if (error) return { problem: PROBLEMS[error.message] ?? 'errors.connection', values: typedIn(form) };
  revalidatePath('/', 'layout');
  redirect(to(langOf(form), `/matters/${code}`));
};

export const reply: FormAction = async (_state, form) => {
  const { data, failed } = readForm(z.object({ matter: z.string(), author: text(80), body: text(4000) }), form);
  if (failed) return failed;
  const { error } = await (await supabase()).rpc('reply', { ...data, as_firm: form.get('from') === 'firm' });
  if (error) return { problem: PROBLEMS[error.message] ?? 'errors.connection', values: typedIn(form) };
  refresh();
  return { done: 'thread.sent' };
};

export const setStatus: FormAction = async (_state, form) => {
  const { data } = readForm(z.object({ matter: z.string(), status: z.enum(STATUSES) }), form);
  const { data: isDone } = data ? await (await supabase()).rpc('set_status', data) : { data: false };
  if (!isDone) return { problem: 'errors.connection' };
  refresh();
  return {};
};

export const book: FormAction = async (_state, form) => {
  const schema = z.object({
    who: z.string(),
    area: z.string().min(1, 'errors.area'),
    slot: z.string('errors.slot').regex(/^\d{4}-\d\d-\d\d \d\d:\d\d$/, 'errors.slot'),
    name: text(80),
    note: z.string().trim().max(500, 'errors.long'),
  });
  const { data, failed } = readForm(schema, form);
  if (failed) return failed;
  await ensureUser();
  const { slot, ...rest } = data;
  const [day = '', at = ''] = slot.split(' ');
  const { error } = await (await supabase()).rpc('book', { ...rest, day, at });
  if (error) {
    // The diary on the page is out of date.
    if (error.message === 'taken') refresh();
    return { problem: PROBLEMS[error.message] ?? 'errors.connection', values: typedIn(form) };
  }
  revalidatePath('/', 'layout');
  redirect(to(langOf(form), '/meetings?booked=1'));
};

export const callOff: FormAction = async (_state, form) => {
  const { data } = readForm(z.object({ id: z.uuid() }), form);
  if (!data) return { problem: 'errors.connection' };
  const { error } = await (await supabase()).from('meetings').delete().eq('id', data.id);
  if (error) return { problem: 'errors.connection' };
  refresh();
  return { done: 'meetings.off' };
};

export const openDesk = async (form: FormData) => {
  const lang = langOf(form);
  await ensureUser();
  await (await supabase()).rpc('fill_demo', { language: lang });
  revalidatePath('/', 'layout');
  redirect(to(lang, '/desk'));
};
