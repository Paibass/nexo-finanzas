import { $, uid, fmt, today, day, month } from "./core/utils.js";
import { S, save, replaceState, validBackup } from "./core/store.js";
import { blank } from "./core/seed.js";
import { filter, period, anchor, setFilter, setKind, setPeriod, setMoveFilter, setAnchor, setCustomFrom, setCustomTo, setReportCurrency } from "./core/view-state.js";
import { registerOccurrence } from "./domain/transactions.js";
import { occurrences } from "./domain/schedule.js";
import { open, chooseCategory } from "./ui/forms.js";
import { render, tab } from "./ui/render.js";
import { renderHome } from "./ui/home.js";
import { renderMoves } from "./ui/moves.js";
$('close').onclick = () => $('modal').close();
$('quick').onclick = () => $('quickMenu').showModal();
$('quickClose').onclick = () => $('quickMenu').close();
$('quickMenu').addEventListener('click', e => { if (e.target.closest('[data-quick]')) {
    const action = e.target.closest('[data-quick]').dataset.quick;
    $('quickMenu').close();
    open(action);
} });
$('start').onclick = () => { if (confirm('¿Empezar sin los datos de ejemplo?')) {
    replaceState(blank());
    setFilter('all');
    save();
    render();
} };
document.addEventListener('click', e => { let b = e.target.closest('button'); if (!b)
    return; let { tab: t, kind: k, period: p, mfilter, choose, action: a, id } = b.dataset; if (b.dataset.currency) { setReportCurrency(b.dataset.currency); renderHome(); return; } if (t) {
    tab(t);
    return;
} if (k) {
    setKind(k);
    renderHome();
    return;
} if (p) {
    setPeriod(p);
    renderHome();
    return;
} if (mfilter) {
    setMoveFilter(mfilter);
    renderMoves();
    return;
} if (choose) {
    chooseCategory(choose);
    return;
} if (!a)
    return; if (['entry', 'edit', 'account', 'category', 'purchase', 'repeat', 'transfer', 'paycard'].includes(a)) {
    open(a, id);
    return;
} if (a === 'prev' || a === 'next') {
    let n = a === 'prev' ? -1 : 1;
    setAnchor(period === 'day' ? day(anchor, n) : period === 'week' ? day(anchor, n * 7) : month(anchor, n * (period === 'year' ? 12 : 1)));
    renderHome();
    return;
} if (a === 'prefs') {
    let v = $('override').value;
    S.reserve = Math.max(0, Number($('reserve').value) || 0);
    S.incomeOverride = v === '' ? null : Math.max(0, Number(v) || 0);
}
else if (a === 'delmove') {
    if (!confirm('¿Eliminar movimiento?'))
        return;
    let x = S.moves.find(x => x.id === id);
    S.done = S.done.filter(k => k !== x?.planKey && !x?.keys?.includes(k));
    S.moves = S.moves.filter(x => x.id !== id);
}
else if (a === 'delplan') {
    if (S.done.some(k => k.startsWith(id + ':'))) {
        alert('No se puede eliminar un compromiso con pagos registrados.');
        return;
    }
    if (!confirm('¿Eliminar compromiso y vencimientos futuros?'))
        return;
    let p=S.plans.find(x=>x.id===id); if(p?.planKey) S.done=S.done.filter(k=>k!==p.planKey);
    S.plans = S.plans.filter(x => x.id !== id);
}
else if (a === 'delaccount') {
    if (S.moves.some(x => x.account === id || x.to === id) || S.plans.some(x => x.account === id)) {
        alert('La cuenta tiene movimientos asociados.');
        return;
    }
    if (!confirm('¿Eliminar cuenta?'))
        return;
    S.accounts = S.accounts.filter(x => x.id !== id);
    if (filter === id)
        setFilter('all');
}
else if (a === 'delcat') {
    if (S.moves.some(x => x.cat === id) || S.plans.some(x => x.cat === id)) {
        alert('La categoría tiene movimientos asociados.');
        return;
    }
    if (!confirm('¿Eliminar categoría?'))
        return;
    S.cats = S.cats.filter(x => x.id !== id);
}
else if (a === 'settle') {
    let x = occurrences(month(today, 6)).find(x => x.key === id);
    if (!x || !confirm('¿Registrar ' + x.name + ' hoy por ' + fmt(x.amount,x.currency) + '?'))
        return;
    try { registerOccurrence(x); } catch(err) { alert(err.message); return; }
}
else if (a === 'reset') {
    if (!confirm('¿Borrar todos los datos?'))
        return;
    replaceState(blank());
    setFilter('all');
}
else if (a === 'export') {
    let link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
    link.download = 'nexo-v05-respaldo.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    return;
}
else if (a === 'import') {
    $('importFile').click();
    return;
}
else
    return; save(); render(); });
document.addEventListener('change', async (e) => { let t = e.target; if (t.id === 'accountFilter') {
    setFilter(t.value);
    renderHome();
} if (t.id === 'from') {
    setCustomFrom(t.value);
    renderHome();
} if (t.id === 'to') {
    setCustomTo(t.value);
    renderHome();
} if (t.id === 'importFile' && t.files[0]) {
    try {
        let s = JSON.parse(await t.files[0].text());
        if (!validBackup(s))
            throw Error('invalid backup');
        if (!confirm('¿Reemplazar los datos actuales por el respaldo?'))
            return;
        replaceState(s);
        setFilter('all');
        save();
        render();
    }
    catch {
        alert('El archivo no es un respaldo válido de Nexo.');
    }
} });
save();
render();
if ('serviceWorker' in navigator)
    navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(console.warn);
