/** Email sign-in through Supabase Auth: it sends a six-digit code and checks it. The game server never sees the code. */
import { PROJECT, PUBLIC_KEY } from './door';

const AUTH = `https://${PROJECT}.supabase.co/auth/v1`, head = { 'content-type': 'application/json', apikey: PUBLIC_KEY };
export const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
/** Inside a private Claude page the internet is closed, so email cannot work there; in the app and on the web it can. */
export const emailPossible = () => !(window as unknown as { claude?: unknown }).claude;
export async function sendCode(email: string): Promise<'sent' | 'slow' | 'offline' | 'bad'> {
  try { const r = await fetch(`${AUTH}/otp`, { method: 'POST', headers: head, body: JSON.stringify({ email: email.trim().toLowerCase(), create_user: true }), signal: AbortSignal.timeout(15000) }); return r.ok ? 'sent' : r.status === 429 ? 'slow' : 'bad'; } catch { return 'offline'; }
}
/** Gives the checked sign-in (a short-lived pass) or null when the code is wrong or old. */
export async function checkCode(email: string, code: string): Promise<string | null> {
  try { const r = await fetch(`${AUTH}/verify`, { method: 'POST', headers: head, body: JSON.stringify({ type: 'email', email: email.trim().toLowerCase(), token: code.replace(/\D/g, '') }), signal: AbortSignal.timeout(15000) }); if (!r.ok) return null; const j = await r.json(); return typeof j.access_token === 'string' ? j.access_token : null; } catch { return null; }
}
