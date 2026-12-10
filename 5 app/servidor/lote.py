"""Evaluación de muchos niños a la vez desde un archivo CSV."""
import csv
import io
import unicodedata

from pydantic import ValidationError

from . import catalogo, config
from .esquemas import Entrada, explicar_error
from .predictor import Predictor

COLUMNAS = ["identificador", *Entrada.model_fields]
OBLIGATORIAS = [n for n, c in Entrada.model_fields.items() if c.is_required()]

EJEMPLOS = [
    {"identificador": "Caso 1", "edad_meses": 14, "sexo": "nino", "departamento": "Huancavelica", "area": "rural", "peso_nacer_g": 2400,
     "tamano_nacer": 4, "meses_lactancia": 14, "intervalo_meses": 24, "nivel_educativo": 1, "controles_prenatales": 5, "talla_madre_cm": 145,
     "altitud_msnm": 3600, "material_piso": 11, "servicio_higienico": 23, "combustible": 8, "personas_hogar": 7, "dormitorios": 2},
    {"identificador": "Caso 2", "edad_meses": 30, "sexo": "nina", "departamento": "Lima", "area": "urbano", "peso_nacer_g": 3450,
     "tamano_nacer": 3, "meses_lactancia": 18, "primer_hijo": "si", "nivel_educativo": 3, "controles_prenatales": 11, "talla_madre_cm": 158,
     "material_piso": 33, "servicio_higienico": 11, "combustible": 2, "personas_hogar": 4, "dormitorios": 2},
    {"identificador": "Caso 3", "edad_meses": 22, "sexo": "nina", "departamento": "Ayacucho", "area": "rural", "peso_nacer_g": 2900,
     "meses_lactancia": 20, "nivel_educativo": 2, "material_piso": 34, "servicio_higienico": 22, "combustible": 8,
     "personas_hogar": 5, "dormitorios": 2},
]


def plantilla() -> str:
    salida = io.StringIO()
    escritor = csv.DictWriter(salida, fieldnames=COLUMNAS, lineterminator="\n")
    escritor.writeheader()
    escritor.writerows(EJEMPLOS)
    return salida.getvalue()


def _simple(texto: str) -> str:
    sin_tildes = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return sin_tildes.strip().lower()


_SINONIMOS = {
    "sexo": {"nino": "nino", "hombre": "nino", "masculino": "nino", "nina": "nina", "mujer": "nina", "femenino": "nina"},
    "area": {"urbano": "urbano", "urbana": "urbano", "rural": "rural"},
}
_CON_DECIMALES = ("peso_nacer_g", "talla_madre_cm", "altitud_msnm")

_DEPARTAMENTO_POR_NOMBRE = {_simple(nombre): codigo for codigo, (nombre, _) in catalogo.DEPARTAMENTOS.items()}


def _limpiar(fila: dict) -> dict:
    datos = {}
    for columna, valor in fila.items():
        if columna is None or valor is None:
            continue
        columna, valor = _simple(columna), valor.strip()
        if columna not in Entrada.model_fields or valor == "":
            continue
        if columna == "primer_hijo":
            valor = {"si": True, "no": False}.get(_simple(valor), valor)
        elif columna in _SINONIMOS:
            valor = _SINONIMOS[columna].get(_simple(valor), valor)
        elif columna in _CON_DECIMALES:
            valor = valor.replace(",", ".")          # 150,5 -> 150.5
        elif columna == "departamento":
            valor = _DEPARTAMENTO_POR_NOMBRE.get(_simple(valor), valor)
        datos[columna] = valor
    return datos


def evaluar_csv(texto: str, predictor: Predictor) -> dict:
    texto = texto.lstrip("﻿")
    if not texto.strip():
        raise ValueError("El archivo está vacío.")
    primera = texto.splitlines()[0]
    separador = ";" if primera.count(";") > primera.count(",") else ","   # Excel en español usa ';'
    lector = csv.DictReader(io.StringIO(texto), delimiter=separador)
    cabecera = {_simple(c) for c in (lector.fieldnames or [])}
    ausentes = [c for c in OBLIGATORIAS if c not in cabecera]
    if ausentes:
        raise ValueError(f"Faltan columnas obligatorias: {', '.join(ausentes)}. Descarga la plantilla para ver el formato.")
    # se conserva el número de fila del archivo y se saltan las filas vacías que deja Excel
    filas = [(n, f) for n, f in enumerate(lector, start=2) if any(isinstance(v, str) and v.strip() for v in f.values())]
    if not filas:
        raise ValueError("El archivo no tiene filas con datos.")
    if len(filas) > config.MAX_FILAS_LOTE:
        raise ValueError(f"El archivo tiene {len(filas)} filas; el máximo es {config.MAX_FILAS_LOTE}.")

    resultados, errores = [], []
    for numero, fila in filas:
        nombre = next((v.strip() for k, v in fila.items() if k and _simple(k) == "identificador" and v), f"Fila {numero}")
        try:
            entrada = Entrada(**_limpiar(fila))
        except ValidationError as error:
            detalle = "; ".join(explicar_error(e) for e in error.errors()[:3])
            errores.append({"fila": numero, "identificador": nombre, "detalle": detalle})
            continue
        r = predictor.evaluar(entrada.a_variables(), no_aplica=entrada.no_aplica())
        resultados.append({
            "identificador": nombre,
            "edad_meses": entrada.edad_meses,
            "sexo": catalogo.SEXO[entrada.sexo],
            "departamento": catalogo.DEPARTAMENTOS[entrada.departamento][0],
            "probabilidad": r["probabilidad"],
            "nivel": r["nivel"],
            "principal_factor": r["factores_suben"][0]["nombre"] if r["factores_suben"] else "",
            "datos_usados": f"{r['datos_usados']}/{r['datos_totales']}",
        })
    resultados.sort(key=lambda r: -r["probabilidad"])
    return {"resultados": resultados, "errores": errores}
