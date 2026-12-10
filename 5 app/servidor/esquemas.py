"""Datos de entrada de una evaluación y su traducción a las variables del modelo."""
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator

from . import catalogo


_NOMBRES = {"edad_meses": "edad", "sexo": "sexo", "departamento": "departamento", "area": "zona", "peso_nacer_g": "peso al nacer",
            "tamano_nacer": "tamaño al nacer", "meses_lactancia": "meses de lactancia", "intervalo_meses": "meses desde el hermano anterior",
            "primer_hijo": "primer hijo", "nivel_educativo": "estudios de la madre", "controles_prenatales": "controles prenatales",
            "talla_madre_cm": "talla de la madre (cm)", "altitud_msnm": "altitud", "personas_hogar": "personas en la casa", "dormitorios": "dormitorios"}


def explicar_error(error: dict) -> str:
    """Convierte un error de validación de Pydantic en una frase en español."""
    campo = str(error["loc"][-1]) if error.get("loc") else ""
    nombre = _NOMBRES.get(campo, campo.replace("_", " "))
    tipo, contexto = error.get("type", ""), error.get("ctx", {})
    if tipo == "value_error":
        return error["msg"].replace("Value error, ", "")
    if tipo == "missing":
        return f"falta {nombre}"
    if tipo == "greater_than_equal":
        return f"{nombre}: el mínimo es {contexto['ge']}"
    if tipo == "less_than_equal":
        return f"{nombre}: el máximo es {contexto['le']}"
    if campo == "sexo":
        return "sexo: escribe nino o nina"
    if campo == "area":
        return "zona: escribe urbano o rural"
    return f"{nombre}: valor no válido"


class Entrada(BaseModel):
    """Respuestas de una evaluación. Solo cuatro son obligatorias; lo que no se sabe se deja vacío."""

    # obligatorias
    edad_meses: int = Field(ge=0, le=59)
    sexo: Literal["nino", "nina"]
    departamento: int = Field(ge=1, le=25)
    area: Literal["urbano", "rural"]

    # niño
    peso_nacer_g: Optional[float] = Field(None, ge=500, le=6000)
    tamano_nacer: Optional[int] = Field(None, ge=1, le=5)
    meses_lactancia: Optional[int] = Field(None, ge=0, le=59)
    intervalo_meses: Optional[int] = Field(None, ge=9, le=320)
    primer_hijo: Optional[bool] = None          # si es True, no hay intervalo que preguntar

    # madre
    nivel_educativo: Optional[int] = Field(None, ge=0, le=3)
    controles_prenatales: Optional[int] = Field(None, ge=0, le=20)
    talla_madre_cm: Optional[float] = Field(None, ge=125, le=195)

    # vivienda
    altitud_msnm: Optional[float] = Field(None, ge=0, le=5000)
    material_piso: Optional[int] = None
    servicio_higienico: Optional[int] = None
    combustible: Optional[int] = None
    personas_hogar: Optional[int] = Field(None, ge=1, le=30)
    dormitorios: Optional[int] = Field(None, ge=1, le=15)

    @field_validator("material_piso")
    @classmethod
    def piso_valido(cls, v):
        if v is not None and v not in catalogo.PISO:
            raise ValueError("material de piso no reconocido")
        return v

    @field_validator("servicio_higienico")
    @classmethod
    def servicio_valido(cls, v):
        if v is not None and v not in catalogo.SERVICIO_HIGIENICO:
            raise ValueError("tipo de servicio higiénico no reconocido")
        return v

    @field_validator("combustible")
    @classmethod
    def combustible_valido(cls, v):
        if v is not None and v not in catalogo.COMBUSTIBLE:
            raise ValueError("combustible no reconocido")
        return v

    @model_validator(mode="after")
    def lactancia_coherente(self):
        if self.meses_lactancia is not None and self.meses_lactancia > self.edad_meses:
            raise ValueError("los meses de lactancia no pueden ser más que la edad del niño")
        return self

    def no_aplica(self) -> tuple:
        """Variables vacías porque no corresponden (no porque falte la respuesta)."""
        return ("intervalo_nac_previo_meses",) if self.primer_hijo else ()

    def a_variables(self) -> dict:
        """Nombres y codificación exactos con los que se entrenó el modelo (None = dato desconocido)."""
        hacinamiento = None
        if self.personas_hogar and self.dormitorios:
            hacinamiento = self.personas_hogar / self.dormitorios
        altitud = self.altitud_msnm
        if altitud is None:
            altitud = catalogo.DEPARTAMENTOS[self.departamento][1]
        return {
            "edad_meses": self.edad_meses,
            "nino_mujer": 1 if self.sexo == "nina" else 0,
            "departamento": self.departamento,
            "area_rural": 1 if self.area == "rural" else 0,
            "peso_nacer_g": self.peso_nacer_g,
            "tamano_percibido_nacer": self.tamano_nacer,
            "meses_lactancia": self.meses_lactancia,
            "intervalo_nac_previo_meses": self.intervalo_meses,
            "nivel_educativo_madre": self.nivel_educativo,
            "visitas_prenatales": self.controles_prenatales,
            "talla_madre_x10": None if self.talla_madre_cm is None else round(self.talla_madre_cm * 10),
            "altitud_msnm": altitud,
            "material_piso": self.material_piso,
            "tipo_servicio_higienico": self.servicio_higienico,
            "combustible_cocinar": self.combustible,
            "hacinamiento": hacinamiento,
        }
