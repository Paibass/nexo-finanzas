import { esc, pretty, fmt } from "../core/utils.js";
import { cat, acc } from "../domain/accounts.js";
export function opt(items, selected) { return items.map(([v, n]) => `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(n)}</option>`).join(''); }
export function empty(t) { return `<div class="empty">${esc(t)}</div>`; }
export function icon(c) { return `<span class="bubble" style="background:${esc(c.color || '#34463a')}">${esc(c.icon || '•')}</span>`; }
export function row(x, actions = '') { let c = cat(x.cat); return `<div class="item">${icon(c)}<div class="info"><strong>${esc(x.label || x.name)}</strong><small>${pretty(x.date)} · ${esc(acc(x.account)?.name || '')} · ${esc(c.name)}</small></div><div class="right"><span class="amount ${x.type === 'in' ? 'good' : ''}">${x.type === 'in' ? '+' : x.type === 'transfer' ? '' : '−'}${fmt(x.amount,x.currency)}</span>${actions ? `<div class="actions">${actions}</div>` : ''}</div></div>`; }
export function btn(action, label, id = '', style = 'secondary tiny') { return `<button class="${style}" data-action="${action}" data-id="${esc(id)}">${label}</button>`; }
