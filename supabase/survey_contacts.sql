-- =====================================================================
--  بيانات التواصل الاختيارية بعد إرسال الاستبيان — مشروع mishkatapps-budget
--  شغّل الملف كاملًا مرة واحدة من SQL Editor بعد ملف الاستبيان. يمكن تكراره، ولا يمس الإجابات.
--  لا يوجد أي رابط بين هذا الجدول وجدول الإجابات، ونحفظ اليوم فقط دون الساعة.
-- =====================================================================
create table if not exists public.survey_contacts (
  id uuid primary key default gen_random_uuid(),
  program text not null references public.survey_programs(program),
  form text not null check (form in ('emp', 'stu')),
  name text not null, phone text, email text, org text,
  wants text[] not null default '{}', lang text not null default 'ar',
  day date not null default (now() at time zone 'Africa/Cairo')::date,
  done boolean not null default false,
  check (coalesce(phone, email) is not null));
alter table public.survey_contacts enable row level security;
revoke all on public.survey_contacts from anon, authenticated;

-- contacts: true تخبر الصفحة أن القاعدة تستقبل بيانات التواصل
create or replace function public.survey_status(p_code text default null)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('contacts', true,
    'programs', coalesce((select json_agg(json_build_object('program', program, 'emp', emp_open, 'stu', stu_open, 'content', content, 'rev', rev, 'contact', contact) order by program) from survey_programs where visible), '[]'::json),
    'used', coalesce((select to_json(answered) from survey_invites where code = upper(p_code)), '[]'::json));
$$;

create or replace function public.survey_contact_add(p_program text, p_form text, p_data jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare v_name text := left(trim(coalesce(p_data->>'name', '')), 80); v_phone text := nullif(left(regexp_replace(coalesce(p_data->>'phone', ''), '[^0-9+]', '', 'g'), 20), '');
  v_email text := nullif(left(lower(trim(coalesce(p_data->>'email', ''))), 120), ''); v_org text := nullif(left(trim(coalesce(p_data->>'org', '')), 160), ''); v_wants text[];
begin
  if p_form is null or p_form not in ('emp', 'stu') or not exists (select 1 from survey_programs where program = p_program and visible) then return json_build_object('ok', false, 'reason', 'closed'); end if;
  if length(v_name) < 2 or (v_phone is null and v_email is null) or (v_phone is not null and length(v_phone) < 8) or (v_email is not null and v_email not like '%_@_%.__%') then return json_build_object('ok', false, 'reason', 'invalid'); end if;
  if jsonb_typeof(p_data->'wants') = 'array' then select array_agg(distinct x) into v_wants from jsonb_array_elements_text(p_data->'wants') x where x in ('open', 'meet', 'results', 'coop'); end if;
  perform pg_advisory_xact_lock(hashtext('survey_contact_add'));
  if (select count(*) from survey_contacts where day = (now() at time zone 'Africa/Cairo')::date) >= 1000 then return json_build_object('ok', false, 'reason', 'busy'); end if;
  -- من يرسل مرتين لا يتكرر
  if exists (select 1 from survey_contacts where program = p_program and form = p_form and (phone = v_phone or email = v_email)) then return json_build_object('ok', true); end if;
  insert into survey_contacts (program, form, name, phone, email, org, wants, lang) values (p_program, p_form, v_name, v_phone, v_email, v_org, coalesce(v_wants, '{}'), case when p_data->>'lang' = 'en' then 'en' else 'ar' end);
  return json_build_object('ok', true);
end $$;

-- للمدير وحده. من يضيفهم للاطلاع على التقارير لا يرون بيانات التواصل
create or replace function public.survey_contacts_get()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  return coalesce((select json_agg(c order by c.done, c.day desc, c.id) from survey_contacts c), '[]'::json);
end $$;

create or replace function public.survey_contact_set(p_id uuid, p_action text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  if p_action = 'delete' then delete from survey_contacts where id = p_id; elsif p_action in ('done', 'open') then update survey_contacts set done = p_action = 'done' where id = p_id; else raise exception 'invalid_action'; end if;
  return found;
end $$;

revoke execute on function public.survey_contact_add(text, text, jsonb), public.survey_contacts_get(), public.survey_contact_set(uuid, text) from public, anon;
grant execute on function public.survey_status(text), public.survey_contact_add(text, text, jsonb) to anon, authenticated;
grant execute on function public.survey_contacts_get(), public.survey_contact_set(uuid, text) to authenticated;
