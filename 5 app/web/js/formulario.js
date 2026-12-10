// Asistente de 3 pasos: define las preguntas, las dibuja, valida y arma los datos para el servidor.
import { el } from "./ui.js";
import { icono } from "./iconos.js";

export const PASOS = [
  {
    titulo: "El niño", resumen: "Edad y nacimiento", icono: "nino",
    ayuda: "Si tienes el carné de crecimiento a la mano, ahí está el peso al nacer.",
    campos: [
      { id: "edad_meses", icono: "edad", tipo: "edad", rotulo: "¿Qué edad tiene?", obligatorio: true },
      { id: "sexo", icono: "nino", tipo: "opciones", grandes: true, rotulo: "Sexo", obligatorio: true,
        opciones: [{ valor: "nino", texto: "Niño", icono: "nino" }, { valor: "nina", texto: "Niña", icono: "nina" }] },
      { id: "peso_nacer_g", icono: "peso", tipo: "numero", rotulo: "Peso al nacer", unidad: "gramos", min: 500, max: 6000, ejemplo: "Ej. 3200" },
      { id: "tamano_nacer", icono: "tamano", tipo: "opciones", ancho: true, rotulo: "Según la madre, ¿de qué tamaño nació?", catalogo: "tamano_nacer" },
      { id: "lactancia", icono: "lactancia", tipo: "lactancia", ancho: true, rotulo: "Lactancia materna" },
      { id: "hermano", icono: "hermano", tipo: "hermano", ancho: true, rotulo: "¿Tiene un hermano o hermana mayor?" },
    ],
  },
  {
    titulo: "La madre", resumen: "Estudios y embarazo", icono: "madre",
    ayuda: "Preguntas sobre la madre y su embarazo de este niño.",
    campos: [
      { id: "nivel_educativo", icono: "educacion", tipo: "opciones", ancho: true, rotulo: "¿Hasta qué nivel estudió?", catalogo: "educacion" },
      { id: "controles_prenatales", contador: true, icono: "controles", tipo: "numero", rotulo: "Controles durante el embarazo", unidad: "controles", min: 0, max: 20, inicio: 6, ejemplo: "¿Cuántos?" },
      { id: "talla_madre_cm", icono: "talla", tipo: "numero", rotulo: "Talla de la madre", unidad: "cm", min: 125, max: 195, paso: "0.1", ejemplo: "Ej. 152",
        nota: "Basta una cinta métrica. Es el dato que más mejora la estimación." },
    ],
  },
  {
    titulo: "La vivienda", resumen: "Lugar y condiciones", icono: "casa",
    ayuda: "Dónde y cómo vive la familia.",
    campos: [
      { id: "departamento", icono: "pin", tipo: "lista", rotulo: "Departamento", obligatorio: true, catalogo: "departamentos" },
      { id: "area", icono: "ciudad", tipo: "opciones", grandes: true, rotulo: "Zona", obligatorio: true,
        opciones: [{ valor: "urbano", texto: "Urbana", icono: "ciudad" }, { valor: "rural", texto: "Rural", icono: "campo" }] },
      { id: "altitud_msnm", icono: "montana", tipo: "numero", rotulo: "Altitud del lugar", unidad: "msnm", min: 0, max: 5000,
        nota: "Si lo dejas vacío se usa la altitud típica del departamento." },
      { id: "material_piso", icono: "piso", tipo: "lista", rotulo: "Material del piso", catalogo: "piso" },
      { id: "servicio_higienico", icono: "agua", tipo: "lista", rotulo: "Servicio higiénico", catalogo: "servicio_higienico" },
      { id: "combustible", icono: "fuego", tipo: "lista", rotulo: "¿Con qué cocinan?", catalogo: "combustible" },
      { id: "personas_hogar", contador: true, icono: "personas", tipo: "numero", rotulo: "Personas que viven en la casa", unidad: "personas", min: 1, max: 30, inicio: 4, ejemplo: "¿Cuántas?" },
      { id: "dormitorios", contador: true, icono: "cama", tipo: "numero", rotulo: "Cuartos que usan para dormir", unidad: "cuartos", min: 1, max: 15, inicio: 2, ejemplo: "¿Cuántos?" },
    ],
  },
];

const NUMERICOS = new Set(["tamano_nacer", "nivel_educativo", "departamento", "material_piso", "servicio_higienico", "combustible"]);

function textoEdad(m) {
  const anios = Math.floor(m / 12), meses = m % 12;
  if (!anios) return `${meses} ${meses === 1 ? "mes" : "meses"}`;
  const a = `${anios} ${anios === 1 ? "año" : "años"}`;
  return meses ? `${a} y ${meses} ${meses === 1 ? "mes" : "meses"}` : a;
}

function campoNumero(campo, estado, clave = campo.id) {
  const entrada = el("input", {
    type: "number", id: `c-${clave}`, min: campo.min, max: campo.max, step: campo.paso || "1", inputmode: "decimal",
    placeholder: campo.ejemplo || "", "aria-label": campo.rotulo,
    oninput: (e) => { estado[clave] = e.target.value; },
  });
  entrada.value = estado[clave] ?? "";
  if (!campo.contador) return el("div", { class: "con-unidad" }, entrada, el("span", {}, campo.unidad));
  const mover = (delta) => {
    const actual = entrada.value === "" ? campo.inicio : Number(entrada.value) + delta;
    entrada.value = Math.min(campo.max, Math.max(campo.min, actual));
    entrada.dispatchEvent(new Event("input", { bubbles: true }));
  };
  return el("div", { class: "contador" },
    el("button", { type: "button", "aria-label": `Restar: ${campo.rotulo}`, onclick: () => mover(-1) }, "−"),
    entrada,
    el("button", { type: "button", "aria-label": `Sumar: ${campo.rotulo}`, onclick: () => mover(1) }, "+"));
}

function grupoOpciones(nombre, opciones, actual, alElegir, grandes = false) {
  return el("div", { class: `opciones${grandes ? " grandes" : ""}`, role: "radiogroup" }, opciones.map((o) => {
    const radio = el("input", { type: "radio", name: nombre, value: o.valor, onchange: () => alElegir(String(o.valor)) });
    radio.checked = String(actual ?? "") === String(o.valor);
    return el("label", { class: `opcion${o.valor === "" ? " nose" : ""}` }, radio, el("span", {}, o.icono ? icono(o.icono) : null, o.texto));
  }));
}

const DIBUJAR = {
  edad(campo, estado) {
    const sinValor = estado.edad_meses === undefined;
    const salida = el("output", { class: sinValor ? "sin-valor" : "" }, sinValor ? "Desliza para elegir la edad" : textoEdad(Number(estado.edad_meses)));
    const elegir = (valor) => {
      estado.edad_meses = String(valor);
      salida.className = "";
      salida.textContent = textoEdad(Number(valor));
    };
    const deslizador = el("input", {
      type: "range", min: 0, max: 59, step: 1, id: "c-edad_meses", "aria-label": "Edad en meses",
      oninput: (e) => elegir(e.target.value),
      onclick: (e) => { elegir(e.target.value); e.target.dispatchEvent(new Event("input", { bubbles: true })); },
    });
    deslizador.value = estado.edad_meses ?? 24;
    const atajos = [[6, "6 meses"], [12, "1 año"], [24, "2 años"], [36, "3 años"], [48, "4 años"]].map(([meses, texto]) =>
      el("button", { type: "button", onclick: () => { deslizador.value = meses; deslizador.dispatchEvent(new Event("input", { bubbles: true })); } }, texto));
    return el("div", { class: "edad" }, salida, deslizador,
      el("div", { class: "extremos" }, el("span", {}, "Recién nacido"), el("span", {}, "4 años y 11 meses")),
      el("div", { class: "atajos" }, atajos));
  },
  numero: (campo, estado) => campoNumero(campo, estado),
  opciones(campo, estado, catalogo) {
    const opciones = campo.opciones || catalogo[campo.catalogo];
    const todas = campo.obligatorio ? opciones : [...opciones, { valor: "", texto: "No lo sé" }];
    return grupoOpciones(campo.id, todas, estado[campo.id], (v) => { estado[campo.id] = v; }, campo.grandes);
  },
  lista(campo, estado, catalogo) {
    const lista = el("select", {
      id: `c-${campo.id}`, "aria-label": campo.rotulo,
      onchange: (e) => {
        estado[campo.id] = e.target.value;
        if (campo.id === "departamento") {
          const d = catalogo.departamentos.find((x) => String(x.valor) === e.target.value);
          const altitud = document.getElementById("c-altitud_msnm");
          if (altitud && d) altitud.placeholder = `Típica: ${d.altitud}`;
        }
      },
    },
    el("option", { value: "" }, campo.obligatorio ? "Elige una opción" : "No lo sé"),
    catalogo[campo.catalogo].map((o) => el("option", { value: o.valor }, o.texto)));
    lista.value = estado[campo.id] ?? "";
    return lista;
  },
  lactancia(campo, estado) {
    const extra = el("div", { class: "sub-campo" },
      campoNumero({ rotulo: "Meses que tomó pecho", unidad: "meses", min: 1, max: 59, ejemplo: "¿Cuántos meses?" }, estado, "lactancia_meses"));
    extra.hidden = estado.lactancia !== "dejo";
    const opciones = [{ valor: "sigue", texto: "Sigue tomando pecho" }, { valor: "dejo", texto: "Ya lo dejó" },
      { valor: "nunca", texto: "Nunca tomó" }, { valor: "", texto: "No lo sé" }];
    return el("div", {}, grupoOpciones("lactancia", opciones, estado.lactancia, (v) => { estado.lactancia = v; extra.hidden = v !== "dejo"; }), extra);
  },
  hermano(campo, estado) {
    const extra = el("div", { class: "sub-campo" },
      campoNumero({ rotulo: "Meses entre ambos nacimientos", unidad: "meses", min: 9, max: 320, ejemplo: "¿Cuántos meses antes?" }, estado, "intervalo_meses"));
    extra.hidden = estado.hermano !== "si";
    const opciones = [{ valor: "no", texto: "No, es el primer hijo" }, { valor: "si", texto: "Sí" }, { valor: "", texto: "No lo sé" }];
    return el("div", {}, grupoOpciones("hermano", opciones, estado.hermano, (v) => { estado.hermano = v; extra.hidden = v !== "si"; }), extra);
  },
};

export function dibujarPaso(indice, estado, catalogo) {
  const paso = PASOS[indice];
  const campos = paso.campos.map((campo) => {
    const ancho = campo.ancho || campo.tipo === "edad" ? " ancho" : "";
    const nodo = el("div", { class: `campo${ancho}`, "data-campo": campo.id },
      el("div", { class: "rotulo" }, el("span", { class: "rotulo-icono" }, icono(campo.icono)),
        el("span", { class: "rotulo-texto" }, campo.rotulo),
        campo.obligatorio ? el("span", { class: "obligatorio" }, "Obligatorio") : null),
      DIBUJAR[campo.tipo](campo, estado, catalogo),
      campo.nota ? el("p", { class: "ayuda" }, campo.nota) : null);
    if (campo.id === "altitud_msnm") {
      const d = catalogo.departamentos.find((x) => String(x.valor) === estado.departamento);
      if (d) nodo.querySelector("input").placeholder = `Típica: ${d.altitud}`;
    }
    return nodo;
  });
  return el("div", {}, el("h2", { class: "titulo-paso" }, paso.titulo), el("p", { class: "sub-paso" }, paso.ayuda),
    el("div", { class: "campos" }, campos));
}

const vacio = (v) => v === undefined || v === null || v === "";

const PREGUNTAS = [
  ["Edad", (e) => !vacio(e.edad_meses)], ["Sexo", (e) => !vacio(e.sexo)], ["Peso al nacer", (e) => !vacio(e.peso_nacer_g)],
  ["Tamaño al nacer", (e) => !vacio(e.tamano_nacer)],
  ["Lactancia", (e) => e.lactancia === "sigue" || e.lactancia === "nunca" || (e.lactancia === "dejo" && !vacio(e.lactancia_meses))],
  ["Hermano mayor", (e) => e.hermano === "no" || (e.hermano === "si" && !vacio(e.intervalo_meses))],
  ["Estudios de la madre", (e) => !vacio(e.nivel_educativo)], ["Controles del embarazo", (e) => !vacio(e.controles_prenatales)],
  ["Talla de la madre", (e) => !vacio(e.talla_madre_cm)], ["Departamento", (e) => !vacio(e.departamento)], ["Zona", (e) => !vacio(e.area)],
  ["Piso", (e) => !vacio(e.material_piso)], ["Servicio higiénico", (e) => !vacio(e.servicio_higienico)], ["Combustible", (e) => !vacio(e.combustible)],
  ["Personas y cuartos", (e) => !vacio(e.personas_hogar) && !vacio(e.dormitorios)],
];

/** Qué preguntas ya tienen respuesta (para el panel de avance). */
export function avance(estado) {
  return PREGUNTAS.map(([nombre, lista]) => ({ nombre, lista: lista(estado) }));
}

/** Respuestas en palabras, para mostrarlas e imprimirlas junto al resultado. */
export function respuestasEnTexto(estado, catalogo) {
  const filas = [];
  const agregar = (rotulo, texto) => filas.push([rotulo.replace(/[¿?]/g, ""), texto]);
  for (const campo of PASOS.flatMap((p) => p.campos)) {
    const v = estado[campo.id];
    if (vacio(v)) continue;
    if (campo.tipo === "edad") agregar("Edad", textoEdad(Number(v)));
    else if (campo.tipo === "numero") agregar(campo.rotulo, `${v} ${campo.unidad}`);
    else if (campo.tipo === "lactancia") agregar(campo.rotulo, v === "sigue" ? "Sigue tomando pecho" : v === "nunca" ? "Nunca tomó" : `La dejó (${estado.lactancia_meses || "?"} meses)`);
    else if (campo.tipo === "hermano") agregar("Hermano mayor", v === "no" ? "No, es el primer hijo" : `Sí (${estado.intervalo_meses || "?"} meses antes)`);
    else {
      const opcion = (campo.opciones || catalogo[campo.catalogo]).find((o) => String(o.valor) === String(v));
      agregar(campo.rotulo, opcion?.texto ?? v);
    }
  }
  return filas;
}

/** Devuelve null si el paso está bien, o { campo, mensaje } con el primer problema. */
export function validarPaso(indice, estado) {
  for (const campo of PASOS[indice].campos) {
    const v = estado[campo.id];
    if (campo.obligatorio && vacio(v)) return { campo: campo.id, mensaje: `Falta responder: ${campo.rotulo.replace(/[¿?]/g, "")}.` };
    if (campo.tipo === "numero" && !vacio(v)) {
      const n = Number(v);
      if (!Number.isFinite(n) || n < campo.min || n > campo.max || (!campo.paso && !Number.isInteger(n))) {
        return { campo: campo.id, mensaje: `${campo.rotulo}: escribe un valor entre ${campo.min} y ${campo.max} ${campo.unidad}.` };
      }
    }
    if (campo.tipo === "lactancia" && v === "dejo" && !vacio(estado.lactancia_meses)) {
      const n = Number(estado.lactancia_meses);
      if (!Number.isInteger(n) || n < 1 || n > Number(estado.edad_meses)) {
        return { campo: campo.id, mensaje: "Los meses de lactancia deben estar entre 1 y la edad del niño." };
      }
    }
    if (campo.tipo === "hermano" && v === "si" && !vacio(estado.intervalo_meses)) {
      const n = Number(estado.intervalo_meses);
      if (!Number.isInteger(n) || n < 9 || n > 320) return { campo: campo.id, mensaje: "Entre un hermano y otro deben pasar al menos 9 meses (máximo 320)." };
    }
  }
  return null;
}

/** Convierte las respuestas del formulario en lo que espera el servidor. Lo desconocido no se envía. */
export function aEntrada(estado) {
  const entrada = {};
  for (const campo of PASOS.flatMap((p) => p.campos)) {
    if (campo.tipo === "lactancia" || campo.tipo === "hermano") continue;
    const v = estado[campo.id];
    if (vacio(v)) continue;
    entrada[campo.id] = campo.tipo === "numero" || campo.tipo === "edad" || NUMERICOS.has(campo.id) ? Number(v) : v;
  }
  if (estado.lactancia === "sigue") entrada.meses_lactancia = entrada.edad_meses;
  if (estado.lactancia === "nunca") entrada.meses_lactancia = 0;
  if (estado.lactancia === "dejo" && !vacio(estado.lactancia_meses)) entrada.meses_lactancia = Number(estado.lactancia_meses);
  if (estado.hermano === "no") entrada.primer_hijo = true;
  if (estado.hermano === "si" && !vacio(estado.intervalo_meses)) entrada.intervalo_meses = Number(estado.intervalo_meses);
  return entrada;
}

export const EJEMPLOS = {
  alto: {
    edad_meses: "14", sexo: "nino", peso_nacer_g: "2400", tamano_nacer: "4", lactancia: "sigue", hermano: "si", intervalo_meses: "24",
    nivel_educativo: "1", controles_prenatales: "5", talla_madre_cm: "145",
    departamento: "9", area: "rural", altitud_msnm: "3600", material_piso: "11", servicio_higienico: "23", combustible: "8",
    personas_hogar: "7", dormitorios: "2",
  },
  bajo: {
    edad_meses: "30", sexo: "nina", peso_nacer_g: "3450", tamano_nacer: "3", lactancia: "dejo", lactancia_meses: "18", hermano: "no",
    nivel_educativo: "3", controles_prenatales: "11", talla_madre_cm: "158",
    departamento: "15", area: "urbano", material_piso: "33", servicio_higienico: "11", combustible: "2",
    personas_hogar: "4", dormitorios: "2",
  },
};
