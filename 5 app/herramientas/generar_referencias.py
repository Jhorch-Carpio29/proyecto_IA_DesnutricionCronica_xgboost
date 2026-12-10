"""Calcula, con los niños de test, las cifras que la app muestra junto a cada resultado.

Ejecutar cada vez que se vuelva a entrenar el modelo (notebook 06):
    venv_ia1/Scripts/python.exe "5 app/herramientas/generar_referencias.py"
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.metrics import average_precision_score, roc_auc_score

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from servidor import config  # noqa: E402

conf = json.loads((config.MODELOS / "config_modelo.json").read_text(encoding="utf-8"))
datos = pd.read_csv(config.DATOS / "dataset_limpio_final.csv")
test = datos[datos.particion == "test"].reset_index(drop=True)
y = test["desnutricion_cronica"].astype(int).to_numpy()

salida = {"datos": {"ninos_total": len(datos), "ninos_entrenamiento": int((datos.particion == "train").sum()), "ninos_prueba": len(test)},
          "escenarios": {}}
for clave in ("C", "D"):
    info = conf["escenarios"][clave]
    X = test[info["variables"]].copy()
    for v in info["variables"]:
        if v in conf["categorias"]:
            X[v] = pd.Categorical(X[v], categories=conf["categorias"][v])
    modelo = xgb.XGBClassifier()
    modelo.load_model(config.MODELOS / f"modelo_{clave}.json")
    p = modelo.predict_proba(X)[:, 1]
    cortes = info["niveles_riesgo"]
    nivel = np.where(p >= cortes["alto_desde"], "alto", np.where(p < cortes["bajo_menor_que"], "bajo", "medio"))
    alerta = p >= info["umbral_tamizaje"]
    salida["escenarios"][clave] = {
        "prevalencia": round(100 * y.mean(), 1),
        "niveles": {n: round(100 * y[nivel == n].mean(), 1) for n in ("bajo", "medio", "alto")},
        "reparto": {n: round(100 * (nivel == n).mean(), 1) for n in ("bajo", "medio", "alto")},
        "auroc": round(float(roc_auc_score(y, p)), 3),
        "auprc": round(float(average_precision_score(y, p)), 3),
        "sensibilidad": round(100 * float(alerta[y == 1].mean()), 1),
        "precision": round(100 * float(y[alerta].mean()), 1),
    }

config.REFERENCIAS.parent.mkdir(exist_ok=True)
config.REFERENCIAS.write_text(json.dumps(salida, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(salida, ensure_ascii=False, indent=2))
