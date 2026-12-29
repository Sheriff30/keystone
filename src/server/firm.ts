import 'server-only';

import { cache } from 'react';
import { z } from 'zod';

import { type Area, type Lawyer, type Matter, type Slot, STATUSES } from '@/lib/firm';
import type { Lang } from '@/lib/lang';

import { supabase } from './supabase';
import { getUser } from './user';

const Prices = z.array(z.object({ en: z.string(), ar: z.string(), price: z.number() }));
const Asked = z.array(z.object({ en: z.string(), ar: z.string(), answer: z.string(), answer_ar: z.string() }));
const Lines = z.array(z.string());

export const getAreas = cache(async (lang: Lang): Promise<Area[]> => {
  const { data, error } = await (await supabase()).from('areas').select('*').order('position');
  if (error) throw error;
  const isAr = lang === 'ar';
  return data.map((row) => ({
    slug: row.slug,
    title: isAr ? row.title_ar : row.title,
    line: isAr ? row.line_ar : row.line,
    prices: Prices.parse(row.prices).map(({ en, ar, price }) => ({ text: isAr ? ar : en, cents: price * 100 })),
    asked: Asked.parse(row.asked).map((each) =>
      isAr ? { question: each.ar, answer: each.answer_ar } : { question: each.en, answer: each.answer },
    ),
    bring: Lines.parse(isAr ? row.bring_ar : row.bring),
  }));
});

export const getLawyers = cache(async (lang: Lang): Promise<Lawyer[]> => {
  const { data, error } = await (await supabase()).from('lawyers').select('*').order('position');
  if (error) throw error;
  return data.map((row) =>
    lang === 'ar'
      ? { slug: row.slug, name: row.name_ar, areas: row.areas, text: row.text_ar }
      : { slug: row.slug, name: row.name, areas: row.areas, text: row.text },
  );
});

export const getDiary = cache(async (lawyer: string): Promise<Slot[]> => {
  const { data, error } = await (await supabase()).rpc('diary', { who: lawyer });
  if (error) throw error;
  return data.map((row) => ({ day: row.day, at: row.at.slice(0, 5), isFree: row.is_free }));
});

export const getMeetings = cache(async () => {
  if (!(await getUser())) return [];
  const { data, error } = await (await supabase()).from('meetings').select('*').order('day').order('at');
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    code: row.code,
    lawyer: row.lawyer,
    area: row.area,
    day: row.day,
    at: row.at.slice(0, 5),
    name: row.name,
    note: row.note,
  }));
});

const getAll = cache(async (): Promise<Matter[]> => {
  if (!(await getUser())) return [];
  const { data, error } = await (
    await supabase()
  )
    .from('matters')
    .select('*, messages(*)')
    .order('asked_at', { ascending: false })
    .order('sent_at', { referencedTable: 'messages' });
  if (error) throw error;
  return data.map((row) => ({
    code: row.code,
    area: row.area,
    name: row.name,
    status: STATUSES.find((each) => each === row.status) ?? 'new',
    askedAt: row.asked_at,
    isSample: row.is_sample,
    messages: row.messages.map((each) => ({
      id: each.id,
      isFirm: each.is_firm,
      author: each.author,
      body: each.body,
      sentAt: each.sent_at,
    })),
  }));
});
/** What this person asked the firm. */
export const getMatters = async () => (await getAll()).filter(({ isSample }) => !isSample);
/** What is on the sample desk: the people who came with it, and what the visitor asked. */
export const getInbox = async () => ((await getAll()).some(({ isSample }) => isSample) ? getAll() : []);
