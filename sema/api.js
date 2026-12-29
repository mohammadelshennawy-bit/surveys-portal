/* الاتصال بقاعدة البيانات (Supabase). كل الحماية في دوال القاعدة: supabase/program_survey.sql */
(function (root) {
  'use strict';
  const URL_ = 'https://uakmtakkctlkjvuityug.supabase.co', KEY = 'sb_publishable_qHWTZdtAJgTlYMmYuGq2mA_6nE8nX-J';
  async function call(fn, args) {
    const r = await fetch(URL_ + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    if (!r.ok) throw new Error('http ' + r.status); return r.json();
  }
  root.SurveyApi = {
    status: code => call('survey_status', { p_code: code || null }),
    submit: x => call('survey_submit', { p_program: x.program, p_form: x.form, p_cid: x.cid, p_answers: x.answers, p_src: x.src, p_code: x.code, p_secs: x.secs, p_version: x.version }),
    person: x => call('survey_contact_add', { p_program: x.program, p_form: x.form, p_data: x.data }) };
  root.SurveyAdminApi = function () {
    const sb = root.supabase.createClient(URL_, KEY, { auth: { storageKey: 'programs-admin', persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
    const rpc = async (n, a) => { const { data, error } = await sb.rpc(n, a || {}); if (error) throw new Error(error.message); return data; };
    return { sb, access: async () => { try { return await rpc('survey_access'); } catch (e) { return await rpc('is_app_owner') ? 'owner' : null; } },
      viewer: (e, on) => rpc('survey_viewer_set', { p_email: e, p_on: on }), get: () => rpc('survey_admin_get'),
      people: () => rpc('survey_contacts_get'), phase: (p, ph, day) => rpc('survey_admin_phase', { p_program: p, p_phase: ph, p_day: day || null }), clean: p => rpc('survey_admin_clean', { p_program: p }), person: (id, a) => rpc('survey_contact_set', { p_id: id, p_action: a }),
      set: (p, x) => rpc('survey_admin_set', { p_program: p, p_set: x }), show: list => rpc('survey_admin_show', { p_programs: list }),
      content: (p, c) => rpc('survey_admin_content', { p_program: p, p_content: c }),
      exclude: (id, v) => rpc('survey_admin_exclude', { p_id: id, p_excluded: v }), invite: rows => rpc('survey_invite_add', { p_rows: rows }), sent: id => rpc('survey_invite_sent', { p_id: id }), uninvite: id => rpc('survey_invite_delete', { p_id: id }) };
  };
})(window);
