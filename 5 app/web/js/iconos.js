// Iconos dibujados en SVG (sin librerías externas, funcionan sin internet).
const TRAZOS = {
  edad: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 11h18"/>',
  nino: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M8.500 14.500c2 2 5 2 7 0M12 3c-1 1.500 0 3 1.500 2.500"/>',
  nina: '<circle cx="12" cy="13" r="8"/><path d="M9 12h.01M15 12h.01M9 16c1.800 1.500 4.200 1.500 6 0M7 6.500 4 4v5M17 6.500 20 4v5"/>',
  peso: '<path d="M6 8h12l2 12H4L6 8z"/><circle cx="12" cy="5.500" r="2.500"/><path d="M12 12v3"/>',
  tamano: '<path d="M4 20 20 4M7 17l-2-2M11 13l-2-2M15 9l-2-2M19 5l-2-2"/>',
  lactancia: '<path d="M9 3h6M10 3v3l-2 3v10a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9l-2-3V3M8 13h4M8 17h4"/>',
  hermano: '<circle cx="8" cy="7" r="3"/><circle cx="17" cy="10" r="2.500"/><path d="M3 20v-2a5 5 0 0 1 10 0v2M14 20v-1.500a3.500 3.500 0 0 1 7 0V20"/>',
  educacion: '<path d="m2 9 10-5 10 5-10 5L2 9zM6 11.500V16c3 3 9 3 12 0v-4.500M22 9v6"/>',
  controles: '<path d="M6 3v6a5 5 0 0 0 10 0V3M11 14v2a5 5 0 0 0 10 0v-2"/><circle cx="21" cy="11.500" r="2"/>',
  talla: '<rect x="8" y="2" width="8" height="20" rx="2"/><path d="M8 6h4M8 10h3M8 14h4M8 18h3"/>',
  pin: '<path d="M12 22s7-6.500 7-12a7 7 0 1 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="10" r="2.500"/>',
  ciudad: '<path d="M3 21h18M5 21V8l6-3v16M11 21V11h8v10M8 10h.01M8 14h.01M15 15h.01"/>',
  campo: '<path d="M12 21v-8M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-4 2.500-7 7-7 0 4-2.500 7-7 7zM4 21h16"/>',
  montana: '<path d="m3 20 7-13 4 7 2-3 5 9H3z"/>',
  piso: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v9M8 12v9M16 12v9"/>',
  agua: '<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>',
  fuego: '<path d="M12 22a7 7 0 0 0 7-7c0-5-5-7-5-12-4 2-5 6-4 9-1.500-.500-2.500-1.500-2.500-3C6 11 5 13 5 15a7 7 0 0 0 7 7z"/>',
  casa: '<path d="m3 11 9-8 9 8M5 9.500V21h14V9.500M10 21v-6h4v6"/>',
  cama: '<path d="M3 20V6M3 16h18v4M21 16v-4a3 3 0 0 0-3-3h-7v7"/><circle cx="7" cy="11" r="2"/>',
  personas: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20v-1a6.500 6.500 0 0 1 13 0v1M16 5a3.500 3.500 0 0 1 0 6.500M18 14c2.200.800 3.500 2.700 3.500 5v1"/>',
  madre: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 3.500-8 8-8s8 3 8 8"/>',
  check: '<path d="m4 12.500 5 5L20 6.500"/>',
  derecha: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  izquierda: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  sube: '<path d="M12 20V4M5 11l7-7 7 7"/>',
  baja: '<path d="M12 4v16M5 13l7 7 7-7"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
  escudo: '<path d="M12 22s8-3.500 8-10V5l-8-3-8 3v7c0 6.500 8 10 8 10z"/><path d="m8.500 12 2.500 2.500 4.500-5"/>',
  chispa: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6zM19 17v4M17 19h4"/>',
  archivo: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6zM14 3v6h6M8 14h8M8 17h5"/>',
  subir: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  descargar: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  imprimir: '<path d="M7 8V3h10v5M7 17H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3M7 14h10v7H7z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500h.01"/>',
  alerta: '<path d="M12 3 2 21h20L12 3zM12 10v5M12 18h.01"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/>',
  nuevo: '<path d="M12 5v14M5 12h14"/>',
};

/** Devuelve un <svg> nuevo. El contenido es fijo (de la tabla de arriba), nunca texto del usuario. */
export function icono(nombre, clase = "") {
  const molde = document.createElement("template");
  molde.innerHTML = `<svg class="icono ${clase}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre] || TRAZOS.info}</svg>`;
  return molde.content.firstElementChild;
}

/** Rellena los <span data-icono="..."> escritos en el HTML. */
export function ponerIconos(raiz = document) {
  raiz.querySelectorAll("[data-icono]").forEach((nodo) => nodo.replaceChildren(icono(nodo.dataset.icono)));
}
