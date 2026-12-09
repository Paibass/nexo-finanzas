import { sample } from "./seed.js";
const KEY = 'nexo.v03';
export let S;
try {
    S = JSON.parse(localStorage.getItem(KEY)) || sample();
}
catch {
    S = sample();
}
export let storageOK = true;
export function save() { try {
    localStorage.setItem(KEY, JSON.stringify(S));
}
catch {
    storageOK = false;
} }
export function replaceState(next) { S = next; }
const validCurrency=x=>x.currency===undefined||['ARS','USD'].includes(x.currency);
export function validBackup(s) { return !!s && ['accounts', 'cats', 'moves', 'plans', 'done'].every(k => Array.isArray(s[k])) && Number.isFinite(s.reserve) && (s.incomeOverride === null || Number.isFinite(s.incomeOverride)) && s.accounts.every(a => a && validCurrency(a) && typeof a.id === 'string' && typeof a.name === 'string' && ['bank', 'cash', 'wallet', 'fund', 'card'].includes(a.type) && Number.isFinite(a.initial)) && s.cats.every(c => c && typeof c.id === 'string' && typeof c.name === 'string' && ['in', 'out'].includes(c.type) && /^#[0-9a-f]{6}$/i.test(c.color)) && s.moves.every(m => m && validCurrency(m) && typeof m.id === 'string' && Number.isFinite(m.amount) && m.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(m.date)) && s.plans.every(p => p && validCurrency(p) && typeof p.id === 'string' && Number.isFinite(p.amount) && p.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(p.date) && (p.kind === 'repeat' || (p.kind === 'purchase' && Number.isInteger(p.count) && p.count >= 1 && p.count <= 60))) && s.done.every(k => typeof k === 'string'); }
