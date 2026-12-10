// Cifras de la portada y página "El modelo".
import { el } from "./ui.js";
import { icono } from "./iconos.js";

const miles = (n) => n.toLocaleString("es-PE");

export function dibujarCifrasInicio(info) {
  const d = info.escenarios.D;
  const cifra = (valor, texto) => el("div", {}, el("strong", {}, valor), el("span", {}, texto));
  return [
    cifra(miles(info.datos.ninos_total), "niños peruanos de la ENDES 2025"),
    cifra(`${Math.round(d.sensibilidad)} de 100`, "casos de desnutrición crónica detectados en la prueba"),
    cifra(`${d.variables.length} datos`, "fáciles de preguntar, sin análisis de sangre"),
  ];
}

export function dibujarModelo(info) {
  const d = info.escenarios.D, c = info.escenarios.C, n = info.datos;
  const cifra = (valor, texto) => el("div", {}, el("strong", {}, valor), el("span", {}, texto));
  const lista = (clase, simbolo, textos) => el("ul", { class: `lista ${clase}` }, textos.map((t) => el("li", {}, icono(simbolo), t)));
  const mayor = Math.max(...Object.values(d.niveles));
  const filaNivel = (clave, nombre) => {
    const barra = el("b");
    barra.style.width = `${(d.niveles[clave] / mayor) * 100}%`;
    return el("div", { class: `nivel-fila nivel-${clave}` }, el("strong", {}, nombre), el("i", {}, barra), el("span", {}, `${Math.round(d.niveles[clave])} de 100`));
  };

  return [
    el("div", { class: "cifras" },
      cifra(`${Math.round(d.sensibilidad)} de 100`, "niños con desnutrición crónica son detectados si se revisa a los de riesgo medio y alto."),
      cifra(miles(n.ninos_prueba), `niños usados para examinarlo. Aprendió con otros ${miles(n.ninos_entrenamiento)}.`),
      cifra(d.auroc.toFixed(2), "de AUROC: qué tan bien ordena de menor a mayor riesgo (0.5 es azar, 1 es perfecto).")),
    el("div", { class: "tarjeta bloque" },
      el("h3", {}, "¿Los niveles de riesgo aciertan?"),
      el("p", {}, "De cada 100 niños en cada nivel, cuántos tenían de verdad desnutrición crónica (datos de prueba)."),
      el("div", { class: "niveles" }, filaNivel("bajo", "Bajo"), filaNivel("medio", "Medio"), filaNivel("alto", "Alto")),
      el("p", { class: "ayuda" }, `Estas cifras son con la talla de la madre. Sin ella el modelo es algo menos preciso (AUROC ${c.auroc.toFixed(2)}).`)),
    el("div", { class: "dos-columnas" },
      el("div", { class: "tarjeta bloque" }, el("h3", {}, "Lo que sí hace"), lista("si", "check", [
        "Ayuda a decidir a qué niños medir o visitar primero.",
        "Funciona sin tallímetro ni análisis de sangre.",
        "Acepta datos incompletos.",
        "Explica en qué se basa cada resultado."])),
      el("div", { class: "tarjeta bloque" }, el("h3", {}, "Lo que no hace"), lista("no", "alerta", [
        "No diagnostica: la desnutrición crónica se confirma midiendo la talla.",
        "No predice el futuro ni demuestra causas.",
        "Se equivoca: muchos niños marcados en riesgo están bien, y algunos casos no se detectan.",
        "No se ha validado fuera de la encuesta ENDES 2025."]))),
    el("div", { class: "tarjeta bloque" },
      el("h3", {}, `Los ${d.variables.length} datos que usa`),
      el("p", {}, "Algoritmo XGBoost. Estos datos se eligieron entre 42 variables por su aporte a la predicción."),
      el("div", { class: "etiquetas" }, d.variables.map((v) => el("span", {}, v)))),
  ];
}
