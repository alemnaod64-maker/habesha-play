/**
 * The way to the game server. Every request goes to one database function, public.hp, which decides all amounts.
 * On a normal website and in the Android app the game asks it over the internet. Inside a private Claude page such requests
 * are blocked, so there the owner's own Supabase connection carries the same request.
 */
export const PROJECT = 'okuaulmqyzzcrdunyuhv';
/** Public by design: it only opens the one function that the game may call. */
export const PUBLIC_KEY = 'sb_publishable_bKvDgqRGXps6Qq9y3YlZ0Q_3NZ00Igi';
export interface Answer { ok?: Record<string, unknown>; error?: string; state?: unknown; catalog?: unknown; token?: string; [k: string]: unknown }
export interface Ask { action: string; token: string | null; key: string | null; body: object; pass?: string }
export type Door = (a: Ask) => Promise<Answer>;
interface Mcp { callTool(server: string, tool: string, input: object): Promise<{ payload?: unknown; content?: unknown }> }
interface ClaudePage { use(name: 'mcp'): Promise<Mcp | null> }

const web: Door = async ({ action, token, key, body, pass }) => {
  const r = await fetch(`https://${PROJECT}.supabase.co/rest/v1/rpc/hp`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: PUBLIC_KEY, ...(pass ? { authorization: `Bearer ${pass}` } : {}) }, body: JSON.stringify({ action, token, key, body }), signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json();
};
const toHex = (s: string) => Array.from(new TextEncoder().encode(s), (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (h: string) => new TextDecoder().decode(Uint8Array.from(h.match(/../g) ?? [], (b) => parseInt(b, 16)));
/** The request travels as plain hexadecimal digits, so nothing a player types can become part of the command. */
export const question = (a: Ask) => { const j = `convert_from(decode('${toHex(JSON.stringify(a))}','hex'),'utf8')::jsonb`; return `select 'HP1:'||encode(convert_to(public.hp(q->>'action',q->>'token',(q->>'key')::uuid,q->'body')::text,'utf8'),'hex')||':HP' as a from (select ${j} as q) t`; };
export const reply = (r: unknown): Answer => { const m = /HP1:([0-9a-f]+):HP/.exec(JSON.stringify(r)); if (!m) throw new Error('No answer'); return JSON.parse(fromHex(m[1])); };
const page: Door = async ({ pass: _pass, ...a }) => {
  const mcp = await (window as unknown as { claude: ClaudePage }).claude.use('mcp'); if (!mcp) return { error: 'page' };
  const send = () => mcp.callTool('Supabase', 'execute_sql', { project_id: PROJECT, query: question(a) });
  try { return reply(await send()); } catch (e) {
    const c = e as { code?: string; retryable?: boolean; retryAfterMs?: number }; if (c.code && ['not_in_manifest', 'approval_required', 'needs_reauth', 'server_not_connected', 'blocked_by_policy', 'not_granted', 'consent_required', 'selection_required'].includes(c.code)) return { error: 'page' };
    // Safe to repeat: the server answers the same key only once.
    if (!c.retryable) throw e; await new Promise((k) => setTimeout(k, Math.min(4000, c.retryAfterMs ?? 900))); return reply(await send());
  }
};
export const door: Door = (a) => ((window as unknown as { claude?: ClaudePage }).claude?.use ? page(a) : web(a));
