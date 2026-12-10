"""Carga los modelos entrenados en el notebook 06, predice y explica cada resultado."""
import json

import numpy as np
import pandas as pd
import xgboost as xgb

from . import catalogo, config

# Con la talla de la madre se usa el modelo D; sin ella, el C.
CON_TALLA, SIN_TALLA = "D", "C"
UMBRAL_FACTOR = 0.05   # contribuciones más pequeñas no se muestran

RECOMENDACIONES = {
    "alto": {
        "titulo": "Priorizar a este niño",
        "pasos": ["Medir su talla y peso en un establecimiento de salud lo antes posible.",
                  "Verificar que sus controles de crecimiento (CRED) y vacunas estén al día.",
                  "Programar una visita de seguimiento y consejería en alimentación."],
    },
    "medio": {
        "titulo": "Hacer seguimiento",
        "pasos": ["Medir su talla en el próximo control de crecimiento (CRED).",
                  "Reforzar la consejería sobre alimentación y prevención de anemia.",
                  "Volver a evaluar si cambian las condiciones del hogar."],
    },
    "bajo": {
        "titulo": "Continuar con los controles habituales",
        "pasos": ["Mantener sus controles de crecimiento y desarrollo (CRED).",
                  "Un riesgo bajo no descarta el problema: la talla se confirma midiendo."],
    },
}


class Predictor:
    def __init__(self):
        self.config = json.loads((config.MODELOS / "config_modelo.json").read_text(encoding="utf-8"))
        self.categorias = self.config["categorias"]
        self.referencias = json.loads(config.REFERENCIAS.read_text(encoding="utf-8"))
        self.modelos = {}
        for clave in (SIN_TALLA, CON_TALLA):
            modelo = xgb.XGBClassifier()
            modelo.load_model(config.MODELOS / f"modelo_{clave}.json")
            self.modelos[clave] = modelo

    def _tabla(self, filas: list[dict], variables: list[str]) -> pd.DataFrame:
        """Arma la entrada igual que en el entrenamiento: mismo orden, mismas categorías, vacíos como NaN."""
        X = pd.DataFrame([{v: f.get(v) for v in variables} for f in filas], columns=variables)
        for v in variables:
            X[v] = pd.to_numeric(X[v], errors="coerce").astype(float)
            if v in self.categorias:
                X[v] = pd.Categorical(X[v], categories=self.categorias[v])
        return X

    def escenario(self, clave: str) -> dict:
        return self.config["escenarios"][clave]

    @staticmethod
    def _nivel(probabilidad: float, cortes: dict) -> str:
        if probabilidad >= cortes["alto_desde"]:
            return "alto"
        return "bajo" if probabilidad < cortes["bajo_menor_que"] else "medio"

    def evaluar(self, variables: dict, explicar: bool = True, no_aplica: tuple = ()) -> dict:
        talla = variables.get("talla_madre_x10")
        clave = SIN_TALLA if talla is None or pd.isna(talla) else CON_TALLA
        info = self.escenario(clave)
        modelo = self.modelos[clave]
        X = self._tabla([variables], info["variables"])
        probabilidad = float(modelo.predict_proba(X)[0, 1])
        cortes = info["niveles_riesgo"]
        nivel = self._nivel(probabilidad, cortes)
        referencia = self.referencias["escenarios"][clave]

        faltantes = [catalogo.ETIQUETAS[v] for v in info["variables"] if pd.isna(X[v].iloc[0]) and v not in no_aplica]
        resultado = {
            "probabilidad": probabilidad,
            "nivel": nivel,
            "modelo": clave,
            "usa_talla_madre": clave == CON_TALLA,
            "cortes": {"medio": cortes["bajo_menor_que"], "alto": cortes["alto_desde"]},
            "de_cada_100": round(referencia["niveles"][nivel]),
            "prevalencia": referencia["prevalencia"],
            "recomendacion": RECOMENDACIONES[nivel],
            "datos_usados": len(info["variables"]) - len(faltantes),
            "datos_totales": len(info["variables"]),
            "faltantes": faltantes,
            "factores_suben": [],
            "factores_bajan": [],
        }
        if explicar:
            resultado["factores_suben"], resultado["factores_bajan"] = self._factores(modelo, X)
        return resultado

    def _factores(self, modelo, X: pd.DataFrame) -> tuple[list, list]:
        """SHAP nativo de XGBoost: cuánto empuja cada respuesta el riesgo hacia arriba o hacia abajo."""
        matriz = xgb.DMatrix(X, enable_categorical=True)
        aportes = modelo.get_booster().predict(matriz, pred_contribs=True)[0][:-1]
        conocidos = []
        for variable, aporte in zip(X.columns, aportes):
            valor = X[variable].iloc[0]
            if pd.isna(valor) or abs(aporte) < UMBRAL_FACTOR:
                continue
            conocidos.append({"variable": variable, "nombre": catalogo.ETIQUETAS[variable],
                              "valor": catalogo.texto_valor(variable, float(valor)), "peso": float(aporte)})
        suben = sorted((f for f in conocidos if f["peso"] > 0), key=lambda f: -f["peso"])[:4]
        bajan = sorted((f for f in conocidos if f["peso"] < 0), key=lambda f: f["peso"])[:4]
        mayor = max((abs(f["peso"]) for f in suben + bajan), default=1.0)
        for f in suben + bajan:
            f["fuerza"] = float(np.clip(abs(f["peso"]) / mayor, 0.08, 1.0))
        return suben, bajan
