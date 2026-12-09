import { S } from "../core/store.js";
import { dt, day, startMonth, endMonth } from "../core/utils.js";
import { period, anchor, customFrom, customTo, kind, filter, reportCurrency } from "../core/view-state.js";
export function range() { if (period === 'custom')
    return [customFrom, customTo]; if (period === 'day')
    return [anchor, anchor]; if (period === 'week') {
    let d = dt(anchor).getDay();
    let a = day(anchor, -((d + 6) % 7));
    return [a, day(a, 6)];
} if (period === 'year')
    return [anchor.slice(0, 4) + '-01-01', anchor.slice(0, 4) + '-12-31']; return [startMonth(anchor), endMonth(anchor)]; }
export function statsRows() { let [a, b] = range(); let base = S.moves.filter(x => (x.currency || 'ARS') === reportCurrency && x.type === kind && !x.cardPay && x.date >= a && x.date <= b && (filter === 'all' || x.account === filter)); if (kind === 'out')
    base.push(...S.plans.filter(p => (p.currency || 'ARS') === reportCurrency && p.kind === 'purchase' && p.purchaseDate >= a && p.purchaseDate <= b && (filter === 'all' || p.account === filter)).map(p => ({ ...p, date: p.purchaseDate }))); return base; }
