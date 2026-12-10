// Evaluación de varios niños desde un CSV.
import { api } from "./api.js";
import { el, porcentaje } from "./ui.js";

const COLUMNAS = [
  ["identificador", "Nombre o código del caso (opcional)"],
  ["edad_meses *", "0 a 59"], ["sexo *", "nino o nina"], ["departamento *", "Nombre (Ayacucho) o código 1–25"], ["area *", "urbano o rural"],
  ["peso_nacer_g", "Gramos, 500 a 6000"], ["tamano_nacer", "catalogo:tamano_nacer"], ["meses_lactancia", "Meses que tomó pecho (0 = nunca)"],
  ["intervalo_meses", "Meses desde el hermano anterior; vacío si es primer hijo"], ["primer_hijo", "si o no"], ["nivel_educativo", "catalogo:educacion"],
  ["controles_prenatales", "0 a 20"], ["talla_madre_cm", "Centímetros, 125 a 195"], ["altitud_msnm", "Vacío = típica del departamento"],
  ["material_piso", "catalogo:piso"], ["servicio_higienico", "catalogo:servicio_higienico"], ["combustible", "catalogo:combustible"],
  ["personas_hogar", "Número de personas"], ["dormitorios", "Cuartos para dormir"],
];

function guia(catalogo) {
  return el("table", {}, el("tbody", {}, COLUMNAS.map(([columna, texto]) => {
    const contenido = texto.startsWith("catalogo:")
      ? catalogo[texto.split(":")[1]].map((o) => `${o.valor} = ${o.texto}`).join(" · ")
      : texto;
    const celda = el("td", {}, contenido);
    celda.style.whiteSpace = "normal";
    return el("tr", {}, el("td", {}, el("code", {}, columna)), celda);
  })));
}

function riesgo(r) {
  const barra = el("b");
  barra.style.width = `${Math.max(r.probabilidad * 100, 3)}%`;
  return el("span", { class: `mini nivel-${r.nivel}` }, el("i", {}, barra), porcentaje(r.probabilidad));
}

function descargar(resultados) {
  const cabecera = ["identificador", "edad_meses", "sexo", "departamento", "riesgo_porcentaje", "nivel", "principal_factor", "datos_usados"];
  const celda = (v) => {
    let t = String(v);
    if (/^[=+\-@]/.test(t)) t = `'${t}`;          // evita que Excel lo ejecute como fórmula
    return /[",;\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
  };
  const filas = resultados.map((r) => [r.identificador, r.edad_meses, r.sexo, r.departamento, (r.probabilidad * 100).toFixed(1), r.nivel, r.principal_factor, r.datos_usados]);
  const texto = "﻿" + [cabecera, ...filas].map((f) => f.map(celda).join(",")).join("\n");
  const enlace = el("a", { href: URL.createObjectURL(new Blob([texto], { type: "text/csv" })), download: "resultados_riesgo.csv" });
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

function dibujar(contenedor, { resultados, errores }) {
  let filtro = "todos";
  const cuerpo = el("tbody");
  const pintar = () => cuerpo.replaceChildren(...resultados.filter((r) => filtro === "todos" || r.nivel === filtro).map((r, i) =>
    el("tr", {}, el("td", {}, String(i + 1)), el("td", {}, el("strong", {}, r.identificador)), el("td", {}, `${r.edad_meses} m`), el("td", {}, r.sexo),
      el("td", {}, r.departamento), el("td", {}, riesgo(r)),
      el("td", {}, el("span", { class: `chip nivel-${r.nivel}` }, r.nivel)), el("td", {}, r.principal_factor || "—"), el("td", {}, r.datos_usados))));

  const resumen = el("div", { class: "resumen" }, [["todos", "Niños evaluados"], ["alto", "Riesgo alto"], ["medio", "Riesgo medio"], ["bajo", "Riesgo bajo"]].map(([clave, texto]) => {
    const n = clave === "todos" ? resultados.length : resultados.filter((r) => r.nivel === clave).length;
    const boton = el("button", {
      type: "button", class: `${clave === "todos" ? "activo" : `nivel-${clave}`}`,
      onclick: () => {
        filtro = clave;
        resumen.querySelectorAll("button").forEach((b) => b.classList.toggle("activo", b === boton));
        pintar();
      },
    }, el("strong", {}, String(n)), el("span", {}, texto));
    return boton;
  }));

  const aviso = errores.length
    ? el("div", { class: "aviso" }, `${errores.length} ${errores.length === 1 ? "fila no se pudo evaluar" : "filas no se pudieron evaluar"}:`,
      el("ul", { class: "lista" }, errores.slice(0, 8).map((e) => el("li", {}, `Fila ${e.fila} (${e.identificador}): ${e.detalle}`))))
    : null;

  const partes = [aviso];
  if (resultados.length) {
    pintar();
    partes.push(resumen,
      el("div", { class: "tarjeta tabla-caja" }, el("table", {},
        el("thead", {}, el("tr", {}, ["#", "Caso", "Edad", "Sexo", "Departamento", "Riesgo", "Nivel", "Principal factor", "Datos"].map((t) => el("th", {}, t)))),
        cuerpo)),
      el("div", { class: "botonera" }, el("button", { type: "button", class: "boton principal", onclick: () => descargar(resultados) }, "Descargar resultados")));
  }
  contenedor.replaceChildren(...partes.filter(Boolean));
  contenedor.hidden = false;
  contenedor.scrollIntoView({ block: "start" });
}

export function iniciarLote(catalogo) {
  const archivo = document.getElementById("archivo");
  const zona = document.getElementById("zona-archivo");
  const aviso = document.getElementById("aviso-lote");
  const salida = document.getElementById("resultado-lote");
  document.getElementById("guia-columnas").replaceChildren(el("p", { class: "ayuda" }, "Las columnas con * son obligatorias."), guia(catalogo));

  async function procesar(f) {
    if (!f) return;
    aviso.hidden = true;
    salida.hidden = true;
    try {
      const bytes = await f.arrayBuffer();
      let texto;
      try { texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
      catch { texto = new TextDecoder("windows-1252").decode(bytes); }      // CSV guardado con Excel
      dibujar(salida, await api.lote(texto));
    } catch (error) {
      aviso.textContent = error.message;
      aviso.hidden = false;
    }
    archivo.value = "";
  }

  archivo.addEventListener("change", () => procesar(archivo.files[0]));
  zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("encima"); });
  zona.addEventListener("dragleave", () => zona.classList.remove("encima"));
  zona.addEventListener("drop", (e) => { e.preventDefault(); zona.classList.remove("encima"); procesar(e.dataTransfer.files[0]); });
}
