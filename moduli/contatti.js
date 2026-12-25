import { getApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
const app = getApp();
const auth = getAuth(app);
let isAdmin = false;
import { getFirestore, collection, addDoc, query, where, onSnapshot, doc, deleteDoc, updateDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

if (!document.getElementById('contacts-module-styles')) {
    const style = document.createElement('style');
    style.id = 'contacts-module-styles';
    // ATTENZIONE: Aggiunto prefisso 'contact-' alle classi per evitare conflitti con links.js
    style.innerHTML = `
        .contacts-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
        .contacts-title { font-size: 1.3rem; margin: 0; display: flex; align-items: center; gap: 0.5rem; color: var(--accent-color); }
        
        .contact-category-group { margin-bottom: 1rem; background: var(--surface-color); border-radius: 12px; border: 1px solid rgba(150,150,150,0.2); box-shadow: 0 2px 4px rgba(0,0,0,0.02); overflow: hidden; }
        .contact-category-header { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.2rem; cursor: pointer; font-weight: 600; color: var(--text-primary); user-select: none; transition: background 0.2s; }
        .contact-category-header:hover { background: rgba(150,150,150,0.05); }
        .contact-category-group.open .contact-category-header { background: rgba(150,150,150,0.03); border-bottom: 1px solid rgba(150,150,150,0.1); }
        
        .contact-category-content { display: none; padding: 0.8rem; background: transparent; }
        .contact-category-group.open .contact-category-content { display: block; }
        
        .contact-category-group .chevron { transition: transform 0.3s ease; color: var(--text-secondary); }
        .contact-category-group.open .chevron { transform: rotate(90deg); }
        
        .contact-row { padding: 1rem 1.2rem; background: var(--surface-color); border: 1px solid rgba(150,150,150,0.2); border-radius: 8px; margin-bottom: 0.8rem; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
        .contact-row:last-child { margin-bottom: 0; }
        
        .contact-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed rgba(150,150,150,0.15); padding-bottom: 8px;}
        .contact-name { font-weight: 600; font-size: 1.1rem; color: var(--text-primary); }
        .contact-body { display: flex; justify-content: space-between; align-items: center; }
        .contact-number { font-size: 1.2rem; font-family: monospace; color: var(--text-primary); letter-spacing: 0.5px; }
        
        .contact-actions { display: flex; gap: 10px; }
        .btn-action-contact { 
            background: rgba(150,150,150,0.05); 
            border: 1px solid rgba(150,150,150,0.2); 
            color: var(--text-secondary); 
            cursor: pointer; 
            width: 38px; 
            height: 38px; 
            border-radius: 50%; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            transition: 0.2s; 
            text-decoration: none; 
            box-sizing: border-box;
        }
        .btn-action-contact:hover { background: rgba(150,150,150,0.1); color: var(--text-primary); }
        .btn-action-contact.call { background: rgba(16, 185, 129, 0.1); color: #10b981; border-color: rgba(16, 185, 129, 0.3); }
        .btn-action-contact.call:hover { background: rgba(16, 185, 129, 0.2); }
        
        .btn-delete-contact { background: none; border: none; color: var(--text-secondary); cursor: pointer; padding: 4px; display: flex; transition: 0.2s; }
        .btn-delete-contact:hover { color: #ef4444; }

        .contact-badge { font-size: 0.7rem; padding: 2px 6px; border-radius: 10px; margin-left: 8px; font-weight: bold; }
        .badge-public { background: rgba(16, 185, 129, 0.1); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); }
        .badge-private { background: rgba(150, 150, 150, 0.1); color: var(--text-secondary); border: 1px solid rgba(150, 150, 150, 0.3); }

        .copy-feedback {
            position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
            background: var(--text-primary); color: var(--bg-color); padding: 8px 16px;
            border-radius: 20px; font-size: 0.9rem; opacity: 0; pointer-events: none;
            transition: opacity 0.3s; z-index: 1000;
        }
        .copy-feedback.show { opacity: 1; }
    `;
    document.head.appendChild(style);

    if (!document.getElementById('contact-copy-feedback')) {
        const feedbackDiv = document.createElement('div');
        feedbackDiv.id = 'contact-copy-feedback';
        feedbackDiv.className = 'copy-feedback';
        feedbackDiv.innerText = 'Numero copiato!';
        document.body.appendChild(feedbackDiv);
    }
}

export function init(container) {
    const db = getFirestore(app);
    const user = auth.currentUser;
    
    if (!user) {
        container.innerHTML = `<div class="module-wrapper"><p style="text-align:center; color:red;">Devi fare l'accesso per utilizzare i Numeri Utili.</p></div>`;
        return;
    }

    container.innerHTML = `
        <div class="module-wrapper" style="position: relative; display: flex; flex-direction: column; height: 100%;">
            
            <div class="contacts-header">
                <div style="display: flex; gap: 0.5rem;">
                    ${isAdmin ? `
                    <button id="btn-admin-contacts" class="icon-btn" aria-label="Numeri Utenti" style="color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3);">
                        <span class="material-symbols-outlined">group</span>
                    </button>
                    ` : ''}
                    <button id="btn-new-contact" class="icon-btn" aria-label="Nuovo Numero" style="background: var(--accent-color); color: white;">
                        <span class="material-symbols-outlined">add</span>
                    </button>
                </div>
            </div>

            <div id="contacts-container" style="flex: 1; overflow-y: auto; padding-bottom: 2rem;">
                <div class="loader" style="margin: 2rem auto;"></div>
            </div>

            <!-- MODALE AGGIUNGI CONTATTO -->
            <div id="modal-add-contact" class="modal-overlay hidden">
                <div class="modal-content">
                    <div class="modal-header">
                        <h2 style="font-size: 1.3rem;">Aggiungi Numero</h2>
                        <button id="btn-close-add" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                    </div>
                    <form id="form-add-contact" style="display: flex; flex-direction: column; gap: 1rem;">
                        <div>
                            <label style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:5px; display:block;">Nome Contatto / Servizio</label>
                            <input type="text" id="contact-name" class="input-select" required placeholder="Es. Idraulico Mario">
                        </div>
                        <div>
                            <label style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:5px; display:block;">Numero di Telefono</label>
                            <input type="tel" id="contact-phone" class="input-select" required placeholder="Es. 333 123 4567">
                        </div>
                        <div>
                            <label style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:5px; display:block;">Categoria</label>
                            <select id="contact-category-sel" class="input-select" required>
                                <option value="" disabled selected>Scegli una categoria...</option>
                                <option value="__NEW__">+ Nuova categoria...</option>
                            </select>
                            <input type="text" id="contact-category-new" class="input-select hidden" style="margin-top: 0.5rem;" placeholder="Nome nuova categoria">
                        </div>
                        
                        ${isAdmin ? `
                        <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.95rem; cursor: pointer; margin-top: 0.5rem; color: var(--text-primary);">
                            <input type="checkbox" id="contact-is-public" style="width:18px; height:18px; accent-color: var(--accent-color);">
                            Visibile a tutti (Pubblico)
                        </label>
                        ` : ''}

                        <button type="submit" class="btn primary" style="margin-top: 1rem;">Salva Numero</button>
                    </form>
                </div>
            </div>

            <!-- MODALE ADMIN: GESTIONE CONTATTI UTENTI -->
            ${isAdmin ? `
            <div id="modal-admin-contacts-view" class="modal-overlay hidden">
                <div class="modal-content" style="max-height: 85vh; display: flex; flex-direction: column;">
                    <div class="modal-header" style="position: sticky; top: -1.5rem; background: var(--surface-color); z-index: 10;">
                        <h2 style="font-size: 1.3rem; color: #f59e0b; display:flex; align-items:center; gap:8px;">
                            <span class="material-symbols-outlined">group</span> Numeri Utenti
                        </h2>
                        <button id="btn-close-admin-contacts" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                    </div>
                    <p style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 1rem;">
                        Qui vedi tutti i numeri salvati privatamente dagli utenti. Puoi promuoverli a "Pubblici" per renderli visibili a tutti.
                    </p>
                    <div id="admin-contacts-container" style="flex: 1; overflow-y: auto;"></div>
                </div>
            </div>
            ` : ''}
        </div>
    `;

    // --- REFERENZE DOM E CHIUSURA MODALI (CLICK FUORI) ---
    const contactsContainer = container.querySelector('#contacts-container');
    const modalAdd = container.querySelector('#modal-add-contact');
    const formAdd = container.querySelector('#form-add-contact');
    const selCategory = container.querySelector('#contact-category-sel');
    const inputNewCat = container.querySelector('#contact-category-new');
    
    const btnAdminContacts = container.querySelector('#btn-admin-contacts');
    const modalAdminView = container.querySelector('#modal-admin-contacts-view');
    const adminContactsContainer = container.querySelector('#admin-contacts-container');

    // Chiusura modali cliccando fuori
    container.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.add('hidden');
                if (overlay.id === 'modal-add-contact') {
                    formAdd.reset();
                    if (inputNewCat) inputNewCat.classList.add('hidden');
                } else if (overlay.id === 'modal-admin-contacts-view') {
                    if (unsubAdmin) { unsubAdmin(); unsubAdmin = null; }
                }
            }
        });
    });

    // --- STATO ---
    let publicContacts = [];
    let privateContacts = [];
    let existingCategories = new Set();
    let unsubPublic, unsubPrivate, unsubAdmin;

    function copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            const feedback = document.getElementById('contact-copy-feedback');
            if (feedback) {
                feedback.classList.add('show');
                setTimeout(() => feedback.classList.remove('show'), 2000);
            }
        }).catch(err => console.error("Errore copia:", err));
    }

    // --- RENDER PRINCIPALE ---
    function renderContacts() {
        const allContacts = [...publicContacts, ...privateContacts];
        contactsContainer.innerHTML = '';
        existingCategories.clear();

        if (allContacts.length === 0) {
            contactsContainer.innerHTML = `<div class="status-message" style="text-align:center; margin-top:2rem; color:var(--text-secondary);">Nessun numero salvato. Aggiungine uno!</div>`;
            aggiornaSelectCategorie();
            return;
        }

        const grouped = {};
        allContacts.forEach(contact => {
            existingCategories.add(contact.category);
            if (!grouped[contact.category]) grouped[contact.category] = [];
            grouped[contact.category].push(contact);
        });

        Object.keys(grouped).sort().forEach(category => {
            const groupDiv = document.createElement('div');
            groupDiv.className = 'contact-category-group'; // Nuova classe

            let html = `
                <div class="contact-category-header">
                    <span>${category} <span style="font-size:0.8rem; margin-left:5px; color:var(--text-secondary);">(${grouped[category].length})</span></span>
                    <span class="material-symbols-outlined chevron">chevron_right</span>
                </div>
                <div class="contact-category-content">
            `;

            grouped[category].sort((a,b) => a.name.localeCompare(b.name)).forEach(contact => {
                const isMine = contact.ownerId === user.uid;
                const canDelete = isAdmin || (isMine && !contact.isPublic);
                
                let badge = contact.isPublic 
                    ? `<span class="contact-badge badge-public">Pubblico</span>` 
                    : `<span class="contact-badge badge-private">Privato</span>`;

                html += `
                    <div class="contact-row">
                        <div class="contact-header">
                            <div style="display:flex; align-items:center;">
                                <span class="contact-name">${contact.name}</span>
                                ${isAdmin || (!contact.isPublic && isMine) ? badge : ''}
                            </div>
                            ${canDelete ? `<button class="btn-delete-contact" data-id="${contact.id}" title="Elimina"><span class="material-symbols-outlined" style="font-size:18px;">delete</span></button>` : ''}
                        </div>
                        <div class="contact-body">
                            <span class="contact-number">${contact.phone}</span>
                            <div class="contact-actions">
                                <button class="btn-action-contact btn-copy-contact" data-phone="${contact.phone}" title="Copia Numero">
                                    <span class="material-symbols-outlined" style="font-size:20px;">content_copy</span>
                                </button>
                                <a href="tel:${contact.phone.replace(/\s+/g, '')}" class="btn-action-contact call" title="Chiama">
                                    <span class="material-symbols-outlined" style="font-size:20px;">call</span>
                                </a>
                            </div>
                        </div>
                    </div>
                `;
            });

            html += `</div>`;
            groupDiv.innerHTML = html;

            groupDiv.querySelector('.contact-category-header').addEventListener('click', () => {
                groupDiv.classList.toggle('open');
            });

            groupDiv.querySelectorAll('.btn-copy-contact').forEach(btn => {
                btn.addEventListener('click', () => copyToClipboard(btn.dataset.phone));
            });

            groupDiv.querySelectorAll('.btn-delete-contact').forEach(btn => {
                btn.addEventListener('click', async () => {
                    if (confirm("Sei sicuro di voler eliminare questo contatto?")) {
                        await deleteDoc(doc(db, 'contacts', btn.dataset.id));
                    }
                });
            });

            contactsContainer.appendChild(groupDiv);
        });

        aggiornaSelectCategorie();
    }

    // --- AGGIORNA TENDINA CATEGORIE ---
    function aggiornaSelectCategorie() {
        const opts = Array.from(existingCategories).sort();
        let html = `<option value="" disabled selected>Scegli una categoria...</option>`;
        opts.forEach(c => html += `<option value="${c}">${c}</option>`);
        html += `<option value="__NEW__" style="font-weight:bold; color:var(--accent-color);">+ Nuova categoria...</option>`;
        selCategory.innerHTML = html;
    }

    selCategory.addEventListener('change', (e) => {
        if (e.target.value === '__NEW__') {
            inputNewCat.classList.remove('hidden');
            inputNewCat.required = true;
            inputNewCat.focus();
        } else {
            inputNewCat.classList.add('hidden');
            inputNewCat.required = false;
        }
    });

    // --- AGGIUNTA CONTATTO ---
    container.querySelector('#btn-new-contact').addEventListener('click', () => {
        modalAdd.classList.remove('hidden');
    });
    container.querySelector('#btn-close-add').addEventListener('click', () => {
        modalAdd.classList.add('hidden');
        formAdd.reset();
        inputNewCat.classList.add('hidden');
    });

    formAdd.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = container.querySelector('#contact-name').value.trim();
        const phone = container.querySelector('#contact-phone').value.trim();
        let category = selCategory.value;
        if (category === '__NEW__') category = inputNewCat.value.trim();
        
        const isPublicChk = container.querySelector('#contact-is-public');
        const isPublic = isPublicChk ? isPublicChk.checked : false;

        if (!name || !phone || !category) return;

        const btnSubmit = formAdd.querySelector('button[type="submit"]');
        btnSubmit.disabled = true;

        try {
            await addDoc(collection(db, 'contacts'), {
                name,
                phone,
                category,
                ownerId: user.uid,
                ownerEmail: user.email,
                isPublic: isPublic,
                createdAt: Date.now()
            });
            modalAdd.classList.add('hidden');
            formAdd.reset();
            inputNewCat.classList.add('hidden');
        } catch (error) {
            alert("Errore durante il salvataggio.");
        } finally {
            btnSubmit.disabled = false;
        }
    });

    // --- DATABASE LISTENERS ---
    const qPub = query(collection(db, 'contacts'), where('isPublic', '==', true));
    unsubPublic = onSnapshot(qPub, (snap) => {
        publicContacts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderContacts();
    });

    const qPriv = query(collection(db, 'contacts'), where('ownerId', '==', user.uid), where('isPublic', '==', false));
    unsubPrivate = onSnapshot(qPriv, (snap) => {
        privateContacts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderContacts();
    });

    // --- PANNELLO ADMIN (CONTATTI UTENTI) ---
    if (isAdmin && btnAdminContacts) {
        btnAdminContacts.addEventListener('click', () => {
            modalAdminView.classList.remove('hidden');
            
            const qAdmin = query(collection(db, 'contacts'), where('isPublic', '==', false));
            adminContactsContainer.innerHTML = '<div class="loader" style="margin:2rem auto;"></div>';

            if (unsubAdmin) unsubAdmin();
            unsubAdmin = onSnapshot(qAdmin, (snap) => {
                adminContactsContainer.innerHTML = '';
                const userContacts = snap.docs
                    .map(d => ({ id: d.id, ...d.data() }))
                    .filter(c => c.ownerId !== user.uid);

                if (userContacts.length === 0) {
                    adminContactsContainer.innerHTML = `<p style="text-align:center; color:var(--text-secondary); margin-top:2rem;">Nessun numero privato di altri utenti.</p>`;
                    return;
                }

                const groupedUsers = {};
                userContacts.forEach(contact => {
                    if (!groupedUsers[contact.category]) groupedUsers[contact.category] = [];
                    groupedUsers[contact.category].push(contact);
                });

                Object.keys(groupedUsers).sort().forEach(category => {
                    const catTitle = document.createElement('h3');
                    catTitle.style.cssText = "font-size:1rem; margin: 1rem 0 0.5rem 0; color:var(--text-secondary); border-bottom:1px solid rgba(150,150,150,0.2); padding-bottom:5px;";
                    catTitle.innerText = category;
                    adminContactsContainer.appendChild(catTitle);

                    groupedUsers[category].forEach(contact => {
                        const row = document.createElement('div');
                        row.className = 'contact-row';
                        row.style.background = "var(--surface-color)";
                        row.style.padding = "0.8rem";
                        row.style.boxShadow = "none";
                        
                        row.innerHTML = `
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                                <span class="contact-name">${contact.name}</span>
                                <span style="font-size:0.8rem; color:#f59e0b;">da: ${contact.ownerEmail}</span>
                            </div>
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="contact-number">${contact.phone}</span>
                                <button class="btn outline btn-promote" data-id="${contact.id}" style="padding: 6px 10px; font-size: 0.8rem; flex:none;">Promuovi</button>
                            </div>
                        `;

                        row.querySelector('.btn-promote').addEventListener('click', async () => {
                            if (confirm(`Rendere il numero di "${contact.name}" visibile a tutti gli utenti?`)) {
                                await updateDoc(doc(db, 'contacts', contact.id), { isPublic: true });
                            }
                        });

                        adminContactsContainer.appendChild(row);
                    });
                });
            });
        });

        container.querySelector('#btn-close-admin-contacts').addEventListener('click', () => {
            modalAdminView.classList.add('hidden');
            if (unsubAdmin) { unsubAdmin(); unsubAdmin = null; }
        });
    }

    // Cleanup
    const observer = new MutationObserver(() => {
        if (!document.body.contains(container)) {
            if (unsubPublic) unsubPublic();
            if (unsubPrivate) unsubPrivate();
            if (unsubAdmin) unsubAdmin();
            observer.disconnect();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
}

// ---------- Finestra del modulo (stile e lanciatore) ----------
const STILE = `:root{--accent-color:var(--primary);--text-primary:var(--text-main);--text-secondary:var(--text-muted);--surface-color:var(--surface);--surface-strong:var(--surface);--surface-soft:var(--surface-hover);--surface-light:var(--surface-hover);--border-soft:var(--border-color);--border-radius:16px;--radius-md:12px;--shadow:var(--shadow-md)}
:where(.tb-contatti input:not([type=checkbox],[type=radio],[type=color],[type=range]),.tb-contatti select,.tb-contatti textarea){box-sizing:border-box;padding:10px;border:1px solid var(--border-color);border-radius:10px;background:var(--surface);color:var(--text-main);font:inherit;max-width:100%}
.loader:where(.tb-contatti,.tb-contatti *){border: 4px solid rgba(150, 150, 150, 0.2); border-top: 4px solid var(--accent-color); border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin-top: 1rem;}
@keyframes spin{ 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
.input-select:where(.tb-contatti,.tb-contatti *){width: 100%; padding: 0.8rem; border: 1px solid var(--text-secondary); border-radius: 8px; background: transparent; color: var(--text-primary); font-family: inherit;}
.btn:where(.tb-contatti,.tb-contatti *){flex: 1; padding: 0.8rem; border: none; border-radius: 8px; cursor: pointer; font-weight: bold; font-size: 1rem; transition: opacity 0.2s, transform 0.1s;}
.btn:hover:where(.tb-contatti,.tb-contatti *){opacity: 0.9;}
.btn:active:where(.tb-contatti,.tb-contatti *){transform: scale(0.98);}
.btn.primary:where(.tb-contatti,.tb-contatti *){background: var(--accent-color); color: white;}
.btn.outline:where(.tb-contatti,.tb-contatti *){background: transparent; border: 1px solid var(--accent-color); color: var(--accent-color);}
.icon-btn:where(.tb-contatti,.tb-contatti *){background: none; border: none; color: var(--text-primary); cursor: pointer; padding: 8px; display: flex; align-items: center; justify-content: center; border-radius: 50%; transition: background-color 0.2s;}
.icon-btn:hover:where(.tb-contatti,.tb-contatti *){background-color: rgba(150, 150, 150, 0.1);}
.hidden:where(.tb-contatti,.tb-contatti *){display: none !important;}
.modal-overlay:where(.tb-contatti,.tb-contatti *){position: fixed !important; inset: 0; width: 100%; height: 100%; background: rgba(2, 6, 23, 0.68); display: flex !important; align-items: center; justify-content: center; z-index: 2000; opacity: 1; transition: opacity 0.3s ease; backdrop-filter: blur(8px); padding: 1rem; overflow-y: auto;}
.modal-overlay.hidden:where(.tb-contatti,.tb-contatti *){opacity: 0; pointer-events: none; display: none !important;}
.modal-content:where(.tb-contatti,.tb-contatti *){background: var(--surface-color); width: min(92vw, 500px); max-width: 500px; max-height: 90vh; overflow-y: auto; border-radius: var(--border-radius); padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2); transform: translateY(0); transition: transform 0.3s ease;}
.modal-overlay.hidden .modal-content:where(.tb-contatti,.tb-contatti *){transform: translateY(20px);}
.modal-header:where(.tb-contatti,.tb-contatti *){display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; border-bottom: 1px solid rgba(150,150,150,0.2); padding-bottom: 0.8rem; position: sticky; top: -1.5rem; background: var(--surface-color); z-index: 2;}
.module-wrapper:where(.tb-contatti,.tb-contatti *){background: var(--surface-color); padding: 1.5rem; border-radius: var(--border-radius); box-shadow: var(--shadow); min-height: 60vh;}
[data-theme="dark"] .module-wrapper:where(.tb-contatti,.tb-contatti *),[data-theme="dark"] .modal-content:where(.tb-contatti,.tb-contatti *){background: linear-gradient(145deg, rgba(15, 23, 42, 0.96), rgba(8, 15, 30, 0.95)); color: var(--text-primary); border-color: var(--border-soft);}
.btn:where(.tb-contatti,.tb-contatti *){border-radius: 999px; font-weight: 600; transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease; box-shadow: 0 8px 18px rgba(15, 23, 42, 0.08); position: relative; overflow: hidden;}
.btn:where(.tb-contatti,.tb-contatti *)::after{content: ""; position: absolute; inset: 0; background: linear-gradient(120deg, transparent 0%, rgba(255,255,255,0.22) 35%, transparent 65%); transform: translateX(-160%); transition: transform 0.55s ease;}
.btn:hover:where(.tb-contatti,.tb-contatti *)::after{transform: translateX(160%);}
.btn:hover:where(.tb-contatti,.tb-contatti *){transform: translateY(-2px); box-shadow: 0 12px 22px rgba(15, 23, 42, 0.12);}
.btn.primary:where(.tb-contatti,.tb-contatti *){background: linear-gradient(135deg, var(--accent-color), #60a5fa); color: white;}
.input-select:where(.tb-contatti,.tb-contatti *){border-radius: 14px; border: 1px solid var(--border-soft); background: rgba(255, 255, 255, 0.7); box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.04);}
[data-theme="dark"] .input-select:where(.tb-contatti,.tb-contatti *){background: rgba(15, 23, 42, 0.55);}
.input-select:focus:where(.tb-contatti,.tb-contatti *){outline: none; border-color: var(--accent-color); box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.18); transform: translateY(-1px);}
.module-wrapper:where(.tb-contatti,.tb-contatti *){background: linear-gradient(145deg, rgba(255,255,255,0.96), rgba(248,250,252,0.9)); border: 1px solid var(--border-soft); padding: 1.25rem; border-radius: 24px; box-shadow: 0 22px 45px rgba(15, 23, 42, 0.1); min-height: 70vh; animation: fadeInUp 0.45s ease both; backdrop-filter: blur(14px);}
.modal-content:where(.tb-contatti,.tb-contatti *){border: 1px solid var(--border-soft); box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16);}
.module-wrapper .icon-btn:where(.tb-contatti,.tb-contatti *),.module-wrapper .btn:where(.tb-contatti,.tb-contatti *),.module-wrapper input:where(.tb-contatti,.tb-contatti *),.module-wrapper textarea:where(.tb-contatti,.tb-contatti *),.module-wrapper select:where(.tb-contatti,.tb-contatti *){transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;}
.module-wrapper .icon-btn:hover:where(.tb-contatti,.tb-contatti *),.module-wrapper .btn:hover:where(.tb-contatti,.tb-contatti *){transform: translateY(-1px);}
.module-wrapper .contacts-header:where(.tb-contatti,.tb-contatti *){display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-bottom: 0.8rem; border-bottom: 1px solid rgba(148, 163, 184, 0.16);}
.module-wrapper .contact-row:where(.tb-contatti,.tb-contatti *),.module-wrapper .contact-category-group:where(.tb-contatti,.tb-contatti *){border: 1px solid var(--border-soft); border-radius: 16px; background: rgba(255, 255, 255, 0.72); box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);}
[data-theme="dark"] .module-wrapper .contact-row:where(.tb-contatti,.tb-contatti *),[data-theme="dark"] .module-wrapper .contact-category-group:where(.tb-contatti,.tb-contatti *){background: rgba(15, 23, 42, 0.82); color: var(--text-primary); border-color: rgba(148, 163, 184, 0.24);}
.module-wrapper .contact-row:where(.tb-contatti,.tb-contatti *){padding: 0.9rem 1rem; margin-bottom: 0.7rem;}
.module-wrapper .status-message:where(.tb-contatti,.tb-contatti *){padding: 1.5rem; border-radius: 20px; background: rgba(255, 255, 255, 0.5); border: 1px dashed rgba(148, 163, 184, 0.2);}
[data-theme="dark"] .module-wrapper .status-message:where(.tb-contatti,.tb-contatti *){background: rgba(15, 23, 42, 0.72); border-color: rgba(148, 163, 184, 0.22);}
.module-wrapper input:where(.tb-contatti,.tb-contatti *),.module-wrapper textarea:where(.tb-contatti,.tb-contatti *),.module-wrapper select:where(.tb-contatti,.tb-contatti *){border-radius: 14px;}
[data-theme="dark"] .module-wrapper input:where(.tb-contatti,.tb-contatti *),[data-theme="dark"] .module-wrapper textarea:where(.tb-contatti,.tb-contatti *),[data-theme="dark"] .module-wrapper select:where(.tb-contatti,.tb-contatti *),[data-theme="dark"] .input-select:where(.tb-contatti,.tb-contatti *){background: rgba(15, 23, 42, 0.82); color: var(--text-primary); border-color: rgba(148, 163, 184, 0.24);}
.module-wrapper .modal-content:where(.tb-contatti,.tb-contatti *){animation: fadeInUp 0.35s ease both;}
.modal-content:where(.tb-contatti,.tb-contatti *){border: 1px solid var(--border-soft); background: linear-gradient(145deg, rgba(255,255,255,0.97), rgba(248,250,252,0.94)); border-radius: 24px; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18); padding: 1.25rem; backdrop-filter: blur(16px);}
.icon-btn:where(.tb-contatti,.tb-contatti *){background: rgba(255,255,255,0.72); border: 1px solid var(--border-soft); box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06); backdrop-filter: blur(8px);}
.icon-btn:hover:where(.tb-contatti,.tb-contatti *){background: rgba(255,255,255,0.95); transform: translateY(-1px);}
.modal-header .icon-btn:where(.tb-contatti,.tb-contatti *){background: transparent; border: none; box-shadow: none; backdrop-filter: none; padding: 0.4rem; min-width: 36px; min-height: 36px; border-radius: 999px;}
.modal-header .icon-btn:hover:where(.tb-contatti,.tb-contatti *){background: rgba(148, 163, 184, 0.14);}
[data-theme="dark"] .icon-btn:where(.tb-contatti,.tb-contatti *){background: rgba(255, 255, 255, 0.06); border-color: rgba(148, 163, 184, 0.2); color: var(--text-primary);}
[data-theme="dark"] .icon-btn:hover:where(.tb-contatti,.tb-contatti *){background: rgba(255, 255, 255, 0.12);}
.modal-header:where(.tb-contatti,.tb-contatti *){background: transparent; border-bottom: none; margin-bottom: 0.9rem; padding-bottom: 0.2rem; position: static; top: auto;}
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
.tb-contatti .icon-btn,.icon-btn.tb-contatti,.tb-contatti .list-options-btn,.list-options-btn.tb-contatti,.tb-contatti .btn-copy-contact,.btn-copy-contact.tb-contatti,.tb-contatti .btn-action-contact,.btn-action-contact.tb-contatti,.tb-contatti .btn-delete-contact,.btn-delete-contact.tb-contatti{width:44px!important;height:44px!important;min-width:44px;flex:0 0 44px!important;padding:0!important;border-radius:50%!important;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box}
.tb-contatti .icon-btn.hidden,.icon-btn.hidden.tb-contatti{display:none!important}
`;
let finestra, parti = [], primaDi, osservatore;

function chiudi() {
    osservatore.disconnect();
    // stacca tutto dal documento: niente ID doppi tra moduli, i dati restano vivi
    parti = [...document.body.children].filter(el => !primaDi.has(el));
    parti.forEach(el => el.remove());
}

export async function avviaMotoreContatti(db, authUtility, datiUtente, admin) {
    isAdmin = admin;
    window.__moduliAperti = true;
    if (!document.getElementById('stile-contatti')) {
        document.head.insertAdjacentHTML('beforeend', `<style id="stile-contatti">${STILE}</style><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0">`);
    }
    primaDi = new Set(document.body.children);
    osservatore = new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(n => { if (n !== finestra) n.classList?.add('tb-contatti'); })));
    osservatore.observe(document.body, { childList: true });
    if (finestra) {
        document.body.append(...parti);
        finestra.style.display = 'flex';
        return;
    }
    document.body.insertAdjacentHTML('beforeend', `<div id="modal-contatti-main" class="modal-overlay" style="display:flex;z-index:1000"><div class="modal-content" style="max-width:440px;height:85vh;display:flex;flex-direction:column;padding:20px;position:relative;transform:none;animation:none;backdrop-filter:none"><i class="fa-solid fa-xmark close-modal tb-x" role="button" aria-label="Chiudi" style="position:absolute;right:20px;top:20px;font-size:24px;cursor:pointer;color:var(--text-muted)"></i><h3 style="margin-top:0;color:var(--primary);font-weight:800;border-bottom:1px solid var(--border-color);padding-bottom:15px;display:flex;align-items:center;gap:10px"><i class="fa-solid fa-phone"></i> Numeri utili</h3><div class="tb-corpo tb-contatti"></div></div></div>`);
    finestra = document.body.lastElementChild;
    finestra.onclick = (e) => { if (e.target === finestra || e.target.classList.contains('tb-x')) { chiudi(); finestra.style.display = 'none'; } };
    try {
        await init(finestra.querySelector('.tb-corpo'));
        [...document.body.children].filter(el => !primaDi.has(el) && el !== finestra).forEach(el => el.classList.add('tb-contatti'));
    } catch (e) {
        console.error(e);
        chiudi();
        finestra = null;
        alert('Errore nell’apertura di Numeri utili.');
    }
}
