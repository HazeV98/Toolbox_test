// ==========================================================================================
// MODULO ORARI (dati dal backend: orari_server.js)
// - initUIOrari(): inietta l'HTML/CSS delle modali
// - avviaMotoreOrari(): logica (funzioni esposte su window)
// ==========================================================================================

// ==========================================
// PARTE UI (ex ui_orari.js)
// ==========================================
export function initUIOrari() {
    const uiHTML = `
    <!-- MODALE ORARI NAVIGAZIONE -->
    <div id="modal-orari-main" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-orari-main')">
        <div class="modal-content" style="max-width: 440px; height: 85vh; display: flex; flex-direction: column; padding: 20px;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-orari-main')"></i>
            
            <h3 style="margin-top: 0; color: var(--primary); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; display:flex; align-items:center; gap:10px;">
                <i class="fa-regular fa-clock"></i> Orari Navigazione
            </h3>
            <div id="orari-content-area" style="flex: 1; overflow-y: auto; padding-right: 5px; display: flex; flex-direction: column; gap: 14px;">
            </div>
        </div>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', uiHTML);
} 

// ==========================================
// PARTE LOGICA
// ==========================================
const API = 'https://utilitybe.homeserver.foo'; // indirizzo del backend Utility
const CHIAVE_TOKEN = 'orari_token_admin';
const giorniScelti = new Set();
let meseVisto;
let uidCorrente = null;

const isoData = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const itData = (iso) => iso.split('-').reverse().join('/');

function isAdmin() {
    if (!uidCorrente) return false;
    try {
        const cache = JSON.parse(localStorage.getItem(`userDataCache_haze_${uidCorrente}`));
        return cache?.ruolo === 'admin';
    } catch (_) {
        return false;
    }
}

function el(tag, classe, testo) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (testo) e.textContent = testo;
    return e;
}

function icona(classi, colore) {
    const i = el('i', 'fa-solid ' + classi);
    i.style.cssText = `color:${colore}; font-size:20px;`;
    return i;
}

function messaggio(testo, errore) {
    const m = el('div', 'status-message', testo);
    if (errore) m.style.cssText = 'color:var(--danger); border-color:var(--danger-border); background:var(--danger-light);';
    return m;
}

async function chiamaAdmin(percorso, opzioni, tokenPassato) {
    let token = tokenPassato !== undefined
        ? tokenPassato
        : (localStorage.getItem(CHIAVE_TOKEN) || prompt('Token admin:'));
    if (!token || !token.trim()) throw new Error('Token necessario');
    token = token.trim();
    const res = await fetch(API + percorso, { ...opzioni, headers: { ...opzioni.headers, Authorization: 'Bearer ' + token } });
    const dati = await res.json().catch(() => ({}));
    if (res.status === 401) localStorage.removeItem(CHIAVE_TOKEN);
    if (!res.ok) throw new Error(dati.errore || `Errore ${res.status}`);
    localStorage.setItem(CHIAVE_TOKEN, token);
    return dati;
}

function rigaFile(id, titolo, sotto, classeIcona, colore, indice) {
    const riga = el('div', 'file-row');
    riga.style.animationDelay = `${indice * 0.03}s`;
    const apri = el('a', 'file-btn');
    apri.href = `${API}/api/orari/file/${encodeURIComponent(id)}`;
    apri.target = '_blank';
    apri.rel = 'noopener';
    apri.style.flex = '1';
    const testo = el('span', '', titolo);
    if (sotto) {
        const s = el('small', '', sotto);
        s.style.cssText = 'display:block; color:var(--text-muted); font-weight:400;';
        testo.appendChild(s);
    }
    apri.append(icona(classeIcona, colore), testo);
    const giu = el('a', 'download-btn');
    giu.href = apri.href + '?scarica=1';
    giu.title = 'Scarica';
    giu.style.cssText = 'display:flex; align-items:center; justify-content:center;';
    giu.appendChild(el('i', 'fa-solid fa-download'));
    riga.append(apri, giu);
    return riga;
}

function disegna(dati) {
    const area = document.getElementById('orari-content-area');
    if (!area) return;
    area.innerHTML = '';
    const admin = isAdmin();

    const rigaRt = el('div', 'file-row');
    const rt = el('a', 'file-btn');
    rt.href = 'https://oraritemporeale.actv.it/nav/stops/';
    rt.target = '_blank';
    rt.style.flex = '1';
    rt.append(icona('fa-satellite-dish', '#2ecc71'), ' Orari in tempo reale');
    rigaRt.appendChild(rt);
    area.appendChild(rigaRt);

    let n = 1;
    if (dati.extra.length) {
        area.appendChild(el('strong', '', 'Orari speciali'));
        const extra = [...dati.extra].sort((a, b) => b.validoOggi - a.validoOggi || a.giorni[0].localeCompare(b.giorni[0]));
        for (const x of extra) {
            const sotto = (x.validoOggi ? 'Valido oggi · ' : '') + x.giorni.map((g) => itData(g).slice(0, 5)).join(', ');
            const riga = rigaFile(x.id, x.nome, sotto, 'fa-calendar-day', '#e67e22', n++);
            if (admin) {
                const via = el('button', 'download-btn');
                via.title = 'Elimina (admin)';
                via.appendChild(el('i', 'fa-solid fa-trash'));
                via.onclick = async () => {
                    if (!confirm(`Eliminare "${x.nome}"?`)) return;
                    try { disegna(await chiamaAdmin('/api/orari/extra/' + x.id, { method: 'DELETE' })); }
                    catch (e) { alert(e.message); }
                };
                riga.appendChild(via);
            }
            area.appendChild(riga);
        }
        area.appendChild(el('strong', '', 'Orari di linea'));
    }

    if (dati.completo) area.appendChild(rigaFile('completo', 'PDF Orari Completo', '', 'fa-file-pdf', 'var(--danger)', n++));
    for (const l of dati.linee) {
        const nome = l.linea === 'People Mover' ? l.linea : 'Linea ' + l.linea.replace(/(\d)b$/, '$1/');
        area.appendChild(rigaFile(l.id, 'Orari ' + nome, '', 'fa-clock', 'var(--primary)', n++));
    }
    if (!dati.linee.length) area.appendChild(messaggio('Orari di linea non ancora scaricati. Riprova tra qualche minuto.'));

    if (dati.ultimaVerifica) {
        const info = el('small', '', 'Ultimo controllo: ' + new Date(dati.ultimaVerifica).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) + (dati.errore ? ' (con errori)' : ''));
        info.style.color = dati.errore ? 'var(--danger)' : 'var(--text-muted)';
        info.title = dati.errore || '';
        area.appendChild(info);
    }

    if (admin) {
        const aggiungi = el('button', 'folder-btn');
        aggiungi.append(icona('fa-plus', 'var(--primary)'), ' Aggiungi orario speciale');
        aggiungi.onclick = () => moduloAggiunta(dati);
        area.appendChild(aggiungi);
    }
}

function calendario(box) {
    box.innerHTML = '';
    const oggi = isoData(new Date());
    const anno = meseVisto.getFullYear(), mese = meseVisto.getMonth();

    const testa = el('div');
    testa.style.cssText = 'display:flex; justify-content:space-between; align-items:center;';
    const freccia = (simbolo, delta, etichetta) => {
        const b = el('button', 'back-btn', simbolo);
        b.type = 'button';
        b.ariaLabel = etichetta;
        b.onclick = () => { meseVisto = new Date(anno, mese + delta, 1); calendario(box); };
        return b;
    };
    testa.append(freccia('‹', -1, 'Mese precedente'), el('strong', '', meseVisto.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })), freccia('›', 1, 'Mese successivo'));

    const griglia = el('div');
    griglia.style.cssText = 'display:grid; grid-template-columns:repeat(7,1fr); gap:4px; text-align:center; margin-top:8px;';
    ['L', 'M', 'M', 'G', 'V', 'S', 'D'].forEach((g) => griglia.appendChild(el('small', '', g)));
    const vuoti = (new Date(anno, mese, 1).getDay() + 6) % 7;
    for (let i = 0; i < vuoti; i++) griglia.appendChild(el('span'));
    const fine = new Date(anno, mese + 1, 0).getDate();
    for (let g = 1; g <= fine; g++) {
        const iso = isoData(new Date(anno, mese, g));
        const b = el('button', '', String(g));
        b.type = 'button';
        b.disabled = iso < oggi;
        const stile = () => {
            const si = giorniScelti.has(iso);
            b.ariaPressed = String(si);
            b.style.cssText = `padding:8px 0; border-radius:8px; border:1px solid var(--border-color); cursor:pointer; background:${si ? 'var(--primary)' : 'transparent'}; color:${si ? '#fff' : 'inherit'}; opacity:${b.disabled ? 0.35 : 1};`;
        };
        b.onclick = () => { giorniScelti.has(iso) ? giorniScelti.delete(iso) : giorniScelti.add(iso); stile(); };
        stile();
        griglia.appendChild(b);
    }
    box.append(testa, griglia);
}

function moduloAggiunta(dati) {
    const area = document.getElementById('orari-content-area');
    area.innerHTML = '';
    giorniScelti.clear();
    meseVisto = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const indietro = el('button', 'back-btn', '← Torna agli orari');
    indietro.onclick = () => disegna(dati);

    const stileCampo = 'width:100%; box-sizing:border-box; padding:10px; margin-top:4px; border-radius:8px; border:1px solid var(--border-color); background:transparent; color:inherit;';
    const etFile = el('label', '', 'File PDF');
    const file = el('input');
    file.type = 'file';
    file.accept = 'application/pdf';
    file.style.cssText = stileCampo;
    etFile.appendChild(file);

    const etNome = el('label', '', 'Nome del file');
    const nome = el('input');
    nome.maxLength = 80;
    nome.placeholder = 'Es. Orari Redentore';
    nome.style.cssText = stileCampo;
    etNome.appendChild(nome);

    const etToken = el('label', '', 'Token admin');
    const campoToken = el('input');
    campoToken.type = 'password';
    campoToken.autocomplete = 'off';
    campoToken.placeholder = 'Inserisci token admin';
    campoToken.value = localStorage.getItem(CHIAVE_TOKEN) || '';
    campoToken.style.cssText = stileCampo;
    etToken.appendChild(campoToken);

    const box = el('div');
    calendario(box);
    const nota = el('small', '', 'Il file viene eliminato il giorno dopo l\'ultima data selezionata.');
    nota.style.color = 'var(--text-muted)';
    const esito = el('div');

    const invia = el('button', 'folder-btn', 'Carica orario');
    invia.onclick = async () => {
        esito.innerHTML = '';
        const f = file.files[0];
        const token = campoToken.value.trim();
        if (!f || !nome.value.trim() || !giorniScelti.size || !token) {
            esito.appendChild(messaggio('Scegli il PDF, scrivi il nome, seleziona almeno un giorno e inserisci il token.', true));
            return;
        }
        invia.disabled = true;
        invia.textContent = 'Caricamento...';
        try {
            const q = new URLSearchParams({ nome: nome.value.trim(), giorni: [...giorniScelti].join(',') });
            disegna(await chiamaAdmin('/api/orari/extra?' + q, { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: f }, token));
        } catch (e) {
            esito.appendChild(messaggio(e.message, true));
            invia.disabled = false;
            invia.textContent = 'Carica orario';
        }
    };

    area.append(indietro, etFile, etNome, etToken, el('strong', '', 'Giorni di validità'), box, nota, esito, invia);
}

async function initOrari() {
    const area = document.getElementById('orari-content-area');
    if (!area) return;
    area.innerHTML = '';
    area.appendChild(messaggio('Caricamento orari...'));
    try {
        const res = await fetch(API + '/api/orari', { cache: 'no-store' });
        if (!res.ok) throw new Error();
        disegna(await res.json());
    } catch (e) {
        area.innerHTML = '';
        area.appendChild(messaggio('Server degli orari non raggiungibile. Controlla la connessione e riapri.', true));
    }
}

export function avviaMotoreOrari(_db, auth) {
    uidCorrente = auth?.currentUser?.uid || null;
    initOrari();
}
