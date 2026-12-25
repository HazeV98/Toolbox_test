import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, sendPasswordResetEmail, signOut, onAuthStateChanged, updatePassword } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, collection, getDocs, updateDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyAQDlKPDo7NArMtlBwpwpe5VVQDKH2bXac",
    authDomain: "suite-35b2b.firebaseapp.com",
    projectId: "suite-35b2b",
    storageBucket: "suite-35b2b.firebasestorage.app",
    messagingSenderId: "712306399383",
    appId: "1:712306399383:web:4a2dac034b54a0613b71d2"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

const NOME_APP = 'Toolbox';
const ADMIN_UID = "07K6IzDZTWScoi8qhpmt6OU8mxf1";
let isAdmin = false;
const db = getFirestore(app);

const CSS_BASE = String.raw`
.app-grid .app-btn { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; text-decoration: none; cursor: pointer; position: relative; width: 100%; min-width: 0; animation: slideInUpBouncy 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
.app-grid .app-btn:active .app-icon { transform: scale(0.88) translateY(4px); box-shadow: 0 1px 3px rgba(0,0,0,0.2), inset 0 6px 12px rgba(0,0,0,0.3); filter: brightness(0.9); transition: all 0.1s cubic-bezier(0.4, 0, 0.2, 1); }
.app-grid .app-btn:active .app-label { transform: scale(0.95); opacity: 0.7; transition: all 0.15s; }

.app-grid .app-icon { width: 62px; height: 62px; margin: 0 auto 10px auto; border-radius: 18px; color: white; font-size: 28px; display: flex; align-items: center; justify-content: center; box-shadow: 0 12px 24px -6px rgba(0,0,0,0.3), 0 4px 8px -2px rgba(0,0,0,0.15), inset 0 -6px 12px rgba(0,0,0,0.25); border: 1px solid rgba(0,0,0,0.05); transition: var(--transition); overflow: visible; position: relative; }
.app-grid .app-icon::before { content: ""; position: absolute; border-radius: inherit; top: 0; left: 0; width: 100%; height: 100%; background: rgba(255,255,255,0.4); opacity: 0; transition: opacity 0.3s; pointer-events: none; z-index: 2; }
.app-grid .app-btn:active .app-icon::before { opacity: 1; transition: 0s; }
.app-grid .app-icon::after { display: none; }
.app-grid .app-label { font-size: var(--label-size); color: var(--text-main); font-weight: 600; text-align: center; line-height: 1.2; text-shadow: none; width: 100%; word-wrap: break-word; transition: var(--transition); }



.sidebar-overlay { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); z-index: 5999; animation: fadeIn 0.3s ease; }
.sidebar { position: fixed; top: 0; left: -320px; width: 280px; height: 100%; background-color: var(--surface); box-shadow: var(--shadow-lg); z-index: 6000; transition: left 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); display: flex; flex-direction: column; overflow-y: auto;}
.sidebar.open { left: 0; }
.sidebar-header { display: flex; justify-content: space-between; align-items: center; padding: 28px 24px; background: linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%); color: white; }
.sidebar-header h3 { margin:0; font-weight: 700; display: flex; align-items: center; gap: 10px;}
.sidebar-link { padding: 16px 24px; text-decoration: none; color: var(--text-main); font-size: 15px; font-weight: 500; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; transition: all 0.2s; }
.sidebar-link i { width: 28px; text-align: left; font-size: 18px; color: var(--text-muted); transition: color 0.2s;}
.sidebar-link:active, .sidebar-link:hover { background-color: var(--surface-hover); color: var(--primary); padding-left: 28px; }
.sidebar-link:active i, .sidebar-link:hover i { color: var(--primary); }

.btn-action { background-color: var(--success); color: white; border: none; padding: 16px; font-size: 16px; font-weight: 700; border-radius: var(--radius-md); cursor: pointer; width: 100%; margin-top: 10px; display:flex; justify-content:center; align-items:center; gap:8px; box-shadow: 0 8px 16px rgba(15,157,88,0.25); transition: var(--transition);}
.btn-action:hover { transform: translateY(-2px); box-shadow: 0 12px 20px rgba(15,157,88,0.3); filter: brightness(1.05); }
.btn-action:active { transform: scale(0.96) translateY(2px); box-shadow: 0 4px 8px rgba(15,157,88,0.2); }

.modal-overlay { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.6); justify-content: center; align-items: center; z-index: 7000; padding: 20px; box-sizing: border-box; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); animation: fadeIn 0.3s ease; }
.modal-content { background: var(--surface); padding: 32px; border-radius: var(--radius-lg); width: 100%; max-width: 380px; text-align: left; box-shadow: var(--shadow-lg), 0 0 0 1px rgba(255,255,255,0.4) inset; border: 1px solid var(--border-color); position: relative; color: var(--text-main); max-height: 90vh; overflow-y: auto; animation: modalPop 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

.float-wrapper { position: relative; margin-bottom: 16px; width: 100%; }
.float-wrapper .input-field { margin-bottom: 0; padding: 22px 14px 10px 14px; }
.float-wrapper label { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 14px; transition: 0.2s cubic-bezier(0.4, 0, 0.2, 1); pointer-events: none; font-weight: 500; }
.float-wrapper .input-field:focus + label, .float-wrapper .input-field:not(:placeholder-shown) + label { top: 12px; font-size: 11px; color: var(--primary); font-weight: 700; }

.input-field { width: 100%; padding: 14px; margin-bottom: 16px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 15px; background-color: var(--surface-hover); color: var(--text-main); font-family: inherit; transition: var(--transition); }
.input-field:focus { border-color: var(--primary); outline: none; background-color: var(--surface); transform: translateY(-2px); box-shadow: 0 8px 16px var(--primary-glow); }
.input-field::placeholder { color: var(--text-muted); opacity: 0.7; }

.btn-modal { border: none; border-radius: 12px; padding: 14px; cursor: pointer; font-weight: 700; font-size: 15px; width: 100%; margin-top: 10px; display:flex; justify-content:center; align-items:center; gap:8px; transition: var(--transition);}
.btn-modal:active { transform: scale(0.96); }
.btn-outline { background-color: transparent; border: 2px solid var(--primary); color: var(--primary); padding: 10px 16px; border-radius: var(--radius-md); font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: 0.2s;}
.btn-outline:hover { background-color: var(--primary); color: white; }

.color-picker-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; background: var(--surface-hover); padding: 12px; border-radius: 12px; border: 1px solid var(--border-color); transition: var(--transition); }
.color-picker-row:hover { border-color: var(--primary); }
.color-picker-row label { font-size: 13px; font-weight: 600; color: var(--text-main); }
input[type="color"] { width: 44px; height: 44px; border: none; border-radius: 10px; cursor: pointer; padding: 0; background: transparent; }
input[type="range"] { width: 100%; margin: 10px 0; accent-color: var(--primary); }

.app-icon .app-notif-badge { z-index: 5; pointer-events: none; align-items: center !important; justify-content: center !important; box-sizing: border-box !important; min-width: 22px !important; height: 22px !important; padding: 0 6px !important; border-radius: 11px !important; font-size: 13px !important; line-height: 1 !important; top: -6px !important; right: -6px !important; text-align: center; font-variant-numeric: tabular-nums; }
.badge-notif { position: absolute; top: -6px; right: -6px; background: var(--danger); color: white; border-radius: 50%; font-size: 11px; font-weight: 800; min-width: 22px; height: 22px; padding: 0 5px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 8px rgba(217,48,37,0.4); border: 2px solid var(--surface); z-index: 20; pointer-events: none; }

.banner-alert { padding: 14px; border-radius: var(--radius-md); font-size: 14px; font-weight: 700; text-align: center; margin-bottom: 20px; width: 100%; max-width: 800px; margin-left: auto; margin-right: auto; cursor: pointer; box-shadow: var(--shadow-md); display:flex; align-items:center; justify-content:center; gap:10px; transition: var(--transition); animation: slideInUpBouncy 0.5s ease both, breathe 3s infinite ease-in-out 0.5s;}
.banner-alert:active { transform: scale(0.96); }
.banner-yellow { background: #fff3cd; color: #856404; border: 1px solid #ffeeba; }
.banner-red { background: var(--danger); color: white; }

/* ================================================================= */
/* --- STILI SPECIFICI PER I FILE E I MODULI INIETTATI ---           */
/* ================================================================= */
.folder-btn { background-color: var(--surface); color: var(--text-main); border: 2px solid var(--border-color); padding: 24px 20px; font-size: 16px; font-weight: 600; border-radius: var(--radius-md); cursor: pointer; text-align: left; box-shadow: var(--shadow-sm); transition: all 0.2s; display: flex; align-items: center; gap: 16px; width: 100%; margin-bottom: 12px;}
.folder-btn i { font-size: 24px; color: var(--primary); transition: transform 0.2s; }
.folder-btn:hover { border-color: var(--primary); box-shadow: var(--shadow-md); transform: translateY(-2px); }
.folder-btn:hover i { transform: scale(1.1); }

.file-row { display: flex; gap: 12px; width: 100%; align-items: stretch; margin-bottom: 12px;}
.file-btn { flex-grow: 1; background-color: var(--surface); color: var(--text-main); border: 1px solid var(--border-color); padding: 16px; font-size: 15px; border-radius: var(--radius-md); cursor: pointer; text-decoration: none; display: flex; align-items: center; justify-content: flex-start; gap: 12px; font-weight: 600; transition: all 0.2s; box-shadow: var(--shadow-sm); }
.file-btn:hover { border-color: var(--primary); background-color: var(--surface-hover); transform: translateY(-2px); box-shadow: var(--shadow-md); }

.download-btn { background-color: var(--primary); color: white; border: none; padding: 14px; border-radius: var(--radius-md); cursor: pointer; display: flex; align-items: center; justify-content: center; width: 54px; font-size: 18px; box-shadow: 0 4px 10px rgba(0, 102, 204, 0.3); transition: all 0.2s; }
.download-btn:active { transform: scale(0.95); }

.icon-btn { width: 56px; background-color: var(--surface); color: var(--primary); border: 1px solid var(--border-color); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 18px; transition: all 0.2s; box-shadow: var(--shadow-sm); }
.icon-btn:hover { background-color: var(--primary); color: white; border-color: var(--primary); transform: translateY(-2px); box-shadow: var(--shadow-md); }

.btn-search-spec { background-color: var(--surface); color: var(--success); border: 1px solid var(--border-color); }
.btn-search-spec:hover { background-color: var(--success); color: white; border-color: var(--success); }

.back-btn { background-color: transparent; color: var(--text-muted); border: 2px solid var(--border-color); padding: 14px; border-radius: var(--radius-md); cursor: pointer; width: 100%; font-weight: 600; font-size: 15px; margin-bottom: 12px; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 10px;}
.back-btn:hover { background-color: var(--surface); color: var(--text-main); border-color: var(--text-main); }

.search-container { position: relative; width: 100%; margin-bottom: 16px; }
.search-wrapper { position: relative; display: flex; align-items: center; }
.search-wrapper i { position: absolute; left: 16px; color: var(--text-muted); font-size: 16px; }
#shiftSearch { width: 100%; padding: 16px 16px 16px 44px; border: 2px solid var(--border-color); border-radius: var(--radius-md); font-size: 16px; box-sizing: border-box; outline: none; font-family: inherit; background: var(--surface); color: var(--text-main); transition: all 0.2s; box-shadow: var(--shadow-sm); }
#shiftSearch:focus { border-color: var(--primary); box-shadow: 0 0 0 4px var(--primary-glow); }

.suggestions-box { position: absolute; top: 100%; left: 0; right: 0; background: var(--surface); border: 1px solid var(--border-color); border-radius: var(--radius-md); max-height: 250px; overflow-y: auto; z-index: 1000; box-shadow: var(--shadow-lg); display: none; margin-top: 8px; padding: 8px 0; }
.suggestion-item { padding: 14px 20px; cursor: pointer; color: var(--text-main); display: flex; justify-content: space-between; align-items: center; font-weight: 500; transition: background-color 0.2s; }
.suggestion-item i { color: var(--primary); font-size: 18px; }
.suggestion-item:hover, .suggestion-item:active { background-color: var(--surface-hover); color: var(--primary); }

.modal-overlay-search { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 10000; align-items: center; justify-content: center; backdrop-filter: blur(8px); animation: fadeIn 0.3s ease;}
.modal-content-search { background: var(--surface); padding: 32px; border-radius: var(--radius-lg); max-width: 90%; width: 420px; max-height: 85vh; overflow-y: auto; position: relative; box-shadow: var(--shadow-lg); border: 1px solid var(--border-color); }
.tipo-toggle-container { display: flex; gap: 12px; margin-bottom: 24px; margin-top: 10px; }
.btn-tipo { flex: 1; padding: 16px; border: 2px solid var(--border-color); background: var(--surface); color: var(--text-muted); font-size: 15px; font-weight: 600; border-radius: var(--radius-md); cursor: pointer; transition: all 0.3s; display: flex; align-items: center; justify-content: center; gap: 8px;}
.btn-tipo.active { border-color: var(--primary); background: var(--primary); color: white; box-shadow: 0 4px 12px var(--primary-glow); }
#sc-rest-form { opacity: 0.4; pointer-events: none; transition: opacity 0.3s ease; filter: grayscale(1); }
#sc-rest-form.unlocked { opacity: 1; pointer-events: auto; filter: grayscale(0); }
.sc-form-group { margin-bottom: 20px; display: flex; flex-direction: column; }
.sc-form-group label { font-size: 13px; font-weight: 600; color: var(--text-muted); margin-bottom: 8px; text-align: left; text-transform: uppercase; letter-spacing: 0.5px;}
.sc-form-group input, .sc-form-group select { width: 100%; padding: 16px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 16px; font-family: inherit; background: var(--surface); color: var(--text-main); transition: all 0.2s; }
.sc-form-group input:focus, .sc-form-group select:focus { border-color: var(--primary); outline: none; box-shadow: 0 0 0 4px var(--primary-glow); }
.risultato-box { background: var(--surface-hover); border-left: 4px solid var(--primary); padding: 20px; margin-top: 24px; font-size: 15px; line-height: 1.6; border-radius: 0 var(--radius-md) var(--radius-md) 0; text-align: left; color: var(--text-main); border-top: 1px solid var(--border-color); border-right: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color); animation: fadeInUp 0.4s ease; box-shadow: var(--shadow-sm); }
#sc-suggestions { display: none; position: absolute; top: 100%; left: 0; right: 0; background: var(--surface); border: 1px solid var(--border-color); border-radius: 0 0 var(--radius-md) var(--radius-md); max-height: 160px; overflow-y: auto; z-index: 10; box-shadow: var(--shadow-md); margin-top: -4px; border-top: none; }
.sc-suggestion-item { padding: 16px; border-bottom: 1px solid var(--border-color); cursor: pointer; font-size: 16px; font-weight: 600; text-align: left; color: var(--text-main); }
.sc-suggestion-item:last-child { border-bottom: none; }
.sc-suggestion-item:hover, .sc-suggestion-item:active { background-color: var(--surface-hover); color: var(--primary); padding-left: 20px; transition: padding 0.2s;}

.status-message { text-align: center; color: var(--text-muted); font-size: 15px; padding: 24px; background: var(--surface); border-radius: var(--radius-md); box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); font-weight: 500; display: flex; align-items: center; justify-content: center; gap: 10px;}

/* --- STILI SPECIFICI LINK, CONTATTI, BACHECA --- */
.category-block { display: flex; flex-direction: column; gap: 12px; text-align: left; margin-bottom: 10px; animation: slideInUp 0.4s ease both;}
.category-title { font-size: 13px; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; margin-top: 16px; border-bottom: 2px solid var(--border-color); padding-bottom: 8px; display: flex; align-items: center; gap: 8px;}
.contact-row { display: flex; gap: 10px; width: 100%; align-items: stretch; }
.contact-row { animation: fadeInUp 0.4s ease forwards; }
.link-btn { flex-grow: 1; background-color: var(--surface); color: var(--text-main); border: 1px solid var(--border-color); padding: 16px; font-size: 15px; font-weight: 600; border-radius: 14px; cursor: pointer; text-decoration: none; display: flex; align-items: center; justify-content: space-between; transition: all 0.2s; box-shadow: var(--shadow-sm); }
.link-btn:active { background-color: var(--surface-hover); transform: scale(0.98); border-color: var(--primary); color: var(--primary);}
.link-btn i.fa-arrow-up-right-from-square { color: var(--primary); font-size: 16px; }
.copy-btn { width: 54px; background-color: var(--surface); color: var(--primary); border: 1px solid var(--border-color); border-radius: 14px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 18px; box-shadow: var(--shadow-sm); transition: all 0.2s; }
.copy-btn:active { background-color: var(--surface-hover); transform: scale(0.95); border-color: var(--primary); color: white; background-color: var(--primary);}

/* Bacheca specific */
.card { background: var(--surface); padding: 24px; border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); text-align: left; margin-bottom: 16px; position: relative; border-left: 4px solid var(--primary); transition: transform 0.2s; animation: fadeInUp 0.4s ease forwards;}
.card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.card.card-dds { border-left-color: var(--danger); background-color: var(--danger-light); border: 1px solid var(--danger-border); border-left: 4px solid var(--danger);}
.msg-date { font-size: 12px; color: var(--text-muted); margin-bottom: 12px; font-weight: 600; text-transform: uppercase; padding-right: 90px; min-height: 15px; display:flex; align-items:center; gap:6px;}
.msg-title-dds { font-size: 16px; color: var(--danger); font-weight: 700; margin-bottom: 8px; display:flex; align-items:center; gap:8px;}
.msg-text { font-size: 15px; line-height: 1.6; color: var(--text-main); white-space: pre-wrap; margin-bottom: 12px; }
.msg-link { display: inline-flex; align-items: center; gap: 8px; background: var(--surface-hover); color: var(--primary); padding: 12px 16px; border-radius: var(--radius-md); border: 1px solid var(--border-color); font-size: 14px; text-decoration: none; font-weight: 600; margin-top: 5px; word-break: break-all; transition: 0.2s; }
.msg-link:hover { background: var(--primary); color: white; border-color: var(--primary); }

.checkbox-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 13px; }
.checkbox-grid label { background: var(--surface); padding: 10px; border-radius: 8px; border: 1px solid var(--border-color); display: flex; align-items: center; gap: 8px; color: var(--text-main); font-weight: 500;}
.checkbox-grid input[type="checkbox"] { accent-color: var(--primary); width: 16px; height: 16px;}
.date-tag { display: inline-flex; align-items: center; background-color: var(--danger); color: white; padding: 6px 12px; border-radius: 20px; font-size: 13px; font-weight: 600; margin-bottom: 6px; box-shadow: var(--shadow-sm);}
.date-tag-remove { margin-left: 8px; cursor: pointer; font-weight: bold; color: rgba(255,255,255,0.7); transition: 0.2s;}
.date-tag-remove:hover { color: white; transform: scale(1.2);}
.editor-label { display: block; font-size: 12px; color: var(--text-muted); margin-bottom: 8px; text-align: left; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;}

/* ================================================================= */
/* --- STILI AGGIUNTIVI: BACHECA TURNI, BARCADVISOR E BUONI ---      */
/* ================================================================= */

/* BACHECA TURNI */
.bt-tabs { display: flex; background: var(--surface-hover); border-radius: var(--radius-md); overflow: hidden; margin-bottom: 24px; border: 1px solid var(--border-color); padding: 4px;}
.bt-tab-btn { flex: 1; padding: 12px; text-align: center; font-weight: 600; color: var(--text-muted); cursor: pointer; background: transparent; border: none; transition: 0.2s; border-radius: 10px; font-size: 14px;}
.bt-tab-btn.active { background: var(--primary); color: white; box-shadow: var(--shadow-sm); }
.badge { display: inline-block; padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; margin-bottom: 6px; border: 1px solid; letter-spacing: 0.5px;}
.badge-riposo { background: rgba(154, 160, 166, 0.15); color: var(--text-muted); border-color: rgba(154, 160, 166, 0.3); }

/* BARCADVISOR */
.ba-stars { display: flex; gap: 8px; font-size: 28px; color: var(--border-color); justify-content: space-between;}
.ba-star { cursor: pointer; transition: color 0.2s, transform 0.1s; }
.ba-star.active { color: var(--warning); }
.ba-star:active { transform: scale(0.8); }

/* BUONI PASTO */
.bp-counter-container { display: flex; align-items: center; justify-content: center; gap: 24px; margin-bottom: 8px; width: 100%; }
.bp-btn-counter { background-color: var(--surface); color: var(--primary); border: 2px solid var(--primary); font-size: 32px; width: 64px; height: 64px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: all 0.2s; }
.bp-btn-counter:active { transform: scale(0.9); background-color: var(--primary); color: white;}
.bp-count-display { font-size: 72px; font-weight: 800; color: var(--text-main); min-width: 100px; text-align: center; letter-spacing: -2px;}
.bp-quick-actions { display: flex; gap: 16px; width: 100%; justify-content: center; align-items: center; margin-bottom: 12px; position: relative; }
.bp-btn-quick { background-color: var(--surface); color: var(--danger); border: 2px solid var(--danger); width: 58px; height: 58px; border-radius: 50%; font-size: 18px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; box-shadow: var(--shadow-sm); }
.bp-btn-quick:active { background-color: var(--danger); color: white; transform: scale(0.90); }
.bp-integration-box { background: var(--surface); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-sm); display: flex; justify-content: space-between; align-items: center; width: 100%; box-sizing: border-box; border: 1px solid var(--border-color); margin-bottom: 8px;}
.bp-switch { position: relative; display: inline-block; width: 54px; min-width: 54px; height: 30px; flex: 0 0 54px; }
.bp-switch input { opacity: 0; width: 0; height: 0; }
.bp-slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: var(--border-color); transition: .4s; border-radius: 34px; }
.bp-slider:before { position: absolute; content: ""; height: 22px; width: 22px; left: 4px; bottom: 4px; background-color: white; transition: .4s; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.2);}
.bp-switch input:checked + .bp-slider { background-color: var(--success); }
.bp-switch input:checked + .bp-slider:before { transform: translateX(24px); }

/* ================================================================= */
/* --- RESPONSIVITÀ PER TABLET E DESKTOP ---                         */
/* ================================================================= */
@media (min-width: 576px) {
    .app-grid { grid-template-columns: repeat(5, 1fr); gap: 32px 0; }
}
@media (min-width: 768px) {
    .app-grid { grid-template-columns: repeat(6, 1fr); gap: 36px 0; }
}
@media (min-width: 992px) {
    .app-grid { grid-template-columns: repeat(8, 1fr); gap: 42px 0; }
}
@media (min-width: 1200px) {
    .app-grid { grid-template-columns: repeat(10, 1fr); gap: 48px 0; }
}

/* --- STILI IMPOSTAZIONI COLLASSABILI --- */
.setting-category { margin-bottom: 12px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--surface); }
.setting-header { padding: 16px; font-weight: 700; color: var(--text-main); cursor: pointer; display: flex; justify-content: space-between; align-items: center; user-select: none; transition: background 0.2s; border-radius: var(--radius-md); }
.setting-header:hover { background: var(--surface-hover); }
.setting-header i.fa-chevron-down { transition: transform 0.3s; }
.setting-header.open i.fa-chevron-down { transform: rotate(180deg); }
.setting-content { padding: 0 16px; max-height: 0; overflow: hidden; transition: max-height 0.3s ease-out, padding 0.3s ease; }
.setting-content.open { padding: 16px; max-height: 2000px; border-top: 1px solid var(--border-color); overflow: visible; }

    .home-dashboard{width:100%;margin:0 auto 12px;display:none;animation:slideInUpBouncy .45s ease both}
#home-dashboard-date .dash-header{margin:0 0 8px;padding:3px 6px;border:none;background:transparent;box-shadow:none}
#home-dashboard-turno .dash-card{margin:0 0 8px;text-align:left;padding:11px 12px;border-radius:14px}
#home-dashboard-turno #dash-card-turno-oggi{border-left:4px solid var(--primary)}
#home-dashboard-turno .dash-turno-title{font-size:11px;letter-spacing:.08em;text-align:left}
.home-dashboard-meteo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.home-dashboard-meteo-card{display:block;width:100%;min-width:0;border:1px solid var(--border-color);border-radius:12px;padding:10px;background:var(--surface);color:var(--text-main);font:inherit;text-align:left;cursor:pointer;box-shadow:none}
.home-dashboard-meteo-label{font-size:10px;font-weight:800;letter-spacing:.06em;color:var(--text-muted);text-transform:uppercase}
.home-dashboard-meteo-value{font-size:clamp(21px,5vw,28px);font-weight:900;color:var(--text-main);margin:5px 0 2px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.home-dashboard-meteo-meta{font-size:11px;color:var(--text-muted);line-height:1.3}
.home-dashboard-loading{font-size:12px;color:var(--text-muted);padding:8px;text-align:center}
#home-dashboard[style*="block"] + #app-container{row-gap:18px;padding-top:4px}
#home-dashboard[style*="block"] + #app-container .app-icon{margin-bottom:7px}
@media(max-width:480px){.home-dashboard{margin-bottom:10px}.home-dashboard-meteo-card{padding:9px}}
#install-btn.visibile { display: inline-flex; }
`;


const CSS_EXTRA = `
body{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2756%27%20height%3D%2796%27%3E%3Cdefs%3E%3Cg%20id%3D%27c%27%20fill%3D%27%233388dd%27%3E%3Cpath%20fill-opacity%3D%27.04%27%20d%3D%27M28%200%2056%2016%2028%2032%200%2016Z%27/%3E%3Cpath%20fill-opacity%3D%27.09%27%20d%3D%27M0%2016%2028%2032V64L0%2048Z%27/%3E%3Cpath%20fill-opacity%3D%27.14%27%20d%3D%27M56%2016%2028%2032V64L56%2048Z%27/%3E%3C/g%3E%3C/defs%3E%3Cuse%20href%3D%27%23c%27%20x%3D%270%27%20y%3D%270%27/%3E%3Cuse%20href%3D%27%23c%27%20x%3D%27-28%27%20y%3D%2748%27/%3E%3Cuse%20href%3D%27%23c%27%20x%3D%2728%27%20y%3D%2748%27/%3E%3Cuse%20href%3D%27%23c%27%20x%3D%27-28%27%20y%3D%27-48%27/%3E%3Cuse%20href%3D%27%23c%27%20x%3D%2728%27%20y%3D%27-48%27/%3E%3C/svg%3E");background-size:56px 96px;background-repeat:repeat}
#install-btn.visibile{background:none;border:0;box-shadow:none;animation:none;width:auto;min-width:0;margin:0;padding:6px;font-size:26px;color:var(--primary)}
.folder-grid>div{width:100%;height:100%;min-width:0;min-height:0;color:#fff}
.icona-head{background:none;border:0;padding:6px;font-size:26px;color:var(--primary);cursor:pointer}
.saluto{width:100%;margin:0 0 18px;font-size:19px;font-weight:700}
.riga-utente{display:flex;justify-content:space-between;gap:10px;width:100%;padding:12px;margin-bottom:8px;border:1px solid var(--border-color);border-radius:12px;background:var(--surface);color:var(--text-main);font:inherit;text-align:left;cursor:pointer}
.riga-utente small{color:var(--text-muted)}
.modal-content{max-height:88vh;overflow-y:auto}
.msg{font-size:13px;min-height:18px;color:var(--danger);text-align:center}
.secondario{background:var(--surface-hover);color:var(--text-main);border:1px solid var(--border-color)}
`;

const campo = (id, testo, tipo = 'text', auto = 'off') => `<div class="float-wrapper"><input id="${id}" type="${tipo}" class="input-field" placeholder=" " autocomplete="${auto}"><label for="${id}">${testo}</label></div>`;
const finestra = (id, titolo, corpo, chiudibile = true) => `<div id="${id}" class="modal-overlay"${chiudibile ? ' data-chiudibile' : ''}><div class="modal-content"><h3 style="margin-top:0;display:flex;justify-content:space-between">${titolo}${chiudibile ? '<button class="icona-head" data-chiudi aria-label="Chiudi"><i class="fa-solid fa-xmark"></i></button>' : ''}</h3>${corpo}</div></div>`;
const bottone = (id, testo, stile = '', classe = '') => `<button id="${id}" class="btn-modal ${classe}" style="${stile}">${testo}</button>`;
const PRIMARIO = 'background:var(--primary);color:#fff';
const icona = (id, i, nome) => `<button id="${id}" class="icona-head" aria-label="${nome}"><i class="fa-solid ${i}"></i></button>`;

const HTML = `
<div id="view-guest" class="view-container" style="justify-content:center;min-height:90vh">
  <div class="card-panel modal-content">
    <h2 style="margin-bottom:6px">${NOME_APP}</h2>
    <p style="text-align:center;color:var(--text-muted)">Le app di casa, tutte in un posto.</p>
    <div id="campi-registra" hidden>${campo('reg-nome', 'Nome', 'text', 'given-name')}${campo('reg-cognome', 'Cognome', 'text', 'family-name')}</div>
    ${campo('email', 'Email', 'email', 'email')}${campo('password', 'Password', 'password', 'current-password')}
    <p id="auth-msg" class="msg" role="alert"></p>
    ${bottone('btn-entra', 'Accedi', PRIMARIO)}
    ${bottone('btn-google', 'Accedi con Google', '', 'secondario')}
    ${bottone('btn-modo', 'Crea un account', 'background:none;color:var(--primary)')}
    ${bottone('btn-reset', 'Password dimenticata?', 'background:none;color:var(--text-muted)')}
  </div>
</div>
<div id="view-app" style="display:none">
  <div class="header">
    <div class="header-side">${icona('btn-profilo', 'fa-circle-user', 'Profilo')}</div>
    <h2>${NOME_APP}</h2>
    <div class="header-side right"><button id="install-btn" aria-label="Installa app"><i class="fa-solid fa-download"></i></button>${icona('btn-impostazioni', 'fa-gear', 'Impostazioni')}</div>
  </div>
  <div class="scroll-area"><p id="saluto" class="saluto"></p><div id="app-container" class="app-grid"></div></div>
</div>
${finestra('modal-folder-view', '<span id="folder-modal-title"></span>', '<div id="folder-app-container" class="app-grid"></div>')}
${finestra('m-profilo', 'Profilo', `<p id="p-email" style="color:var(--text-muted)"></p>${campo('p-nome', 'Nome')}${campo('p-cognome', 'Cognome')}${bottone('btn-salva', 'Salva modifiche', PRIMARIO)}${bottone('btn-esci', 'Esci dall’account', '', 'secondario')}`)}
${finestra('m-dati', 'Completa il profilo', `<p>Nome e cognome servono per le funzioni condivise.</p>${campo('d-nome', 'Nome')}${campo('d-cognome', 'Cognome')}${bottone('btn-dati', 'Salva e continua', PRIMARIO)}`, false)}
${finestra('m-impostazioni', 'Impostazioni', `<label for="tema">Tema</label><select id="tema" class="input-field"><option value="system">Come il sistema</option><option value="light">Chiaro</option><option value="dark">Scuro</option></select>${campo('nuova-pwd', 'Nuova password', 'password', 'new-password')}${bottone('btn-pwd', 'Cambia password', PRIMARIO)}${bottone('btn-reset2', 'Invia email di ripristino', '', 'secondario')}<p id="pwd-msg" class="msg" role="status"></p><div id="admin-settings-panel" hidden><h4>Gestione icone</h4><button class="btn-modal" style="${PRIMARIO}" onclick="window.apriModalAddApp()">Aggiungi icona</button><button class="btn-modal secondario" onclick="window.apriModalEditListApp()">Modifica o elimina</button><button class="btn-modal secondario" onclick="window.apriModalReorderApp()">Riordina e raccolte</button><input id="dev-gh-repo" class="input-field" placeholder="Repo GitHub (utente/repo)"><input id="gh-pat" type="password" class="input-field" placeholder="Token GitHub (PAT)" autocomplete="off"><button class="btn-modal secondario" onclick="window.salvaGHCreds()">Salva credenziali</button></div>`)}
${finestra('m-accessi', 'Gestione accessi', `<p id="statistiche"></p><input id="cerca" class="input-field" placeholder="Cerca nome o email"><select id="ordine" class="input-field"><option value="recente">Recenti prima</option><option value="nome">Alfabetico</option></select><div id="lista-utenti"></div>`)}
${finestra('m-utente', 'Utente', `<div id="dettaglio"></div>${bottone('btn-blocca', 'Blocca', 'background:var(--danger);color:#fff')}`)}
`;

const MODALI_ICONE = `<div id="modal-add-app" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-add-app')">
                <div class="modal-content">
                    <h2 id="modal-app-title">Aggiungi Icona</h2>
                    <input type="hidden" id="edit-original-id">
                    <input type="text" id="add-id" class="input-field" placeholder="ID univoco (es. mappa)" style="margin-bottom:10px;">
                    <input type="text" id="add-label" class="input-field" placeholder="Nome App" style="margin-bottom:10px;">
                    <input type="text" id="add-icon" class="input-field" placeholder="Classe FontAwesome (es. fa-solid fa-map)" style="margin-bottom:10px;">
                    
                    <div style="display:flex; gap:5px; margin-bottom:5px;">
                        <input type="color" id="add-color" value="#0066cc" style="flex:1; height:40px; border:none;">
                        <input type="text" id="add-color-hex" class="input-field" value="#0066cc" style="flex:2; text-align:center;" oninput="document.getElementById('add-color').value=this.value">
                    </div>
                    <div style="font-size:11px; color:var(--text-muted); margin-bottom:10px;">Accesso rapido colori: 
                        <span onclick="window.impostaColorePreset('#28a745')" style="background:#28a745; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#0066cc')" style="background:#0066cc; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#6f42c1')" style="background:#6f42c1; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#fd7e14')" style="background:#fd7e14; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#e83e8c')" style="background:#e83e8c; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#dc3545')" style="background:#dc3545; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                    </div>

                    <select id="add-type" class="input-field" style="margin-bottom:10px;" onchange="document.getElementById('add-module-opts').style.display = this.value==='module'?'block':'none'">
                        <option value="link">Link Esterno / URL</option>
                        <option value="onclick">Funzione personalizzata (JS)</option>
                        <option value="module">Modulo Interno Dinamico</option>
                    </select>
                    
                    <input type="text" id="add-link-val" class="input-field" placeholder="URL o stringa JS o Nome Modulo" style="margin-bottom:10px;">

                    <div id="add-module-opts" style="display:none; margin-bottom:10px;">
                        <label><input type="checkbox" id="add-split"> Diviso in modulo.js e ui_modulo.js?</label>
                    </div>

                    <div style="background:var(--surface-hover); padding:10px; border-radius:8px; margin-bottom:15px;">
                        <label style="font-size:12px; font-weight:700; display:block; margin-bottom:5px;">Visibilità:</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-cond" value="admin"> Solo Admin</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-cond" value="vip"> VIP</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-cond" value="collab"> Collaboratori</label>
                        <label style="display:block; font-size:13px;"><input type="checkbox" class="chk-cond" value="tutti"> Tutti (Pubblica)</label>
                    </div>

                    <div style="background:var(--surface-hover); padding:10px; border-radius:8px; margin-bottom:15px;">
                        <label style="font-size:12px; font-weight:700; display:block; margin-bottom:5px;">Nascondi comunque a (es. per evitare doppioni tra versione lite e completa):</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-excl" value="vip"> Nascondi ai VIP</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-excl" value="collab"> Nascondi ai Collaboratori</label>
                        <label style="display:block; font-size:13px;"><input type="checkbox" class="chk-excl" value="admin"> Nascondi agli Admin</label>
                    </div>


                    <button class="btn-modal" style="background:var(--success); color:white;" onclick="window.salvaAppConfig()"><i class="fa-solid fa-cloud-arrow-up"></i> Salva su GitHub</button>
                </div>
            </div>

            <div id="modal-edit-list" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-edit-list')">
                <div class="modal-content">
                    <h2>Modifica / Elimina Icone</h2>
                    <div id="edit-list-container" style="max-height:60vh; overflow-y:auto; margin-bottom:20px;"></div>
                </div>
            </div>
            
            <div id="modal-reorder-app" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-reorder-app')">
                <div class="modal-content">
                    <h2>Riordina Layout</h2>
                    <div id="reorder-list" style="max-height:60vh; overflow-y:auto; margin-bottom:20px;"></div>
                    <button class="btn-modal" style="background:var(--success); color:white;" onclick="window.salvaRiordinoGitHub()"><i class="fa-solid fa-cloud-arrow-up"></i> Salva Layout su GitHub</button>
                </div>
            </div>
            
            <div id="modal-sposta-cartella" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-sposta-cartella')">
                <div class="modal-content">
                    <h2 style="margin-top: 0; color: var(--primary);">Sposta in Raccolta</h2>
                    <input type="hidden" id="sposta-app-id">
                    <label style="font-size:12px; font-weight:700; color:var(--text-muted); display:block; margin-bottom:8px;">Seleziona posizione:</label>
                    <select id="sposta-folder-select" class="input-field" style="margin-bottom:10px;" onchange="if(this.value==='new') document.getElementById('sposta-new-folder').style.display='block'; else document.getElementById('sposta-new-folder').style.display='none';">
                    </select>
                    <input type="text" id="sposta-new-folder" class="input-field" placeholder="Nome nuova raccolta" style="display:none; margin-bottom:10px;">
                    
                    <button class="btn-modal" style="background:var(--success); color:white;" onclick="window.salvaSpostamentoCartella()"><i class="fa-solid fa-check"></i> Conferma Spostamento</button>
                </div>
            </div>`;

const stile = document.createElement('style');
stile.textContent = CSS_BASE + CSS_EXTRA;
document.head.appendChild(stile);
document.getElementById('view-loading').insertAdjacentHTML('afterend', HTML);
document.body.insertAdjacentHTML('beforeend', MODALI_ICONE);

const $ = (id) => document.getElementById(id);
const val = (id) => $(id).value.trim();
const apri = (id) => { $(id).style.display = 'flex'; };
const chiudi = (id) => { $(id).style.display = 'none'; };
const su = (id, fn) => $(id).addEventListener('click', fn);
document.querySelectorAll('.modal-overlay[data-chiudibile]').forEach(m => m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('[data-chiudi]')) m.style.display = 'none';
}));

// ---------- Tema ----------
const scuro = matchMedia('(prefers-color-scheme: dark)');
function applicaTema() {
    const t = localStorage.getItem('theme-pref') || 'system';
    document.documentElement.dataset.theme = t === 'system' ? (scuro.matches ? 'dark' : 'light') : t;
}
applicaTema();
scuro.addEventListener('change', applicaTema);
$('tema').value = localStorage.getItem('theme-pref') || 'system';
$('tema').addEventListener('change', e => { localStorage.setItem('theme-pref', e.target.value); applicaTema(); });

// ---------- Lanciatori dei moduli (da Utility) ----------
window.DYNAMIC_APPS = [];
window.ModuleBadges = {};
window.currentUserData = {};
window.apriModal = (id) => { const m = document.getElementById(id); if (m) m.style.display = 'flex'; };
window.chiudiModal = (id) => { const m = document.getElementById(id); if (m) m.style.display = 'none'; };
window.chiudiSuSfondo = (e, id) => { if (e.target.id === id) window.chiudiModal(id); };

const ModuliLazyLoader = {
    cache: new Map(),
    initializedUIs: new Set(),
    
    async caricaModulo(nomeModulo, isSplit = false) {
        if (!nomeModulo) return null;
        if (this.cache.has(nomeModulo)) return this.cache.get(nomeModulo);
        
        try {
            let esporta = {};
            
            if (isSplit) {
                const [motoreRes, uiRes] = await Promise.all([
                    import(`./${nomeModulo}.js`),
                    import(`./ui_${nomeModulo}.js`).catch(() => ({})) 
                ]);
                esporta = { ...motoreRes, ...uiRes };
            } else {
                esporta = await import(`./${nomeModulo}.js`);
            }
            
            this.cache.set(nomeModulo, esporta);
            
            const initFuncKey = Object.keys(esporta).find(k => k.startsWith('initUI'));
            if (initFuncKey && typeof esporta[initFuncKey] === 'function' && !this.initializedUIs.has(nomeModulo)) {
                try {
                    esporta[initFuncKey]();
                    this.initializedUIs.add(nomeModulo);
                } catch(err) { console.warn(`Errore durante initUI di ${nomeModulo}:`, err); }
            }
            return esporta;
        } catch (errore) {
            console.error(`✗ Errore caricamento modulo '${nomeModulo}':`, errore);
            alert(`Impossibile trovare il modulo: ${nomeModulo}. Assicurati che esista e sia configurato correttamente.`);
            return null;
        }
    },
    
    async avviaMotore(nomeModulo, isSplit) {
        const modulo = await this.caricaModulo(nomeModulo, isSplit);
        if (!modulo) return null;
        const motoreFuncKey = Object.keys(modulo).find(k => k.startsWith('avviaMotore'));
        return motoreFuncKey ? modulo[motoreFuncKey] : (modulo.default || modulo);
    }
};

// Applica i conteggi correnti (window.ModuleBadges) a TUTTI gli elementi badge
// presenti nel DOM in questo momento (griglia principale + modale cartella).
window.sincronizzaBadgeDOM = () => {
    Object.keys(window.ModuleBadges).forEach(appId => {
        const count = window.ModuleBadges[appId] || 0;
        document.querySelectorAll(`[data-badge-appid="${appId}"]`).forEach(el => {
            if (count > 0) { el.innerText = count > 99 ? '99+' : count; el.style.display = 'flex'; }
            else { el.style.display = 'none'; }
        });
    });
    window.ricalcolaBadgeCartelle();
};

// Somma i badge di tutte le app contenute in ciascuna cartella e aggiorna
// il pallino aggregato mostrato sull'icona della cartella.
window.ricalcolaBadgeCartelle = () => {
    const folderTotals = {};
    (window.DYNAMIC_APPS || []).forEach(app => {
        if (!app.folder) return;
        const c = window.ModuleBadges[app.id] || 0;
        folderTotals[app.folder] = (folderTotals[app.folder] || 0) + c;
    });
    document.querySelectorAll('[data-badge-folder]').forEach(el => {
        const folderName = el.dataset.badgeFolder;
        const total = folderTotals[folderName] || 0;
        if (total > 0) { el.innerText = total > 99 ? '99+' : total; el.style.display = 'flex'; }
        else { el.style.display = 'none'; }
    });
};

// Aggiorna il conteggio di un singolo modulo e ripropaga la modifica nel DOM.
window.aggiornaBadgeUI = (appId, count) => {
    window.ModuleBadges[appId] = count || 0;
    window.sincronizzaBadgeDOM();
};


window.caricaAppsConfig = async () => {
    try {
        const r = await fetch('./assets/apps.json?v=' + Date.now());
        window.DYNAMIC_APPS = r.ok ? await r.json() : [];
    } catch { window.DYNAMIC_APPS = []; }
};

window.eseguiAzioneApp = async (appId) => {
    const appConfig = window.DYNAMIC_APPS.find(a => a.id === appId);
    if (!appConfig || !auth.currentUser) return;
    if (appConfig.onclick) { new Function(appConfig.onclick)(); return; }
    if (appConfig.href) { window.location.href = appConfig.href; return; }
    if (appId === 'accessi') return window.apriGestioneAccessi();

        const legacyMap = { 
    'bacheca_utility': 'bacheca_utility', 'guida': 'guida',
    'statistiche':'statistiche', 'rotazioni':'rotazioni', 'turni':'turni', 
    'bachecaturni':'bacheca_turni', 'barcadvisor':'barcadvisor', 'rubrica':'rubrica', 
    'ferie':'rotazione_ferie', 'orari':'orari', 'documenti':'documenti', 'link':'link', 
    'contatti':'contatti', 'buoni':'buoni_pasto', 'buoni_pasto':'buoni_pasto', 'promemoria':'promemoria', 
    'dds':'dds', 'report':'report', 'messaggi':'messaggi', 'admin':'admin' 
};

    const moduleName = appConfig.moduleName || legacyMap[appId] || appId;
    const isSplit = appConfig.splitModule ?? true;
    const fn = await ModuliLazyLoader.avviaMotore(moduleName, isSplit);
    if (!fn) return;
    const d = window.currentUserData;
    if (moduleName === 'bacheca_utility') await fn(app, db, auth, isAdmin, `${d.nome || ''} ${d.cognome || ''}`.trim());
    else await fn(db, auth, d, isAdmin);

    const legacyModals = { 
    'bachecaturni': 'modal-bachecaturni-main', 
    'buoni': 'modal-buoni-main', 
    'buoni_pasto': 'modal-buoni-main',
    'ferie': 'modal-rotazione-ferie-main', 
    'report': 'modal-segnalazioni-main' 
};


    const modale = document.getElementById(legacyModals[appId] || `modal-${appId}-main`);
    if (modale) modale.style.display = 'flex';
    else console.warn(`Il modulo ${appId} non ha creato la sua finestra`);
};

const visibile = (a) => {
    const c = a.conditions || [a.condition].filter(Boolean);
    const x = a.excludeConditions || [];
    const ruolo = window.currentUserData.ruolo;
    const vip = ruolo === 'vip', collab = ruolo === 'collaborator';
    if (isAdmin) return !x.includes('admin');
    if ((x.includes('vip') && vip) || (x.includes('collab') && collab)) return false;
    return !c.length || c.includes('tutti') || (c.includes('vip') && (vip || collab)) || (c.includes('collab') && collab);
};
const icone = (a) => `<i class="${a.icon || 'fa-solid fa-link'}"></i>`;
function creaBottone(a) {
    const btn = document.createElement('div');
    btn.className = 'app-btn';
    btn.innerHTML = `<div class="app-icon" style="background-color:${a.defaultColor || '#0066cc'}">${icone(a)}<div class="app-notif-badge" data-badge-appid="${a.id}" style="display:none;position:absolute;top:-4px;right:-4px;background:var(--danger);border-radius:11px"></div></div><div class="app-label">${a.label}</div>`;
    btn.onclick = () => { window.chiudiModal('modal-folder-view'); window.eseguiAzioneApp(a.id); };
    return btn;
}
window.apriCartella = (nome) => {
    $('folder-modal-title').textContent = nome;
    $('folder-app-container').replaceChildren(...window.DYNAMIC_APPS.filter(a => a.folder === nome && visibile(a)).map(creaBottone));
    window.apriModal('modal-folder-view');
    window.sincronizzaBadgeDOM();
};
function disegnaApp() {
    const griglia = $('app-container');
    const cartelle = {};
    griglia.replaceChildren();
    window.DYNAMIC_APPS.filter(visibile).forEach(a => {
        if (!a.folder) return griglia.appendChild(creaBottone(a));
        if (!cartelle[a.folder]) {
            const btn = document.createElement('div');
            btn.className = 'app-btn';
            btn.innerHTML = `<div class="app-icon folder-grid" style="background:var(--surface);display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;place-items:stretch;place-content:stretch;box-sizing:border-box;gap:4px;padding:8px"></div><div class="app-label">${a.folder}</div>`;
            btn.onclick = () => window.apriCartella(a.folder);
            griglia.appendChild(btn);
            cartelle[a.folder] = btn.firstElementChild;
        }
        if (cartelle[a.folder].children.length < 4) cartelle[a.folder].insertAdjacentHTML('beforeend', `<div style="background:${a.defaultColor || '#0066cc'};border-radius:5px;display:grid;place-items:center;font-size:11px">${icone(a)}</div>`);
    });
    window.sincronizzaBadgeDOM();
}

// ---------- Gestione icone (da Utility) ----------
window.salvaGHCreds = () => {
    localStorage.setItem('gh_pat', document.getElementById('gh-pat').value);
    localStorage.setItem('gh_repo', document.getElementById('dev-gh-repo').value);
    alert("Credenziali salvate in locale.");
};

window.pushToGitHub = async (dataArray) => {
    const pat = localStorage.getItem('gh_pat'); const repo = localStorage.getItem('gh_repo');
    if(!pat || !repo) { alert("Inserisci prima PAT e Repo nelle impostazioni."); return false; }
    
    const url = `https://api.github.com/repos/${repo}/contents/assets/apps.json`;
    let sha = null;
    try {
        const r = await fetch(url, { headers: { "Authorization": `token ${pat}` } });
        if(r.ok) { const d = await r.json(); sha = d.sha; }
    } catch(e) {}

    const content = btoa(unescape(encodeURIComponent(JSON.stringify(dataArray, null, 4))));
    const body = { message: "Update apps.json via App Admin", content: content, branch: "main" };
    if(sha) body.sha = sha;

    try {
        const p = await fetch(url, { method: "PUT", headers: { "Authorization": `token ${pat}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if(p.ok) { window.DYNAMIC_APPS = dataArray; disegnaApp(); alert("Salvataggio completato!"); return true; }
        else { alert("Errore durante il caricamento su GitHub."); return false; }
    } catch(e) { alert("Errore di rete."); return false; }
};

window.impostaColorePreset = (hex) => {
    document.getElementById('add-color').value = hex;
    document.getElementById('add-color-hex').value = hex;
};

window.apriModalAddApp = () => {
    document.getElementById('modal-app-title').innerText = "Aggiungi Icona";
    document.getElementById('edit-original-id').value = "";
    document.getElementById('add-id').value = "";
    document.getElementById('add-label').value = "";
    document.getElementById('add-icon').value = "";
    document.getElementById('add-color').value = "#0066cc";
    document.getElementById('add-color-hex').value = "#0066cc";
    document.getElementById('add-type').value = "link";
    document.getElementById('add-link-val').value = "";
    document.getElementById('add-split').checked = false;
    document.querySelectorAll('.chk-cond').forEach(c => c.checked = false);
    document.querySelectorAll('.chk-excl').forEach(c => c.checked = false);
    document.getElementById('add-module-opts').style.display = 'none';
    window.apriModal('modal-add-app');
};

window.apriModalEditApp = (appId) => {
    const app = window.DYNAMIC_APPS.find(a => a.id === appId);
    if(!app) return;
    document.getElementById('modal-app-title').innerText = "Modifica Icona";
    document.getElementById('edit-original-id').value = app.id;
    document.getElementById('add-id').value = app.id;
    document.getElementById('add-label').value = app.label;
    document.getElementById('add-icon').value = app.icon || '';
    const col = app.defaultColor || '#0066cc';
    document.getElementById('add-color').value = col;
    document.getElementById('add-color-hex').value = col;
    
    if(app.href) { document.getElementById('add-type').value = 'link'; document.getElementById('add-link-val').value = app.href; }
    else if(app.onclick) { document.getElementById('add-type').value = 'onclick'; document.getElementById('add-link-val').value = app.onclick; }
    else if(app.isModule) { document.getElementById('add-type').value = 'module'; document.getElementById('add-link-val').value = app.moduleName; document.getElementById('add-split').checked = !!app.splitModule; }
    
    document.getElementById('add-module-opts').style.display = (app.isModule?'block':'none');
    
    const conds = app.conditions || [app.condition].filter(Boolean);
    document.querySelectorAll('.chk-cond').forEach(c => { c.checked = conds.includes(c.value); });
    
    const excls = app.excludeConditions || [];
    document.querySelectorAll('.chk-excl').forEach(c => { c.checked = excls.includes(c.value); });
    
    window.chiudiModal('modal-edit-list');
    window.apriModal('modal-add-app');
};

window.apriModalEditListApp = () => {
    const cont = document.getElementById('edit-list-container');
    cont.innerHTML = window.DYNAMIC_APPS.map((a, i) => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; background:var(--surface-hover); border-radius:8px; margin-bottom:5px;">
            <span><i class="${a.icon}" style="color:${a.defaultColor}; margin-right:10px;"></i> ${a.label}</span>
            <div style="display:flex; gap:5px;">
                <button class="btn-modal" style="background:#0066cc; color:white; padding:5px 10px; font-size:12px;" onclick="window.apriModalEditApp('${a.id}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-modal" style="background:var(--danger); color:white; padding:5px 10px; font-size:12px;" onclick="window.eliminaApp('${a.id}')"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>
    `).join('');
    window.apriModal('modal-edit-list');
};

window.eliminaApp = async (appId) => {
    if(!confirm("Confermi l'eliminazione di questa icona?")) return;
    let currentApps = [...window.DYNAMIC_APPS].filter(a => a.id !== appId);
    if(await window.pushToGitHub(currentApps)) window.chiudiModal('modal-edit-list');
};

window.salvaAppConfig = async () => {
    const originalId = document.getElementById('edit-original-id').value;
    const id = document.getElementById('add-id').value.trim();
    if(!id) return alert("Inserisci un ID univoco.");
    
    const checkedConds = Array.from(document.querySelectorAll('.chk-cond:checked')).map(c => c.value);
    const checkedExcl = Array.from(document.querySelectorAll('.chk-excl:checked')).map(c => c.value);
    
    let appObj = {
        id: id,
        label: document.getElementById('add-label').value,
        icon: document.getElementById('add-icon').value,
        defaultColor: document.getElementById('add-color').value,
        conditions: checkedConds,
        excludeConditions: checkedExcl
    };
    
    const type = document.getElementById('add-type').value;
    const val = document.getElementById('add-link-val').value;
    if(type === 'link') appObj.href = val;
    else if(type === 'onclick') appObj.onclick = val;
    else if(type === 'module') {
        appObj.isModule = true;
        appObj.moduleId = id;
        appObj.moduleName = val;
        appObj.splitModule = document.getElementById('add-split').checked;
    }
    
    let currentApps = [...window.DYNAMIC_APPS];
    if(originalId) {
        const idx = currentApps.findIndex(a => a.id === originalId);
        if(idx !== -1) {
            if (currentApps[idx].folder) appObj.folder = currentApps[idx].folder;
            currentApps[idx] = appObj;
        } else currentApps.push(appObj);
    } else {
        currentApps.push(appObj);
    }
    
    if(await window.pushToGitHub(currentApps)) window.chiudiModal('modal-add-app');
};

window.apriModalReorderApp = () => {
    const cont = document.getElementById('reorder-list');
    cont.innerHTML = window.DYNAMIC_APPS.map((a, i) => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; background:var(--surface-hover); border-radius:8px; margin-bottom:5px;">
            <span style="display:flex; align-items:center; flex-wrap:wrap; gap:8px;">
                <i class="${a.icon}" style="color:${a.defaultColor};"></i> 
                ${a.label}
                ${a.folder ? `<span style="font-size:10px; background:var(--primary); color:white; padding:2px 6px; border-radius:10px;"><i class="fa-solid fa-folder"></i> ${a.folder}</span>` : ''}
            </span>
            <div style="display:flex; gap:5px;">
                <button class="btn-modal" style="background:#17a2b8; color:white; padding:5px 10px; font-size:12px; margin:0; width:auto;" onclick="window.apriSpostaInCartella('${a.id}')" title="Gestisci Raccolta"><i class="fa-solid fa-folder-open"></i></button>
                <button onclick="window.spostaApp(${i}, -1)" style="padding:5px 10px; border-radius:4px; background:var(--surface); border:1px solid gray;">▲</button>
                <button onclick="window.spostaApp(${i}, 1)" style="padding:5px 10px; border-radius:4px; background:var(--surface); border:1px solid gray;">▼</button>
            </div>
        </div>
    `).join('');
    window.apriModal('modal-reorder-app');
};

window.spostaApp = (index, dir) => {
    if(index + dir < 0 || index + dir >= window.DYNAMIC_APPS.length) return;
    let temp = window.DYNAMIC_APPS[index];
    window.DYNAMIC_APPS[index] = window.DYNAMIC_APPS[index+dir];
    window.DYNAMIC_APPS[index+dir] = temp;
    window.apriModalReorderApp();
};

window.salvaRiordinoGitHub = async () => { if(await window.pushToGitHub(window.DYNAMIC_APPS)) window.chiudiModal('modal-reorder-app'); };

window.apriSpostaInCartella = (appId) => {
    const app = window.DYNAMIC_APPS.find(a => a.id === appId);
    if(!app) return;
    document.getElementById('sposta-app-id').value = appId;
    
    const folders = [...new Set(window.DYNAMIC_APPS.map(a => a.folder).filter(Boolean))];
    const select = document.getElementById('sposta-folder-select');
    select.innerHTML = '<option value="">Main (Pagina Principale)</option>';
    folders.forEach(f => {
        select.insertAdjacentHTML('beforeend', `<option value="${f}">${f}</option>`);
    });
    select.insertAdjacentHTML('beforeend', '<option value="new">+ Nuova Raccolta al momento...</option>');
    
    select.value = (app.folder && folders.includes(app.folder)) ? app.folder : "";
    document.getElementById('sposta-new-folder').style.display = 'none';
    document.getElementById('sposta-new-folder').value = '';
    
    window.apriModal('modal-sposta-cartella');
};

window.salvaSpostamentoCartella = async () => {
    const appId = document.getElementById('sposta-app-id').value;
    let folder = document.getElementById('sposta-folder-select').value;
    
    if (folder === 'new') {
        folder = document.getElementById('sposta-new-folder').value.trim();
        if (!folder) return alert("Inserisci il nome della nuova raccolta.");
    }
    
    const appIndex = window.DYNAMIC_APPS.findIndex(a => a.id === appId);
    if (appIndex > -1) {
        if (folder === "") delete window.DYNAMIC_APPS[appIndex].folder;
        else window.DYNAMIC_APPS[appIndex].folder = folder;
        
        if(await window.pushToGitHub(window.DYNAMIC_APPS)) {
            window.chiudiModal('modal-sposta-cartella');
            window.apriModalReorderApp();
            disegnaApp();
        }
    }
};


// ---------- Accesso ----------
let registrazione = false;
const messaggio = (t) => { $('auth-msg').textContent = t; };
const ERRORI = { 'auth/email-already-in-use': 'Questa email è già registrata.', 'auth/weak-password': 'La password deve avere almeno 6 caratteri.', 'auth/invalid-credential': 'Email o password non corretti.' };
const prova = async (fn) => { messaggio(''); try { await fn(); } catch (e) { messaggio(ERRORI[e.code] || 'Operazione non riuscita. Riprova.'); } };
su('btn-modo', () => {
    registrazione = !registrazione;
    $('campi-registra').hidden = !registrazione;
    $('btn-entra').textContent = registrazione ? 'Registrati' : 'Accedi';
    $('btn-modo').textContent = registrazione ? 'Ho già un account' : 'Crea un account';
});
su('btn-entra', () => prova(async () => {
    if (!registrazione) return signInWithEmailAndPassword(auth, val('email'), $('password').value);
    if (!val('reg-nome') || !val('reg-cognome')) return messaggio('Inserisci nome e cognome.');
    const dati = { firstName: val('reg-nome'), lastName: val('reg-cognome') };
    const { user } = await createUserWithEmailAndPassword(auth, val('email'), $('password').value);
    await setDoc(doc(db, 'users', user.uid), { ...dati, email: user.email, lastLogin: Date.now() }, { merge: true });
    chiudi('m-dati');
    mostraNome(dati);
}));
$('password').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-entra').click(); });
su('btn-google', () => prova(() => signInWithPopup(auth, googleProvider)));
su('btn-reset', () => prova(async () => {
    if (!val('email')) return messaggio('Scrivi prima la tua email.');
    await sendPasswordResetEmail(auth, val('email'));
    messaggio('Email di ripristino inviata.');
}));

let profilo = {};
function mostraNome(d) {
    profilo = { ...profilo, ...d };
    $('saluto').textContent = profilo.firstName ? `Ciao, ${profilo.firstName}` : '';
    $('p-nome').value = profilo.firstName || '';
    $('p-cognome').value = profilo.lastName || '';
}
function vista(loggato) {
    $('view-loading').style.display = 'none';
    $('view-guest').style.display = loggato ? 'none' : 'flex';
    $('view-app').style.display = loggato ? 'block' : 'none';
}
onAuthStateChanged(auth, async (user) => {
    profilo = {};
    isAdmin = user?.uid === ADMIN_UID;
    if (!user && window.__moduliAperti) return location.reload();
    if (!user) {
        document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
        return vista(false);
    }
    try {
        const ref = doc(db, 'users', user.uid);
        const snap = await getDoc(ref);
        const d = snap.data() || {};
        if (d.blocked) { await signOut(auth); return messaggio('Account bloccato dall’amministratore.'); }
        await setDoc(ref, { email: user.email, lastLogin: Date.now() }, { merge: true });
        isAdmin = isAdmin || d.ruolo === 'admin';
        mostraNome(d);
        if (!d.firstName || !d.lastName) apri('m-dati');
    } catch (e) { console.warn('Profilo non leggibile:', e); }
    $('p-email').textContent = user.email + (isAdmin ? ' (amministratore)' : '');
    $('password').value = '';
    window.currentUserData = { ...profilo, nome: profilo.firstName, cognome: profilo.lastName, email: user.email };
    await window.caricaAppsConfig();
    $('admin-settings-panel').hidden = !isAdmin;
    $('gh-pat').value = localStorage.getItem('gh_pat') || '';
    $('dev-gh-repo').value = localStorage.getItem('gh_repo') || '';
    disegnaApp();
    vista(true);
});

// ---------- Profilo e sicurezza ----------
async function salvaNome(pre, finestraId) {
    const d = { firstName: val(pre + '-nome'), lastName: val(pre + '-cognome') };
    if (!d.firstName || !d.lastName) return alert('Inserisci nome e cognome.');
    try {
        await setDoc(doc(db, 'users', auth.currentUser.uid), d, { merge: true });
        mostraNome(d);
        Object.assign(window.currentUserData, { nome: d.firstName, cognome: d.lastName });
        chiudi(finestraId);
    } catch { alert('Salvataggio non riuscito. Riprova.'); }
}
su('btn-profilo', () => { mostraNome({}); apri('m-profilo'); });
su('btn-salva', () => salvaNome('p', 'm-profilo'));
su('btn-dati', () => salvaNome('d', 'm-dati'));
su('btn-esci', () => signOut(auth));
su('btn-impostazioni', () => { $('pwd-msg').textContent = ''; apri('m-impostazioni'); });
const esito = async (fn, ok, ko) => { try { await fn(); $('pwd-msg').textContent = ok; } catch { $('pwd-msg').textContent = ko; } };
su('btn-pwd', () => esito(() => updatePassword(auth.currentUser, $('nuova-pwd').value), 'Password cambiata.', 'Non riuscito: usa almeno 6 caratteri, oppure esci, rientra e riprova.'));
su('btn-reset2', () => esito(() => sendPasswordResetEmail(auth, auth.currentUser.email), 'Email inviata.', 'Invio non riuscito. Riprova.'));

// ---------- Gestione accessi (solo admin) ----------
let utenti = [], scelto = null;
const pulito = (s) => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nomeDi = (u) => [u.firstName, u.lastName].filter(Boolean).join(' ') || 'Senza nome';
const quando = (t) => t ? new Date(t).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : 'mai';
function disegnaUtenti() {
    const q = val('cerca').toLowerCase();
    const oggi = new Date().toDateString();
    $('statistiche').textContent = `${utenti.length} iscritti, ${utenti.filter(u => new Date(u.lastLogin).toDateString() === oggi).length} attivi oggi`;
    const lista = utenti.filter(u => `${nomeDi(u)} ${u.email}`.toLowerCase().includes(q))
        .sort($('ordine').value === 'nome' ? (a, b) => nomeDi(a).localeCompare(nomeDi(b)) : (a, b) => (b.lastLogin || 0) - (a.lastLogin || 0));
    $('lista-utenti').replaceChildren(...lista.map(u => {
        const r = document.createElement('button');
        r.className = 'riga-utente';
        r.innerHTML = `<span>${pulito(nomeDi(u))}${u.blocked ? ' (bloccato)' : ''}</span><small>${quando(u.lastLogin)}</small>`;
        r.onclick = () => {
            scelto = u;
            $('dettaglio').innerHTML = `<p><strong>${pulito(nomeDi(u))}</strong><br>${pulito(u.email)}<br>Ultimo accesso: ${quando(u.lastLogin)}</p>`;
            $('btn-blocca').textContent = u.blocked ? 'Sblocca' : 'Blocca';
            $('btn-blocca').style.display = u.uid === ADMIN_UID ? 'none' : '';
            apri('m-utente');
        };
        return r;
    }));
}
window.apriGestioneAccessi = async () => {
    if (!isAdmin) return;
    apri('m-accessi');
    $('lista-utenti').textContent = 'Caricamento…';
    try {
        const snap = await getDocs(collection(db, 'users'));
        utenti = snap.docs.map(d => ({ ...d.data(), uid: d.id }));
        disegnaUtenti();
    } catch { $('lista-utenti').textContent = 'Lettura non riuscita. Controlla le regole di Firestore.'; }
};
$('cerca').addEventListener('input', disegnaUtenti);
$('ordine').addEventListener('change', disegnaUtenti);
su('btn-blocca', async () => {
    try {
        await updateDoc(doc(db, 'users', scelto.uid), { blocked: !scelto.blocked });
        scelto.blocked = !scelto.blocked;
        chiudi('m-utente');
        disegnaUtenti();
    } catch { alert('Aggiornamento non riuscito.'); }
});

// ---------- PWA ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js').catch(console.warn);
const mostraInstalla = () => { if (window.__installPrompt) $('install-btn').classList.add('visibile'); };
mostraInstalla();
addEventListener('beforeinstallprompt', () => setTimeout(mostraInstalla));
su('install-btn', async () => {
    await window.__installPrompt?.prompt();
    window.__installPrompt = null;
    $('install-btn').classList.remove('visibile');
});
