# Keystone

A small law firm: set prices, plain answers, a diary to book, and the desk that writes back.

**Live:** https://keystone-three-tau.vercel.app

## What it does

- An arch for a front door: every stone is a kind of trouble, and the one that holds it up is you
- Ask a question and follow the answer in a private thread
- Set prices for every job, what people ask first, and what to bring
- A real diary for four lawyers: a half hour is sold once, however many people press at the same moment
- The other side: a desk with the morning’s post, answers to sign, matters to close; your own question is in it too
- No account needed: a visitor becomes a guest, and keeps everything if they sign up later

## How it is built

- Next.js 16 (App Router): pages are Server Components, changes are server actions, and forms work before the scripts arrive
- Supabase for accounts and data, reached only from the server. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data.
- Tailwind CSS 4, Radix UI, Zod
- English and Arabic, light and dark, each language with its own addresses
- What a client writes can be read by that client alone; nothing in a matter can be written except through `ask()`, `reply()` and `set_status()`
- `unique (lawyer, day, at)` decides who gets a half hour, and `book()` says so kindly to whoever was second

## Run it

```bash
pnpm install
cp .env.example .env.local   # your Supabase project's URL and publishable key
pnpm dev
```

Run `supabase/migrations` on the project, add the `keystone` schema under **Settings → Data API → Exposed schemas**, and turn on **Authentication → Sign In / Up → Allow anonymous sign-ins**.

`pnpm check` runs the formatting, lint, type and test checks.
