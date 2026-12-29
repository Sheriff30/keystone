import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWith } from '@/testing/render';

import { AskForm, BookForm, ReplyForm } from './firm-forms';

const actions = vi.hoisted(() => {
  const make = () => vi.fn(async (_state: unknown, _form: FormData) => ({}));
  return { ask: make(), book: make(), callOff: make(), reply: make(), setStatus: make() };
});
vi.mock('@/actions/firm', () => actions);
const areas = [
  { slug: 'work', title: 'Work' },
  { slug: 'home', title: 'Home' },
];

describe('asking', () => {
  it('sends the question and what it is about', async () => {
    const { person } = renderWith(<AskForm areas={areas} name="Tom" />);
    await person.type(screen.getByLabelText(/What happened/), 'Is it?');
    await person.selectOptions(screen.getByLabelText(/It’s about/), 'home');
    await person.click(screen.getByRole('button', { name: 'Send it' }));
    const form = actions.ask.mock.calls[0]?.[1];
    expect([form?.get('question'), form?.get('area'), form?.get('name')]).toEqual(['Is it?', 'home', 'Tom']);
  });
});

it('books only a half hour that is free', async () => {
  const slot = (day: string, at: string, isFree: boolean) => ({ day, at, isFree });
  const slots = [
    slot('2027-01-04', '09:00', false),
    slot('2027-01-04', '09:30', true),
    slot('2027-01-05', '10:00', true),
  ];
  const { person } = renderWith(
    <BookForm lawyer={{ slug: 'o', name: 'O', areas: ['work'], text: '' }} areas={areas} slots={slots} name="Tom" />,
  );
  expect(screen.getByLabelText('09:00')).toHaveProperty('disabled', true);
  await person.click(screen.getByRole('button', { name: /January 5/ }));
  await person.click(screen.getByLabelText('10:00'));
  await person.click(screen.getByRole('button', { name: 'Book it' }));
  expect(actions.book.mock.calls[0]?.[1].get('slot')).toBe('2027-01-05 10:00');
});

it('starts an answer from a sentence that is said often', async () => {
  const { person } = renderWith(
    <ReplyForm matter="A" from="firm" author="Oscar" people={['Oscar', 'Peter']} starts={['Don’t sign.']} />,
  );
  await person.click(screen.getByRole('button', { name: 'Don’t sign.' }));
  await person.type(screen.getByLabelText(/Your answer/), ' Call me.');
  await person.click(screen.getByRole('button', { name: 'Send' }));
  const form = actions.reply.mock.calls[0]?.[1];
  expect([form?.get('body'), form?.get('author'), form?.get('from')]).toEqual([
    'Don’t sign. Call me.',
    'Oscar',
    'firm',
  ]);
});
