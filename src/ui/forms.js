import { $, uid, esc, fmt, r, dt, today, pretty, sum } from "../core/utils.js";
import { S, save } from "../core/store.js";
import { acc, liquid, isCard } from "../domain/accounts.js";
import { firstDue, occurrences } from "../domain/schedule.js";
import { opt } from "./components.js";
import { render } from "./render.js";
let mode = '', editing = '', chosen = '';
const form = $('form'), fields = $('fields'), field = (name, label, type = 'text', value = '', attrs = '') => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`, select = (name, label, items, v) => `<label>${label}<select name="${name}">${opt(items, v)}</select></label>`, accountOptions = (test) => S.accounts.filter(test).map(a => [a.id, a.name]), amountField = (v = '', label = 'Importe ARS') => field('amount', label, 'number', v, 'required min="0.01" step="0.01"'), dateField = (v = today, max = '') => field('date', 'Fecha', 'date', v, `required ${max ? 'max="' + max + '"' : ''}`), typeField = v => select('type', 'Tipo', [['out', 'Gasto'], ['in', 'Ingreso']], v), catsField = () => '<div class="muted" style="font-size:13px">Categoría</div><div id="catGrid" class="category-grid"></div>', noncard = a => a.type !== 'card';
function refreshCats() { if (!$('catGrid'))
    return; let type = form.elements.type?.value || 'out', cats = S.cats.filter(c => c.type === type); if (!cats.some(c => c.id === chosen))
    chosen = ''; $('catGrid').innerHTML = cats.map(c => `<button type="button" data-choose="${esc(c.id)}" class="${c.id === chosen ? 'selected' : ''}"><b style="background:${esc(c.color)}">${esc(c.icon)}</b>${esc(c.name)}</button>`).join('') || '<small>Creá una categoría en Ajustes.</small>'; if (form.elements.regular)
    form.elements.regular.closest('label').hidden = type !== 'in'; }
export function open(m, id = '') { if (['entry', 'purchase', 'repeat', 'transfer', 'paycard'].includes(m)) {
    const eligible = S.accounts.filter(m === 'purchase' ? a => a.type === 'card' : m === 'paycard' ? liquid : noncard);
    if (!eligible.length) {
        alert(m === 'purchase' ? 'Primero creá una tarjeta de crédito.' : 'Primero creá una cuenta.');
        return open('account');
    }
    if (m === 'transfer' && eligible.length < 2) {
        alert('Necesitás dos cuentas para transferir.');
        return open('account');
    }
} mode = m; editing = id; chosen = ''; let a = S.accounts.find(x => x.id === id), c = S.cats.find(x => x.id === id), x = S.moves.find(x => x.id === id); $('error').textContent = ''; $('submit').textContent = 'Guardar'; let title = '', html = ''; if (m === 'entry' || m === 'edit') {
    title = x ? 'Editar movimiento' : 'Nuevo movimiento';
    chosen = x?.cat || '';
    html = typeField(x?.type || 'out') + amountField(x?.amount) + select('account', 'Cuenta', accountOptions(noncard), x?.account) + catsField() + dateField(x?.date || today, today) + field('name', 'Descripción', 'text', x?.name || '', 'required maxlength="100"') + `<label style="display:flex;gap:8px;align-items:center"><input style="width:auto;margin:0" type="checkbox" name="regular" ${x?.regular ? 'checked' : ''}>Ingreso habitual para la proyección</label>` + field('note', 'Comentario', 'text', x?.note || '') + field('tags', 'Etiquetas (separadas por coma)', 'text', x?.tags || '');
}
else if (m === 'account') {
    title = a ? 'Editar cuenta' : 'Nueva cuenta';
    html = field('name', 'Nombre', 'text', a?.name || '', 'required maxlength="60"') + select('type', 'Tipo', [['bank', 'Banco'], ['cash', 'Efectivo'], ['wallet', 'Billetera virtual'], ['fund', 'Fondo reservado'], ['card', 'Tarjeta de crédito']], a?.type || 'bank') + `<div id="noncardFields">${field('initial', 'Saldo inicial ARS', 'number', a?.initial || 0, 'step=".01" required')}</div><div id="cardFields">${field('last', 'Últimos 4 dígitos (opcional)', 'text', a?.last || '', 'maxlength="4" pattern="[0-9]{4}"')}${field('limit', 'Límite de compra', 'number', a?.limit || 0, 'min="0" step=".01" required')}${field('close', 'Día de cierre', 'number', a?.close || 25, 'min="1" max="31" required')}${field('due', 'Día de vencimiento', 'number', a?.due || 5, 'min="1" max="31" required')}<small>No ingreses números completos ni códigos de seguridad.</small></div>`;
}
else if (m === 'category') {
    title = c ? 'Editar categoría' : 'Nueva categoría';
    html = typeField(c?.type || 'out') + field('name', 'Nombre', 'text', c?.name || '', 'required maxlength="35"') + field('icon', 'Emoji o símbolo', 'text', c?.icon || '⭐', 'required maxlength="12"') + field('color', 'Color', 'color', c?.color || '#78ba70');
}
else if (m === 'purchase') {
    title = 'Compra con tarjeta';
    html = field('name', 'Descripción', 'text', '', 'required maxlength="100"') + select('account', 'Tarjeta', accountOptions(a => a.type === 'card')) + amountField('', 'Precio de contado') + field('count', 'Cantidad de cuotas', 'number', 1, 'required min="1" max="60" step="1"') + select('interest', 'Financiación', [['none', 'Sin interés'], ['percent', 'Con interés · recargo total %'], ['total', 'Con interés · monto final']], 'none') + `<div id="interestFields">${field('extra', 'Recargo total (%) o monto final', 'number', 0, 'min="0" step=".01"')}</div>` + catsField() + dateField(today, today) + field('dueDate', 'Primer vencimiento (editable)', 'date', today, 'required') + '<div class="panel" id="preview" style="padding:10px"></div>';
}
else if (m === 'repeat') {
    title = 'Programar movimiento';
    html = typeField('out') + field('name', 'Descripción', 'text', '', 'required maxlength="100"') + amountField() + select('account', 'Cuenta', accountOptions(noncard)) + catsField() + dateField() + select('freq', 'Frecuencia', [['monthly', 'Mensual'], ['weekly', 'Semanal'], ['yearly', 'Anual'], ['once', 'Una vez']], 'monthly');
}
else if (m === 'transfer') {
    title = 'Transferencia entre cuentas';
    html = select('account', 'Desde', accountOptions(noncard)) + select('to', 'Hacia', accountOptions(noncard)) + amountField() + dateField(today, today) + field('name', 'Descripción', 'text', 'Transferencia', 'required');
}
else if (m === 'paycard') {
    title = 'Pagar resumen';
    let [cid, date] = id.split('|'), rows = occurrences(date).filter(x => x.kind === 'purchase' && x.account === cid && x.date === date);
    html = `<p style="margin-bottom:12px">${esc(acc(cid)?.name)} · ${pretty(date)}<br><strong>${fmt(sum(rows.map(x => x.amount)))}</strong></p>` + select('account', 'Pagar desde', accountOptions(liquid)) + dateField(today, today);
}
else
    return; $('modalTitle').textContent = title; fields.innerHTML = html; refreshCats(); function dynamic() { if (m === 'account') {
    let card = form.elements.type.value === 'card';
    $('cardFields').hidden = !card;
    $('noncardFields').hidden = card;
    for (let el of $('cardFields').querySelectorAll('input'))
        el.disabled = !card;
    for (let el of $('noncardFields').querySelectorAll('input'))
        el.disabled = card;
} if (m === 'purchase') {
    let f = form.elements, cost = Number(f.amount.value), n = Number(f.count.value), v = Number(f.extra.value), t = f.interest.value, total = t === 'none' ? cost : t === 'percent' ? cost * (1 + v / 100) : v;
    $('interestFields').hidden = t === 'none';
    f.extra.disabled = t === 'none';
    f.extra.closest('label').firstChild.textContent = t === 'total' ? 'Monto final financiado' : 'Recargo total (%)';
    $('preview').innerHTML = `<small>Total financiado</small><div class="metric">${fmt(total || 0)}</div><small>${n || 1} cuota(s) de aprox. ${fmt(total / (n || 1) || 0)} · Interés: ${fmt((total - cost) || 0)}</small>`;
} } if (m === 'purchase') {
    let a = acc(form.elements.account.value);
    if (a)
        form.elements.dueDate.value = firstDue(today, a);
} form.oninput = e => { if (e.target.name === 'type')
    refreshCats(); if (m === 'purchase' && ['account', 'date'].includes(e.target.name)) {
    let a = acc(form.elements.account.value);
    if (a && form.elements.date.value)
        form.elements.dueDate.value = firstDue(form.elements.date.value, a);
} dynamic(); }; dynamic(); $('modal').showModal(); $('modal').scrollTop = 0; }
function fail(msg) { $('error').textContent = msg; }
form.onsubmit = e => { e.preventDefault(); let f = Object.fromEntries(new FormData(form)), amount = r(Number(f.amount)), a = acc(f.account), name = (f.name || '').trim(); if (['entry', 'edit', 'purchase', 'repeat', 'transfer'].includes(mode) && (!a || !name || !Number.isFinite(amount) || amount <= 0))
    return fail('Verificá la cuenta, el importe y la descripción.'); if (['entry', 'edit', 'purchase', 'repeat'].includes(mode) && !chosen)
    return fail('Elegí una categoría.'); if (mode === 'entry' || mode === 'edit') {
    let x = { id: editing || uid(), type: f.type, name, amount, account: f.account, cat: chosen, date: f.date, regular: f.type === 'in' && !!f.regular, note: f.note, tags: f.tags };
    if (mode === 'edit')
        S.moves = S.moves.map(y => y.id === editing ? x : y);
    else
        S.moves.push(x);
}
else if (mode === 'account') {
    if (!name)
        return fail('Ingresá un nombre.');
    let old = acc(editing), used = S.moves.some(x => x.account === editing || x.to === editing) || S.plans.some(x => x.account === editing);
    if (old && used && old.type !== f.type)
        return fail('No se puede cambiar el tipo de una cuenta con movimientos.');
    let x = { id: editing || uid(), name, type: f.type, initial: f.type === 'card' ? 0 : Number(f.initial), last: f.last, limit: Number(f.limit) || 0, close: Number(f.close) || 25, due: Number(f.due) || 5 };
    if (old)
        S.accounts = S.accounts.map(y => y.id === editing ? x : y);
    else
        S.accounts.push(x);
}
else if (mode === 'category') {
    if (!name || !f.icon.trim())
        return fail('Ingresá nombre e ícono.');
    let old = S.cats.find(c => c.id === editing);
    if (old && old.type !== f.type && (S.moves.some(x => x.cat === editing) || S.plans.some(x => x.cat === editing)))
        return fail('La categoría tiene movimientos asociados.');
    let x = { id: editing || uid(), type: f.type, name, icon: f.icon, color: f.color };
    if (old)
        S.cats = S.cats.map(y => y.id === editing ? x : y);
    else
        S.cats.push(x);
}
else if (mode === 'purchase') {
    let n = Number(f.count), total = r(f.interest === 'none' ? amount : f.interest === 'percent' ? amount * (1 + Number(f.extra) / 100) : Number(f.extra));
    if (!Number.isFinite(total) || !isCard(f.account) || !Number.isInteger(n) || n < 1 || n > 60 || total < amount || Math.round(total * 100) < n || f.dueDate < f.date)
        return fail('Revisá cuotas, interés y primer vencimiento.');
    S.plans.push({ id: uid(), kind: 'purchase', type: 'out', name, account: f.account, cat: chosen, date: f.dueDate, dueDay: dt(f.dueDate).getDate(), purchaseDate: f.date, amount: total, cash: amount, count: n, interest: f.interest });
}
else if (mode === 'repeat') {
    S.plans.push({ id: uid(), kind: 'repeat', type: f.type, name, amount, account: f.account, cat: chosen, date: f.date, freq: f.freq });
}
else if (mode === 'transfer') {
    if (f.account === f.to || !acc(f.to) || isCard(f.to) || isCard(f.account))
        return fail('Elegí dos cuentas diferentes que no sean tarjetas.');
    S.moves.push({ id: uid(), type: 'transfer', name, amount, account: f.account, to: f.to, date: f.date });
}
else if (mode === 'paycard') {
    if (!a || !liquid(a))
        return fail('Elegí una cuenta líquida.');
    let [cid, date] = editing.split('|'), rows = occurrences(date).filter(x => x.kind === 'purchase' && x.account === cid && x.date === date);
    if (!rows.length)
        return fail('El resumen ya está pagado.');
    let keys = rows.map(x => x.key);
    S.done.push(...keys);
    S.moves.push({ id: uid(), type: 'out', name: acc(cid).name, amount: sum(rows.map(x => x.amount)), account: f.account, date: f.date, cardPay: true, keys });
} save(); $('modal').close(); render(); };
export function chooseCategory(id) { chosen = id; refreshCats(); }
