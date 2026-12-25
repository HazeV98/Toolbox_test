let isAdmin = false;

export function init(container) {
    if (!isAdmin) {
        container.innerHTML = `<div class="module-wrapper"><p style="text-align:center; color:#ef4444;">Accesso negato. Area riservata agli amministratori.</p></div>`;
        return;
    }

    // Inietta il CSS originale di Utility adattato al design di Suite
    if (!document.getElementById('admin-module-styles')) {
        const style = document.createElement('style');
        style.id = 'admin-module-styles';
        style.innerHTML = `
            .admin-card-panel {
                background-color: var(--surface-color);
                padding: 24px;
                border-radius: 12px;
                width: 100%;
                box-shadow: var(--shadow);
                border: 1px solid rgba(150,150,150,0.2);
                box-sizing: border-box;
                margin-bottom: 20px;
            }
            .admin-card-panel h3 {
                margin-top: 0;
                font-size: 18px;
                color: var(--text-primary);
                border-bottom: 1px solid rgba(150,150,150,0.2);
                padding-bottom: 15px;
                margin-bottom: 20px;
                display: flex;
                align-items: center;
                gap: 10px;
            }
            .admin-input-group {
                position: relative;
                display: flex;
                align-items: center;
                margin-bottom: 12px;
            }
            .admin-input-group .admin-icon {
                position: absolute;
                left: 12px;
                color: var(--text-secondary);
                font-size: 20px;
                pointer-events: none;
            }
            .admin-input-field {
                width: 100%;
                padding: 10px 10px 10px 40px; /* Spazio per l'icona */
                background: rgba(150,150,150,0.05);
                border: 1px solid rgba(150,150,150,0.2);
                border-radius: 8px;
                color: var(--text-primary);
                font-family: inherit;
                outline: none;
                transition: border-color 0.2s, box-shadow 0.2s;
            }
            .admin-input-field:focus { 
                border-color: var(--accent-color); 
                box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
            }
            
            .admin-checkbox-container {
                display: flex;
                align-items: center;
                font-size: 14px;
                margin-top: 15px;
                margin-bottom: 20px;
                color: var(--text-secondary);
                cursor: pointer;
                font-weight: 500;
            }
            .admin-checkbox-container input { margin-right: 10px; width: 18px; height: 18px; accent-color: var(--accent-color); }
            
            .status-log { 
                font-size: 14px; 
                color: var(--text-secondary); 
                margin-top: 15px; 
                text-align: center; 
                min-height: 15px; 
                font-weight: 600; 
                background: rgba(150,150,150,0.05);
                padding: 10px;
                border-radius: 8px;
                border: 1px solid rgba(150,150,150,0.2);
            }
            
            .btn-action {
                padding: 12px 15px;
                border: none;
                border-radius: 8px;
                cursor: pointer;
                font-weight: 600;
                font-size: 15px;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                width: 100%;
                transition: opacity 0.2s, transform 0.1s;
            }
            .btn-action:hover { opacity: 0.9; }
            .btn-action:active { transform: scale(0.98); }
            .btn-warning { background-color: #f59e0b; color: white; }
            
            @keyframes admin-spin { 100% { transform: rotate(360deg); } }
            .admin-fa-spin { animation: admin-spin 1s linear infinite; }
        `;
        document.head.appendChild(style);
    }

    // Struttura HTML del modulo
    container.innerHTML = `
        <div style="padding: 10px; max-width: 800px; margin: 0 auto;">
            <!-- CARD: Sincronizzazione Mappa e Credenziali -->
            <div class="admin-card-panel">
                <h3><span class="material-symbols-outlined" style="color:#f59e0b;">rotate_right</span> Sincronizzazione Mappa</h3>
                
                <p style="font-size: 13.5px; color: var(--text-secondary); margin-top: 0; line-height: 1.6; margin-bottom: 20px;">
                    Rigenera l'indice globale del database (mappa_file.json) di GitHub. Operazione necessaria se l'app esterna non visualizza i file caricati o eliminati di recente.
                </p>

                <div class="admin-input-group">
                    <span class="material-symbols-outlined admin-icon">person</span>
                    <input type="text" id="gh-owner" class="admin-input-field" placeholder="Username GitHub">
                </div>
                
                <div class="admin-input-group">
                    <span class="material-symbols-outlined admin-icon">folder</span>
                    <input type="text" id="gh-repo" class="admin-input-field" placeholder="Nome Repository">
                </div>
                
                <div class="admin-input-group">
                    <span class="material-symbols-outlined admin-icon">key</span>
                    <input type="password" id="gh-token" class="admin-input-field" placeholder="Token GitHub (PAT)">
                </div>
                
                <label class="admin-checkbox-container">
                    <input type="checkbox" id="remember-token"> Ricorda Token su questo dispositivo
                </label>

                <button id="btn-forza-mappa" class="btn-action btn-warning">
                    <span id="map-btn-icon" class="material-symbols-outlined" style="font-size: 20px;">cell_tower</span> Forza Creazione Mappa
                </button>
                
                <div id="status-log-map" class="status-log">In attesa...</div>
            </div>

            <!-- Segnaposto per futuri moduli Admin (ZIP, Calendario, ecc.) -->
            <div id="admin-future-modules-container"></div>
            
        </div>
    `;

    // Referenze DOM
    const ownerInput = container.querySelector('#gh-owner');
    const repoInput = container.querySelector('#gh-repo');
    const tokenInput = container.querySelector('#gh-token');
    const rememberChk = container.querySelector('#remember-token');
    const btnForzaMappa = container.querySelector('#btn-forza-mappa');
    const statusLogMap = container.querySelector('#status-log-map');
    const mapBtnIcon = container.querySelector('#map-btn-icon');

    // --- PRECOMPILAZIONE E CACHE DATI ---
    const defaultOwner = "HazeV98";
    const defaultRepo = "Toolbox";

    // Se esiste un salvataggio locale lo usiamo, altrimenti usiamo i default
    const savedOwner = localStorage.getItem('suite_gh_owner') || defaultOwner;
    const savedRepo = localStorage.getItem('suite_gh_repo') || defaultRepo;
    const savedToken = localStorage.getItem('suite_gh_token'); // Nessun default per il token per sicurezza
    
    ownerInput.value = savedOwner;
    repoInput.value = savedRepo;
    
    if (savedToken) {
        tokenInput.value = savedToken;
        rememberChk.checked = true;
    } else {
        rememberChk.checked = false;
    }

    // --- LOGICA GITHUB E SINCRONIZZAZIONE ---
    
    function gestisciMemoriaToken(owner, repo, token, remember) {
        if (remember) {
            localStorage.setItem('suite_gh_owner', owner);
            localStorage.setItem('suite_gh_repo', repo);
            localStorage.setItem('suite_gh_token', token);
        } else {
            // Se tolgo la spunta, ripulisco il token ma mantengo Owner e Repo se voglio
            localStorage.removeItem('suite_gh_token');
            localStorage.setItem('suite_gh_owner', owner);
            localStorage.setItem('suite_gh_repo', repo);
        }
    }

    async function aggiornaMappaFiles(owner, repo, token) {
        let listaRotazioni = [];
        try {
            const urlRot = `https://api.github.com/repos/${owner}/${repo}/contents/rotazioni`;
            const resRot = await fetch(urlRot, { headers: { "Authorization": `token ${token}` } });
            if (resRot.ok) {
                const filesRot = await resRot.json();
                listaRotazioni = filesRot.filter(f => f.type === "file").map(f => f.name);
            }
        } catch(e) {}

        let alberoCompleto = [];
        try {
            const resRepo = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers: { "Authorization": `token ${token}` } });
            if (resRepo.ok) {
                const repoData = await resRepo.json();
                const urlTree = `https://api.github.com/repos/${owner}/${repo}/git/trees/${repoData.default_branch}?recursive=1`;
                const resTree = await fetch(urlTree, { headers: { "Authorization": `token ${token}` } });
                if (resTree.ok) {
                    const treeData = await resTree.json();
                    alberoCompleto = treeData.tree.map(f => f.path);
                }
            }
        } catch(e) {}

        const mappaGlobale = { rotazioni: listaRotazioni, albero: alberoCompleto };
        const urlMappa = `https://api.github.com/repos/${owner}/${repo}/contents/mappa_file.json`;
        
        let shaMappa = null;
        try {
            const rM = await fetch(urlMappa, { headers: { "Authorization": `token ${token}` } });
            if (rM.ok) { 
                const dM = await rM.json(); 
                shaMappa = dM.sha; 
            }
        } catch(e) {}

        const putRes = await fetch(urlMappa, {
            method: "PUT",
            headers: { "Authorization": `token ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify({
                message: "Update mappa_file.json via Admin Suite",
                content: btoa(unescape(encodeURIComponent(JSON.stringify(mappaGlobale)))),
                sha: shaMappa || undefined
            })
        });

        if (!putRes.ok) throw new Error("Errore API GitHub: Verifica che il Token sia valido e abbia i permessi 'repo'.");
    }

    // --- AZIONE PULSANTE FORZA MAPPA ---
    btnForzaMappa.addEventListener('click', async () => {
        const owner = ownerInput.value.trim();
        const repo = repoInput.value.trim();
        const token = tokenInput.value.trim();

        if (!owner || !repo || !token) {
            statusLogMap.innerHTML = `<span style="color: #ef4444;"><span class="material-symbols-outlined" style="font-size:16px; vertical-align:middle;">warning</span> Compila Username, Repo e Token.</span>`;
            return;
        }

        // Salva i dati in base alla scelta della checkbox
        gestisciMemoriaToken(owner, repo, token, rememberChk.checked);

        // Feedback visivo UI
        btnForzaMappa.disabled = true;
        btnForzaMappa.style.opacity = '0.7';
        mapBtnIcon.innerText = 'sync';
        mapBtnIcon.classList.add('admin-fa-spin');
        
        statusLogMap.innerHTML = `<span style="color: var(--text-primary);">Rigenerazione mappa globale in corso...</span>`;

        try {
            await aggiornaMappaFiles(owner, repo, token);
            statusLogMap.innerHTML = `<span style="color: #10b981;"><span class="material-symbols-outlined" style="font-size:16px; vertical-align:middle;">check_circle</span> Mappa rigenerata con successo!</span>`;
        } catch (e) {
            console.error(e);
            statusLogMap.innerHTML = `<span style="color: #ef4444;"><span class="material-symbols-outlined" style="font-size:16px; vertical-align:middle;">error</span> ${e.message}</span>`;
        } finally {
            // Ripristino bottone
            btnForzaMappa.disabled = false;
            btnForzaMappa.style.opacity = '1';
            mapBtnIcon.classList.remove('admin-fa-spin');
            mapBtnIcon.innerText = 'cell_tower';
        }
    });
}

// ---------- Finestra del modulo (stile e lanciatore) ----------
const STILE = `:root{--accent-color:var(--primary);--text-primary:var(--text-main);--text-secondary:var(--text-muted);--surface-color:var(--surface);--surface-strong:var(--surface);--surface-soft:var(--surface-hover);--surface-light:var(--surface-hover);--border-soft:var(--border-color);--border-radius:16px;--radius-md:12px;--shadow:var(--shadow-md)}
:where(.tb-admin input:not([type=checkbox],[type=radio],[type=color],[type=range]),.tb-admin select,.tb-admin textarea){box-sizing:border-box;padding:10px;border:1px solid var(--border-color);border-radius:10px;background:var(--surface);color:var(--text-main);font:inherit;max-width:100%}
@keyframes spin{ 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
.hidden:where(.tb-admin,.tb-admin *){display: none !important;}
.modal-overlay:where(.tb-admin,.tb-admin *){position: fixed !important; inset: 0; width: 100%; height: 100%; background: rgba(2, 6, 23, 0.68); display: flex !important; align-items: center; justify-content: center; z-index: 2000; opacity: 1; transition: opacity 0.3s ease; backdrop-filter: blur(8px); padding: 1rem; overflow-y: auto;}
.modal-overlay.hidden:where(.tb-admin,.tb-admin *){opacity: 0; pointer-events: none; display: none !important;}
.modal-content:where(.tb-admin,.tb-admin *){background: var(--surface-color); width: min(92vw, 500px); max-width: 500px; max-height: 90vh; overflow-y: auto; border-radius: var(--border-radius); padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2); transform: translateY(0); transition: transform 0.3s ease;}
.modal-overlay.hidden .modal-content:where(.tb-admin,.tb-admin *){transform: translateY(20px);}
.modal-header:where(.tb-admin,.tb-admin *){display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; border-bottom: 1px solid rgba(150,150,150,0.2); padding-bottom: 0.8rem; position: sticky; top: -1.5rem; background: var(--surface-color); z-index: 2;}
.module-wrapper:where(.tb-admin,.tb-admin *){background: var(--surface-color); padding: 1.5rem; border-radius: var(--border-radius); box-shadow: var(--shadow); min-height: 60vh;}
[data-theme="dark"] .module-wrapper:where(.tb-admin,.tb-admin *),[data-theme="dark"] .modal-content:where(.tb-admin,.tb-admin *){background: linear-gradient(145deg, rgba(15, 23, 42, 0.96), rgba(8, 15, 30, 0.95)); color: var(--text-primary); border-color: var(--border-soft);}
.module-wrapper:where(.tb-admin,.tb-admin *){background: linear-gradient(145deg, rgba(255,255,255,0.96), rgba(248,250,252,0.9)); border: 1px solid var(--border-soft); padding: 1.25rem; border-radius: 24px; box-shadow: 0 22px 45px rgba(15, 23, 42, 0.1); min-height: 70vh; animation: fadeInUp 0.45s ease both; backdrop-filter: blur(14px);}
.modal-content:where(.tb-admin,.tb-admin *){border: 1px solid var(--border-soft); box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16);}
.module-wrapper input:where(.tb-admin,.tb-admin *),.module-wrapper textarea:where(.tb-admin,.tb-admin *),.module-wrapper select:where(.tb-admin,.tb-admin *){transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;}
.module-wrapper input:where(.tb-admin,.tb-admin *),.module-wrapper textarea:where(.tb-admin,.tb-admin *),.module-wrapper select:where(.tb-admin,.tb-admin *){border-radius: 14px;}
[data-theme="dark"] .module-wrapper input:where(.tb-admin,.tb-admin *),[data-theme="dark"] .module-wrapper textarea:where(.tb-admin,.tb-admin *),[data-theme="dark"] .module-wrapper select:where(.tb-admin,.tb-admin *){background: rgba(15, 23, 42, 0.82); color: var(--text-primary); border-color: rgba(148, 163, 184, 0.24);}
.module-wrapper .modal-content:where(.tb-admin,.tb-admin *){animation: fadeInUp 0.35s ease both;}
.modal-content:where(.tb-admin,.tb-admin *){border: 1px solid var(--border-soft); background: linear-gradient(145deg, rgba(255,255,255,0.97), rgba(248,250,252,0.94)); border-radius: 24px; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18); padding: 1.25rem; backdrop-filter: blur(16px);}
.modal-header:where(.tb-admin,.tb-admin *){background: transparent; border-bottom: none; margin-bottom: 0.9rem; padding-bottom: 0.2rem; position: static; top: auto;}
@keyframes fadeInUp{
    from {
        opacity: 0;
        transform: translateY(12px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
@keyframes riseIn{
    from {
        opacity: 0;
        transform: translateY(10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
@keyframes float{
    0%,
    100% {
        transform: translateY(0px) translateX(0px);
    }
    50% {
        transform: translateY(12px) translateX(8px);
    }
}

.tb-corpo{flex:1;overflow-y:auto;min-height:0}
.tb-corpo>*:not(style):not(.modal-overlay){border:0!important;background:transparent!important;box-shadow:none!important;backdrop-filter:none!important;padding:0!important;margin-top:0!important}
.tb-corpo :is(.contacts-header,.links-header,.notes-header,.pwd-header,.sensors-header,.list-header,.cal-header){border:0!important;padding:0!important;margin:0 0 12px!important}
.tb-corpo :is(.contacts-header,.links-header,.notes-header,.pwd-header,.sensors-header,.list-header,.cal-header)>:last-child:not(:first-child),.tb-corpo :is(.contacts-header,.links-header,.notes-header,.pwd-header,.sensors-header,.list-header,.cal-header)>button:only-child{margin-left:auto}
.tb-admin .icon-btn,.icon-btn.tb-admin,.tb-admin .list-options-btn,.list-options-btn.tb-admin,.tb-admin .btn-copy-contact,.btn-copy-contact.tb-admin,.tb-admin .btn-action-contact,.btn-action-contact.tb-admin,.tb-admin .btn-delete-contact,.btn-delete-contact.tb-admin{width:44px!important;height:44px!important;min-width:44px;flex:0 0 44px!important;padding:0!important;border-radius:50%!important;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box}
.tb-admin .icon-btn.hidden,.icon-btn.hidden.tb-admin{display:none!important}
`;
let finestra, parti = [], primaDi, osservatore;

function chiudi() {
    osservatore.disconnect();
    // stacca tutto dal documento: niente ID doppi tra moduli, i dati restano vivi
    parti = [...document.body.children].filter(el => !primaDi.has(el));
    parti.forEach(el => el.remove());
}

export async function avviaMotoreAdmin(db, authUtility, datiUtente, admin) {
    isAdmin = admin;
    window.__moduliAperti = true;
    if (!document.getElementById('stile-admin')) {
        document.head.insertAdjacentHTML('beforeend', `<style id="stile-admin">${STILE}</style><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0">`);
    }
    primaDi = new Set(document.body.children);
    osservatore = new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(n => { if (n !== finestra) n.classList?.add('tb-admin'); })));
    osservatore.observe(document.body, { childList: true });
    if (finestra) {
        document.body.append(...parti);
        finestra.style.display = 'flex';
        return;
    }
    document.body.insertAdjacentHTML('beforeend', `<div id="modal-admin-main" class="modal-overlay" style="display:flex;z-index:1000"><div class="modal-content" style="max-width:440px;height:85vh;display:flex;flex-direction:column;padding:20px;position:relative;transform:none;animation:none;backdrop-filter:none"><i class="fa-solid fa-xmark close-modal tb-x" role="button" aria-label="Chiudi" style="position:absolute;right:20px;top:20px;font-size:24px;cursor:pointer;color:var(--text-muted)"></i><h3 style="margin-top:0;color:var(--primary);font-weight:800;border-bottom:1px solid var(--border-color);padding-bottom:15px;display:flex;align-items:center;gap:10px"><i class="fa-solid fa-shield-halved"></i> Pannello Admin</h3><div class="tb-corpo tb-admin"></div></div></div>`);
    finestra = document.body.lastElementChild;
    finestra.onclick = (e) => { if (e.target === finestra || e.target.classList.contains('tb-x')) { chiudi(); finestra.style.display = 'none'; } };
    try {
        await init(finestra.querySelector('.tb-corpo'));
        [...document.body.children].filter(el => !primaDi.has(el) && el !== finestra).forEach(el => el.classList.add('tb-admin'));
    } catch (e) {
        console.error(e);
        chiudi();
        finestra = null;
        alert('Errore nell’apertura di Admin.');
    }
}
