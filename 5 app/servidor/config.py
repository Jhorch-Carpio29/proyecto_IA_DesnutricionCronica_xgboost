"""Rutas del proyecto."""
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
PROYECTO = APP.parent
MODELOS = PROYECTO / "4 modelo"
DATOS = PROYECTO / "3 datos_procesados"
WEB = APP / "web"
REFERENCIAS = APP / "datos" / "referencias.json"

MAX_FILAS_LOTE = 2000
