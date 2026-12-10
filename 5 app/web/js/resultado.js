// Pantalla de resultado de una evaluación.
import { el, porcentaje, NOMBRE_NIVEL } from "./ui.js";
import { icono } from "./iconos.js";

const TITULOS = {
  alto: "Este niño debería ser atendido pronto",
  medio: "Conviene hacerle seguimiento",
  bajo: "Por ahora, el riesgo es bajo",
};
const ICONO_NIVEL = { alto: "alerta", medio: "info", bajo: "check" };
const ICONO_VARIABLE = {
  edad_meses: "edad", nino_mujer: "nino", peso_nacer_g: "peso", tamano_percibido_nacer: "tamano", meses_lactancia: "lactancia",
  intervalo_nac_previo_meses: "hermano", nivel_educativo_madre: "educacion", visitas_prenatales: "controles", talla_madre_x10: "talla",
  departamento: "pin", altitud_msnm: "montana", area_rural: "ciudad", material_piso: "piso", tipo_servicio_higienico: "agua",
  combustible_cocinar: "fuego", hacinamiento: "cama",
};

function svg(contenido, atributos) {
  const molde = document.createElement("template");
  molde.innerHTML = `<svg ${atributos}>${contenido}</svg>`;
  return molde.content.firstElementChild;
}

/** Posición (0 a 1) en una escala de tres tramos iguales: bajo, medio y alto. */
function posicion(p, cortes) {
  if (p < cortes.medio) return (p / cortes.medio) / 3;
  if (p < cortes.alto) return 1 / 3 + ((p - cortes.medio) / (cortes.alto - cortes.medio)) / 3;
  return 2 / 3 + ((p - cortes.alto) / (1 - cortes.alto)) / 3;
}

function velocimetro(r) {
  const punto = (grados, radio = 120) => {
    const a = (grados * Math.PI) / 180;
    return `${(150 - radio * Math.cos(a)).toFixed(1)} ${(150 - radio * Math.sin(a)).toFixed(1)}`;
  };
  const arco = (desde, hasta, nivel) =>
    `<path class="zona z-${nivel}${r.nivel === nivel ? " actual" : ""}" d="M ${punto(desde)} A 120 120 0 0 1 ${punto(hasta)}"/>`;
  const nombres = [["BAJO", 30], ["MEDIO", 90], ["ALTO", 150]]
    .map(([t, g]) => { const [x, y] = punto(g, 147).split(" "); return `<text x="${x}" y="${y}">${t}</text>`; }).join("");
  const dibujo = svg(`${arco(0, 59, "bajo")}${arco(61, 119, "medio")}${arco(121, 180, "alto")}${nombres}
    <g class="aguja"><path d="M144 150 150 48 156 150 Z"/></g><circle cx="150" cy="150" r="12" fill="#0d1f1c"/><circle cx="150" cy="150" r="4.500" fill="#fff"/>`,
  'viewBox="0 -6 300 170" aria-hidden="true"');
  const grados = Math.min(Math.max(posicion(r.probabilidad, r.cortes), 0.02), 0.98) * 180 - 90;
  setTimeout(() => { dibujo.querySelector(".aguja").style.transform = `rotate(${grados}deg)`; }, 80);
  return el("div", { class: "velocimetro", role: "img", "aria-label": `Riesgo estimado ${porcentaje(r.probabilidad)}, ${NOMBRE_NIVEL[r.nivel]}` },
    dibujo, el("div", { class: "cifra" }, porcentaje(r.probabilidad)), el("div", { class: "cifra-texto" }, "de riesgo estimado"));
}

function cienNinos(marcados) {
  return el("div", { class: "cien", "aria-hidden": "true" }, Array.from({ length: 100 }, (_, i) =>
    svg('<circle cx="8" cy="5" r="4.500"/><path d="M1 22v-4a7 7 0 0 1 14 0v4z"/>', `viewBox="0 0 16 22" class="${i < marcados ? "si" : ""}"`)));
}

function listaFactores(clase, titulo, texto, factores) {
  return el("div", { class: `tarjeta bloque ${clase}` }, el("h3", {}, icono(clase), titulo), el("p", {}, texto),
    factores.length
      ? el("ul", { class: "factores" }, factores.map((f) => {
        const barra = el("i");
        barra.style.width = `${f.fuerza * 100}%`;
        return el("li", {}, el("span", { class: "factor-icono" }, icono(ICONO_VARIABLE[f.variable])),
          el("div", {}, el("div", { class: "factor-texto" }, el("strong", {}, f.nombre), el("span", {}, f.valor)), el("div", { class: "factor-barra" }, barra)));
      }))
      : el("p", { class: "vacio" }, "Ninguna respuesta destaca."));
}

export function dibujarResultado(r, respuestas, { alCorregir, alReiniciar }) {
  const menosDeUno = r.probabilidad < 0.01;
  const marcados = menosDeUno ? 0 : Math.round(r.probabilidad * 100);
  const veces = (r.probabilidad * 100) / r.prevalencia;
  const comparacion = veces >= 1.3 ? `es ${veces.toFixed(1)} veces el promedio` : veces <= 0.75 ? "está por debajo del promedio" : "está cerca del promedio";
  const detalle = el("details", { class: "tarjeta respuestas" },
    el("summary", {}, `Ver las respuestas ingresadas (${respuestas.length})`),
    el("dl", {}, respuestas.map(([rotulo, valor]) => el("div", {}, el("dt", {}, rotulo), el("dd", {}, valor)))));

  // Al imprimir, la ficha incluye las respuestas.
  window.onbeforeprint = () => { detalle.open = true; };

  return el("div", { class: `resultado nivel-${r.nivel}` },
    el("p", { class: "fecha-impresion" }, `CreceSano · Evaluación del ${new Date().toLocaleDateString("es-PE")}`),
    el("div", { class: "tarjeta veredicto" }, velocimetro(r),
      el("div", {},
        el("span", { class: "insignia" }, icono(ICONO_NIVEL[r.nivel]), NOMBRE_NIVEL[r.nivel]),
        el("h2", {}, TITULOS[r.nivel]),
        el("p", {}, `Su riesgo ${comparacion}: en general, ${Math.round(r.prevalencia)} de cada 100 niños tienen desnutrición crónica.`),
        r.datos_usados < r.datos_totales * 0.6
          ? el("p", { class: "pocos-datos" }, icono("alerta"), `Estimación poco precisa: solo hay ${r.datos_usados} de ${r.datos_totales} datos. Completa más respuestas antes de decidir.`)
          : null)),
    el("div", { class: "dos-columnas" },
      el("div", { class: "tarjeta bloque" },
        el("h3", {}, el("span", { class: "gigante" }, menosDeUno ? "Menos de 1 de cada 100" : `${marcados} de cada 100`)),
        el("p", {}, "niños con características como estas tienen desnutrición crónica."),
        cienNinos(marcados),
        el("div", { class: "leyenda" }, el("span", { class: "si" }, "Con desnutrición crónica"), el("span", {}, "Sin ella"))),
      el("div", { class: "tarjeta bloque" },
        el("h3", {}, "¿Qué hacer ahora?"),
        el("p", {}, `${r.recomendacion.titulo}. Marca cada paso al cumplirlo.`),
        el("ul", { class: "plan" }, r.recomendacion.pasos.map((p) => el("li", {}, el("label", {}, el("input", { type: "checkbox" }), el("span", {}, p))))))),
    el("div", { class: "dos-columnas" },
      listaFactores("sube", "Lo que sube su riesgo", "Mientras más larga la barra, más influye.", r.factores_suben),
      listaFactores("baja", "Lo que juega a su favor", "Respuestas que bajan la estimación.", r.factores_bajan)),
    detalle,
    el("p", { class: "nota" }, icono("info"), el("span", {},
      `Se usaron ${r.datos_usados} de ${r.datos_totales} datos${r.usa_talla_madre ? ", incluida la talla de la madre" : " (sin la talla de la madre)"}. `,
      r.faltantes.length ? `Sin respuesta: ${r.faltantes.join(", ")}. ` : "",
      "Los factores muestran lo que el modelo asocia con el riesgo, no causas comprobadas. Esto no es un diagnóstico.")),
    el("div", { class: "botonera" },
      el("button", { type: "button", class: "boton principal grande", onclick: alReiniciar }, icono("nuevo"), "Evaluar a otro niño"),
      el("button", { type: "button", class: "boton suave grande", onclick: alCorregir }, icono("editar"), "Corregir respuestas"),
      el("button", { type: "button", class: "boton fantasma grande", onclick: () => window.print() }, icono("imprimir"), "Imprimir o guardar PDF")));
}
