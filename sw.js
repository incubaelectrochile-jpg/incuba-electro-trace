/* INCUBA ELECTRO TRACE — funcionamiento sin conexión */

const CACHE_NAME = "incuba-electro-trace-v3";

const ARCHIVOS = [
    "./",
    "./index.html",
    "./estilos.css",
    "./idiomas.js",
    "./app.js",
    "./manifest.json",
    "./logo-incuba-electro.png",
    "./icon-192.png"
];

const EXCEL =
    "https://unpkg.com/xlsx@0.18.5/dist/xlsx.full.min.js";


self.addEventListener("install", function(event) {

    self.skipWaiting();

    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {

            /* Si falla la descarga de Excel, la app igual se instala */
            fetch(EXCEL, { mode: "no-cors" })
                .then(function(r) { return cache.put(EXCEL, r); })
                .catch(function() {});

            return cache.addAll(ARCHIVOS);

        })
    );

});


self.addEventListener("activate", function(event) {

    event.waitUntil(
        caches.keys().then(function(nombres) {

            return Promise.all(
                nombres
                    .filter(function(nombre) {
                        return nombre.startsWith("incuba-electro-trace-") &&
                            nombre !== CACHE_NAME;
                    })
                    .map(function(nombre) {
                        return caches.delete(nombre);
                    })
            );

        }).then(function() {
            return self.clients.claim();
        })
    );

});


/* Primero internet (versión más nueva); sin conexión, la copia guardada */
self.addEventListener("fetch", function(event) {

    if (event.request.method !== "GET") {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then(function(respuesta) {

                if (respuesta.ok || respuesta.type === "opaque") {

                    const copia = respuesta.clone();

                    event.waitUntil(
                        caches.open(CACHE_NAME).then(function(cache) {
                            return cache.put(event.request, copia);
                        })
                    );

                }

                return respuesta;

            })
            .catch(function() {
                return caches.match(event.request).then(function(guardada) {
                    return guardada || Response.error();
                });
            })
    );

});
