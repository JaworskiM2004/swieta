// Rozmowa z Supabase (REST, bez biblioteki). Klucz anon jest publiczny, zapis tylko przez funkcje dd_*.
const URL = 'https://trzqhiimdoqexfunqpan.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRyenFoaWltZG9xZXhmdW5xcGFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMwNTM1ODgsImV4cCI6MjEwODYyOTU4OH0.oUPFrF_FHTfvV55K09FHvyPMFy_cwbajjM12pl9DG8U';
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

async function rpc(fn, args) {
  const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H, body: JSON.stringify(args) });
  const txt = await r.text();
  if (!r.ok) { let m = txt; try { m = JSON.parse(txt).message; } catch {} throw new Error(m || r.statusText); }
  return txt ? JSON.parse(txt) : null;
}
export const createRoom = (name, mode) => rpc('dd_create', { p_name: name, p_mode: mode });
export const joinRoom = (code, name) => rpc('dd_join', { p_code: code.toUpperCase(), p_name: name });
export const nextRound = (code, round) => rpc('dd_next', { p_code: code, p_round: round });
export const reveal = (code, round) => rpc('dd_reveal', { p_code: code, p_round: round });
export const submit = (code, round, player, png) => rpc('dd_draw', { p_code: code, p_round: round, p_player: player, p_png: png });
export const state = (code, player) => rpc('dd_state', { p_code: code, p_player: player || null });
export const leave = (code, player) => rpc('dd_leave', { p_code: code, p_player: player });
export async function drawings(code, round) {
  const r = await fetch(`${URL}/rest/v1/dd_drawings?room=eq.${encodeURIComponent(code)}&round=eq.${round}&select=player,png`, { headers: H });
  if (!r.ok) throw new Error(r.statusText);
  return r.json();
}
