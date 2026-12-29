-- =====================================================================
--  استبيانات البرامج المقترحة (الزراعة الإيكولوجية، والإدارة البيئية المستدامة) — مشروع mishkatapps-budget
--  شغّل الملف كاملًا مرة واحدة من SQL Editor. لا يغيّر أي جدول موجود، ويمكن تكراره.
--  يعتمد على الدالة الموجودة public.is_app_owner(). لا يظهر أي برنامج للناس حتى تعرضه من صفحة المدير.
-- =====================================================================
create table if not exists public.survey_programs (
  program text primary key check (program in ('agro', 'sema')),
  visible boolean not null default false,          -- يعرضه المدير أو يخفيه
  emp_open boolean not null default true, stu_open boolean not null default true,
  phase text not null default 'pilot' check (phase in ('pilot', 'main')),
  emp_target int not null default 70 check (emp_target between 1 and 100000),
  stu_target int not null default 385 check (stu_target between 1 and 100000),
  min_cohort int check (min_cohort between 1 and 1000),
  content jsonb, rev int not null default 0,       -- تصحيح المدير للأسئلة، وnull يعني النص الأصلي
  updated_at timestamptz not null default now());
alter table public.survey_programs add column if not exists content jsonb, add column if not exists rev int not null default 0,
  add column if not exists contact jsonb;          -- {name, email, phone} تظهر للمجيبين، ويسجلها المدير لكل برنامج
insert into public.survey_programs (program) values ('agro'), ('sema') on conflict (program) do nothing;

create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  program text not null references public.survey_programs(program),
  form text not null check (form in ('emp', 'stu')),
  cid uuid not null,                               -- معرّف عشوائي يمنع تكرار الإرسال، ولا يدل على الشخص
  answers jsonb not null,
  source text, secs int, version int, phase text not null,
  at timestamptz not null default now(),
  excluded boolean not null default false,
  unique (program, form, cid));
create index if not exists survey_responses_at_idx on public.survey_responses (at desc);

-- دعوات الجهات: نعرف أن الجهة أجابت عن برنامج، ولا نحفظ رمزها مع الإجابة
create table if not exists public.survey_invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, org text not null,
  created_at timestamptz not null default now(), sent_at timestamptz, answered text[] not null default '{}');

-- من يضيفهم المدير للاطلاع على التقارير فقط
create table if not exists public.survey_viewers (email text primary key check (email = lower(email) and email like '%_@_%.__%'), added_at timestamptz not null default now());
alter table public.survey_viewers enable row level security;
revoke all on public.survey_viewers from anon, authenticated;

alter table public.survey_programs  enable row level security;
alter table public.survey_responses enable row level security;
alter table public.survey_invites   enable row level security;
revoke all on public.survey_programs, public.survey_responses, public.survey_invites from anon, authenticated;

create or replace function public.survey_status(p_code text default null)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('contacts', to_regclass('public.survey_contacts') is not null,
    'programs', coalesce((select json_agg(json_build_object('program', program, 'emp', emp_open, 'stu', stu_open, 'content', content, 'rev', rev, 'contact', contact) order by program) from survey_programs where visible), '[]'::json),
    'used', coalesce((select to_json(answered) from survey_invites where code = upper(p_code)), '[]'::json));
$$;

create or replace function public.survey_submit(p_program text, p_form text, p_cid uuid, p_answers jsonb, p_src text default null,
  p_code text default null, p_secs int default null, p_version int default null)
returns json language plpgsql security definer set search_path = public as $$
declare v survey_programs; i survey_invites;
begin
  select * into v from survey_programs where program = p_program;
  if v.program is null or not v.visible or not (case p_form when 'emp' then v.emp_open when 'stu' then v.stu_open else false end) then
    return json_build_object('ok', false, 'reason', 'closed'); end if;
  if p_cid is null or p_answers is null or jsonb_typeof(p_answers) <> 'object' or p_answers = '{}'::jsonb or length(p_answers::text) > 20000 then
    return json_build_object('ok', false, 'reason', 'invalid'); end if;
  perform pg_advisory_xact_lock(hashtext('survey_submit'));
  if exists (select 1 from survey_responses where program = p_program and form = p_form and cid = p_cid) then return json_build_object('ok', true); end if;
  -- حد عام يمنع الإغراق الآلي
  if (select count(*) from survey_responses where at > now() - interval '10 minutes') >= 300 then return json_build_object('ok', false, 'reason', 'busy'); end if;
  if p_form = 'emp' and p_code is not null then
    select * into i from survey_invites where code = upper(p_code) for update;
    if p_program = any (i.answered) then return json_build_object('ok', false, 'reason', 'used'); end if;
    if i.id is not null and v.phase = 'main' then update survey_invites set answered = array_append(answered, p_program) where id = i.id; end if;
  end if;
  insert into survey_responses (program, form, cid, answers, source, secs, version, phase)
    values (p_program, p_form, p_cid, p_answers, left(p_src, 20), case when p_secs is null then null else greatest(0, least(p_secs, 86400)) end, p_version, v.phase);
  return json_build_object('ok', true);
end $$;

-- الصلاحية: owner المدير، viewer من أضافه المدير ودخل بحساب Google نفسه، وnull لغيرهما
create or replace function public.survey_access()
returns text language sql stable security definer set search_path = public as $$
  select case when coalesce(public.is_app_owner(), false) then 'owner'
    when exists (select 1 from auth.identities i join survey_viewers v on v.email = lower(i.identity_data->>'email') where i.user_id = auth.uid() and i.provider = 'google') then 'viewer' end;
$$;

create or replace function public.survey_viewer_set(p_email text, p_on boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  if p_on then insert into survey_viewers (email) values (lower(trim(p_email))) on conflict do nothing; else delete from survey_viewers where email = lower(trim(p_email)); end if;
  return true;
end $$;

create or replace function public.survey_admin_get()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if public.survey_access() = 'viewer' then       -- دون أسماء الجهات ودون الدعوات
    return json_build_object('programs', (select json_agg(s order by s.program) from survey_programs s), 'invites', '[]'::json, 'viewers', '[]'::json,
      'responses', coalesce((select json_agg(r order by r.at desc) from (select id, program, form, answers - 'org' as answers, source, secs, version, phase, at, excluded from survey_responses) r), '[]'::json));
  end if;
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  return json_build_object(
    'viewers', coalesce((select json_agg(email order by email) from survey_viewers), '[]'::json),
    'programs', (select json_agg(s order by s.program) from survey_programs s),
    'responses', coalesce((select json_agg(r order by r.at desc) from (select id, program, form, answers, source, secs, version, phase, at, excluded from survey_responses) r), '[]'::json),
    'invites', coalesce((select json_agg(i order by i.created_at desc, i.org) from survey_invites i), '[]'::json));
end $$;

-- عرض البرنامجين أو أحدهما أو إخفاؤهما
create or replace function public.survey_admin_show(p_programs text[])
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  update survey_programs set visible = program = any (coalesce(p_programs, '{}')), updated_at = now() where true; return true;
end $$;

create or replace function public.survey_admin_set(p_program text, p_set jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  update survey_programs set emp_open = coalesce((p_set->>'emp_open')::boolean, emp_open), stu_open = coalesce((p_set->>'stu_open')::boolean, stu_open),
    phase = coalesce(p_set->>'phase', phase), emp_target = coalesce((p_set->>'emp_target')::int, emp_target), stu_target = coalesce((p_set->>'stu_target')::int, stu_target),
    min_cohort = (p_set->>'min_cohort')::int,
    contact = case when jsonb_typeof(p_set->'contact') = 'object' then jsonb_build_object('name', left(p_set#>>'{contact,name}', 80), 'name_en', left(p_set#>>'{contact,name_en}', 80), 'email', left(p_set#>>'{contact,email}', 120), 'phone', left(p_set#>>'{contact,phone}', 25)) else contact end, updated_at = now() where program = p_program;
  return found;
end $$;

-- تصحيح الأسئلة من صفحة المدير. null يعيد النص الأصلي. يزيد rev في كل حفظ ويُسجَّل مع كل إجابة
create or replace function public.survey_admin_content(p_program text, p_content jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  if jsonb_typeof(p_content) = 'null' then p_content := null; end if;
  if p_content is not null and (jsonb_typeof(p_content) <> 'object' or length(p_content::text) > 200000
    or jsonb_typeof(p_content->'skills') is distinct from 'array' or jsonb_typeof(p_content->'card') is distinct from 'array'
    or jsonb_typeof(p_content#>'{forms,emp,steps}') is distinct from 'array' or jsonb_typeof(p_content#>'{forms,stu,steps}') is distinct from 'array') then raise exception 'invalid_content'; end if;
  update survey_programs set content = p_content, rev = rev + 1, updated_at = now() where program = p_program returning rev into n;
  return n;
end $$;

create or replace function public.survey_admin_exclude(p_id uuid, p_excluded boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  update survey_responses set excluded = p_excluded where id = p_id; return found;
end $$;

create or replace function public.survey_invite_add(p_rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  insert into survey_invites (code, org)
    select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)), left(trim(x->>'org'), 160)
    from jsonb_array_elements(p_rows) x where length(trim(coalesce(x->>'org', ''))) > 0;
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.survey_invite_sent(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  update survey_invites set sent_at = now() where id = p_id; return found;
end $$;

create or replace function public.survey_invite_delete(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  delete from survey_invites where id = p_id; return found;
end $$;

revoke execute on function public.survey_access(), public.survey_viewer_set(text, boolean), public.survey_admin_get(), public.survey_admin_show(text[]), public.survey_admin_set(text, jsonb), public.survey_admin_content(text, jsonb), public.survey_admin_exclude(uuid, boolean),
  public.survey_invite_add(jsonb), public.survey_invite_sent(uuid), public.survey_invite_delete(uuid) from public, anon;
grant execute on function public.survey_status(text), public.survey_submit(text, text, uuid, jsonb, text, text, int, int) to anon, authenticated;
grant execute on function public.survey_access(), public.survey_viewer_set(text, boolean), public.survey_admin_get(), public.survey_admin_show(text[]), public.survey_admin_set(text, jsonb), public.survey_admin_content(text, jsonb), public.survey_admin_exclude(uuid, boolean),
  public.survey_invite_add(jsonb), public.survey_invite_sent(uuid), public.survey_invite_delete(uuid) to authenticated;
