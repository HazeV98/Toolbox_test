import { auth } from '../firebase-init.js';
import { getFirestore, collection, addDoc, query, where, getDocs, onSnapshot, doc, setDoc, updateDoc, deleteDoc, getDoc, arrayUnion } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const db = getFirestore();

// --- STATO GLOBALE DEL MODULO ---
let containerEl = null;
let currentDate = new Date();
let entries = [];
let presets = [];
let sharedUsersData = {}; 
let filters = {}; 
let quickModePreset = null; 
let quickSelectedDates = new Set(); // Gestisce la selezione multipla dei giorni
let pendingRequests = [];
let myProfile = { name: '', sharedWith: [] };
let isModuleInitialized = false; 

export async function init(container) {
    containerEl = container;
    
    if (!auth.currentUser) {
        containerEl.innerHTML = `<div style="text-align:center; padding: 2rem;">Devi effettuare l'accesso per usare il calendario.</div>`;
        return;
    }

    injectStyles();
    buildMainUI();
    
    if (!isModuleInitialized) {
        buildModalsToBody();
        bindModalEvents();
        isModuleInitialized = true;
    }
    
    bindCalendarEvents(); 
    
    await checkUserProfile();
}

// --- CSS SPECIFICO DEL MODULO ---
function injectStyles() {
    if (document.getElementById('calendar-styles')) return;
    const style = document.createElement('style');
    style.id = 'calendar-styles';
    style.innerHTML = `
        .cal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
        .cal-nav { display: flex; align-items: center; gap: 1rem; }
        .cal-nav button { background: none; border: none; color: var(--text-primary); font-size: 1.5rem; cursor: pointer; }
        .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
        .cal-day-header { text-align: center; font-size: 0.8rem; font-weight: bold; color: var(--text-secondary); padding-bottom: 0.5rem; }
        .cal-cell { min-height: 80px; background: rgba(150,150,150,0.05); border-radius: 8px; padding: 4px; display: flex; flex-direction: column; cursor: pointer; border: 1px solid transparent; transition: all 0.2s; }
        .cal-cell:hover { border-color: var(--accent-color); }
        .cal-cell.today { background: rgba(37, 99, 235, 0.1); border-color: rgba(37, 99, 235, 0.3); }
        .cal-cell.other-month { opacity: 0.4; }
        .cal-cell.quick-selected { background-color: rgba(16, 185, 129, 0.2); border-color: #10b981; }
        .cal-date { font-size: 0.85rem; font-weight: bold; margin-bottom: 4px; text-align: right; pointer-events: none; }
        
        .entry-badge { font-size: 0.7rem; padding: 2px 4px; border-radius: 4px; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; justify-content: space-between; align-items: center; pointer-events: none; }
        .entry-shift { background-color: rgba(16, 185, 129, 0.2); color: #10b981; border: 1px solid rgba(16,185,129,0.3); }
        .entry-event { background-color: rgba(245, 158, 11, 0.2); color: #f59e0b; border: 1px solid rgba(245,158,11,0.3); }
        .entry-private { border-left: 3px solid #ef4444; }
        .owner-initial { font-weight: bold; font-size: 0.6rem; opacity: 0.7; }

        .quick-mode-banner { position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); background: var(--surface-strong); border: 1px solid var(--accent-color); padding: 10px 15px; border-radius: 30px; display: flex; align-items: center; gap: 15px; box-shadow: var(--shadow-strong); z-index: 3000; width: 90%; max-width: 400px; justify-content: space-between; }
        
        .filter-accordion { border: 1px solid var(--border-soft); border-radius: 8px; margin-bottom: 0.5rem; overflow: hidden; }
        .filter-header { padding: 0.8rem; background: rgba(150,150,150,0.05); display: flex; justify-content: space-between; cursor: pointer; font-weight: bold;}
        .filter-body { padding: 0.8rem; display: none; flex-direction: column; gap: 0.5rem; }
        .filter-accordion.open .filter-body { display: flex; }
        
        .preset-row { display: flex; justify-content: space-between; align-items: center; padding: 0.8rem; border-bottom: 1px solid var(--border-soft); background: rgba(150,150,150,0.03); border-radius: 8px; margin-bottom: 0.5rem;}
        
        .req-row { display: flex; justify-content: space-between; align-items: center; padding: 0.8rem; background: rgba(150,150,150,0.05); border-radius: 8px; margin-bottom: 0.5rem; }
        .req-actions { display: flex; gap: 0.5rem; }
        
        .menu-btn-container { position: relative; }
        .notification-badge { position: absolute; top: -5px; right: -5px; background: #ef4444; color: white; font-size: 0.6rem; font-weight: bold; width: 16px; height: 16px; border-radius: 50%; display: flex; justify-content: center; align-items: center; }
        .hidden-badge { display: none !important; }
    `;
    document.head.appendChild(style);
}

// --- STRUTTURA HTML CALENDARIO ---
function buildMainUI() {
    containerEl.innerHTML = `
        <div class="module-wrapper">
            <div class="cal-header">
                <div class="cal-nav">
                    <button id="cal-prev"><span class="material-symbols-outlined">chevron_left</span></button>
                    <h2 id="cal-month-year" style="margin:0; font-size:1.2rem;">...</h2>
                    <button id="cal-next"><span class="material-symbols-outlined">chevron_right</span></button>
                </div>
                <div class="menu-btn-container">
                    <button id="cal-menu-btn" class="icon-btn">
                        <span class="material-symbols-outlined">more_vert</span>
                    </button>
                    <div id="cal-main-badge" class="notification-badge hidden-badge">!</div>
                </div>
            </div>

            <div class="cal-grid" id="cal-days-header">
                <div class="cal-day-header">Lun</div><div class="cal-day-header">Mar</div><div class="cal-day-header">Mer</div>
                <div class="cal-day-header">Gio</div><div class="cal-day-header">Ven</div><div class="cal-day-header">Sab</div><div class="cal-day-header">Dom</div>
            </div>
            
            <div class="cal-grid" id="cal-grid-body"></div>
        </div>
    `;
}

// --- COSTRUZIONE MODALI A LIVELLO DEL BODY ---
function buildModalsToBody() {
    const wrapper = document.createElement('div');
    wrapper.id = 'calendar-modals-wrapper';
    
    wrapper.innerHTML = `
        <!-- MENU MODALE -->
        <div id="cal-menu-modal" class="modal-overlay hidden" style="z-index: 2000;">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Opzioni Calendario</h2>
                    <button id="btn-close-menu" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                </div>
                <div class="settings-section">
                    <button id="btn-open-share" class="btn secondary outline" style="width:100%; margin-bottom:0.5rem;">Condividi Calendario</button>
                    <button id="btn-open-requests" class="btn secondary outline" style="width:100%; margin-bottom:0.5rem; position:relative;">
                        Richieste
                        <div id="cal-req-badge" class="notification-badge hidden-badge" style="right:10px; top:10px;">!</div>
                    </button>
                    <button id="btn-open-presets" class="btn secondary outline" style="width:100%; margin-bottom:1rem;">Turni Predefiniti (Rapidi)</button>
                    
                    <h3>Filtri Visualizzazione</h3>
                    <div id="cal-filters-container"></div>
                </div>
            </div>
        </div>

        <!-- MODALE NOME UTENTE -->
        <div id="cal-name-modal" class="modal-overlay hidden" style="z-index: 2100;">
            <div class="modal-content">
                <h2>Benvenuto nel Calendario!</h2>
                <p style="margin-bottom: 1rem; font-size:0.9rem; color:var(--text-secondary);">Per condividere eventi con altri, devi impostare un nome di riconoscimento.</p>
                <input type="text" id="cal-setup-name" class="input-select" placeholder="Il tuo Nome (es. Marco R.)" style="width:100%; margin-bottom:1rem;">
                <button id="btn-save-name" class="btn primary" style="width:100%;">Salva e Inizia</button>
            </div>
        </div>

        <!-- MODALE DETTAGLI DEL GIORNO -->
        <div id="cal-day-details-modal" class="modal-overlay hidden" style="z-index: 2000;">
            <div class="modal-content">
                <div class="modal-header">
                    <h2 id="day-details-title">Eventi</h2>
                    <div style="display:flex; gap: 0.5rem;">
                        <button id="btn-add-from-day" class="icon-btn" style="color:var(--accent-color); border-color:var(--accent-color);"><span class="material-symbols-outlined">add</span></button>
                        <button id="btn-close-day-details" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                    </div>
                </div>
                <div id="day-details-list" style="display:flex; flex-direction:column; gap:0.5rem; max-height: 60vh; overflow-y: auto;">
                    <!-- Gli eventi verranno caricati qui -->
                </div>
            </div>
        </div>

        <!-- MODALE AGGIUNGI VOCE (Si sovrappone al dettaglio giorno) -->
        <div id="cal-add-modal" class="modal-overlay hidden" style="z-index: 2100;">
            <div class="modal-content">
                <div class="modal-header">
                    <h2 id="add-modal-title">Aggiungi</h2>
                    <button id="btn-close-add" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                </div>
                <input type="hidden" id="add-date">
                
                <div style="display:flex; gap:1rem; margin-bottom:1rem;">
                    <label style="flex:1; display:flex; align-items:center; gap:0.5rem; cursor:pointer;"><input type="radio" name="entry_type" value="shift" checked> Turno</label>
                    <label style="flex:1; display:flex; align-items:center; gap:0.5rem; cursor:pointer;"><input type="radio" name="entry_type" value="event"> Evento</label>
                </div>

                <div class="input-group" style="margin-bottom: 0.8rem;">
                    <input type="text" id="add-title" placeholder="Nome (es. Mattina, Visita medica)">
                </div>

                <div style="display:flex; gap:0.5rem; margin-bottom: 0.8rem;">
                    <div style="flex:1;">
                        <label style="font-size:0.8rem;">Inizio</label>
                        <input type="time" id="add-start" class="input-select" style="width:100%;" required>
                    </div>
                    <div style="flex:1;">
                        <label style="font-size:0.8rem;">Fine <span id="end-optional" style="display:none;">(opz.)</span></label>
                        <input type="time" id="add-end" class="input-select" style="width:100%;" required>
                    </div>
                </div>

                <label style="display:flex; align-items:center; gap:0.5rem; margin-bottom:1.5rem; font-size:0.9rem; cursor:pointer;">
                    <input type="checkbox" id="add-private"> 
                    Privato (Non visibile agli altri)
                </label>

                <button id="btn-save-entry" class="btn primary" style="width:100%;">Salva</button>
            </div>
        </div>

        <!-- MODALE PRESET / QUICK MODE -->
        <div id="cal-presets-modal" class="modal-overlay hidden" style="z-index: 2000;">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Turni Rapidi</h2>
                    <button id="btn-close-presets" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                </div>
                
                <button id="btn-show-add-preset" class="btn secondary outline" style="width:100%; margin-bottom:1rem;">
                    <span class="material-symbols-outlined" style="vertical-align: middle; margin-right: 5px;">add</span> Aggiungi Turno
                </button>
                
                <div id="add-preset-form" class="hidden" style="margin-bottom: 1rem; padding: 1rem; background: rgba(150,150,150,0.05); border-radius: 8px;">
                    <input type="text" id="preset-name" placeholder="Nome Turno (es. Mattina)" class="input-select" style="width:100%; margin-bottom:0.8rem;">
                    <div style="display:flex; gap:0.5rem; margin-bottom: 0.8rem;">
                        <div style="flex:1;">
                            <label style="font-size:0.8rem;">Inizio</label>
                            <input type="time" id="preset-start" class="input-select" style="width:100%;">
                        </div>
                        <div style="flex:1;">
                            <label style="font-size:0.8rem;">Fine</label>
                            <input type="time" id="preset-end" class="input-select" style="width:100%;">
                        </div>
                    </div>
                    <button id="btn-save-preset" class="btn primary" style="width:100%;">Salva Turno</button>
                </div>

                <div id="presets-list"></div>
            </div>
        </div>

        <!-- MODALE CONDIVISIONE -->
        <div id="cal-share-modal" class="modal-overlay hidden" style="z-index: 2000;">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Condividi Calendario</h2>
                    <button id="btn-close-share" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                </div>
                <p style="font-size:0.85rem; margin-bottom:1rem;">Inserisci l'email dell'utente. Riceverà una richiesta.</p>
                <div class="input-group" style="margin-bottom: 1rem;">
                    <input type="email" id="share-email" placeholder="Email utente" style="margin:0;">
                </div>
                <button id="btn-send-share" class="btn primary" style="width:100%;">Invia Richiesta</button>
                <p id="share-msg" class="msg-feedback"></p>

                <h3 style="margin-top:1.5rem; font-size:1rem;">Condiviso con:</h3>
                <div id="shared-with-list"></div>
            </div>
        </div>

        <!-- MODALE RICHIESTE -->
        <div id="cal-requests-modal" class="modal-overlay hidden" style="z-index: 2000;">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Richieste Ricevute</h2>
                    <button id="btn-close-requests" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                </div>
                <div id="requests-list">Nessuna richiesta.</div>
            </div>
        </div>

        <!-- BANNER QUICK MODE -->
        <div id="quick-mode-banner" class="quick-mode-banner hidden">
            <div style="flex:1; display:flex; flex-direction:column;">
                <span style="font-size: 0.8rem; color: var(--text-secondary);">Turno selezionato:</span>
                <strong id="quick-mode-name" style="color: var(--accent-color);"></strong>
            </div>
            <div style="display:flex; gap: 0.5rem; align-items:center;">
                <button id="btn-apply-quick" class="btn primary" style="display:none; padding: 0.5rem 1rem;">Salva</button>
                <button id="btn-exit-quick" class="icon-btn" style="border-color: var(--border-soft);"><span class="material-symbols-outlined">close</span></button>
            </div>
        </div>
    `;
    
    document.body.appendChild(wrapper);
}


// --- LOGICA E DATABASE ---
async function checkUserProfile() {
    const userRef = doc(db, 'users', auth.currentUser.uid);
    const snap = await getDoc(userRef);
    
    if (snap.exists()) {
        const data = snap.data();
        if (!data.displayName) {
            document.getElementById('cal-name-modal').classList.remove('hidden');
        } else {
            myProfile.name = data.displayName;
            myProfile.sharedWith = data.sharedWith || [];
            initDataListeners();
        }
    } else {
        document.getElementById('cal-name-modal').classList.remove('hidden');
    }

    document.getElementById('btn-save-name').addEventListener('click', async () => {
        const name = document.getElementById('cal-setup-name').value.trim();
        if (name.length < 2) return alert("Inserisci un nome valido.");
        await setDoc(userRef, { displayName: name }, { merge: true });
        myProfile.name = name;
        myProfile.sharedWith = [];
        document.getElementById('cal-name-modal').classList.add('hidden');
        initDataListeners();
    });
}

function initDataListeners() {
    const uid = auth.currentUser.uid;
    
    if (!filters[uid]) filters[uid] = { events: true, shifts: true };
    sharedUsersData[uid] = { name: myProfile.name, email: auth.currentUser.email };

    onSnapshot(doc(db, 'users', uid), async (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data();
            myProfile.sharedWith = data.sharedWith || [];
            
            for (let friendUid of myProfile.sharedWith) {
                if (!filters[friendUid]) filters[friendUid] = { events: true, shifts: true };
                if (!sharedUsersData[friendUid]) {
                    const friendSnap = await getDoc(doc(db, 'users', friendUid));
                    if (friendSnap.exists()) sharedUsersData[friendUid] = { name: friendSnap.data().displayName, email: friendSnap.data().email };
                }
            }
            renderFilters();
            renderCalendar();
        }
    });

    onSnapshot(query(collection(db, 'calendar_presets'), where('ownerUid', '==', uid)), (snap) => {
        presets = [];
        snap.forEach(d => presets.push({id: d.id, ...d.data()}));
        renderPresets();
    });

    onSnapshot(query(collection(db, 'calendar_requests'), where('toEmail', '==', auth.currentUser.email), where('status', '==', 'pending')), (snap) => {
        pendingRequests = [];
        snap.forEach(d => pendingRequests.push({id: d.id, ...d.data()}));
        
        const badge1 = document.getElementById('cal-main-badge');
        const badge2 = document.getElementById('cal-req-badge');
        if (pendingRequests.length > 0) {
            badge1.classList.remove('hidden-badge');
            badge2.classList.remove('hidden-badge');
            badge1.innerText = pendingRequests.length;
            badge2.innerText = pendingRequests.length;
        } else {
            badge1.classList.add('hidden-badge');
            badge2.classList.add('hidden-badge');
        }
        renderRequests();
    });

    onSnapshot(collection(db, 'calendar_entries'), (snap) => {
        entries = [];
        snap.forEach(d => {
            const data = d.data();
            if (data.ownerUid === uid || (myProfile.sharedWith.includes(data.ownerUid) && !data.isPrivate)) {
                entries.push({id: d.id, ...data});
            }
        });
        
        // Se il modale dettaglio è aperto, lo ricarichiamo live
        const addDateInput = document.getElementById('add-date').value;
        if (!document.getElementById('cal-day-details-modal').classList.contains('hidden') && addDateInput) {
            openDayDetails(addDateInput);
        }
        
        renderCalendar();
    });
}

// --- RENDERING ---
function renderCalendar() {
    const mYearLabel = document.getElementById('cal-month-year');
    if (!mYearLabel) return; 

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const monthNames = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];
    mYearLabel.innerText = `${monthNames[month]} ${year}`;
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    let startOffset = firstDay === 0 ? 6 : firstDay - 1; 
    
    const grid = document.getElementById('cal-grid-body');
    grid.innerHTML = '';
    
    const today = new Date();

    for (let i = 0; i < startOffset; i++) {
        const cell = document.createElement('div');
        cell.className = 'cal-cell other-month';
        grid.appendChild(cell);
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
        const cell = document.createElement('div');
        cell.className = 'cal-cell';
        
        if (i === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            cell.classList.add('today');
        }
        
        const dateStr = `${year}-${String(month+1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        cell.dataset.date = dateStr;
        
        // Mantieni la selezione multipla attiva durante i re-render (es. cambio mese)
        if (quickModePreset && quickSelectedDates.has(dateStr)) {
            cell.classList.add('quick-selected');
        }
        
        cell.innerHTML = `<div class="cal-date">${i}</div>`;
        
        const dayEntries = entries.filter(e => e.date === dateStr);
        dayEntries.sort((a,b) => a.startTime.localeCompare(b.startTime));

        dayEntries.forEach(entry => {
            const userFilter = filters[entry.ownerUid];
            if (!userFilter) return;
            if (entry.type === 'shift' && !userFilter.shifts) return;
            if (entry.type === 'event' && !userFilter.events) return;

            const badge = document.createElement('div');
            badge.className = `entry-badge ${entry.type === 'shift' ? 'entry-shift' : 'entry-event'} ${entry.isPrivate ? 'entry-private' : ''}`;
            
            let initial = '';
            if (entry.ownerUid !== auth.currentUser.uid && sharedUsersData[entry.ownerUid]) {
                initial = `<span class="owner-initial">${sharedUsersData[entry.ownerUid].name.charAt(0).toUpperCase()}</span>`;
            }

            badge.innerHTML = `<span>${entry.startTime} ${entry.title}</span> ${initial}`;
            cell.appendChild(badge);
        });

        cell.addEventListener('click', () => handleDayClick(dateStr, cell));
        grid.appendChild(cell);
    }
}

function handleDayClick(dateStr, cellElement) {
    if (quickModePreset) {
        // Logica Selezione Multipla
        if (quickSelectedDates.has(dateStr)) {
            quickSelectedDates.delete(dateStr);
            cellElement.classList.remove('quick-selected');
        } else {
            quickSelectedDates.add(dateStr);
            cellElement.classList.add('quick-selected');
        }
        
        const btnApply = document.getElementById('btn-apply-quick');
        if (quickSelectedDates.size > 0) {
            btnApply.style.display = 'block';
            btnApply.innerText = `Salva (${quickSelectedDates.size})`;
        } else {
            btnApply.style.display = 'none';
        }
    } else {
        // Apre i dettagli del giorno
        openDayDetails(dateStr);
    }
}

function openDayDetails(dateStr) {
    document.getElementById('add-date').value = dateStr;
    const [y, m, d] = dateStr.split('-');
    document.getElementById('day-details-title').innerText = `${d}/${m}/${y}`;
    
    const cont = document.getElementById('day-details-list');
    cont.innerHTML = '';
    
    const dayEntries = entries.filter(e => e.date === dateStr);
    dayEntries.sort((a,b) => a.startTime.localeCompare(b.startTime));
    
    if (dayEntries.length === 0) {
        cont.innerHTML = '<p style="text-align:center; color:var(--text-secondary); margin-top:1rem;">Nessun evento in questa data.</p>';
    } else {
        dayEntries.forEach(entry => {
            const userFilter = filters[entry.ownerUid];
            if (!userFilter) return;
            if (entry.type === 'shift' && !userFilter.shifts) return;
            if (entry.type === 'event' && !userFilter.events) return;

            const isMine = entry.ownerUid === auth.currentUser.uid;
            let initial = '';
            let ownerName = 'Mio';
            
            if (!isMine && sharedUsersData[entry.ownerUid]) {
                ownerName = sharedUsersData[entry.ownerUid].name;
                initial = `<span style="font-size:0.7rem; color:var(--text-secondary);">(${ownerName})</span>`;
            }

            const div = document.createElement('div');
            div.className = `preset-row`;
            div.style.borderLeft = entry.isPrivate ? '4px solid #ef4444' : (entry.type === 'shift' ? '4px solid #10b981' : '4px solid #f59e0b');
            
            div.innerHTML = `
                <div style="flex:1;">
                    <div style="font-weight:bold; margin-bottom:0.2rem;">${entry.title} ${initial}</div>
                    <div style="font-size:0.8rem; color:var(--text-secondary);">
                        <span class="material-symbols-outlined" style="font-size:0.9rem; vertical-align:middle;">schedule</span>
                        ${entry.startTime} ${entry.endTime ? '- '+entry.endTime : ''}
                    </div>
                </div>
            `;
            cont.appendChild(div);
        });
    }
    
    document.getElementById('cal-day-details-modal').classList.remove('hidden');
}

function renderFilters() {
    const cont = document.getElementById('cal-filters-container');
    if(!cont) return;
    cont.innerHTML = '';
    
    const uids = [auth.currentUser.uid, ...myProfile.sharedWith];
    
    uids.forEach(uid => {
        if(!sharedUsersData[uid] || !filters[uid]) return;
        const name = uid === auth.currentUser.uid ? "I miei" : sharedUsersData[uid].name;
        const state = filters[uid];
        
        const acc = document.createElement('div');
        acc.className = 'filter-accordion';
        acc.innerHTML = `
            <div class="filter-header">
                <span>${name}</span>
                <span class="material-symbols-outlined">expand_more</span>
            </div>
            <div class="filter-body">
                <label style="display:flex; align-items:center; gap:0.5rem; cursor:pointer;">
                    <input type="checkbox" class="cb-filter" data-uid="${uid}" data-type="events" ${state.events ? 'checked' : ''}> Eventi
                </label>
                <label style="display:flex; align-items:center; gap:0.5rem; cursor:pointer;">
                    <input type="checkbox" class="cb-filter" data-uid="${uid}" data-type="shifts" ${state.shifts ? 'checked' : ''}> Turni
                </label>
            </div>
        `;
        
        acc.querySelector('.filter-header').addEventListener('click', () => {
            acc.classList.toggle('open');
        });

        acc.querySelectorAll('.cb-filter').forEach(cb => {
            cb.addEventListener('change', (e) => {
                const tuid = e.target.dataset.uid;
                const ttype = e.target.dataset.type;
                filters[tuid][ttype] = e.target.checked;
                renderCalendar();
            });
        });

        cont.appendChild(acc);
    });
}

function renderPresets() {
    const cont = document.getElementById('presets-list');
    if(!cont) return;
    cont.innerHTML = '';
    presets.forEach(p => {
        const div = document.createElement('div');
        div.className = 'preset-row';
        div.innerHTML = `
            <div><strong>${p.name}</strong><br><small>${p.startTime} - ${p.endTime}</small></div>
            <div style="display:flex; gap:0.5rem;">
                <button class="btn primary outline btn-use-preset" data-id="${p.id}" style="padding:0.3rem 0.6rem; font-size:0.8rem;">Usa Rapido</button>
                <button class="icon-btn btn-del-preset" data-id="${p.id}" style="color:#ef4444;"><span class="material-symbols-outlined">delete</span></button>
            </div>
        `;
        cont.appendChild(div);
    });

    document.querySelectorAll('.btn-del-preset').forEach(b => {
        b.addEventListener('click', async (e) => {
            await deleteDoc(doc(db, 'calendar_presets', e.currentTarget.dataset.id));
        });
    });

    document.querySelectorAll('.btn-use-preset').forEach(b => {
        b.addEventListener('click', (e) => {
            const preset = presets.find(x => x.id === e.currentTarget.dataset.id);
            quickModePreset = preset;
            quickSelectedDates.clear(); // Reset selezioni precedenti
            
            document.getElementById('cal-presets-modal').classList.add('hidden');
            document.getElementById('cal-menu-modal').classList.add('hidden');
            
            const banner = document.getElementById('quick-mode-banner');
            document.getElementById('quick-mode-name').innerText = preset.name;
            document.getElementById('btn-apply-quick').style.display = 'none'; // Nascondi tasto salva finché non selezioni
            banner.classList.remove('hidden');
            
            renderCalendar(); // Rimuove eventuali highlight vecchi
        });
    });
}

function renderRequests() {
    const cont = document.getElementById('requests-list');
    if(!cont) return;
    
    if (pendingRequests.length === 0) {
        cont.innerHTML = '<p style="text-align:center; color:var(--text-secondary);">Nessuna nuova richiesta.</p>';
        return;
    }
    
    cont.innerHTML = '';
    pendingRequests.forEach(req => {
        const div = document.createElement('div');
        div.className = 'req-row';
        div.innerHTML = `
            <div><strong>${req.fromName}</strong><br><small>${req.fromEmail}</small></div>
            <div class="req-actions">
                <button class="icon-btn" style="color:#10b981; border-color:#10b981;" data-id="${req.id}" data-uid="${req.fromUid}" data-action="accept"><span class="material-symbols-outlined">check</span></button>
                <button class="icon-btn" style="color:#ef4444; border-color:#ef4444;" data-id="${req.id}" data-action="reject"><span class="material-symbols-outlined">close</span></button>
            </div>
        `;
        cont.appendChild(div);
    });

    document.querySelectorAll('.req-actions button').forEach(b => {
        b.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            const reqId = btn.dataset.id;
            const action = btn.dataset.action;
            
            if (action === 'accept') {
                const fromUid = btn.dataset.uid;
                await updateDoc(doc(db, 'users', auth.currentUser.uid), {
                    sharedWith: arrayUnion(fromUid)
                });
                await updateDoc(doc(db, 'users', fromUid), {
                    sharedWith: arrayUnion(auth.currentUser.uid)
                });
                await updateDoc(doc(db, 'calendar_requests', reqId), { status: 'accepted' });
            } else {
                await updateDoc(doc(db, 'calendar_requests', reqId), { status: 'rejected' });
            }
        });
    });
}

// --- EVENTI CALENDARIO BASE ---
function bindCalendarEvents() {
    document.getElementById('cal-prev').addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
    document.getElementById('cal-next').addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });
    document.getElementById('cal-menu-btn').addEventListener('click', () => document.getElementById('cal-menu-modal').classList.remove('hidden'));
}

// --- EVENTI MODALI ---
function bindModalEvents() {
    // Chiusura Modali
    document.getElementById('btn-close-menu').addEventListener('click', () => document.getElementById('cal-menu-modal').classList.add('hidden'));
    document.getElementById('btn-close-add').addEventListener('click', () => document.getElementById('cal-add-modal').classList.add('hidden'));
    document.getElementById('btn-close-day-details').addEventListener('click', () => document.getElementById('cal-day-details-modal').classList.add('hidden'));
    
    // Tasto '+' dentro i Dettagli del Giorno
    document.getElementById('btn-add-from-day').addEventListener('click', () => {
        document.getElementById('cal-add-modal').classList.remove('hidden');
    });

    document.getElementById('btn-open-share').addEventListener('click', () => {
        document.getElementById('cal-share-modal').classList.remove('hidden');
        renderSharedWithList();
    });
    document.getElementById('btn-close-share').addEventListener('click', () => document.getElementById('cal-share-modal').classList.add('hidden'));
    
    document.getElementById('btn-open-requests').addEventListener('click', () => document.getElementById('cal-requests-modal').classList.remove('hidden'));
    document.getElementById('btn-close-requests').addEventListener('click', () => document.getElementById('cal-requests-modal').classList.add('hidden'));

    document.getElementById('btn-open-presets').addEventListener('click', () => document.getElementById('cal-presets-modal').classList.remove('hidden'));
    document.getElementById('btn-close-presets').addEventListener('click', () => document.getElementById('cal-presets-modal').classList.add('hidden'));

    // Uscita Quick Mode
    document.getElementById('btn-exit-quick').addEventListener('click', () => {
        quickModePreset = null;
        quickSelectedDates.clear();
        document.getElementById('quick-mode-banner').classList.add('hidden');
        renderCalendar(); // Toglie il verde dai giorni
    });

    // Applica Quick Mode (Salva Multiplo)
    document.getElementById('btn-apply-quick').addEventListener('click', async () => {
        if (quickSelectedDates.size === 0 || !quickModePreset) return;
        
        const btn = document.getElementById('btn-apply-quick');
        btn.disabled = true;
        btn.innerText = "Salvataggio...";
        
        try {
            const promises = [];
            for (let dateStr of quickSelectedDates) {
                promises.push(addDoc(collection(db, 'calendar_entries'), {
                    type: 'shift',
                    title: quickModePreset.name,
                    startTime: quickModePreset.startTime,
                    endTime: quickModePreset.endTime,
                    date: dateStr,
                    ownerUid: auth.currentUser.uid,
                    isPrivate: false 
                }));
            }
            await Promise.all(promises);
            
            // Reset dopo aver salvato
            quickModePreset = null;
            quickSelectedDates.clear();
            document.getElementById('quick-mode-banner').classList.add('hidden');
            renderCalendar(); // Aggiorna UI rimuovendo selezioni
        } catch (e) {
            console.error(e);
            alert("Errore durante l'assegnazione dei turni.");
        } finally {
            btn.disabled = false;
            btn.innerText = "Salva";
        }
    });

    // Toggle Form "Aggiungi Turno" (Preset)
    document.getElementById('btn-show-add-preset').addEventListener('click', () => {
        document.getElementById('add-preset-form').classList.toggle('hidden');
    });

    // Toggle tipo evento in Aggiungi
    document.querySelectorAll('input[name="entry_type"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const endInp = document.getElementById('add-end');
            const endOpt = document.getElementById('end-optional');
            if (e.target.value === 'event') {
                endInp.required = false;
                endOpt.style.display = 'inline';
            } else {
                endInp.required = true;
                endOpt.style.display = 'none';
            }
        });
    });

    // Salva Entrata Calendario Singola
    document.getElementById('btn-save-entry').addEventListener('click', async () => {
        const type = document.querySelector('input[name="entry_type"]:checked').value;
        let title = document.getElementById('add-title').value.trim();
        const start = document.getElementById('add-start').value;
        const end = document.getElementById('add-end').value;
        const date = document.getElementById('add-date').value;
        const isPrivate = document.getElementById('add-private').checked;

        if (type === 'shift' && !title) {
            title = 'Lavoro';
        }

        if (!title || !start || (type==='shift' && !end)) return alert("Compila i campi obbligatori (Orario inizio e fine per i turni).");

        try {
            await addDoc(collection(db, 'calendar_entries'), {
                type, title, startTime: start, endTime: end || '', date, isPrivate,
                ownerUid: auth.currentUser.uid
            });
            document.getElementById('cal-add-modal').classList.add('hidden');
            document.getElementById('add-title').value = '';
            document.getElementById('add-start').value = '';
            document.getElementById('add-end').value = '';
            document.getElementById('add-private').checked = false;
        } catch (e) {
            console.error(e);
            alert("Errore salvataggio.");
        }
    });

    // Salva Turno Rapido (Preset)
    document.getElementById('btn-save-preset').addEventListener('click', async () => {
        const name = document.getElementById('preset-name').value.trim();
        const start = document.getElementById('preset-start').value;
        const end = document.getElementById('preset-end').value;
        
        if(!name || !start || !end) return alert("Compila tutti i campi del turno.");
        
        try {
            await addDoc(collection(db, 'calendar_presets'), {
                name, startTime: start, endTime: end, ownerUid: auth.currentUser.uid
            });
            document.getElementById('preset-name').value = '';
            document.getElementById('preset-start').value = '';
            document.getElementById('preset-end').value = '';
            document.getElementById('add-preset-form').classList.add('hidden');
        } catch (e) {
            console.error(e);
            alert("Errore salvataggio preset.");
        }
    });

    // Invia Richiesta Condivisione
    document.getElementById('btn-send-share').addEventListener('click', async () => {
        const email = document.getElementById('share-email').value.trim();
        const msgEl = document.getElementById('share-msg');
        if(!email) return;
        
        if (email === auth.currentUser.email) {
            msgEl.innerText = "Non puoi condividerlo con te stesso.";
            msgEl.style.color = "red";
            return;
        }

        try {
            const q = query(collection(db, 'users'), where('email', '==', email));
            const snap = await getDocs(q);
            if (snap.empty) {
                msgEl.innerText = "Utente non trovato o non registrato.";
                msgEl.style.color = "red";
                return;
            }
            
            await addDoc(collection(db, 'calendar_requests'), {
                fromUid: auth.currentUser.uid,
                fromEmail: auth.currentUser.email,
                fromName: myProfile.name,
                toEmail: email,
                status: 'pending'
            });

            msgEl.innerText = "Richiesta inviata con successo!";
            msgEl.style.color = "var(--accent-color)";
            document.getElementById('share-email').value = '';
        } catch (e) {
            console.error(e);
            msgEl.innerText = "Errore durante l'invio.";
        }
    });
}

function renderSharedWithList() {
    const cont = document.getElementById('shared-with-list');
    if(!cont) return;
    cont.innerHTML = '';
    if (myProfile.sharedWith.length === 0) {
        cont.innerHTML = '<p style="font-size:0.9rem; color:var(--text-secondary);">Nessuno.</p>';
        return;
    }
    myProfile.sharedWith.forEach(uid => {
        if(sharedUsersData[uid]) {
            cont.innerHTML += `<div style="padding:0.5rem; background:rgba(150,150,150,0.05); border-radius:4px; margin-bottom:0.2rem;">${sharedUsersData[uid].name} <small style="color:var(--text-secondary);">(${sharedUsersData[uid].email})</small></div>`;
        }
    });
}
