import { S } from '../core/store.js';
import { sum, r, today } from '../core/utils.js';
import { occurrences } from './schedule.js';
export const currency = x => x?.currency || 'ARS';
export const currencies = ['ARS','USD'];
export const acc = id => S.accounts.find(a => a.id === id), cat = id => S.cats.find(c => c.id === id) || { name:'Sin categoría',icon:'•',color:'#999999' }, liquid = a => ['bank','cash','wallet'].includes(a.type), isCard = id => acc(id)?.type === 'card';
export function cardRows(id, cur='ARS', end='2099-12-31') { return occurrences(end).filter(x=>x.kind==='purchase' && x.account===id && currency(x)===cur); }
export function debt(id, cur='ARS') { return sum(cardRows(id,cur).map(x=>x.amount)); }
export function balance(a, cur='ARS') { if (!a) return 0; if(a.type==='card') return -debt(a.id,cur); return r((currency(a)===cur?a.initial:0)+sum(S.moves.filter(x=>x.date<=today&&currency(x)===cur).map(x=>x.type==='transfer'?(x.to===a.id?x.amount:0)-(x.account===a.id?x.amount:0):x.account===a.id?(x.type==='in'?x.amount:-x.amount):0))); }
export function cash(cur='ARS') { return sum(S.accounts.filter(liquid).map(a=>balance(a,cur))); }
export function balancesText(a,format) { return currencies.filter(c=>c==='ARS'||balance(a,c)!==0).map(c=>format(balance(a,c),c)).join(' · '); }
