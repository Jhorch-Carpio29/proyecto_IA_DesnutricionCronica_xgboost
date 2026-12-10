// Punto de entrada: navegación entre pantallas y flujo del asistente.
import { api } from "./api.js";
import { PASOS, EJEMPLOS, dibujarPaso, validarPaso, aEntrada, avance, respuestasEnTexto } from "./formulario.js";
import { dibujarResultado } from "./resultado.js";
import { iniciarLote } from "./lote.js";
import { dibujarModelo, dibujarCifrasInicio } from "./modelo.js";
import { icono, ponerIconos } from "./iconos.js";
import { el } from "./ui.js";

const $ = (id) => document.getElementById(id);
const VISTAS = ["inicio", "evaluar", "varios", "modelo"];

let catalogo;
let estado = {};
let paso = 0;

function mostrarVista() {
  const pedida = location.hash.slice(1);
  const vista = VISTAS.includes(pedida) ? pedida : "inicio";
  for (const v of VISTAS) $(`vista-${v}`).hidden = v !== vista;
  document.querySelectorAll(".pestanas a").forEach((a) => a.classList.toggle("activa", a.dataset.vista === vista));
  window.scrollTo(0, 0);
}

function mostrarAviso(mensaje, campo) {
  $("aviso").textContent = mensaje;
  $("aviso").hidden = false;
  if (campo) {
    const nodo = document.querySelector(`[data-campo="${campo}"]`);
    nodo?.classList.add("error");
    nodo?.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

function dibujarPanel() {
  const preguntas = avance(estado);
  const listas = preguntas.filter((p) => p.lista).length;
  const parte = listas / preguntas.length;
  const calidad = parte < 0.6 ? "Responde más para una mejor estimación" : parte < 1 ? "Buena cantidad de información" : "¡Información completa!";
  const barra = el("i");
  barra.style.width = `${parte * 100}%`;
  $("panel").replaceChildren(
    el("h3", {}, "Tu avance"),
    el("div", { class: "avance" }, el("strong", {}, String(listas)), el("span", {}, `de ${preguntas.length} respuestas`)),
    el("div", { class: "barra-avance" }, barra),
    el("p", { class: "calidad" }, calidad),
    el("ul", { class: "lista-datos" }, preguntas.map((p) => el("li", { class: p.lista ? "listo" : "" }, el("i", {}, p.lista ? "✓" : ""), p.nombre))));
}

function dibujarAsistente() {
  $("aviso").hidden = true;
  $("pasos").replaceChildren(...PASOS.map((p, i) =>
    el("li", { class: i === paso ? "activo" : i < paso ? "hecho" : "" },
      el("button", { type: "button", onclick: () => irAPaso(i), "aria-current": i === paso ? "step" : null },
        el("span", { class: "bola" }, icono(i < paso ? "check" : p.icono)),
        el("span", {}, el("strong", {}, `${i + 1}. ${p.titulo}`), el("small", {}, p.resumen))))));
  $("contenido-paso").replaceChildren(dibujarPaso(paso, estado, catalogo));
  $("atras").style.visibility = paso === 0 ? "hidden" : "visible";
  rotularBoton();
  dibujarPanel();
}

function rotularBoton() {
  const ultimo = paso === PASOS.length - 1;
  $("siguiente").replaceChildren(ultimo ? "Ver resultado" : "Siguiente", icono(ultimo ? "chispa" : "derecha"));
}

/** Permite retroceder libremente; para avanzar, los pasos anteriores deben estar completos. */
function irAPaso(destino) {
  for (let i = paso; i < destino; i++) {
    const problema = validarPaso(i, estado);
    if (problema) {
      if (i !== paso) { paso = i; dibujarAsistente(); }
      mostrarAviso(problema.mensaje, problema.campo);
      return;
    }
  }
  paso = destino;
  dibujarAsistente();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function evaluar() {
  for (let i = 0; i < PASOS.length; i++) {
    const problema = validarPaso(i, estado);
    if (problema) {
      paso = i;
      dibujarAsistente();
      mostrarAviso(problema.mensaje, problema.campo);
      return;
    }
  }
  const boton = $("siguiente");
  boton.disabled = true;
  boton.textContent = "Analizando…";
  try {
    const resultado = await api.evaluar(aEntrada(estado));
    $("zona-resultado").replaceChildren(dibujarResultado(resultado, respuestasEnTexto(estado, catalogo), {
      alCorregir: () => { volverAlFormulario(); },
      alReiniciar: () => { estado = {}; paso = 0; volverAlFormulario(); },
    }));
    $("zona-formulario").hidden = true;
    $("zona-resultado").hidden = false;
    window.scrollTo(0, 0);
  } catch (error) {
    mostrarAviso(error.message);
  } finally {
    boton.disabled = false;
    rotularBoton();
  }
}

function volverAlFormulario() {
  $("zona-resultado").hidden = true;
  $("zona-formulario").hidden = false;
  dibujarAsistente();
  window.scrollTo(0, 0);
}

async function iniciar() {
  ponerIconos();
  window.addEventListener("hashchange", mostrarVista);
  mostrarVista();
  try {
    catalogo = await api.catalogo();
  } catch (error) {
    $("contenido-paso").replaceChildren(el("p", { class: "aviso" }, error.message));
    return;
  }

  $("formulario").addEventListener("submit", (e) => {
    e.preventDefault();
    if (paso < PASOS.length - 1) irAPaso(paso + 1);
    else evaluar();
  });
  for (const evento of ["input", "change"]) {
    $("formulario").addEventListener(evento, (e) => {
      e.target.closest(".campo")?.classList.remove("error");
      $("aviso").hidden = true;
      dibujarPanel();
    });
  }
  $("atras").addEventListener("click", () => irAPaso(paso - 1));
  document.querySelectorAll("[data-ejemplo]").forEach((boton) => boton.addEventListener("click", () => {
    estado = { ...EJEMPLOS[boton.dataset.ejemplo] };
    paso = PASOS.length - 1;
    location.hash = "evaluar";
    volverAlFormulario();
    evaluar();
  }));

  dibujarAsistente();
  iniciarLote(catalogo);
  api.modelo()
    .then((info) => {
      $("cifras-inicio").replaceChildren(...dibujarCifrasInicio(info));
      $("contenido-modelo").replaceChildren(...dibujarModelo(info));
    })
    .catch((error) => $("contenido-modelo").replaceChildren(el("p", { class: "aviso" }, error.message)));
}

iniciar();
