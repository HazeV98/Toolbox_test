// Ponte tra i moduli di Toolbox e il lanciatore di Utility
import { getApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
export { isAdmin } from './index.js';
export const app = getApp();
export const auth = getAuth(app);

// Le classi usate dai moduli, ridisegnate con i colori di Utility
const CSS = `
:root{--accent-color:var(--primary);--text-primary:var(--text-main);--text-secondary:var(--text-muted);--border-soft:var(--border-color);--surface-color:var(--surface);--surface-light:var(--surface-hover);--surface-strong:var(--surface-hover);--background:var(--bg-color);--radius-sm:8px;--radius-md:12px}
.tb-finestra{width:min(960px,calc(100vw - 20px))!important;max-width:960px!important;height:92dvh;max-height:92dvh!important;display:flex;flex-direction:column;box-sizing:border-box;padding:16px!important;text-align:left}
.tb-testa{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.tb-corpo{flex:1;overflow:auto;min-height:0}
.modal-overlay.tb{z-index:7500}
.modal-overlay.tb:not(.hidden){display:flex}
.toolbox-mod .hidden,.toolbox-mod.hidden{display:none!important}
:where(.toolbox-mod) .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:10px 16px;border-radius:12px;border:1px solid var(--border-color);background:var(--surface-hover);color:var(--text-main);font:inherit;font-weight:700;cursor:pointer}
:where(.toolbox-mod) .btn.primary{background:var(--primary);border-color:var(--primary);color:#fff}
:where(.toolbox-mod) .btn.outline{background:transparent}
:where(.toolbox-mod) .btn.danger{background:var(--danger);border-color:var(--danger);color:#fff}
:where(.toolbox-mod) .icon-btn,.tb-testa .icona-head{background:none;border:0;padding:6px;border-radius:50%;color:var(--text-muted);cursor:pointer}
:where(.toolbox-mod) :is(.input-select,input:not([type=checkbox],[type=radio],[type=color],[type=range]),select,textarea){box-sizing:border-box;padding:10px 12px;border:1px solid var(--border-color);border-radius:10px;background:var(--surface);color:var(--text-main);font:inherit;max-width:100%}
:where(.toolbox-mod) .input-group{display:flex;align-items:center;gap:8px;margin-bottom:10px}
:where(.toolbox-mod) .input-group>input{flex:1;min-width:0}
:where(.toolbox-mod) .modal-header{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px}
:where(.toolbox-mod) .selectable-chip{padding:8px 12px;border:1px solid var(--border-color);border-radius:20px;cursor:pointer}
:where(.toolbox-mod) .selectable-chip.selected{background:var(--primary);border-color:var(--primary);color:#fff}
:where(.toolbox-mod) .loader{width:28px;height:28px;margin:20px auto;border:3px solid var(--border-color);border-top-color:var(--primary);border-radius:50%;animation:tb-gira .8s linear infinite}
@keyframes tb-gira{to{transform:rotate(360deg)}}
`;
document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0">`);
document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);

// Crea una sola volta la finestra del modulo (i listener restano attivi)
export async function apriModulo(id, titolo, init) {
    if (document.getElementById(`modal-${id}-main`)) return;
    document.body.insertAdjacentHTML('beforeend', `<div id="modal-${id}-main" class="modal-overlay" style="display:flex"><div class="modal-content tb-finestra"><div class="tb-testa"><h3 style="margin:0">${titolo}</h3><button class="icona-head" aria-label="Chiudi"><i class="fa-solid fa-xmark"></i></button></div><div class="tb-corpo toolbox-mod"></div></div></div>`);
    const modale = document.getElementById(`modal-${id}-main`);
    modale.querySelector('.icona-head').onclick = () => { modale.style.display = 'none'; };
    const prima = new Set(document.body.children);
    try {
        await init(modale.querySelector('.tb-corpo'));
    } catch (e) {
        console.error(e);
        modale.remove();
        return alert(`Errore nell'apertura di ${titolo}.`);
    }
    // finestre e messaggi che il modulo ha aggiunto fuori dal contenitore
    [...document.body.children].filter(el => !prima.has(el)).forEach(el => el.classList.add('toolbox-mod'));
    document.querySelectorAll('.toolbox-mod .modal-overlay.hidden, .modal-overlay.toolbox-mod.hidden').forEach(el => el.classList.add('tb'));
}
