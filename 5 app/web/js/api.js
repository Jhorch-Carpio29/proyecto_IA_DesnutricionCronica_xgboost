// Comunicación con el servidor.

async function pedir(ruta, cuerpo) {
  let respuesta;
  try {
    respuesta = await fetch(ruta, cuerpo && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    throw new Error("No se pudo conectar con la aplicación. Revisa que el servidor siga encendido.");
  }
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const detalle = datos?.detail;
    if (typeof detalle === "string") throw new Error(detalle);
    if (Array.isArray(detalle)) throw new Error(detalle.map((d) => d.msg.replace("Value error, ", "")).join(". "));
    throw new Error("Ocurrió un error al procesar los datos.");
  }
  return datos;
}

export const api = {
  catalogo: () => pedir("/api/catalogo"),
  modelo: () => pedir("/api/modelo"),
  evaluar: (entrada) => pedir("/api/evaluar", entrada),
  lote: (csv) => pedir("/api/lote", { csv }),
};
