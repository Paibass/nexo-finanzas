import { S } from "../core/store.js";
import { month, day, dt } from "../core/utils.js";
export function occurrences(end, onlyPending = true) { let rows = []; for (let p of S.plans) {
    let max = p.kind === 'purchase' ? p.count : p.freq === 'once' ? 1 : 1200;
    for (let i = 0; i < max; i++) {
        let date = p.kind === 'purchase' ? month(p.date, i, p.dueDay || dt(p.date).getDate()) : p.freq === 'weekly' ? day(p.date, i * 7) : p.freq === 'yearly' ? month(p.date, i * 12) : month(p.date, i);
        if (date > end)
            break;
        let key = p.id + ':' + i;
        if (onlyPending && S.done.includes(key))
            continue;
        let cents = Math.round(p.amount * 100), amount = p.kind === 'purchase' ? (Math.floor(cents / p.count) + (i < cents % p.count ? 1 : 0)) / 100 : p.amount;
        rows.push({ ...p, date, key, amount, label: p.name + (p.kind === 'purchase' ? ` · ${i + 1}/${p.count}` : '') });
    }
} return rows.sort((a, b) => a.date.localeCompare(b.date)); }
export function firstDue(date, a) { let close = month(date, 0, a.close); if (date > close)
    close = month(date, 1, a.close); let due = month(close, 0, a.due); return due <= close ? month(close, 1, a.due) : due; }
