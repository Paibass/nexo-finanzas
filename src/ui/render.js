import { $ } from "../core/utils.js";
import { S, storageOK } from "../core/store.js";
import { setCurrent } from "../core/view-state.js";
import { renderHome } from "./home.js";
import { renderMoves } from "./moves.js";
import { renderAccounts } from "./accounts.js";
import { renderPlans } from "./plans.js";
import { renderSettings } from "./settings.js";
export function render() { $('demo').hidden = !S.demo; renderHome(); renderMoves(); renderAccounts(); renderPlans(); renderSettings(); $('storageWarning')?.remove(); if (!storageOK)
    $('demo').insertAdjacentHTML('afterend', '<p id="storageWarning" class="bad">No se pudo guardar localmente. Exportá tus datos antes de cerrar.</p>'); }
export function tab(t) { setCurrent(t); document.querySelectorAll('.screen').forEach(x => x.hidden = x.id !== t); document.querySelectorAll('#nav button').forEach(x => { x.classList.toggle('active', x.dataset.tab === t); if (x.dataset.tab === t)
    x.setAttribute('aria-current', 'page');
else
    x.removeAttribute('aria-current'); }); scrollTo(0, 0); }
