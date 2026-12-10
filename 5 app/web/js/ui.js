// Utilidades de interfaz. Todo el texto se inserta como texto (nunca como HTML).

export function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor === null || valor === undefined || valor === false) continue;
    if (clave.startsWith("on")) nodo.addEventListener(clave.slice(2), valor);
    else if (clave === "class") nodo.className = valor;
    else nodo.setAttribute(clave, valor === true ? "" : valor);
  }
  nodo.append(...hijos.flat().filter((h) => h !== null && h !== undefined && h !== false));
  return nodo;
}

export function porcentaje(p) {
  const v = p * 100;
  if (v < 1) return "<1 %";
  return `${Math.round(v)} %`;
}

export const NOMBRE_NIVEL = { bajo: "Riesgo bajo", medio: "Riesgo medio", alto: "Riesgo alto" };
