import { S } from "../core/store.js";
import { sum, r, today } from "../core/utils.js";
import { occurrences } from "./schedule.js";
export const acc = id => S.accounts.find(a => a.id === id), cat = id => S.cats.find(c => c.id === id) || { name: 'Sin categoría', icon: '•', color: '#999999' }, liquid = a => ['bank', 'cash', 'wallet'].includes(a.type), isCard = id => acc(id)?.type === 'card';
export function debt(id) { return sum(occurrences('2099-12-31').filter(x => x.kind === 'purchase' && x.account === id).map(x => x.amount)); }
export function balance(a) { if (a.type === 'card')
    return -debt(a.id); return r(a.initial + sum(S.moves.filter(x => x.date <= today).map(x => x.type === 'transfer' ? (x.to === a.id ? x.amount : 0) - (x.account === a.id ? x.amount : 0) : x.account === a.id ? (x.type === 'in' ? x.amount : -x.amount) : 0))); }
export function cash() { return sum(S.accounts.filter(liquid).map(balance)); }
