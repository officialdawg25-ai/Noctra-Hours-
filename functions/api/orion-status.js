// Read-only status for Orion Ventures (Rigel). Counts only: no names, emails or message text.
// Needs ORION_STATUS_TOKEN (32+ characters), SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

function sameText(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export async function onRequestGet({ request, env }) {
  const token = env.ORION_STATUS_TOKEN || '';
  if (token.length < 32 || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not_configured' }, 503);
  if (!sameText(request.headers.get('authorization') || '', 'Bearer ' + token)) return json({ error: 'unauthorized' }, 401);

  const base = env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/';
  const count = async (path) => {
    const res = await fetch(base + path, { method: 'HEAD', headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, prefer: 'count=exact' } });
    const total = Number((res.headers.get('content-range') || '').split('/')[1]);
    if (!res.ok || !Number.isFinite(total)) throw new Error('count_failed');
    return total;
  };
  try {
    const stale = new Date(Date.now() - 48 * 3600_000).toISOString();
    const [all, open, waiting] = await Promise.all([
      count('project_enquiries?select=id'),
      count('project_enquiries?select=id&status=in.(new,received)'),
      count('project_enquiries?select=id&status=in.(new,received)&created_at=lt.' + encodeURIComponent(stale)),
    ]);
    return json({
      generated_at: new Date().toISOString(),
      metrics: [
        { key: 'enquiries_total', label: 'Enquiries to date', value: all, unit: '' },
        { key: 'enquiries_new', label: 'New enquiries', value: open, unit: '' },
      ],
      issues: waiting ? [{ key: 'enquiries_waiting', severity: 'warning', title: 'Enquiries waiting more than two days', detail: waiting + ' enquiries are still marked new after 48 hours.' }] : [],
    });
  } catch {
    return json({ error: 'data_unavailable' }, 502);
  }
}
