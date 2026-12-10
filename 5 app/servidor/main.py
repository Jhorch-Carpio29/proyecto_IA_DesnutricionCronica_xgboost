"""Servidor web: expone la API y sirve la interfaz.

Ejecutar desde la carpeta del proyecto:
    venv_ia1/Scripts/python.exe -m uvicorn servidor.main:app --app-dir "5 app" --port 8000
"""
import mimetypes

from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import catalogo, config, lote
from .esquemas import Entrada, explicar_error
from .predictor import CON_TALLA, SIN_TALLA, Predictor

# En Windows el registro puede declarar mal estos tipos y el navegador rechaza los módulos JS.
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/css", ".css")

app = FastAPI(title="Tamizaje de desnutrición crónica infantil", docs_url="/api/docs", redoc_url=None)
predictor = Predictor()


class ArchivoCSV(BaseModel):
    csv: str = Field(max_length=2_000_000)


@app.middleware("http")
async def sin_cache(request, call_next):
    respuesta = await call_next(request)
    respuesta.headers["Cache-Control"] = "no-store"
    return respuesta


@app.exception_handler(RequestValidationError)
async def datos_invalidos(_, error: RequestValidationError):
    mensaje = ". ".join(explicar_error(e) for e in error.errors()[:3])
    return JSONResponse(status_code=422, content={"detail": mensaje[:1].upper() + mensaje[1:] + "."})


@app.get("/api/catalogo")
def obtener_catalogo():
    return catalogo.catalogo_para_web()


@app.post("/api/evaluar")
def evaluar(entrada: Entrada):
    return predictor.evaluar(entrada.a_variables(), no_aplica=entrada.no_aplica())


@app.post("/api/lote")
def evaluar_lote(archivo: ArchivoCSV):
    try:
        return lote.evaluar_csv(archivo.csv, predictor)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


@app.get("/api/plantilla", response_class=PlainTextResponse)
def descargar_plantilla():
    return PlainTextResponse("﻿" + lote.plantilla(), media_type="text/csv; charset=utf-8",
                             headers={"Content-Disposition": 'attachment; filename="plantilla_ninos.csv"'})


@app.get("/api/modelo")
def informacion_modelo():
    escenarios = {}
    for clave in (SIN_TALLA, CON_TALLA):
        info = predictor.escenario(clave)
        escenarios[clave] = {"variables": [catalogo.ETIQUETAS[v] for v in info["variables"]],
                             **predictor.referencias["escenarios"][clave]}
    return {"escenarios": escenarios, "datos": predictor.referencias["datos"]}


app.mount("/", StaticFiles(directory=config.WEB, html=True), name="web")
