const CACHE_NAME = 'toolbox-cache-v20';

const urlsToCache = [
    './',
    './index.html',
    './manifest.json',
    './assets/icon.svg',
    './assets/apps.json',
    './moduli/index.js',
    './moduli/ponte.js',
    './moduli/admin.js',
    './moduli/calendar.js',
    './moduli/contacts.js',
    './moduli/links.js',
    './moduli/list.js',
    './moduli/meteo.js',
    './moduli/migraine.js',
    './moduli/notes.js',
    './moduli/orari.js',
    './moduli/passwords.js',
    './moduli/sensors.js'
];

self.addEventListener('install', event => {
    // FORZA L'INSTALLAZIONE IMMEDIATA IGNORANDO QUELLO VECCHIO
    self.skipWaiting();
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                return cache.addAll(urlsToCache);
            })
    );
});

self.addEventListener('activate', event => {
    // PRENDE IMMEDIATAMENTE IL CONTROLLO DELLA PAGINA APERTA
    event.waitUntil(clients.claim());

    // Elimina le vecchie cache
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});

self.addEventListener('fetch', event => {
    if (event.request.url.includes('firestore') || event.request.url.includes('identitytoolkit') || event.request.url.includes('google.com')) {
        return; 
    }

    // apps.json: prima la rete (le icone cambiano), la copia salvata se sei offline
    if (event.request.url.includes('/assets/apps.json')) {
        event.respondWith(
            fetch(event.request)
                .then(response => {
                    if (response.ok) {
                        const copia = response.clone();
                        event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put('./assets/apps.json', copia)));
                    }
                    return response;
                })
                .catch(() => caches.match('./assets/apps.json'))
        );
        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then(response => {
                if (response) {
                    return response;
                }
                return fetch(event.request);
            })
    );
});
