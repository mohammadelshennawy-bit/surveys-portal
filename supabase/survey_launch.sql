-- =====================================================================
--  مرحلة التجربة ثم التشغيل الفعلي — مشروع mishkatapps-budget
--  شغّل الملف كاملًا مرة واحدة بعد ملفي الاستبيان والتواصل. يمكن تكراره، ولا يمسح أي بيانات وقت التشغيل.
--  المسح لا يحدث إلا بضغطة المدير، ويخص بيانات التجربة وحدها.
-- =====================================================================
alter table public.survey_programs add column if not exists pilot_until timestamptz;      -- نهاية التجربة، وnull يعني حتى يبدأ المدير بنفسه
alter table public.survey_contacts add column if not exists phase text not null default 'pilot' check (phase in ('pilot', 'main'));

-- إذا انتهى موعد التجربة يبدأ التشغيل الفعلي وحده. لا يمسح شيئًا
create or replace function public.survey_roll()
returns void language sql security definer set search_path = public as $$
  update survey_programs set phase = 'main', pilot_until = null, updated_at = now() where phase = 'pilot' and pilot_until <= now();
$$;

create or replace function public.survey_status(p_code text default null)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('contacts', true,
    'programs', coalesce((select json_agg(json_build_object('program', program, 'emp', emp_open, 'stu', stu_open, 'content', content, 'rev', rev, 'contact', contact,
      'phase', case when phase = 'pilot' and pilot_until <= now() then 'main' else phase end, 'pilot_until', pilot_until) order by program) from survey_programs where visible), '[]'::json),
    'used', coalesce((select to_json(answered) from survey_invites where code = upper(p_code)), '[]'::json));
$$;

create or replace function public.survey_submit(p_program text, p_form text, p_cid uuid, p_answers jsonb, p_src text default null,
  p_code text default null, p_secs int default null, p_version int default null)
returns json language plpgsql security definer set search_path = public as $$
declare v survey_programs; i survey_invites;
begin
  perform survey_roll();
  select * into v from survey_programs where program = p_program;
  if v.program is null or not v.visible or not (case p_form when 'emp' then v.emp_open when 'stu' then v.stu_open else false end) then
    return json_build_object('ok', false, 'reason', 'closed'); end if;
  if p_cid is null or p_answers is null or jsonb_typeof(p_answers) <> 'object' or p_answers = '{}'::jsonb or length(p_answers::text) > 20000 then
    return json_build_object('ok', false, 'reason', 'invalid'); end if;
  perform pg_advisory_xact_lock(hashtext('survey_submit'));
  if exists (select 1 from survey_responses where program = p_program and form = p_form and cid = p_cid) then return json_build_object('ok', true); end if;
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

create or replace function public.survey_contact_add(p_program text, p_form text, p_data jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare v_name text := left(trim(coalesce(p_data->>'name', '')), 80); v_phone text := nullif(left(regexp_replace(coalesce(p_data->>'phone', ''), '[^0-9+]', '', 'g'), 20), '');
  v_email text := nullif(left(lower(trim(coalesce(p_data->>'email', ''))), 120), ''); v_org text := nullif(left(trim(coalesce(p_data->>'org', '')), 160), ''); v_wants text[]; v_phase text;
begin
  perform survey_roll();
  select phase into v_phase from survey_programs where program = p_program and visible;
  if p_form is null or p_form not in ('emp', 'stu') or v_phase is null then return json_build_object('ok', false, 'reason', 'closed'); end if;
  if length(v_name) < 2 or (v_phone is null and v_email is null) or (v_phone is not null and length(v_phone) < 8) or (v_email is not null and v_email not like '%_@_%.__%') then return json_build_object('ok', false, 'reason', 'invalid'); end if;
  if jsonb_typeof(p_data->'wants') = 'array' then select array_agg(distinct x) into v_wants from jsonb_array_elements_text(p_data->'wants') x where x in ('open', 'meet', 'results', 'coop'); end if;
  perform pg_advisory_xact_lock(hashtext('survey_contact_add'));
  if (select count(*) from survey_contacts where day = (now() at time zone 'Africa/Cairo')::date) >= 1000 then return json_build_object('ok', false, 'reason', 'busy'); end if;
  if exists (select 1 from survey_contacts where program = p_program and form = p_form and phase = v_phase and (phone = v_phone or email = v_email)) then return json_build_object('ok', true); end if;
  insert into survey_contacts (program, form, name, phone, email, org, wants, lang, phase) values (p_program, p_form, v_name, v_phone, v_email, v_org, coalesce(v_wants, '{}'), case when p_data->>'lang' = 'en' then 'en' else 'ar' end, v_phase);
  return json_build_object('ok', true);
end $$;

create or replace function public.survey_admin_get()
returns json language plpgsql volatile security definer set search_path = public as $$
declare who text := public.survey_access();
begin
  if who is null then raise exception 'not_owner'; end if;
  perform survey_roll();
  if who = 'viewer' then       -- دون أسماء الجهات ودون الدعوات
    return json_build_object('programs', (select json_agg(s order by s.program) from survey_programs s), 'invites', '[]'::json, 'viewers', '[]'::json,
      'responses', coalesce((select json_agg(r order by r.at desc) from (select id, program, form, answers - 'org' as answers, source, secs, version, phase, at, excluded from survey_responses) r), '[]'::json));
  end if;
  return json_build_object(
    'viewers', coalesce((select json_agg(email order by email) from survey_viewers), '[]'::json),
    'programs', (select json_agg(s order by s.program) from survey_programs s),
    'responses', coalesce((select json_agg(r order by r.at desc) from (select id, program, form, answers, source, secs, version, phase, at, excluded from survey_responses) r), '[]'::json),
    'invites', coalesce((select json_agg(i order by i.created_at desc, i.org) from survey_invites i), '[]'::json));
end $$;

-- المرحلة: pilot مع آخر يوم للتجربة (أو null حتى يبدأ المدير بنفسه)، أو main للتشغيل الفعلي
create or replace function public.survey_admin_phase(p_program text, p_phase text, p_day date default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  if p_phase is null or p_phase not in ('pilot', 'main') then raise exception 'invalid_phase'; end if;
  if p_phase = 'pilot' and p_day < (now() at time zone 'Africa/Cairo')::date then raise exception 'past_date'; end if;
  update survey_programs set phase = p_phase, pilot_until = case when p_phase = 'pilot' and p_day is not null then (p_day + 1)::timestamp at time zone 'Africa/Cairo' end, updated_at = now() where program = p_program;
  return found;
end $$;

-- يمسح بيانات التجربة لهذا البرنامج وحدها. لا يمس إجابات التشغيل الفعلي
create or replace function public.survey_admin_clean(p_program text)
returns json language plpgsql security definer set search_path = public as $$
declare a int; b int;
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  delete from survey_responses where program = p_program and phase = 'pilot'; get diagnostics a = row_count;
  delete from survey_contacts where program = p_program and phase = 'pilot'; get diagnostics b = row_count;
  return json_build_object('responses', a, 'contacts', b);
end $$;

revoke execute on function public.survey_roll() from public, anon, authenticated;
revoke execute on function public.survey_admin_get(), public.survey_admin_phase(text, text, date), public.survey_admin_clean(text) from public, anon;
grant execute on function public.survey_admin_get(), public.survey_admin_phase(text, text, date), public.survey_admin_clean(text) to authenticated;
