import { app, auth } from '../firebase-init.js';
import { getFirestore, collection, addDoc, query, where, getDocs, onSnapshot, doc, setDoc, updateDoc, deleteDoc, getDoc, arrayUnion } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// FIX CRITICO: Passiamo 'app' a getFirestore per assicurarci che usi l'istanza corretta
const db = getFirestore(app);

// --- STATO GLOBALE DEL MODULO ---
let containerEl = null;
let currentDate = new Date();
let entries = [];
let presets = [];
let sharedUsersData = {}; 
let filters = {}; 
let quickModePreset = null; 
let quickSelectedDates = new Set(); 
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

// --- CALCOLO SANTI E FESTIVITA' ---
const santiDic = [
    /* Gen */ ["Maria SS. Madre di Dio", "S. Basilio", "S. Genoveffa", "S. Ermete", "S. Amelia", "Epifania", "S. Luciano", "S. Massimo", "S. Giuliano", "S. Aldo", "S. Igino", "S. Modesto", "S. Ilario", "S. Felice", "S. Mauro", "S. Marcello", "S. Antonio abate", "S. Margherita", "S. Mario", "S. Sebastiano", "S. Agnese", "S. Vincenzo", "S. Emerenziana", "S. Francesco di Sales", "Conversione di S. Paolo", "S. Tito", "S. Angela Merici", "S. Tommaso d'Aquino", "S. Costanzo", "S. Martina", "S. Giovanni Bosco"],
    /* Feb */ ["S. Verdiana", "Presentazione", "S. Biagio", "S. Gilberto", "S. Agata", "S. Paolo Miki", "S. Teodoro", "S. Girolamo Emiliani", "S. Apollonia", "S. Scolastica", "S. Dante", "S. Eulalia", "S. Maura", "S. Valentino", "S. Faustino", "S. Giuliana", "S. Donato", "S. Simone", "S. Mansueto", "S. Silvano", "S. Pier Damiani", "S. Margherita", "S. Renzo", "S. Edilberto", "S. Cesario", "S. Romeo", "S. Leandro", "S. Romano", "S. Giusto"], // Fino al 29
    /* Mar */ ["S. Albino", "S. Basileo", "S. Cunegonda", "S. Casimiro", "S. Adriano", "S. Giordano", "S. Perpetua", "S. Giovanni di Dio", "S. Francesca Romana", "S. Simplicio", "S. Costantino", "S. Massimiliano", "S. Arrigo", "S. Matilde", "S. Luisa", "S. Ilario", "S. Patrizio", "S. Cirillo", "S. Giuseppe", "S. Alessandra", "S. Benedetto", "S. Lea", "S. Turibio", "S. Romolo", "Annunciazione", "S. Emanuele", "S. Augusto", "S. Sisto III", "S. Secondo", "S. Amedeo", "S. Beniamino"],
    /* Apr */ ["S. Ugo", "S. Francesco di Paola", "S. Riccardo", "S. Isidoro", "S. Vincenzo Ferrer", "S. Guglielmo", "S. Ermanno", "S. Alberto", "S. Maria Cleofe", "S. Terenzio", "S. Stanislao", "S. Giulio", "S. Martino", "S. Abbondio", "S. Annibale", "S. Lamberto", "S. Roberto", "S. Galdino", "S. Ermogene", "S. Adalgisa", "S. Anselmo", "S. Caio", "S. Giorgio", "S. Fedele", "S. Marco evangelista", "S. Marcellino", "S. Zita", "S. Valeria", "S. Caterina da Siena", "S. Pio V"],
    /* Mag */ ["S. Giuseppe artigiano", "S. Cesare", "S. Filippo", "S. Silvano", "S. Pellegrino", "S. Giuditta", "S. Flavia", "S. Desiderato", "S. Pacomio", "S. Antonino", "S. Fabio", "S. Rossana", "S. Emma", "S. Mattia", "S. Torquato", "S. Ubaldo", "S. Pasquale", "S. Giovanni I", "S. Pietro di Morrone", "S. Bernardino", "S. Vittorio", "S. Rita da Cascia", "S. Desiderio", "Maria Ausiliatrice", "S. Beda", "S. Filippo Neri", "S. Agostino", "S. Emilio", "S. Massimino", "S. Ferdinando", "Visitazione di Maria"],
    /* Giu */ ["S. Giustino", "S. Marcellino", "S. Carlo Lwanga", "S. Quirino", "S. Bonifacio", "S. Norberto", "S. Roberto", "S. Medardo", "S. Efrem", "S. Diana", "S. Barnaba", "S. Guido", "S. Antonio da Padova", "S. Eliseo", "S. Vito", "S. Aureliano", "S. Gregorio", "S. Marina", "S. Gervasio", "S. Silverio", "S. Luigi Gonzaga", "S. Paolino", "S. Lanfranco", "Natività S. Giovanni", "S. Guglielmo", "S. Vigilio", "S. Cirillo", "S. Ireneo", "SS. Pietro e Paolo", "Primi Martiri"],
    /* Lug */ ["S. Teobaldo", "S. Ottone", "S. Tommaso apostolo", "S. Elisabetta", "S. Antonio M. Zaccaria", "S. Maria Goretti", "S. Edda", "S. Adriano", "S. Letizia", "S. Silvana", "S. Benedetto", "S. Fortunato", "S. Enrico", "S. Camillo", "S. Bonaventura", "Beata Vergine del Carmelo", "S. Alessio", "S. Federico", "S. Simmaco", "S. Margherita", "S. Lorenzo da Brindisi", "S. Maria Maddalena", "S. Brigida", "S. Cristina", "S. Giacomo apostolo", "S. Anna", "S. Liliana", "S. Nazario", "S. Marta", "S. Pietro Crisologo", "S. Ignazio di Loyola"],
    /* Ago */ ["S. Alfonso", "S. Eusebio", "S. Lidia", "S. Nicodemo", "S. Osvaldo", "Trasfigurazione", "S. Gaetano", "S. Domenico", "S. Romano", "S. Lorenzo", "S. Chiara", "S. Ercolano", "S. Ippolito", "S. Alfredo", "Assunzione di Maria", "S. Rocco", "S. Giacinto", "S. Elena", "S. Giovanni Eudes", "S. Bernardo", "S. Pio X", "B.V. Maria Regina", "S. Rosa da Lima", "S. Bartolomeo", "S. Ludovico", "S. Alessandro", "S. Monica", "S. Agostino", "Martirio S. Giovanni B.", "S. Faustina", "S. Aristide"],
    /* Set */ ["S. Egidio", "S. Elpidio", "S. Gregorio", "S. Rosalia", "S. Teresa di Calcutta", "S. Umberto", "S. Regina", "Natività B.V. Maria", "S. Sergio", "S. Nicola da Tolentino", "S. Diomede", "Nome di Maria", "S. Maurilio", "Esaltazione della Croce", "B.V. Maria Addolorata", "S. Cornelio", "S. Roberto", "S. Sofia", "S. Gennaro", "S. Eustachio", "S. Matteo", "S. Maurizio", "S. Lino", "S. Pacifico", "S. Aurelia", "S. Cosimo", "S. Vincenzo", "S. Venceslao", "S. Michele", "S. Girolamo"],
    /* Ott */ ["S. Teresa di G.B.", "Angeli Custodi", "S. Gerardo", "S. Francesco d'Assisi", "S. Placido", "S. Bruno", "B.V. Maria del Rosario", "S. Pelagia", "S. Dionigi", "S. Daniele", "S. Firmino", "S. Serafino", "S. Edoardo", "S. Callisto", "S. Teresa d'Avila", "S. Edvige", "S. Ignazio d'Antiochia", "S. Luca evangelista", "S. Isacco", "S. Irene", "S. Orsola", "S. Donato", "S. Giovanni da Capestrano", "S. Antonio M. Claret", "S. Crispino", "S. Evaristo", "S. Fiorenzo", "S. Simone", "S. Ermelinda", "S. Germano", "S. Lucilla"],
    /* Nov */ ["Tutti i Santi", "Comm. Fedeli Defunti", "S. Silvia", "S. Carlo Borromeo", "S. Zaccaria", "S. Leonardo", "S. Ernesto", "S. Goffredo", "S. Oreste", "S. Leone Magno", "S. Martino di Tours", "S. Renato", "S. Diego", "S. Giocondo", "S. Alberto Magno", "S. Margherita", "S. Elisabetta", "S. Oddone", "S. Fausto", "S. Benigno", "Presentazione B.V. Maria", "S. Cecilia", "S. Clemente", "S. Flora", "S. Caterina d'Alessandria", "S. Corrado", "S. Virgilio", "S. Giacomo", "S. Saturnino", "S. Andrea apostolo"],
    /* Dic */ ["S. Eligio", "S. Bibiana", "S. Francesco Saverio", "S. Barbara", "S. Giulio", "S. Nicola di Bari", "S. Ambrogio", "Immacolata Concezione", "S. Siro", "B.V. Maria di Loreto", "S. Damaso", "S. Giovanna", "S. Lucia", "S. Giovanni della Croce", "S. Valeriano", "S. Adelaide", "S. Lazzaro", "S. Graziano", "S. Fausta", "S. Liberato", "S. Pietro Canisio", "S. Francesca Cabrini", "S. Giovanni da Kety", "S. Adele", "Natale del Signore", "S. Stefano", "S. Giovanni apostolo", "SS. Innocenti", "S. Tommaso Becket", "S. Eugenio", "S. Silvestro"]
];

const festeFisse = {
    "01-01": "Capodanno", "06-01": "Epifania", "25-04": "Festa della Liberazione", "01-05": "Festa dei Lavoratori", 
    "02-06": "Festa della Repubblica", "15-08": "Ferragosto", "01-11": "Tutti i Santi", "08-12": "Immacolata Concezione", 
    "25-12": "Natale", "26-12": "Santo Stefano"
};

// Algoritmo Computus per la data di Pasqua
function getPasqua(anno) {
    const C = Math.floor(anno/100);
    const N = anno - 19*Math.floor(anno/19);
    const K = Math.floor((C - 17)/25);
    let I = C - Math.floor(C/4) - Math.floor((C - K)/3) + 19*N + 15;
    I = I - 30*Math.floor((I/30));
    I = I - Math.floor(I/28)*(1 - Math.floor(I/28)*Math.floor(29/(I + 1))*Math.floor((21 - N)/11));
    let J = anno + Math.floor(anno/4) + I + 2 - C + Math.floor(C/4);
    J = J - 7*Math.floor(J/7);
    const L = I - J;
    const M = 3 + Math.floor((L + 40)/44);
    const D = L + 28 - 31*Math.floor(M/4);
    return { mese: M, giorno: D };
}

function getDayInfo(d, m, y) {
    const dateKey = `${String(d).padStart(2,'0')}-${String(m).padStart(2,'0')}`;
    let festa = festeFisse[dateKey] || null;
    
    // Controllo Pasqua e Pasquetta
    const pasqua = getPasqua(y);
    if (d === pasqua.giorno && m === pasqua.mese) festa = "Pasqua";
    else {
        let pData = new Date(y, pasqua.mese - 1, pasqua.giorno + 1); // Giorno dopo
        if (d === pData.getDate() && m === pData.getMonth() + 1) festa = "Pasquetta (Lunedì dell'Angelo)";
    }
    
    // Santo del giorno
    let santo = "Santo del giorno";
    if (santiDic[m - 1] && santiDic[m - 1][d - 1]) santo = santiDic[m - 1][d - 1];
    
    return { festa, santo };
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

        <!-- MODALE DETTAGLI DEL GIORNO (Aggiunte festività/Santi) -->
        <div id="cal-day-details-modal" class="modal-overlay hidden" style="z-index: 2000;">
            <div class="modal-content">
                <div class="modal-header" style="align-items:flex-start; margin-bottom: 0.5rem;">
                    <div>
                        <h2 id="day-details-title" style="margin-bottom: 0.2rem;">Eventi</h2>
                        <div id="day-details-subtitle" style="font-size:0.85rem; color:var(--text-secondary); line-height:1.2;"></div>
                    </div>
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

        <!-- MODALE AGGIUNGI VOCE -->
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
        const fname = data.firstName || 'Utente';
        const lname = data.lastName || '';
        myProfile.name = `${fname} ${lname}`.trim();
        myProfile.sharedWith = data.sharedWith || [];
    } else {
        myProfile.name = 'Utente';
        myProfile.sharedWith = [];
    }
    
    initDataListeners();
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
                    if (friendSnap.exists()) {
                        const fd = friendSnap.data();
                        sharedUsersData[friendUid] = { 
                            name: `${fd.firstName || ''} ${fd.lastName || ''}`.trim() || fd.email, 
                            email: fd.email 
                        };
                    }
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
        
        const addDateInput = document.getElementById('add-date');
        if (addDateInput) {
            const dateStr = addDateInput.value;
            const detailsModal = document.getElementById('cal-day-details-modal');
            if (detailsModal && !detailsModal.classList.contains('hidden') && dateStr) {
                openDayDetails(dateStr);
            }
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
        
        if (quickModePreset && quickSelectedDates.has(dateStr)) {
            cell.classList.add('quick-selected');
        }
        
        // Verifica Santi/Festività per aggiungere un piccolo indicatore (opzionale)
        const dayInfo = getDayInfo(i, month + 1, year);
        let holiMarker = dayInfo.festa ? `<span style="color:#ef4444; font-size:1rem; line-height:0.5;">•</span>` : '';

        cell.innerHTML = `<div class="cal-date">${holiMarker} ${i}</div>`;
        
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
        openDayDetails(dateStr);
    }
}

function openDayDetails(dateStr) {
    document.getElementById('add-date').value = dateStr;
    const [y, m, d] = dateStr.split('-');
    
    document.getElementById('day-details-title').innerText = `${d}/${m}/${y}`;
    
    // Mostra festività e Santi
    const dayInfo = getDayInfo(parseInt(d), parseInt(m), parseInt(y));
    let subtitleHtml = dayInfo.santo;
    if (dayInfo.festa) {
        subtitleHtml += ` <br><span style="color:#ef4444; font-weight:bold;">${dayInfo.festa}</span>`;
    }
    document.getElementById('day-details-subtitle').innerHTML = subtitleHtml;
    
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
            
            let deleteBtnHtml = isMine ? `<button class="icon-btn btn-del-entry" data-id="${entry.id}" style="color:#ef4444; margin-left:0.5rem;"><span class="material-symbols-outlined">delete</span></button>` : '';

            div.innerHTML = `
                <div style="flex:1;">
                    <div style="font-weight:bold; margin-bottom:0.2rem;">${entry.title} ${initial}</div>
                    <div style="font-size:0.8rem; color:var(--text-secondary);">
                        <span class="material-symbols-outlined" style="font-size:0.9rem; vertical-align:middle;">schedule</span>
                        ${entry.startTime} ${entry.endTime ? '- '+entry.endTime : ''}
                    </div>
                </div>
                ${deleteBtnHtml}
            `;
            cont.appendChild(div);
        });

        document.querySelectorAll('.btn-del-entry').forEach(b => {
            b.addEventListener('click', async (e) => {
                const entryId = e.currentTarget.dataset.id;
                try {
                    await deleteDoc(doc(db, 'calendar_entries', entryId));
                } catch (err) {
                    alert("Errore cancellazione: " + err.message);
                }
            });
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
            quickSelectedDates.clear(); 
            
            document.getElementById('cal-presets-modal').classList.add('hidden');
            document.getElementById('cal-menu-modal').classList.add('hidden');
            
            const banner = document.getElementById('quick-mode-banner');
            document.getElementById('quick-mode-name').innerText = preset.name;
            document.getElementById('btn-apply-quick').style.display = 'none'; 
            banner.classList.remove('hidden');
            
            renderCalendar(); 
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
    document.getElementById('btn-close-menu').addEventListener('click', () => document.getElementById('cal-menu-modal').classList.add('hidden'));
    document.getElementById('btn-close-add').addEventListener('click', () => document.getElementById('cal-add-modal').classList.add('hidden'));
    document.getElementById('btn-close-day-details').addEventListener('click', () => document.getElementById('cal-day-details-modal').classList.add('hidden'));
    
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

    document.getElementById('btn-exit-quick').addEventListener('click', () => {
        quickModePreset = null;
        quickSelectedDates.clear();
        document.getElementById('quick-mode-banner').classList.add('hidden');
        renderCalendar(); 
    });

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
            
            quickModePreset = null;
            quickSelectedDates.clear();
            document.getElementById('quick-mode-banner').classList.add('hidden');
            renderCalendar(); 
        } catch (e) {
            console.error(e);
            alert("Errore salvataggio rapido: " + e.message);
        } finally {
            btn.disabled = false;
            btn.innerText = "Salva";
        }
    });

    document.getElementById('btn-show-add-preset').addEventListener('click', () => {
        document.getElementById('add-preset-form').classList.toggle('hidden');
    });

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
            alert("Errore salvataggio: " + e.message);
        }
    });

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
            alert("Errore salvataggio preset: " + e.message);
        }
    });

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
            msgEl.innerText = "Errore durante l'invio: " + e.message;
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
