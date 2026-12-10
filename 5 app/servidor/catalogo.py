"""Catálogo de respuestas: códigos de la ENDES 2025 (diccionarios del INEI) y textos para las personas."""

# código: (nombre, altitud mediana en msnm de los niños de train; sirve como valor sugerido)
DEPARTAMENTOS = {
    1: ("Amazonas", 529), 2: ("Áncash", 2955), 3: ("Apurímac", 3137), 4: ("Arequipa", 2472), 5: ("Ayacucho", 2894),
    6: ("Cajamarca", 2584), 7: ("Callao", 60), 8: ("Cusco", 3345), 9: ("Huancavelica", 3423), 10: ("Huánuco", 1980),
    11: ("Ica", 388), 12: ("Junín", 3245), 13: ("La Libertad", 141), 14: ("Lambayeque", 37), 15: ("Lima", 162),
    16: ("Loreto", 108), 17: ("Madre de Dios", 208), 18: ("Moquegua", 1400), 19: ("Pasco", 3237), 20: ("Piura", 60),
    21: ("Puno", 3846), 22: ("San Martín", 496), 23: ("Tacna", 542), 24: ("Tumbes", 18), 25: ("Ucayali", 159),
}

TAMANO_NACER = {1: "Muy grande", 2: "Más grande que el promedio", 3: "Promedio", 4: "Más pequeño que el promedio", 5: "Muy pequeño"}

EDUCACION = {0: "Sin estudios", 1: "Primaria", 2: "Secundaria", 3: "Superior"}

PISO = {11: "Tierra o arena", 34: "Cemento o ladrillo", 33: "Losetas o terrazo", 21: "Madera (entablado)",
        31: "Parquet o madera pulida", 32: "Láminas asfálticas o vinílicas", 96: "Otro material"}

SERVICIO_HIGIENICO = {11: "Red pública, dentro de la vivienda", 12: "Red pública, fuera de la vivienda", 22: "Pozo séptico",
                      21: "Letrina ventilada", 23: "Pozo ciego o negro", 24: "Letrina sobre río o lago",
                      31: "Río, acequia o canal", 32: "No tiene servicio", 96: "Otro"}

COMBUSTIBLE = {2: "Gas en balón (GLP)", 3: "Gas natural", 1: "Electricidad", 8: "Leña", 7: "Carbón mineral", 6: "Carbón vegetal",
               9: "Caña o arbustos secos", 11: "Bosta", 5: "Kerosene", 95: "No cocinan en casa"}

SEXO = {"nino": "Niño", "nina": "Niña"}
AREA = {"urbano": "Zona urbana", "rural": "Zona rural"}

# Nombre legible de cada variable del modelo
ETIQUETAS = {
    "edad_meses": "Edad del niño",
    "nino_mujer": "Sexo",
    "peso_nacer_g": "Peso al nacer",
    "tamano_percibido_nacer": "Tamaño al nacer",
    "meses_lactancia": "Tiempo de lactancia",
    "intervalo_nac_previo_meses": "Tiempo desde el hermano anterior",
    "nivel_educativo_madre": "Estudios de la madre",
    "visitas_prenatales": "Controles prenatales",
    "talla_madre_x10": "Talla de la madre",
    "departamento": "Departamento",
    "altitud_msnm": "Altitud",
    "area_rural": "Zona de residencia",
    "material_piso": "Piso de la vivienda",
    "tipo_servicio_higienico": "Servicio higiénico",
    "combustible_cocinar": "Combustible para cocinar",
    "hacinamiento": "Personas por dormitorio",
}


def texto_valor(variable: str, valor: float) -> str:
    """Convierte el valor numérico que usa el modelo en un texto entendible."""
    entero = int(round(valor))
    if variable == "edad_meses":
        return f"{entero} meses"
    if variable == "nino_mujer":
        return "Niña" if entero == 1 else "Niño"
    if variable == "peso_nacer_g":
        return f"{entero:,} g".replace(",", " ")
    if variable == "tamano_percibido_nacer":
        return TAMANO_NACER.get(entero, str(entero))
    if variable == "meses_lactancia":
        return "No tomó pecho" if entero == 0 else f"{entero} meses"
    if variable == "intervalo_nac_previo_meses":
        return f"{entero} meses"
    if variable == "nivel_educativo_madre":
        return EDUCACION.get(entero, str(entero))
    if variable == "visitas_prenatales":
        return f"{entero} controles"
    if variable == "talla_madre_x10":
        return f"{valor / 10:.1f} cm"
    if variable == "departamento":
        return DEPARTAMENTOS.get(entero, (str(entero), 0))[0]
    if variable == "altitud_msnm":
        return f"{entero:,} m s. n. m.".replace(",", " ")
    if variable == "area_rural":
        return "Rural" if entero == 1 else "Urbana"
    if variable == "material_piso":
        return PISO.get(entero, "Otro material")
    if variable == "tipo_servicio_higienico":
        return SERVICIO_HIGIENICO.get(entero, "Otro")
    if variable == "combustible_cocinar":
        return COMBUSTIBLE.get(entero, "Otro")
    if variable == "hacinamiento":
        return f"{valor:.1f}"
    return str(valor)


def opciones(diccionario: dict) -> list[dict]:
    return [{"valor": k, "texto": v} for k, v in diccionario.items()]


def catalogo_para_web() -> dict:
    return {
        "departamentos": [{"valor": k, "texto": n, "altitud": a} for k, (n, a) in sorted(DEPARTAMENTOS.items(), key=lambda x: x[1][0])],
        "tamano_nacer": opciones(TAMANO_NACER),
        "educacion": opciones(EDUCACION),
        "piso": opciones(PISO),
        "servicio_higienico": opciones(SERVICIO_HIGIENICO),
        "combustible": opciones(COMBUSTIBLE),
    }
