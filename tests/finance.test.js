import test from 'node:test';
import assert from 'node:assert/strict';
import { replaceState, validBackup, save } from '../src/core/store.js';
import { blank } from '../src/core/seed.js';
import { today, month, startMonth } from '../src/core/utils.js';
import { occurrences, firstDue } from '../src/domain/schedule.js';
import { balance, debt, cash } from '../src/domain/accounts.js';
import { capacity } from '../src/domain/forecast.js';
let s;
function setup() { s = blank(); s.accounts = [{ id: 'bank', name: 'Banco', type: 'bank', initial: 100000 }, { id: 'card', name: 'Visa', type: 'card', initial: 0, limit: 500000, close: 25, due: 5 }, { id: 'fund', name: 'Fondo', type: 'fund', initial: 30000 }]; replaceState(s); }
test('Cuotas conservan el importe hasta el centavo', () => { setup(); s.plans.push({ id: 'p', kind: 'purchase', type: 'out', account: 'card', date: today, count: 3, amount: 100.01 }); let rows = occurrences(month(today, 3)); assert.deepEqual(rows.map(x => x.amount), [33.34, 33.34, 33.33]); assert.equal(debt('card'), 100.01); });
test('Pago de tarjeta reduce deuda y saldo sin duplicar el consumo', () => { setup(); s.plans.push({ id: 'p', kind: 'purchase', type: 'out', account: 'card', date: today, count: 2, amount: 60000 }); assert.equal(cash(), 100000); assert.equal(debt('card'), 60000); s.done.push('p:0'); s.moves.push({ id: 'm', type: 'out', cardPay: true, account: 'bank', amount: 30000, date: today }); assert.equal(cash(), 70000); assert.equal(balance(s.accounts[1]), -30000); });
test('Transferencia a fondo no altera patrimonio, reduce liquidez', () => { setup(); s.moves.push({ type: 'transfer', account: 'bank', to: 'fund', amount: 20000, date: today }); assert.equal(cash(), 80000); assert.equal(balance(s.accounts[2]), 50000); });
test('Recurrencias mensuales conservan día original y respetan pagos', () => { setup(); s.plans.push({ id: 'r', kind: 'repeat', type: 'out', account: 'bank', date: '2024-01-31', freq: 'monthly', amount: 100 }); s.done = ['r:0']; assert.deepEqual(occurrences('2024-03-31').map(x => x.date), ['2024-02-29', '2024-03-31']); });
test('Vencimiento toma en cuenta cierre de tarjeta', () => { assert.equal(firstDue('2026-12-24', { close: 25, due: 5 }), '2027-01-05'); assert.equal(firstDue('2026-12-26', { close: 25, due: 5 }), '2027-02-05'); });
test('Pronóstico distingue ingreso futuro de liquidez y excluye fondos', () => { setup(); s.incomeOverride = 50000; s.reserve = 20000; s.plans.push({ id: 'r', kind: 'repeat', type: 'out', account: 'bank', date: today, freq: 'once', amount: 10000 }); const q = capacity(); assert.equal(q.safe, 70000); assert.equal(q.raw, 120000); assert.equal(q.forecastOK, true); });
test('Valida respaldo y conserva estado en almacenamiento', () => { setup(); assert.equal(validBackup(s), true); assert.equal(validBackup({ ...s, accounts: [{ name: 'mal' }] }), false); const memory = new Map(); globalThis.localStorage = { setItem: (k, v) => memory.set(k, v) }; save(); assert.deepEqual(JSON.parse(memory.get('nexo.v03')), s); });
