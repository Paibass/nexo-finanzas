import { today, startMonth } from "./utils.js";
export let current = 'home', filter = 'all', kind = 'out', period = 'month', anchor = today, customFrom = startMonth(today), customTo = today, moveFilter = 'all';
export function setCurrent(v) { current = v; }
export function setFilter(v) { filter = v; }
export function setKind(v) { kind = v; }
export function setPeriod(v) { period = v; }
export function setAnchor(v) { anchor = v; }
export function setCustomFrom(v) { customFrom = v; }
export function setCustomTo(v) { customTo = v; }
export function setMoveFilter(v) { moveFilter = v; }

export let reportCurrency = 'ARS';
export function setReportCurrency(v) { reportCurrency = v === 'USD' ? 'USD' : 'ARS'; }
