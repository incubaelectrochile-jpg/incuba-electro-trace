/* =========================================================
   INCUBA ELECTRO TRACE
   Los textos de cada idioma están en idiomas.js
========================================================= */


/* =========================================================
   AJUSTES: cambia aquí los criterios de incubación
========================================================= */

const DIAS_GALLINA = 21;

const DIAS_ANTES_NACEDORA = 3;

const PERDIDA_NORMAL = 12;

const HORA_AVISO = "090000";

/* Número de WhatsApp con código de país, sin + ni espacios */

const WHATSAPP = "56964347706";

/* Venta de la guía y enlaces de Aves Teno */

const PRECIO_CHILE = "$5.000";

const PRECIO_OTRO_PAIS = "USD 5";

const ENLACES = {
    pagoChile: "https://www.tuu.cl/GuiaIncubacion",
    precios: "https://drive.google.com/file/d/1I21e2060RhWza721xfSygoiy03Ks1kuO/view",
    redes: "https://linktr.ee/AvesTeno"
};

/* Bajo este % de nacimientos se recomienda la guía */

const RECOMENDAR_GUIA_BAJO = 80;


/* =========================================================
   IDIOMA
========================================================= */

let idioma = elegirIdioma();


function elegirIdioma() {

    const guardado = localStorage.getItem("incubaElectroIdioma");

    if (TEXTOS[guardado]) {
        return guardado;
    }

    const delEquipo = (navigator.language || "es").slice(0, 2);

    return TEXTOS[delEquipo] ? delEquipo : "en";

}


function t(clave, datos) {

    return TEXTOS[idioma][clave].replace(
        /\{(\w+)\}/g,
        function(_, nombre) {
            return datos[nombre];
        }
    );

}


function traducirPagina() {

    document.documentElement.lang = idioma;

    document.getElementById("selectorIdioma").value = idioma;

    document.querySelectorAll("[data-t]").forEach(function(e) {
        e.textContent = t(e.dataset.t);
    });

    document.querySelectorAll("[data-ej]").forEach(function(e) {
        e.placeholder = t(e.dataset.ej);
    });

    el("comprarChile").textContent =
        t("guia_chile", { p: PRECIO_CHILE });

    el("comprarOtroPais").textContent =
        t("guia_otro", { p: PRECIO_OTRO_PAIS });

    el("pasoPaypal").textContent =
        t("guia_paypal", { p: PRECIO_OTRO_PAIS });

    mostrarSi("guiaIdioma", t("guia_idioma") !== "");

    document.querySelectorAll("[data-enlace]").forEach(function(e) {
        e.href = ENLACES[e.dataset.enlace];
    });

    document.querySelectorAll("[data-whatsapp]").forEach(function(e) {
        e.href =
            "https://wa.me/" + WHATSAPP + "?text=" +
            encodeURIComponent(t(e.dataset.whatsapp));
    });

    document
        .getElementById("selectorIdioma")
        .setAttribute("aria-label", t("idioma"));

}


function cambiarIdioma(nuevo) {

    /* Conserva lo que esté escrito en un formulario abierto */

    const escrito = {};

    document
        .querySelectorAll("#formularioEtapa [id], #panelPesaje [id]")
        .forEach(function(e) {
            if (e.matches("input, textarea")) {
                escrito[e.id] = e.value;
            }
        });

    const etapaAbierta = visible("formularioEtapa") ? etapaActual : null;

    const pesajeAbierto = visible("panelPesaje");


    idioma = nuevo;

    localStorage.setItem("incubaElectroIdioma", nuevo);

    traducirPagina();

    mostrarInicio();

    actualizarPlan();


    if (loteActual) {

        mostrarDetalle();

        if (etapaAbierta) {
            mostrarFormularioEtapa(etapaAbierta);
        }

        if (pesajeAbierto) {
            verPerdidaSugerida();
        }

        Object.keys(escrito).forEach(function(id) {
            const e = document.getElementById(id);
            if (e) {
                e.value = escrito[id];
            }
        });

        if (etapaAbierta) {
            actualizarCuenta();
            mostrarPromedioInicial();
        }

        if (document.getElementById("pesoPesaje") && pesajeAbierto) {
            actualizarPesaje();
        }

    }

}


/* =========================================================
   UTILIDADES
========================================================= */

function el(id) {
    return document.getElementById(id);
}

function valor(id) {
    return el(id).value.trim();
}

function visible(id) {
    return el(id).style.display !== "none";
}

function mostrarSi(id, condicion) {
    el(id).style.display = condicion ? "" : "none";
}

function escaparHTML(texto) {
    const e = document.createElement("div");
    e.textContent = texto;
    return e.innerHTML;
}

function numero(n, decimales) {
    return n.toLocaleString(undefined, {
        minimumFractionDigits: decimales,
        maximumFractionDigits: decimales
    });
}

function redondear(n) {
    return n === null ? "" : Number(n.toFixed(1));
}

function porcentaje(parte, total) {
    return parte === null || !total ? null : parte / total * 100;
}

function textoPorcentaje(n) {
    return n === null ? t("sin_datos") : numero(n, 1) + "%";
}

function huevos(n) {
    return n === 1 ? t("huevo_1") : t("huevos_n", { n: n });
}


/* Las fechas se guardan como "2026-12-15" */

function fechaUTC(texto) {
    const p = texto.split("-").map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2]));
}

function sumarDias(texto, dias) {
    const f = fechaUTC(texto);
    f.setUTCDate(f.getUTCDate() + dias);
    return f.toISOString().slice(0, 10);
}

/* El mes va escrito para que no se confunda entre países */

function formatearFecha(texto) {
    return fechaUTC(texto).toLocaleDateString(idioma, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    });
}

function diasTranscurridos(texto) {

    const hoy = new Date();

    return Math.round(
        (
            Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) -
            fechaUTC(texto)
        ) / 86400000
    );

}


/* =========================================================
   DATOS GUARDADOS EN EL NAVEGADOR
========================================================= */

let lotes =
    JSON.parse(localStorage.getItem("incubaElectroLotes")) || [];

let loteActual = null;

let etapaActual = null;


function guardarDatos() {

    localStorage.setItem("incubaElectroLotes", JSON.stringify(lotes));

    localStorage.setItem("incubaElectroSinRespaldo", "1");

    mostrarInicio();

}


function buscarLote(id) {

    const lote = lotes.find(function(l) {
        return l.id === id;
    });

    if (!lote) {
        alert(t("no_encontrada"));
    }

    return lote;

}


/* =========================================================
   ETAPAS SEGÚN LOS DÍAS DE INCUBACIÓN
   Gallina 21 días: 7–9, 18 y 21
   Codorniz 17 días: 6–8, 14 y 17
========================================================= */

function calcularPlan(dias) {

    return {
        uno: Math.round(dias / 3),
        tres: dias - DIAS_ANTES_NACEDORA,
        cuatro: dias
    };

}


function planLote(lote) {
    return calcularPlan(lote.dias || DIAS_GALLINA);
}


function nombreAve(lote) {
    return lote.tipo === "gallina" ? t("gallina") : lote.especie;
}


/*
   "salen": huevos que dejan la incubación en esa etapa y su motivo
   (nombre del dato guardado: texto que se muestra)
*/

const ETAPAS = {

    1: {
        icono: "🥚",
        titulo: "seleccion",
        pregunta: "preg_1",
        salen: {
            sucios: "sucios",
            quebrados: "quebrados",
            deformes: "deformes",
            pequenos: "pequenos",
            otros: "otros"
        }
    },

    2: {
        icono: "🔦",
        titulo: "ovoscopia1",
        pregunta: "preg_2",
        salen: {
            sinDesarrollo: "infertiles",
            muertos: "embriones_muertos",
            otros: "otros_2"
        }
    },

    3: {
        icono: "🔦",
        titulo: "ovoscopia2",
        pregunta: "preg_2",
        salen: {
            muertos: "embriones_muertos",
            otros: "otros_2"
        }
    },

    4: {
        icono: "🐣",
        titulo: "nacimiento",
        pregunta: "preg_4",
        salen: {
            nacidos: "nacidos",
            muertos: "muertos_nacer",
            noEclosionados: "no_nacieron"
        }
    }

};


/* Día desde el que corresponde hacer la etapa */

function diaEtapa(lote, n) {
    const p = planLote(lote);
    return [0, p.uno, p.tres, p.cuatro][n - 1];
}

/* Texto del día: "1", "7–9", "18" o "21" */

function textoDia(lote, n) {

    const dia = diaEtapa(lote, n);

    if (n === 1) {
        return "1";
    }

    return n === 2 ? dia + "–" + (dia + 2) : String(dia);

}


function datosEtapa(lote, n) {
    return lote.etapas["etapa" + n];
}


/* Registros de la primera versión: un total y un solo motivo */

function esAntigua(n, datos) {
    return n === 1 && datos.sucios === undefined;
}

const MOTIVOS_ANTIGUOS = {
    "Sucios": "sucios",
    "Quebrados": "quebrados",
    "Deformes": "deformes",
    "Muy pequeños": "pequenos"
};

function normalizar(n, datos) {

    if (!datos || !esAntigua(n, datos)) {
        return datos;
    }

    const copia = Object.assign({}, datos);

    copia[MOTIVOS_ANTIGUOS[datos.motivo] || "otros"] =
        datos.descartados || 0;

    return copia;

}


function totalSalen(n, datos) {

    const d = normalizar(n, datos);

    if (!d) {
        return 0;
    }

    return Object.keys(ETAPAS[n].salen).reduce(function(suma, campo) {
        return suma + (d[campo] || 0);
    }, 0);

}


/* Ejemplo: "Sucios: 2, Quebrados: 1" */

function textoMotivos(n, datos) {

    const d = normalizar(n, datos);

    if (!d) {
        return "";
    }

    return Object.keys(ETAPAS[n].salen)
        .filter(function(campo) {
            return d[campo] > 0;
        })
        .map(function(campo) {
            return t(ETAPAS[n].salen[campo]) + ": " + d[campo];
        })
        .join(", ");

}


/* Huevos que había al comenzar la etapa n (5 = al final) */

function huevosAntes(lote, n) {

    let quedan = lote.huevosIngresados;

    for (let i = 1; i < n; i++) {
        quedan -= totalSalen(i, datosEtapa(lote, i));
    }

    return quedan;

}


function cifrasLote(lote) {

    const e2 = lote.etapas.etapa2;

    const e4 = lote.etapas.etapa4;

    const cargados = huevosAntes(lote, 2);

    const fertiles = e2
        ? cargados - (e2.sinDesarrollo || 0) - (e2.otros || 0)
        : null;

    const nacidos = e4 ? e4.nacidos || 0 : null;

    return {
        cargados: cargados,
        fertiles: fertiles,
        enIncubacion: huevosAntes(lote, 4),
        nacidos: nacidos,
        finalizada: Boolean(e4),
        fertilidad: porcentaje(fertiles, cargados),
        sobreFertiles: porcentaje(nacidos, fertiles),
        sobreCargados: porcentaje(nacidos, cargados)
    };

}


function etapaPendiente(lote) {

    return [1, 2, 3, 4].find(function(n) {
        return !datosEtapa(lote, n);
    });

}


/* =========================================================
   PANTALLAS
========================================================= */

function mostrarPantalla(id) {

    document.querySelectorAll(".pantalla").forEach(function(p) {
        p.classList.toggle("activa", p.id === id);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });

}


function mostrarInicio() {
    mostrarAvisos();
    mostrarLotes();
    mostrarEstadoRespaldo();
}


/* =========================================================
   NUEVA INCUBACIÓN
========================================================= */

function esPersonalizado() {
    return el("tipoOtra").checked;
}


/* Muestra las etapas calculadas mientras se escribe */

function actualizarPlan() {

    mostrarSi("camposOtraAve", esPersonalizado());

    const dias =
        esPersonalizado() ? Number(valor("diasAve")) : DIAS_GALLINA;

    el("planNueva").textContent =
        diasValidos(dias)
            ? "🔔 " + t("plan", calcularPlan(dias))
            : t("plan_pendiente");

}


function diasValidos(dias) {
    return Number.isInteger(dias) && dias >= 10 && dias <= 90;
}


function crearLote() {

    const otra = esPersonalizado();

    const dias = otra ? Number(valor("diasAve")) : DIAS_GALLINA;

    const perdida = otra ? Number(valor("perdidaAve")) : PERDIDA_NORMAL;

    const cantidad = Number(valor("huevosIngresados"));


    const error =
        !valor("nombreLote") ? "falta_nombre" :
        !valor("fechaLote") ? "falta_fecha" :
        otra && !valor("especieLote") ? "falta_ave" :
        !diasValidos(dias) ? "falta_dias" :
        !(perdida >= 5 && perdida <= 25) ? "falta_perdida" :
        !valor("incubadoraLote") ? "falta_incubadora" :
        !Number.isInteger(cantidad) || cantidad < 1 ? "falta_cantidad" :
        null;


    if (error) {
        alert(t(error));
        return;
    }


    const lote = {
        id: Date.now(),
        nombre: valor("nombreLote"),
        fecha: valor("fechaLote"),
        tipo: otra ? "otra" : "gallina",
        especie: otra ? valor("especieLote") : "Gallina",
        dias: dias,
        perdidaFinal: perdida,
        incubadora: valor("incubadoraLote"),
        huevosIngresados: cantidad,
        observacionesIniciales: valor("observacionInicial"),
        etapas: { etapa1: null, etapa2: null, etapa3: null, etapa4: null },
        pesajes: []
    };


    lotes.push(lote);

    guardarDatos();

    el("formularioNueva").reset();

    actualizarPlan();

    abrirLote(lote.id);

}


/* =========================================================
   INICIO: AVISOS Y LISTA
========================================================= */

/* Desde el día del paso a nacedora, el aviso lo dice directamente */

function tituloAviso(n) {
    return t(n === 3 ? "nacedora" : ETAPAS[n].titulo);
}


function mostrarAvisos() {

    const avisos = [];

    lotes.forEach(function(lote) {

        const n = etapaPendiente(lote);

        /* El aviso de nacedora aparece aunque falte una etapa anterior */

        const dia = diasTranscurridos(lote.fecha);

        const aviso =
            n && n < 3 && dia >= diaEtapa(lote, 3) ? 3 : n;

        if (!aviso || aviso === 1 || dia < diaEtapa(lote, aviso)) {
            return;
        }

        const atraso = dia - diaEtapa(lote, aviso);

        const cuando =
            atraso === 0 ? t("aviso_hoy") :
            atraso === 1 ? t("aviso_atraso_1") :
            t("aviso_atraso", { n: atraso });

        avisos.push(`
            <button class="aviso" onclick="abrirLote(${lote.id})">
                <strong>${escaparHTML(lote.nombre)}</strong>
                ${cuando} ${tituloAviso(aviso)}
            </button>
        `);

    });

    mostrarSi("tarjetaAvisos", avisos.length > 0);

    el("listaAvisos").innerHTML = avisos.join("");

}


function estadoLote(lote) {

    const c = cifrasLote(lote);

    if (c.finalizada) {
        return t("finalizada", {
            n: c.nacidos,
            p: textoPorcentaje(c.sobreCargados)
        });
    }

    const dia = diasTranscurridos(lote.fecha);

    const n = etapaPendiente(lote);

    return [
        dia < 0 ? t("no_comienza") : t("dia_n", { n: dia }),
        t("siguen_n", { n: huevos(c.enIncubacion) }),
        t(dia >= diaEtapa(lote, n) ? "toca" : "proximo", {
            etapa: t(ETAPAS[n].titulo),
            dia: textoDia(lote, n)
        })
    ].join(" · ");

}


function mostrarLotes() {

    mostrarSi("btnExcelTodas", lotes.length > 0);

    if (lotes.length === 0) {
        el("listaLotes").innerHTML =
            '<p class="vacio">' + t("vacio") + "</p>";
        return;
    }


    /* Primero las que están en curso; luego, las más nuevas */

    const ordenados = lotes.slice().sort(function(a, b) {
        return Boolean(a.etapas.etapa4) - Boolean(b.etapas.etapa4) ||
            b.fecha.localeCompare(a.fecha);
    });


    el("listaLotes").innerHTML = ordenados.map(function(lote) {

        return `
            <div class="lote">
                <div>
                    <h3>🥚 ${escaparHTML(lote.nombre)}</h3>
                    <p>
                        ${escaparHTML(nombreAve(lote))}
                        · ${huevos(lote.huevosIngresados)}
                        · ${formatearFecha(lote.fecha)}
                    </p>
                    <p class="estado-lote">${estadoLote(lote)}</p>
                </div>
                <div class="acciones-lote-lista">
                    <button class="btn-abrir"
                        onclick="abrirLote(${lote.id})">
                        ${t("abrir")}
                    </button>
                    <button class="btn-lista-excel"
                        onclick="exportarLote(${lote.id})">
                        ${t("excel")}
                    </button>
                    <button class="btn-lista-eliminar"
                        onclick="eliminarLote(${lote.id})">
                        ${t("eliminar")}
                    </button>
                </div>
            </div>
        `;

    }).join("");

}


function eliminarLote(id) {

    const lote = buscarLote(id);

    if (
        !lote ||
        !confirm(t("eliminar_pregunta", { nombre: lote.nombre }))
    ) {
        return;
    }

    lotes = lotes.filter(function(l) {
        return l.id !== id;
    });

    loteActual = null;

    guardarDatos();

    mostrarPantalla("inicio");

    alert(t("eliminada"));

}


/* =========================================================
   DETALLE DE UNA INCUBACIÓN
========================================================= */

function abrirLote(id) {

    loteActual = buscarLote(id);

    if (loteActual) {
        mostrarDetalle();
        mostrarPantalla("detalle");
    }

}


function cerrarFormularios() {
    el("formularioEtapa").style.display = "none";
    el("panelPesaje").style.display = "none";
}


function mostrarDetalle() {

    const lote = loteActual;

    cerrarFormularios();

    el("tituloLote").textContent = "🥚 " + lote.nombre;


    const fila = function(titulo, contenido) {
        return `
            <div>
                <dt>${titulo}</dt>
                <dd>${contenido}</dd>
            </div>
        `;
    };


    el("resumenLote").innerHTML =
        fila(
            t("aves"),
            escaparHTML(nombreAve(lote)) + ", " +
            t("dias_total", { n: planLote(lote).cuatro })
        ) +
        fila(t("fecha_carga"), formatearFecha(lote.fecha)) +
        fila(t("incubadora"), escaparHTML(lote.incubadora)) +
        fila(t("ingresados"), lote.huevosIngresados);


    el("fechasLote").innerHTML =
        hitos(lote).map(function(h) {
            return fila(
                h.titulo,
                formatearFecha(h.fecha) +
                " (" + t("dia_n", { n: h.dia }).toLowerCase() + ")"
            );
        }).join("");


    mostrarSi("avisosCalendario", hitosPendientes(lote).length > 0);


    const pendiente = etapaPendiente(lote);


    el("etapasLote").innerHTML = [1, 2, 3, 4].map(function(n) {

        const registrada = datosEtapa(lote, n);

        const clase =
            registrada ? "registrada" : n === pendiente ? "activa" : "";

        return `
            <div class="etapa ${clase}">
                <div class="numero-etapa">${n}</div>
                <h3>
                    ${ETAPAS[n].icono}
                    ${t("dia_n", { n: textoDia(lote, n) })}
                </h3>
                <p>${t(ETAPAS[n].titulo)}</p>
                <button class="btn-secundario"
                    onclick="mostrarFormularioEtapa(${n})">
                    ${t(registrada ? "ver_editar" : "registrar")}
                </button>
            </div>
        `;

    }).join("");


    mostrarResultados();

}


/* =========================================================
   AVISOS EN EL CALENDARIO DEL TELÉFONO
========================================================= */

function hitos(lote) {

    return [2, 3, 4].map(function(n) {

        const dia = diaEtapa(lote, n);

        return {
            n: n,
            dia: dia,
            fecha: sumarDias(lote.fecha, dia),
            titulo: tituloAviso(n)
        };

    });

}


/* Las fechas que ya pasaron no se agregan al calendario */

function hitosPendientes(lote) {
    return hitos(lote).filter(function(h) {
        return diasTranscurridos(h.fecha) <= 0;
    });
}


function descargarCalendario() {

    const lote = loteActual;

    const texto = function(s) {
        return s
            .replace(/([\;,])/g, "\\$1")
            .replace(/\r?\n/g, " ");
    };

    const sello =
        new Date().toISOString().replace(/[-:]|\.\d+/g, "");

    let lineas = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Incuba Electro//Trace//ES",
        "CALSCALE:GREGORIAN"
    ];

    hitosPendientes(lote).forEach(function(h) {

        const titulo = texto(h.titulo + ": " + lote.nombre);

        const inicio = h.fecha.replace(/-/g, "") + "T" + HORA_AVISO;

        lineas = lineas.concat([
            "BEGIN:VEVENT",
            "UID:" + lote.id + "-" + h.n + "@incuba-electro-trace",
            "DTSTAMP:" + sello,
            "DTSTART:" + inicio,
            "DURATION:PT30M",
            "SUMMARY:" + titulo,
            "DESCRIPTION:" + texto(
                nombreAve(lote) + ". " + t("dia_n", { n: h.dia }) +
                ". " + lote.incubadora
            ),
            "BEGIN:VALARM",
            "ACTION:DISPLAY",
            "DESCRIPTION:" + titulo,
            "TRIGGER:PT0M",
            "END:VALARM",
            "END:VEVENT"
        ]);

    });

    lineas.push("END:VCALENDAR");


    /* El formato pide líneas cortas: las largas siguen con un espacio */

    const contenido = lineas.map(function(linea) {
        return new Blob([linea]).size <= 75
            ? linea
            : linea.replace(/(.{30})(?=.)/gu, "$1\r\n ");
    }).join("\r\n") + "\r\n";


    descargar(
        contenido,
        "text/calendar;charset=utf-8",
        t("x_avisos") + "_" + limpiarNombreArchivo(lote.nombre) + ".ics"
    );

}


function descargar(contenido, tipo, nombre) {

    const enlace = document.createElement("a");

    const url = URL.createObjectURL(
        new Blob([contenido], { type: tipo })
    );

    enlace.href = url;
    enlace.download = nombre;

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    setTimeout(function() {
        URL.revokeObjectURL(url);
    }, 10000);

}


function limpiarNombreArchivo(nombre) {
    return nombre.replace(/[^\p{L}\p{N}_-]+/gu, "_");
}


/* =========================================================
   FORMULARIO DE CADA ETAPA
========================================================= */

function campoCantidad(id, campo, texto, extra) {

    return `
        <div class="campo campo-cantidad">
            <label for="${id}">${texto}</label>
            <input type="number" id="${id}" data-campo="${campo}"
                step="1" inputmode="numeric" ${extra}>
        </div>
    `;

}


function mostrarFormularioEtapa(n) {

    etapaActual = n;

    const config = ETAPAS[n];

    const lote = loteActual;

    cerrarFormularios();


    const campos = Object.keys(config.salen).map(function(campo) {
        return campoCantidad(
            "campo-" + campo,
            campo,
            t(config.salen[campo]),
            'data-sale min="0" placeholder="0" ' +
            'oninput="actualizarCuenta()"'
        );
    }).join("");


    const peso = n !== 1 ? "" : `
        <hr>
        <h3>${t("peso_inicial")}</h3>
        <p>${t("peso_ayuda")}</p>
        <div class="campo">
            <label for="huevosPesados">${t("cuantos_pesaste")}</label>
            <input type="number" id="huevosPesados"
                data-campo="huevosPesados" min="1" step="1"
                placeholder="10" oninput="mostrarPromedioInicial()">
        </div>
        <div class="campo">
            <label for="pesoInicial">${t("peso_total")}</label>
            <input type="number" id="pesoInicial"
                data-campo="pesoInicial" min="0" step="0.01"
                placeholder="600" oninput="mostrarPromedioInicial()">
        </div>
        <div id="promedioInicial" class="resultado-peso"></div>
    `;


    const formulario = el("formularioEtapa");


    formulario.innerHTML = `
        <h2>
            ${config.icono} ${t("dia_n", { n: textoDia(lote, n) })}
            — ${t(config.titulo)}
        </h2>
        <p class="huevos-antes">
            ${t(n === 1 ? "tienes" : "en_incubadora")}:
            <strong>${huevosAntes(lote, n)}</strong>
        </p>
        <h3>${t(config.pregunta)}</h3>
        ${campos}
        <div id="cuentaEtapa" aria-live="polite"></div>
        ${
            n === 3
                ? '<div class="recordatorio">' +
                  t("recuerda_nacedora") + "</div>"
                : ""
        }
        ${
            n === 4
                ? campoCantidad(
                    "diaNacimiento",
                    "diaNacimiento",
                    t("dia_nacimiento"),
                    'min="1" max="120" placeholder="' +
                    planLote(lote).cuatro + '"'
                )
                : ""
        }
        ${peso}
        <div class="campo">
            <label for="observacionEtapa">${t("obs_opcional")}</label>
            <textarea id="observacionEtapa"
                data-campo="observaciones"></textarea>
        </div>
        <div class="acciones">
            <button class="btn-principal" onclick="guardarEtapa()">
                ${t(n === 4 ? "finalizar" : "guardar")}
            </button>
        </div>
    `;


    /* Muestra lo que ya estaba guardado */

    const guardados = normalizar(n, datosEtapa(lote, n)) || {};

    formulario.querySelectorAll("[data-campo]").forEach(function(e) {
        e.value = guardados[e.dataset.campo] || "";
    });


    formulario.style.display = "block";

    actualizarCuenta();

    mostrarPromedioInicial();

    formulario.scrollIntoView({ behavior: "smooth" });

}


function leerSalidas() {

    const datos = {};

    document
        .querySelectorAll("#formularioEtapa [data-sale]")
        .forEach(function(e) {
            datos[e.dataset.campo] = Number(e.value);
        });

    return datos;

}


/* Cuenta en vivo: cuántos huevos siguen */

function actualizarCuenta() {

    const n = etapaActual;

    const antes = huevosAntes(loteActual, n);

    const salen = totalSalen(n, leerSalidas());

    const quedan = antes - salen;

    let texto = t("cuenta", { a: salen, b: quedan });

    let clase = "";


    if (quedan < 0) {

        texto = t("cuenta_mal", { a: salen, b: antes });
        clase = "alta";

    } else if (n === 4) {

        texto = quedan === 0
            ? t("cuenta_ok")
            : t("cuenta_faltan", { a: quedan, b: antes });

        clase = quedan === 0 ? "" : "baja";

    }


    el("cuentaEtapa").className = "consejo " + clase;

    el("cuentaEtapa").innerHTML = "<strong>" + texto + "</strong>";

}


function mostrarPromedioInicial() {

    const aviso = el("promedioInicial");

    if (!aviso) {
        return;
    }

    const cantidad = Number(valor("huevosPesados"));

    const peso = Number(valor("pesoInicial"));

    if (!(cantidad > 0 && peso > 0)) {
        aviso.textContent = t("peso_explica");
        return;
    }

    const promedio = peso / cantidad;

    /* Un huevo de codorniz pesa cerca de 10 g; uno de avestruz, 1.500 g */

    const minimo = loteActual.tipo === "otra" ? 1 : 25;

    const maximo = loteActual.tipo === "otra" ? 2500 : 120;

    aviso.textContent =
        t("promedio", { n: numero(promedio, 1) }) +
        (
            promedio < minimo || promedio > maximo
                ? " " + t("promedio_mal")
                : ""
        );

}


function guardarEtapa() {

    const n = etapaActual;

    const salidas = leerSalidas();


    if (
        !Object.values(salidas).every(function(v) {
            return Number.isInteger(v) && v >= 0;
        })
    ) {
        alert(t("enteros"));
        return;
    }


    const clave = "etapa" + n;

    const anterior = loteActual.etapas[clave];

    const datos = Object.assign({}, anterior, salidas, {
        observaciones: valor("observacionEtapa")
    });


    if (n === 1) {

        const peso = Number(valor("pesoInicial"));

        const cantidad = Number(valor("huevosPesados"));

        if (
            peso > 0 &&
            !(Number.isInteger(cantidad) && cantidad > 0)
        ) {
            alert(t("falta_pesados"));
            return;
        }

        datos.pesoInicial = peso > 0 ? peso : null;

        datos.huevosPesados = peso > 0 ? cantidad : null;

    }


    if (n === 4) {
        datos.diaNacimiento = Number(valor("diaNacimiento")) || null;
    }


    /* Comprueba que la cuenta cuadre también en las otras etapas */

    loteActual.etapas[clave] = datos;

    const faltan = huevosAntes(loteActual, 5);

    const sobran = [2, 3, 4, 5].some(function(i) {
        return huevosAntes(loteActual, i) < 0;
    });


    if (sobran) {
        loteActual.etapas[clave] = anterior;
        alert(t("no_cuadra"));
        return;
    }


    if (
        n === 4 &&
        faltan > 0 &&
        !confirm(t("faltan_guardar", { n: faltan }))
    ) {
        loteActual.etapas[clave] = anterior;
        return;
    }


    datos.fechaRegistro = new Date().toISOString();

    loteActual.modificado = datos.fechaRegistro;

    guardarDatos();

    mostrarDetalle();

    alert(t("guardado", { dia: textoDia(loteActual, n) }));

}


/* =========================================================
   PÉRDIDA DE HUMEDAD
   La pérdida final se alcanza al pasar a nacedora y se
   reparte de forma pareja entre los días.
========================================================= */

function perdidaLote(lote) {
    return lote.perdidaFinal || PERDIDA_NORMAL;
}


function muestraInicial(lote) {

    const e = lote.etapas.etapa1;

    return e && e.pesoInicial
        ? { peso: e.pesoInicial, huevos: e.huevosPesados || 1 }
        : null;

}


function calcularPesaje(lote, dia, cantidad, peso) {

    const muestra = muestraInicial(lote);

    const final = planLote(lote).tres;

    const inicial = muestra.peso / muestra.huevos * cantidad;

    const esperada = perdidaLote(lote) * dia / final;

    const r = {
        dia: dia,
        huevos: cantidad,
        peso: peso,
        inicial: inicial,
        esperada: esperada,
        sugerido: inicial * (1 - esperada / 100)
    };

    if (peso > 0) {
        r.perdida = (1 - peso / inicial) * 100;
        r.estado = estadoPesaje(r.perdida, esperada, dia, final);
    }

    return r;

}


/* Margen: 1 punto el último día, menor en los primeros */

function estadoPesaje(perdida, esperada, dia, final) {

    if (perdida < 0) {
        return { clase: "alerta", titulo: "e_alerta", consejo: "e_pesa_mas" };
    }

    if (perdida > 40) {
        return { clase: "alerta", titulo: "e_alerta", consejo: "e_excesiva" };
    }

    const margen = Math.max(0.5, dia / final);

    const diferencia = Number((perdida - esperada).toFixed(6));

    const cuando = dia < final ? "_hoy" : "_fin";

    if (diferencia < -margen) {
        return { clase: "baja", titulo: "e_baja", consejo: "e_baja" + cuando };
    }

    if (diferencia > margen) {
        return { clase: "alta", titulo: "e_alta", consejo: "e_alta" + cuando };
    }

    return { clase: "bien", titulo: "e_bien", consejo: "e_bien_consejo" };

}


function listaPesajes(lote) {

    if (!muestraInicial(lote)) {
        return [];
    }

    return (lote.pesajes || [])
        .slice()
        .sort(function(a, b) {
            return a.dia - b.dia;
        })
        .map(function(p) {
            return calcularPesaje(lote, p.dia, p.huevos, p.peso);
        });

}


function verPerdidaSugerida() {

    const lote = loteActual;

    const panel = el("panelPesaje");

    const muestra = muestraInicial(lote);

    cerrarFormularios();

    panel.style.display = "block";


    if (!muestra) {

        panel.innerHTML = `
            <h2>${t("humedad_titulo")}</h2>
            <p>${t("humedad_primero")}</p>
            <div class="acciones">
                <button class="btn-principal"
                    onclick="mostrarFormularioEtapa(1)">
                    ${t("anotar_peso")}
                </button>
            </div>
        `;

        panel.scrollIntoView({ behavior: "smooth" });

        return;

    }


    const final = planLote(lote).tres;

    const van = diasTranscurridos(lote.fecha);

    const situacion =
        van < 0 ? t("fecha_futura") :
        van === 0 ? t("recien") :
        van > final ? t("control_termina", { n: van, f: final }) :
        t("hoy_dia", { n: van });


    let filas = "";

    for (let d = 1; d <= final; d++) {

        const c = calcularPesaje(lote, d, muestra.huevos, 0);

        filas += `
            <tr${d === van ? ' class="hoy"' : ""}>
                <td>${d}</td>
                <td>${numero(c.esperada, 1)}%</td>
                <td>${numero(c.sugerido, 1)} g</td>
            </tr>
        `;

    }


    panel.innerHTML = `
        <h2>${t("humedad_titulo")}</h2>
        <p>${situacion}</p>
        <div class="campos-pesaje">
            <div class="campo">
                <label for="diaPesaje">${t("dia_incubacion")}</label>
                <input type="number" id="diaPesaje" min="1"
                    max="${final}" step="1"
                    value="${Math.min(final, Math.max(1, van))}"
                    oninput="actualizarPesaje()">
            </div>
            <div class="campo">
                <label for="huevosPesaje">${t("vas_a_pesar")}</label>
                <input type="number" id="huevosPesaje" min="1" step="1"
                    value="${muestra.huevos}"
                    oninput="actualizarPesaje()">
            </div>
        </div>
        <div id="sugerenciaPesaje" aria-live="polite"></div>
        <div class="campo">
            <label for="pesoPesaje">${t("cuanto_pesan")}</label>
            <input type="number" id="pesoPesaje" min="0" step="0.01"
                oninput="actualizarPesaje()">
        </div>
        <div id="resultadoPesaje" aria-live="polite"></div>
        <div class="acciones">
            <button class="btn-principal" onclick="guardarPesaje()">
                ${t("guardar_pesaje")}
            </button>
        </div>
        <details class="tabla-dias">
            <summary>${t("todos_dias")}</summary>
            <table>
                <thead>
                    <tr>
                        <th>${t("col_dia")}</th>
                        <th>${t("col_perdida")}</th>
                        <th>${t("col_peso", { h: huevos(muestra.huevos) })}</th>
                    </tr>
                </thead>
                <tbody>${filas}</tbody>
            </table>
        </details>
        <p class="nota">
            ${t("criterio", {
                ave: escaparHTML(nombreAve(lote)),
                p: perdidaLote(lote),
                d: final
            })}
        </p>
    `;


    actualizarPesaje();

    panel.scrollIntoView({ behavior: "smooth" });

}


function leerPesaje() {

    const dia = Number(valor("diaPesaje"));

    const cantidad = Number(valor("huevosPesaje"));

    if (
        !Number.isInteger(dia) ||
        dia < 1 ||
        dia > planLote(loteActual).tres ||
        !Number.isInteger(cantidad) ||
        cantidad < 1
    ) {
        return null;
    }

    return calcularPesaje(
        loteActual, dia, cantidad, Number(valor("pesoPesaje"))
    );

}


function actualizarPesaje() {

    const c = leerPesaje();

    el("resultadoPesaje").innerHTML = "";


    if (!c) {
        el("sugerenciaPesaje").innerHTML =
            '<div class="peso-sugerido">' +
            t("datos_mal", { f: planLote(loteActual).tres }) +
            "</div>";
        return;
    }


    el("sugerenciaPesaje").innerHTML = `
        <div class="peso-sugerido">
            <span>
                ${t(c.huevos === 1 ? "deberian_1" : "deberian", {
                    dia: c.dia,
                    n: c.huevos
                })}
            </span>
            <strong>${numero(c.sugerido, 1)} g</strong>
            <span>
                ${t("perdida_sugerida", {
                    p: textoPorcentaje(c.esperada),
                    g: numero(c.inicial - c.sugerido, 1)
                })}
            </span>
        </div>
    `;


    if (c.estado) {
        el("resultadoPesaje").innerHTML = `
            <div class="consejo ${c.estado.clase}">
                <strong>${t(c.estado.titulo)}</strong>
                <p>
                    ${t("comparacion", {
                        a: textoPorcentaje(c.perdida),
                        b: textoPorcentaje(c.esperada)
                    })}
                </p>
                <p>${t(c.estado.consejo)}</p>
            </div>
        `;
    }

}


function guardarPesaje() {

    const c = leerPesaje();

    if (!c || !c.estado) {
        alert(t("falta_pesaje"));
        return;
    }

    if (c.estado.clase === "alerta") {
        alert(t(c.estado.consejo));
        return;
    }


    const otros = (loteActual.pesajes || []).filter(function(p) {
        return p.dia !== c.dia;
    });

    if (
        otros.length < (loteActual.pesajes || []).length &&
        !confirm(t("reemplazar", { dia: c.dia }))
    ) {
        return;
    }


    loteActual.pesajes = otros.concat({
        dia: c.dia,
        huevos: c.huevos,
        peso: c.peso
    });

    loteActual.modificado = new Date().toISOString();

    guardarDatos();

    mostrarDetalle();

    alert(t("pesaje_guardado", { dia: c.dia }));

}


/* =========================================================
   RESULTADOS
========================================================= */

function mostrarResultados() {

    const lote = loteActual;

    const registradas = [1, 2, 3, 4].filter(function(n) {
        return datosEtapa(lote, n);
    });


    if (registradas.length === 0) {
        el("resultados").innerHTML =
            "<p>" + t("resultado_vacio") + "</p>";
        return;
    }


    const filas = registradas.map(function(n) {

        const datos = datosEtapa(lote, n);

        return `
            <tr>
                <td>
                    <strong>${t("dia_n", { n: textoDia(lote, n) })}</strong>
                    <span>
                        ${textoMotivos(n, datos) || t("sin_descartes")}
                    </span>
                </td>
                <td>${n === 4 ? "—" : totalSalen(n, datos)}</td>
                <td>
                    ${
                        n === 4
                            ? (datos.nacidos || 0) + " 🐣"
                            : huevosAntes(lote, n + 1)
                    }
                </td>
            </tr>
        `;

    }).join("");


    const c = cifrasLote(lote);

    const e4 = lote.etapas.etapa4;

    const muestra = muestraInicial(lote);

    const tarjetas = [];


    if (c.fertiles !== null) {
        tarjetas.push([
            t("fertilidad"),
            textoPorcentaje(c.fertilidad) + " (" +
            t("de", { a: c.fertiles, b: c.cargados }) + ")"
        ]);
    }

    if (c.finalizada) {

        tarjetas.push(
            [t("sobre_fertiles"), textoPorcentaje(c.sobreFertiles)],
            [t("sobre_cargados"), textoPorcentaje(c.sobreCargados)]
        );

        if (e4.diaNacimiento) {
            tarjetas.push([
                t("nacio_mayoria"),
                t("dia_n", { n: e4.diaNacimiento })
            ]);
        }

    }

    if (muestra) {
        tarjetas.push([
            t("peso_inicial"),
            numero(muestra.peso, 1) + " g (" + huevos(muestra.huevos) + ")"
        ]);
    }

    listaPesajes(lote).forEach(function(p) {
        tarjetas.push([
            "💧 " + t("dia_n", { n: p.dia }) + ": " +
            numero(p.peso, 1) + " g (" + huevos(p.huevos) + ")",
            t("perdio", {
                a: textoPorcentaje(p.perdida),
                b: textoPorcentaje(p.esperada)
            }) + "<br>" + t(p.estado.titulo)
        ]);
    });


    /* Pesos anotados con la primera versión */

    [2, 3].forEach(function(n) {

        const datos = datosEtapa(lote, n);

        if (datos && datos.pesoActual) {
            tarjetas.push([
                t("peso_anterior", { dia: textoDia(lote, n) }),
                numero(datos.pesoActual, 1) + " g"
            ]);
        }

    });


    el("resultados").innerHTML = `
        <table class="tabla-cuenta">
            <thead>
                <tr>
                    <th>${t("col_etapa")}</th>
                    <th>${t("col_salen")}</th>
                    <th>${t("col_siguen")}</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td><strong>${t("ingresados")}</strong></td>
                    <td></td>
                    <td>${lote.huevosIngresados}</td>
                </tr>
                ${filas}
            </tbody>
        </table>
        <div class="resultado-grid">
            ${tarjetas.map(function(x) {
                return `
                    <div class="resultado">
                        <strong>${x[0]}</strong>
                        <span>${x[1]}</span>
                    </div>
                `;
            }).join("")}
        </div>
        ${recomendarGuia(c)}
    `;

}


function recomendarGuia(c) {

    const resultado =
        c.sobreFertiles === null ? c.sobreCargados : c.sobreFertiles;

    if (
        !c.finalizada ||
        resultado === null ||
        resultado >= RECOMENDAR_GUIA_BAJO
    ) {
        return "";
    }

    return `
        <div class="recordatorio mejorar">
            <p>${t("mejorar_texto")}</p>
            <button class="btn-principal" onclick="irAGuia()">
                ${t("mejorar_boton")}
            </button>
        </div>
    `;

}


function irAGuia() {

    mostrarPantalla("inicio");

    el("tarjetaGuia").scrollIntoView({ behavior: "smooth" });

}


/* =========================================================
   EXCEL
========================================================= */

function excelDisponible() {

    if (typeof XLSX !== "undefined") {
        return true;
    }

    alert(t("excel_error"));

    return false;

}


function agregarHoja(libro, nombre, filas) {

    const hoja = XLSX.utils.aoa_to_sheet(filas);

    hoja["!cols"] = filas[0].map(function(_, i) {

        const largo = filas.reduce(function(mayor, fila) {
            return Math.max(mayor, String(fila[i] ?? "").length);
        }, 8);

        return { wch: Math.min(largo + 2, 45) };

    });

    XLSX.utils.book_append_sheet(libro, hoja, nombre);

}


/* Una fila por incubación, siempre con las mismas columnas */

function tablaResumen(lista) {

    const columnas = [
        "x_nombre", "fecha_carga", "x_anio", "x_mes", "aves", "x_dias",
        "incubadora", "x_estado", "ingresados", "x_descartados",
        "x_motivos", "x_cargados", "x_infertiles", "x_muertos1",
        "x_otros1", "x_fertiles", "x_muertos2", "x_otros2", "nacidos",
        "muertos_nacer", "no_nacieron", "x_dia_nac"
    ].map(function(clave) {
        return t(clave);
    }).concat(columnasPorcentaje());


    const filas = lista.map(function(lote) {

        const e = lote.etapas;

        const c = cifrasLote(lote);

        /* Celda vacía si la etapa no se ha registrado */

        const dato = function(etapa, campo) {
            return etapa ? etapa[campo] || 0 : "";
        };

        return [
            lote.nombre,
            lote.fecha,
            Number(lote.fecha.slice(0, 4)),
            nombreMes(lote.fecha),
            nombreAve(lote),
            planLote(lote).cuatro,
            lote.incubadora,
            t(c.finalizada ? "x_finalizada" : "x_en_curso"),
            lote.huevosIngresados,
            e.etapa1 ? totalSalen(1, e.etapa1) : "",
            textoMotivos(1, e.etapa1),
            c.cargados,
            dato(e.etapa2, "sinDesarrollo"),
            dato(e.etapa2, "muertos"),
            dato(e.etapa2, "otros"),
            c.fertiles === null ? "" : c.fertiles,
            dato(e.etapa3, "muertos"),
            dato(e.etapa3, "otros"),
            dato(e.etapa4, "nacidos"),
            dato(e.etapa4, "muertos"),
            dato(e.etapa4, "noEclosionados"),
            (e.etapa4 && e.etapa4.diaNacimiento) || "",
            redondear(c.fertilidad),
            redondear(c.sobreFertiles),
            redondear(c.sobreCargados)
        ];

    });


    return [columnas].concat(filas);

}


function columnasPorcentaje() {
    return ["fertilidad", "sobre_fertiles", "sobre_cargados"]
        .map(function(clave) {
            return t(clave) + " (%)";
        });
}


function nombreMes(fecha) {

    const mes = fechaUTC(fecha).toLocaleDateString(idioma, {
        month: "long",
        timeZone: "UTC"
    });

    return mes.charAt(0).toUpperCase() + mes.slice(1);

}


function exportarLote(id) {

    const lote = buscarLote(id);

    if (!lote || !excelDisponible()) {
        return;
    }


    const inicio = t("x_inicio");

    const detalle = [
        [t("col_etapa"), t("x_dato"), t("x_valor")],
        [inicio, t("x_nombre"), lote.nombre],
        [inicio, t("fecha_carga"), lote.fecha],
        [inicio, t("aves"), nombreAve(lote)],
        [inicio, t("x_dias"), planLote(lote).cuatro],
        [inicio, t("incubadora"), lote.incubadora],
        [inicio, t("ingresados"), lote.huevosIngresados],
        [inicio, t("observaciones"), lote.observacionesIniciales || ""]
    ];


    [1, 2, 3, 4].forEach(function(n) {

        const datos = normalizar(n, datosEtapa(lote, n));

        if (!datos) {
            return;
        }

        const agregar = function(clave, contenido) {
            detalle.push([
                t("dia_n", { n: textoDia(lote, n) }),
                t(clave),
                contenido
            ]);
        };

        Object.keys(ETAPAS[n].salen).forEach(function(campo) {
            agregar(ETAPAS[n].salen[campo], datos[campo] || 0);
        });

        if (n < 4) {
            agregar("x_siguen", huevosAntes(lote, n + 1));
        }

        if (datos.pesoInicial) {
            agregar("x_pesados", datos.huevosPesados || "");
            agregar("x_peso_ini", datos.pesoInicial);
        }

        if (datos.pesoActual) {
            agregar("x_peso", datos.pesoActual);
        }

        if (datos.diaNacimiento) {
            agregar("x_dia_nac", datos.diaNacimiento);
        }

        agregar("observaciones", datos.observaciones || "");

    });


    const libro = XLSX.utils.book_new();

    agregarHoja(libro, t("x_resumen"), tablaResumen([lote]));

    agregarHoja(libro, t("x_detalle"), detalle);


    const pesajes = listaPesajes(lote);

    if (pesajes.length > 0) {

        const columnas = [
            "col_dia", "x_pesados", "x_peso_real", "x_peso_sug",
            "x_perd_real", "x_perd_sug", "x_estado"
        ].map(function(clave) {
            return t(clave);
        });

        agregarHoja(libro, t("x_pesajes"), [columnas].concat(
            pesajes.map(function(p) {
                return [
                    p.dia,
                    p.huevos,
                    p.peso,
                    redondear(p.sugerido),
                    redondear(p.perdida),
                    redondear(p.esperada),
                    t(p.estado.titulo)
                ];
            })
        ));

    }


    XLSX.writeFile(
        libro,
        "INCUBA_ELECTRO_TRACE_" + limpiarNombreArchivo(lote.nombre) +
        "_" + lote.fecha + ".xlsx"
    );

}


/*
   Suma las incubaciones finalizadas de cada período, separadas
   por ave. Los porcentajes salen de los totales, para que una
   incubación chica no pese igual que una grande.
*/

function tablaPeriodo(titulo, clavePeriodo, nombrePeriodo) {

    const grupos = new Map();

    lotes
        .filter(function(lote) {
            return lote.etapas.etapa4;
        })
        .sort(function(a, b) {
            return a.fecha.localeCompare(b.fecha);
        })
        .forEach(function(lote) {

            const ave = nombreAve(lote).trim().toLowerCase();

            const clave = clavePeriodo(lote.fecha) + "|" + ave;

            if (!grupos.has(clave)) {
                grupos.set(clave, {
                    periodo: nombrePeriodo(lote.fecha),
                    ave: ave,
                    lista: []
                });
            }

            grupos.get(clave).lista.push(lote);

        });


    const filas = [[
        titulo
    ].concat(
        [
            "aves", "x_finalizadas", "ingresados", "x_cargados",
            "x_fertiles", "nacidos", "muertos_nacer", "no_nacieron"
        ].map(function(clave) {
            return t(clave);
        }),
        columnasPorcentaje(),
        t("x_cambio")
    )];


    const anterior = {};


    grupos.forEach(function(g) {

        const suma = function(lista, obtener) {
            return lista.reduce(function(total, lote) {
                return total + (obtener(lote) || 0);
            }, 0);
        };

        const cifra = function(campo) {
            return function(lote) {
                return cifrasLote(lote)[campo];
            };
        };

        const final = function(campo) {
            return function(lote) {
                return lote.etapas.etapa4[campo];
            };
        };


        /* La fertilidad solo usa incubaciones con primera ovoscopia */

        const revisadas = g.lista.filter(function(lote) {
            return lote.etapas.etapa2;
        });

        const fertiles = suma(revisadas, cifra("fertiles"));

        const nacidos = suma(g.lista, final("nacidos"));

        const cargados = suma(g.lista, cifra("cargados"));

        const resultado = porcentaje(nacidos, cargados);

        const previo = anterior[g.ave];


        filas.push([
            g.periodo,
            nombreAve(g.lista[0]),
            g.lista.length,
            suma(g.lista, function(l) { return l.huevosIngresados; }),
            cargados,
            fertiles,
            nacidos,
            suma(g.lista, final("muertos")),
            suma(g.lista, final("noEclosionados")),
            redondear(porcentaje(
                fertiles, suma(revisadas, cifra("cargados"))
            )),
            redondear(porcentaje(
                suma(revisadas, final("nacidos")), fertiles
            )),
            redondear(resultado),
            previo === undefined || resultado === null
                ? ""
                : redondear(resultado - previo)
        ]);


        if (resultado !== null) {
            anterior[g.ave] = resultado;
        }

    });


    return filas;

}


function exportarTodas() {

    if (!excelDisponible()) {
        return;
    }

    const libro = XLSX.utils.book_new();

    const anio = function(fecha) {
        return Number(fecha.slice(0, 4));
    };

    agregarHoja(libro, t("x_incubaciones"), tablaResumen(
        lotes.slice().sort(function(a, b) {
            return a.fecha.localeCompare(b.fecha);
        })
    ));

    agregarHoja(libro, t("x_mes_hoja"), tablaPeriodo(
        t("x_mes"),
        function(fecha) { return fecha.slice(0, 7); },
        function(fecha) { return nombreMes(fecha) + " " + anio(fecha); }
    ));

    agregarHoja(
        libro, t("x_anio_hoja"), tablaPeriodo(t("x_anio"), anio, anio)
    );

    XLSX.writeFile(
        libro, "INCUBA_ELECTRO_TRACE_" + t("x_archivo") + ".xlsx"
    );

}


/* =========================================================
   RESPALDO
========================================================= */

function mostrarEstadoRespaldo() {

    const hay = lotes.length > 0;

    mostrarSi("tarjetaRespaldo", hay);

    mostrarSi("enlaceRecuperar", !hay);


    const ultimo = localStorage.getItem("incubaElectroUltimoRespaldo");

    const pendiente =
        hay && (
            !ultimo ||
            localStorage.getItem("incubaElectroSinRespaldo") === "1"
        );

    const texto = ultimo
        ? t("respaldo_ultimo", {
            fecha: new Date(ultimo).toLocaleString(idioma, {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23"
            })
        })
        : t("respaldo_nunca");

    el("estadoRespaldo").textContent =
        (pendiente ? t("respaldo_pendiente") + " " : "") + texto;

    el("estadoRespaldo").classList.toggle("pendiente", pendiente);

}


function descargarRespaldo() {

    const ahora = new Date();

    const dos = function(n) {
        return String(n).padStart(2, "0");
    };

    descargar(
        JSON.stringify({
            aplicacion: "INCUBA ELECTRO TRACE",
            version: 2,
            fechaRespaldo: ahora.toISOString(),
            lotes: lotes
        }, null, 2),
        "application/json",
        t("x_respaldo") + "_INCUBA_ELECTRO_TRACE_" +
        ahora.getFullYear() + "-" + dos(ahora.getMonth() + 1) + "-" +
        dos(ahora.getDate()) + "_" + dos(ahora.getHours()) + "-" +
        dos(ahora.getMinutes()) + ".json"
    );

    localStorage.setItem(
        "incubaElectroUltimoRespaldo", ahora.toISOString()
    );

    localStorage.removeItem("incubaElectroSinRespaldo");

    mostrarEstadoRespaldo();

}


/* Revisa cada incubación del archivo; null si no es válida */

function revisarLote(lote) {

    if (
        !lote ||
        !Number.isSafeInteger(lote.id) ||
        !lote.nombre ||
        !/^\d{4}-\d{2}-\d{2}$/.test(lote.fecha) ||
        !(Number(lote.huevosIngresados) > 0)
    ) {
        return null;
    }


    const textos = ["motivo", "observaciones", "fechaRegistro"];

    const etapas = {};


    [1, 2, 3, 4].forEach(function(n) {

        const origen = lote.etapas && lote.etapas["etapa" + n];

        etapas["etapa" + n] = null;

        if (!origen || typeof origen !== "object") {
            return;
        }

        const copia = {};

        Object.keys(origen).forEach(function(campo) {

            const v = origen[campo];

            if (textos.includes(campo)) {
                copia[campo] = String(v || "");
            } else if (typeof v === "number" || v === null) {
                copia[campo] = v;
            }

        });

        etapas["etapa" + n] = copia;

    });


    const limpio = {
        id: lote.id,
        nombre: String(lote.nombre),
        fecha: lote.fecha,
        especie: String(lote.especie || ""),
        incubadora: String(lote.incubadora || ""),
        huevosIngresados: Number(lote.huevosIngresados),
        observacionesIniciales:
            String(lote.observacionesIniciales || ""),
        etapas: etapas,
        pesajes: (Array.isArray(lote.pesajes) ? lote.pesajes : [])
            .map(function(p) {
                return {
                    dia: Number(p && p.dia),
                    huevos: Number(p && p.huevos),
                    peso: Number(p && p.peso)
                };
            })
            .filter(function(p) {
                return p.dia >= 1 && p.huevos > 0 && p.peso > 0;
            })
    };


    if (lote.modificado) {
        limpio.modificado = String(lote.modificado);
    }

    if (lote.tipo === "gallina" || lote.tipo === "otra") {
        limpio.tipo = lote.tipo;
    }

    if (diasValidos(lote.dias)) {
        limpio.dias = lote.dias;
    }

    if (lote.perdidaFinal >= 5 && lote.perdidaFinal <= 25) {
        limpio.perdidaFinal = Number(lote.perdidaFinal);
    }


    return limpio;

}


function ultimaModificacion(lote) {

    return Object.values(lote.etapas).reduce(function(mayor, etapa) {
        return Math.max(
            mayor, etapa ? Date.parse(etapa.fechaRegistro) || 0 : 0
        );
    }, Date.parse(lote.modificado) || 0);

}


/* Agrega lo que falta y conserva lo más nuevo. No borra nada. */

async function recuperarRespaldo(input) {

    const archivo = input.files[0];

    if (!archivo) {
        return;
    }

    let delArchivo;

    try {

        delArchivo =
            JSON.parse(await archivo.text()).lotes.map(revisarLote);

        if (delArchivo.includes(null)) {
            throw new Error("Incubación no válida");
        }

    } catch (error) {

        alert(t("respaldo_invalido"));

        return;

    } finally {

        input.value = "";

    }


    let nuevas = 0;

    let cambiadas = 0;


    delArchivo.forEach(function(lote) {

        const i = lotes.findIndex(function(l) {
            return l.id === lote.id;
        });

        if (i === -1) {

            lotes.push(lote);
            nuevas++;

        } else if (
            ultimaModificacion(lote) > ultimaModificacion(lotes[i])
        ) {

            lotes[i] = lote;
            cambiadas++;

        }

    });


    if (nuevas + cambiadas > 0) {
        guardarDatos();
    }

    alert(t("respaldo_listo", { nuevas: nuevas, cambiadas: cambiadas }));

}


/* =========================================================
   INICIAR
========================================================= */

document.addEventListener("DOMContentLoaded", function() {

    traducirPagina();

    actualizarPlan();

    mostrarInicio();


    /* Pide al navegador no borrar los datos por falta de espacio */

    if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().catch(function() {});
    }

});


/* Actualiza los avisos al volver a la aplicación otro día */

document.addEventListener("visibilitychange", function() {

    if (!document.hidden) {
        mostrarInicio();
    }

});
