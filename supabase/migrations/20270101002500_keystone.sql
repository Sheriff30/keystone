-- Keystone, in its own schema: the Supabase project is shared by the portfolio's apps.
create schema if not exists keystone;
grant usage on schema keystone to anon, authenticated, service_role;

create table keystone.areas (
  slug text primary key,
  position integer not null,
  title text not null,
  title_ar text not null,
  line text not null,
  line_ar text not null,
  -- Set prices, in dollars: [{ en, ar, price }].
  prices jsonb not null,
  -- What people ask first: [{ en, ar, answer, answer_ar }].
  asked jsonb not null,
  bring jsonb not null,
  bring_ar jsonb not null
);
create table keystone.lawyers (
  slug text primary key,
  position integer not null,
  name text not null,
  name_ar text not null,
  areas text[] not null,
  text text not null,
  text_ar text not null
);
-- The hours the firm sees people, on working days, by the clock on its wall.
create table keystone.hours (at time primary key);

create table keystone.meetings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(left(replace(gen_random_uuid()::text, '-', ''), 6)),
  user_id uuid not null references auth.users (id) on delete cascade,
  lawyer text not null references keystone.lawyers (slug),
  area text not null references keystone.areas (slug),
  day date not null,
  at time not null references keystone.hours (at),
  name text not null check (char_length(name) between 1 and 80),
  note text not null default '' check (char_length(note) <= 500),
  -- One lawyer, one person, one half hour.
  unique (lawyer, day, at)
);
create table keystone.matters (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(left(replace(gen_random_uuid()::text, '-', ''), 6)),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Came with the sample desk; not something this person asked themselves.
  is_sample boolean not null default false,
  area text not null references keystone.areas (slug),
  name text not null check (char_length(name) between 1 and 80),
  status text not null default 'new' check (status in ('new', 'answered', 'closed')),
  asked_at timestamptz not null default clock_timestamp()
);
create table keystone.messages (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references keystone.matters (id) on delete cascade,
  is_firm boolean not null,
  author text not null check (char_length(author) between 1 and 80),
  body text not null check (char_length(body) between 1 and 4000),
  sent_at timestamptz not null default clock_timestamp()
);
create index meetings_user_idx on keystone.meetings (user_id);
create index meetings_area_idx on keystone.meetings (area);
create index meetings_at_idx on keystone.meetings (at);
create index matters_user_idx on keystone.matters (user_id);
create index matters_area_idx on keystone.matters (area);
create index messages_matter_idx on keystone.messages (matter_id);

alter table keystone.areas enable row level security;
alter table keystone.lawyers enable row level security;
alter table keystone.hours enable row level security;
alter table keystone.meetings enable row level security;
alter table keystone.matters enable row level security;
alter table keystone.messages enable row level security;
grant select on keystone.areas, keystone.lawyers, keystone.hours to anon, authenticated;
-- What a client tells a lawyer is read by nobody else, and changed only through the functions below.
grant select on keystone.meetings, keystone.matters, keystone.messages to authenticated;
grant delete on keystone.meetings to authenticated;
grant all on all tables in schema keystone to service_role;
create policy "Anyone can read what the firm does" on keystone.areas for select using (true);
create policy "Anyone can read who is who" on keystone.lawyers for select using (true);
create policy "Anyone can read the hours" on keystone.hours for select using (true);
create policy "People see their meetings" on keystone.meetings for select to authenticated using (user_id = (select auth.uid()));
create policy "People call off their meetings" on keystone.meetings for delete to authenticated using (user_id = (select auth.uid()));
create policy "People see their matters" on keystone.matters for select to authenticated using (user_id = (select auth.uid()));
create policy "People see what was said in them" on keystone.messages for select to authenticated
  using (exists (select 1 from keystone.matters m where m.id = matter_id and m.user_id = (select auth.uid())));

-- Every half hour of the next days, and whether it is free. Other clients are made up, always the same ones.
create function keystone.diary(who text, days integer default 14) returns table (day date, at time, is_free boolean)
language sql stable security definer set search_path = '' as $$
  select d::date, h.at,
    hashtext(who || d::date || h.at) % 100 < 45
      and not exists (select 1 from keystone.meetings m where m.lawyer = who and m.day = d::date and m.at = h.at)
  from generate_series(current_date + 1, current_date + least(days, 30), interval '1 day') d cross join keystone.hours h
  where extract(isodow from d) < 6 order by 1, 2;
$$;

create function keystone.book(who text, area text, day date, at time, name text, note text) returns text
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := (select auth.uid());
  made text;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if (select count(*) from keystone.meetings m where m.user_id = me and m.day >= current_date) >= 5 then raise exception 'too_many' using errcode = 'P0001'; end if;
  if not exists (select 1 from keystone.lawyers l where l.slug = who and book.area = any (l.areas)) then raise exception 'wrong_lawyer' using errcode = 'P0001'; end if;
  if not exists (select 1 from keystone.diary(who, 30) f where f.day = book.day and f.at = book.at and f.is_free) then raise exception 'taken' using errcode = 'P0001'; end if;
  insert into keystone.meetings (user_id, lawyer, area, day, at, name, note) values (me, who, book.area, book.day, book.at, btrim(book.name), btrim(book.note))
  on conflict (lawyer, day, at) do nothing returning code into made;
  -- Somebody was quicker.
  if made is null then raise exception 'taken' using errcode = 'P0001'; end if;
  return made;
end $$;

create function keystone.ask(area text, name text, question text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  made keystone.matters;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if (select count(*) from keystone.matters m where m.user_id = me and not m.is_sample) >= 20 then raise exception 'too_many' using errcode = 'P0001'; end if;
  insert into keystone.matters (user_id, area, name) values (me, ask.area, btrim(ask.name)) returning * into made;
  insert into keystone.messages (matter_id, is_firm, author, body) values (made.id, false, made.name, btrim(question));
  return made.code;
end $$;

-- A message in a matter: from the person who asked, or from the desk. In this sample one visitor can be both.
create function keystone.reply(matter text, as_firm boolean, author text, body text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  it keystone.matters;
begin
  select * into it from keystone.matters m where m.code = matter and m.user_id = (select auth.uid()) for update;
  if it.id is null then raise exception 'no_matter' using errcode = 'P0001'; end if;
  if (select count(*) from keystone.messages s where s.matter_id = it.id) >= 100 then raise exception 'too_many' using errcode = 'P0001'; end if;
  insert into keystone.messages (matter_id, is_firm, author, body) values (it.id, as_firm, case when as_firm then reply.author else it.name end, btrim(reply.body));
  update keystone.matters m set status = case when as_firm then 'answered' else 'new' end where m.id = it.id;
end $$;

create function keystone.set_status(matter text, status text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update keystone.matters m set status = set_status.status where m.code = matter and m.user_id = (select auth.uid());
  return found;
end $$;

-- A morning at the desk.
create function keystone.fill_demo(language text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  is_ar boolean := language = 'ar';
  each record;
  made uuid;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if exists (select 1 from keystone.matters m where m.user_id = me and m.is_sample) then return; end if;
  for each in select * from (values
    ('home', 'Marcus Bell', 'ماركوس بيل', 'new', interval '25 minutes',
      'We moved out on the 1st. The landlord says he’s keeping all $1,400 because of “wear on the floor”. We lived there six years. Is that right?', 'سيبنا الشقة يوم 1. صاحب البيت بيقول هياخد الـ 1400 دولار كلهم عشان «الأرضية اتبهدلت». إحنا قعدنا فيها ست سنين. ده صح؟', null, null),
    ('work', 'Yusuf Demir', 'يوسف دمير', 'new', interval '2 hours',
      'My new contract says I can’t work for “any competitor, anywhere” for two years after I leave. I’m a pastry chef.', 'عقدي الجديد بيقول ممنوع أشتغل عند «أي منافس، في أي مكان» لمدة سنتين بعد ما أمشي. أنا شيف حلويات.', null, null),
    ('accidents', 'Leon Fischer', 'ليون فيشر', 'new', interval '5 hours',
      'Knocked off my bike on Friday. Their insurer rang on Saturday with an offer and says it ends tomorrow. My wrist is in plaster.', 'اتخبطت بالعجلة يوم الجمعة. شركة التأمين بتاعتهم كلمتني السبت بعرض وبيقولوا هينتهي بكرة. وإيدي متجبّسة.', null, null),
    ('business', 'Andre Lopes', 'أندريه لوبيز', 'answered', interval '1 day',
      'Two of us, one food truck, nothing in writing. He wants to bring in his cousin.', 'إحنا اتنين وعربية أكل واحدة، ومفيش حاجة مكتوبة. وهو عايز يدخّل ابن عمه.',
      'Before the cousin, write down the two of you: who put in what, who decides, and what happens if one leaves. One page is enough to start. I can do it with you both on Thursday; it’s $750 in all, and the cousin can sign the same page.', 'قبل ابن العم، اكتبوا اللي بينكم إنتوا الاتنين: مين حط إيه، ومين بيقرر، ويحصل إيه لو واحد مشي. صفحة واحدة كفاية كبداية. أقدر أعملها معاكم الخميس؛ كلها 750 دولار، وابن العم يمضي على نفس الورقة.'),
    ('wills', 'Edmund Clarke', 'إدموند كلارك', 'closed', interval '4 days',
      'Can I leave my piano to my neighbour? He’s the only one who has had to listen to it.', 'ينفع أسيب البيانو لجاري؟ هو الوحيد اللي اضطر يسمعه.',
      'Yes, by name, in one line. Tell him first: they weigh 200 kilos.', 'أيوه، باسمه، في سطر واحد. بس قول له الأول: وزنه 200 كيلو.')
  ) as d (area, name, name_ar, status, age, body, body_ar, answer, answer_ar) loop
    insert into keystone.matters (user_id, is_sample, area, name, status, asked_at)
    values (me, true, each.area, case when is_ar then each.name_ar else each.name end, each.status, now() - each.age) returning id into made;
    insert into keystone.messages (matter_id, is_firm, author, body, sent_at)
    values (made, false, case when is_ar then each.name_ar else each.name end, case when is_ar then each.body_ar else each.body end, now() - each.age);
    if each.answer is not null then
      insert into keystone.messages (matter_id, is_firm, author, body, sent_at)
      values (made, true, case when is_ar then 'أوسكار ليند' else 'Oscar Lind' end, case when is_ar then each.answer_ar else each.answer end, now() - each.age + interval '50 minutes');
    end if;
  end loop;
end $$;
revoke execute on all functions in schema keystone from public, anon, authenticated;
grant execute on function keystone.diary(text, integer) to anon, authenticated;
grant execute on function keystone.book(text, text, date, time, text, text), keystone.ask(text, text, text), keystone.reply(text, boolean, text, text), keystone.set_status(text, text), keystone.fill_demo(text) to authenticated;

insert into keystone.hours (at) values ('09:00'), ('09:30'), ('10:00'), ('11:00'), ('11:30'), ('13:00'), ('14:00'), ('15:30'), ('16:00');
insert into keystone.areas (slug, position, title, title_ar, line, line_ar, prices, asked, bring, bring_ar) values
  ('work', 1, 'Work', 'الشغل', 'Pay that didn’t come, a contract that doesn’t add up, a job that ended badly.', 'مرتب ما وصلش، عقد مش مظبوط، شغل خلص بطريقة وحشة.', '[{"en": "Reading your contract, with notes", "ar": "قراية عقدك، ومعاه ملاحظات", "price": 180}, {"en": "A letter to your employer", "ar": "جواب لصاحب الشغل", "price": 240}, {"en": "Settling an unfair dismissal", "ar": "تسوية فصل تعسفي", "price": 1400}]', '[{"en": "Should I sign it today?", "ar": "أمضي عليه النهارده؟", "answer": "Almost never. Ask for two days. Anyone with a fair contract will give them to you, and anyone who won’t has told you something.", "answer_ar": "تقريبًا عمرك ما تعمل كده. اطلب يومين. اللي عقده عادل هيديهملك، واللي يرفض يبقى قال لك حاجة مهمة."}, {"en": "They want me to resign instead. Does it matter?", "ar": "عايزيني أستقيل بدل ما يفصلوني. فارقة؟", "answer": "Yes, a great deal. Resigning often gives up what being dismissed would have owed you. Don’t write anything until you’ve talked to someone.", "answer_ar": "جدًا. الاستقالة كتير بتضيّع حقوق كانت هتبقى ليك لو هما اللي فصلوك. ما تكتبش حاجة قبل ما تكلم حد."}]', '["Your contract, even if it’s a photo of it", "The last three payslips", "Any message where they told you"]', '["العقد، حتى لو صورة منه", "آخر تلات قسايم مرتب", "أي رسالة قالوا لك فيها"]'),
  ('home', 2, 'Home', 'السكن', 'Deposits, repairs, neighbours, and the clause on page nine.', 'تأمين وتصليحات وجيران، والبند اللي في صفحة تسعة.', '[{"en": "Reading a lease before you sign", "ar": "قراية عقد إيجار قبل ما تمضي", "price": 150}, {"en": "Getting a deposit back", "ar": "استرداد مبلغ التأمين", "price": 220}, {"en": "Buying a home, start to finish", "ar": "شراء بيت من الأول للآخر", "price": 1250}]', '[{"en": "The landlord won’t give the deposit back.", "ar": "صاحب البيت مش عايز يرجّع التأمين.", "answer": "Write to him, with a date. Most deposits come back after one clear letter that says what you’ll do next. Ours costs less than most deposits.", "answer_ar": "ابعت له جواب فيه تاريخ. أغلب التأمينات بترجع بعد جواب واحد واضح بيقول هتعمل إيه بعد كده. والجواب عندنا أرخص من أغلب التأمينات."}, {"en": "Can I stop paying until it’s fixed?", "ar": "ينفع أبطّل أدفع لحد ما يصلّح؟", "answer": "That’s the one that gets people into trouble. Keep paying, keep the receipts, and put the repair in writing.", "answer_ar": "دي بالظبط اللي بتوقّع الناس في مشاكل. كمّل دفع، واحتفظ بالإيصالات، واكتب له طلب التصليح."}]', '["The lease, all the pages", "Photos with dates", "What you’ve paid so far"]', '["العقد بكل صفحاته", "صور عليها تواريخ", "اللي دفعته لحد دلوقتي"]'),
  ('family', 3, 'Family', 'العيلة', 'Separating kindly, children, and putting it all on paper.', 'انفصال بهدوء، وأولاد، وكل حاجة مكتوبة على ورق.', '[{"en": "An agreement you’ve both reached", "ar": "اتفاق وصلتوا له مع بعض", "price": 600}, {"en": "An agreement we help you reach", "ar": "اتفاق نساعدكم توصلوا له", "price": 1500}, {"en": "Changing an old arrangement", "ar": "تعديل ترتيب قديم", "price": 420}]', '[{"en": "Do we each need a lawyer?", "ar": "لازم كل واحد فينا يجيب محامي؟", "answer": "If you agree on most things, one meeting with a neutral lawyer can write it down. If you don’t, yes, and it’s cheaper than arguing without one.", "answer_ar": "لو متفقين على أغلب الحاجات، قعدة واحدة مع محامي محايد تكفي تتكتب فيها. لو لأ، أيوه، وده أرخص من الخناق من غيره."}, {"en": "How long will it take?", "ar": "هتاخد قد إيه؟", "answer": "Agreed: six weeks or so. Not agreed: longer than anyone says at the start. We’ll tell you which one yours looks like.", "answer_ar": "بالاتفاق: حوالي ست أسابيع. من غيره: أطول من اللي أي حد بيقوله في الأول. وهنقول لك حالتك شكلها أنهي."}]', '["A list of what you agree on", "A list of what you don’t", "Dates that matter to the children"]', '["ورقة باللي متفقين عليه", "ورقة باللي مختلفين فيه", "التواريخ اللي تهم الأولاد"]'),
  ('business', 4, 'Business', 'البيزنس', 'Starting one, sharing one, and being paid by the people who owe you.', 'تبدأ شركة، أو تشارك فيها، أو تاخد فلوسك من اللي عليهم.', '[{"en": "Setting up a company", "ar": "تأسيس شركة", "price": 480}, {"en": "A partners’ agreement", "ar": "عقد شراكة", "price": 750}, {"en": "Chasing an unpaid invoice", "ar": "تحصيل فاتورة متأخرة", "price": 160}]', '[{"en": "He’s my friend. Do we need it in writing?", "ar": "ده صاحبي. لازم نكتب؟", "answer": "Because he’s your friend. You’re writing down what you both think now, for two people who’ll remember it differently in four years.", "answer_ar": "عشان هو صاحبك. إنتوا بتكتبوا اللي متفقين عليه دلوقتي، لاتنين هيفتكروه بشكل مختلف بعد أربع سنين."}, {"en": "A client hasn’t paid for ninety days.", "ar": "عميل ما دفعش من تسعين يوم.", "answer": "One letter from us settles about half of these. If it doesn’t, we’ll tell you honestly whether the rest is worth chasing.", "answer_ar": "جواب واحد مننا بيخلّص حوالي نصهم. ولو ما خلّصش، هنقول لك بصراحة الباقي يستاهل تجري وراه ولا لأ."}]', '["Who owns what, on one page", "The invoice and what was agreed", "Names of everyone involved"]', '["مين يملك إيه، في صفحة واحدة", "الفاتورة واللي اتفقتوا عليه", "أسماء كل اللي ليهم علاقة"]'),
  ('wills', 5, 'Wills', 'الميراث', 'Saying who gets what, and sorting it out when somebody didn’t.', 'تقول مين ياخد إيه، ونحلّها لما حد ما يقولش.', '[{"en": "A simple will", "ar": "وصية بسيطة", "price": 190}, {"en": "A will with children or a business", "ar": "وصية فيها أولاد أو شركة", "price": 460}, {"en": "Settling an estate", "ar": "تصفية تركة", "price": 1600}]', '[{"en": "I don’t own much. Do I need one?", "ar": "أنا ماعنديش كتير. محتاج وصية؟", "answer": "It’s less about how much than about who. Without a will, the law decides, and it has never met your family.", "answer_ar": "الموضوع مين أكتر منه كام. من غير وصية القانون هو اللي بيقرر، وهو عمره ما قابل عيلتك."}, {"en": "Can I change it later?", "ar": "ينفع أغيّرها بعدين؟", "answer": "As often as you like. The last one counts. We keep yours, and remind you every five years.", "answer_ar": "زي ما تحب. الأخيرة هي اللي بتتحسب. وإحنا بنحتفظ بيها، ونفكّرك كل خمس سنين."}]', '["What you own, roughly", "Who you’d trust to carry it out", "The old one, if there is one"]', '["اللي بتملكه، بالتقريب", "مين بتثق إنه ينفذها", "القديمة، لو موجودة"]'),
  ('accidents', 6, 'Accidents', 'الحوادث', 'You were hurt, it wasn’t your fault, and the insurer has already called.', 'اتصبت، والغلط مش عندك، وشركة التأمين كلّمتك خلاص.', '[{"en": "Reading an insurer’s offer", "ar": "قراية عرض شركة التأمين", "price": 120}, {"en": "Making the claim for you", "ar": "نقدّم المطالبة بدالك", "price": 900}, {"en": "Going to court, if it comes to that", "ar": "المحكمة، لو وصلت لكده", "price": 3200}]', '[{"en": "They’ve offered money already. Is that good?", "ar": "عرضوا فلوس على طول. ده كويس؟", "answer": "It’s quick, which is good for them. First offers are made before anyone knows how you’ll be in six months.", "answer_ar": "سريع، وده كويس ليهم هم. العرض الأول بيتعمل قبل ما حد يعرف هتبقى عامل إزاي بعد ست شهور."}, {"en": "I said sorry at the scene. Is that a problem?", "ar": "أنا قلت آسف في ساعتها. دي مشكلة؟", "answer": "People say sorry when someone bumps into them. Tell us exactly what you said, and to whom, and don’t say more to the insurer yet.", "answer_ar": "الناس بتقول آسف حتى لما حد يخبط فيهم. قول لنا قلت إيه بالظبط ولمين، وما تقولش حاجة زيادة لشركة التأمين دلوقتي."}]', '["The date, the place, and who saw it", "Doctor’s papers", "Everything the insurer has sent"]', '["التاريخ والمكان ومين شاف", "ورق الدكتور", "كل اللي بعتته شركة التأمين"]');
insert into keystone.lawyers (slug, position, name, name_ar, areas, text, text_ar) values
  ('oscar-lind', 1, 'Oscar Lind', 'أوسكار ليند', array['business', 'work'], 'Used to be a carpenter. Reads contracts the way he read timber: looking for where it will split.', 'كان نجار. بيقرا العقود زي ما كان بيقرا الخشب: بيدوّر هيتشرخ منين.'),
  ('hassan-aziz', 2, 'Hassan Aziz', 'حسن عزيز', array['home', 'accidents'], 'Has got 212 deposits back and keeps count on the office wall.', 'رجّع 212 تأمين وبيعدّهم على حيطة المكتب.'),
  ('peter-vance', 3, 'Peter Vance', 'بيتر فانس', array['family', 'wills'], 'Speaks quietly. People tell him things, and then find they’ve agreed.', 'صوته واطي. الناس بتحكي له، وبعدين تلاقي نفسها اتفقت.'),
  ('david-osei', 4, 'David Osei', 'ديفيد أوسي', array['work', 'accidents'], 'Twelve years on the insurers’ side of the table, so he knows what the first offer is for.', 'قعد 12 سنة على ناحية شركات التأمين، فهو عارف العرض الأول معمول ليه.');
