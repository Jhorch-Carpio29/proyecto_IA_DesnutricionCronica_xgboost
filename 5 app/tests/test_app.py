"""Comprueba que la app predice exactamente igual que el notebook y que la API responde bien.

Ejecutar desde la carpeta del proyecto:
    venv_ia1/Scripts/python.exe -m unittest discover -s "5 app/tests" -v
"""
import sys
import unittest
from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient
from sklearn.metrics import roc_auc_score

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from servidor import config, lote  # noqa: E402
from servidor.main import app, predictor  # noqa: E402

cliente = TestClient(app)
MINIMO = {"edad_meses": 20, "sexo": "nina", "departamento": 5, "area": "rural"}


class IgualQueElNotebook(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        datos = pd.read_csv(config.DATOS / "dataset_limpio_final.csv")
        cls.test = datos[datos.particion == "test"].reset_index(drop=True)
        cls.notebook = pd.read_csv(config.MODELOS / "metricas_escenarios_test.csv", index_col=0, encoding="utf-8-sig")

    def _auroc(self, quitar_talla):
        filas = self.test.to_dict("records")
        if quitar_talla:
            filas = [{**f, "talla_madre_x10": None} for f in filas]
        else:   # solo quienes tienen talla usan el modelo D
            filas = [f for f in filas if not pd.isna(f["talla_madre_x10"])]
        p = [predictor.evaluar(f, explicar=False)["probabilidad"] for f in filas]
        return roc_auc_score([f["desnutricion_cronica"] for f in filas], p), len(filas)

    def test_modelo_sin_talla(self):
        auroc, _ = self._auroc(quitar_talla=True)
        self.assertAlmostEqual(auroc, self.notebook.loc["C", "AUROC"], places=4)

    def test_modelo_con_talla(self):
        auroc, n = self._auroc(quitar_talla=False)
        self.assertAlmostEqual(auroc, self.notebook.loc["D", "AUROC"], delta=0.0001 if n == len(self.test) else 0.01)

    def test_el_formulario_traduce_bien(self):
        """Respuestas del formulario -> mismas variables -> misma probabilidad que usando los datos de la encuesta."""
        entrada = {"edad_meses": 14, "sexo": "nino", "departamento": 9, "area": "rural", "peso_nacer_g": 2400, "tamano_nacer": 4,
                   "meses_lactancia": 14, "intervalo_meses": 24, "nivel_educativo": 1, "controles_prenatales": 5, "talla_madre_cm": 145,
                   "altitud_msnm": 3600, "material_piso": 11, "servicio_higienico": 23, "combustible": 8, "personas_hogar": 7, "dormitorios": 2}
        directo = {"edad_meses": 14, "nino_mujer": 0, "departamento": 9, "area_rural": 1, "peso_nacer_g": 2400, "tamano_percibido_nacer": 4,
                   "meses_lactancia": 14, "intervalo_nac_previo_meses": 24, "nivel_educativo_madre": 1, "visitas_prenatales": 5,
                   "talla_madre_x10": 1450, "altitud_msnm": 3600, "material_piso": 11, "tipo_servicio_higienico": 23,
                   "combustible_cocinar": 8, "hacinamiento": 3.5}
        respuesta = cliente.post("/api/evaluar", json=entrada).json()
        self.assertAlmostEqual(respuesta["probabilidad"], predictor.evaluar(directo)["probabilidad"], places=6)
        self.assertEqual(respuesta["nivel"], "alto")


class Api(unittest.TestCase):
    def test_solo_datos_obligatorios(self):
        r = cliente.post("/api/evaluar", json=MINIMO)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["modelo"], "C")
        self.assertTrue(0 < r.json()["probabilidad"] < 1)
        self.assertIn("Peso al nacer", r.json()["faltantes"])

    def test_rechaza_datos_imposibles(self):
        for malo in ({"edad_meses": 80}, {"departamento": 30}, {"meses_lactancia": 30}, {"combustible": 96}):
            self.assertEqual(cliente.post("/api/evaluar", json={**MINIMO, **malo}).status_code, 422, malo)

    def test_plantilla_se_puede_evaluar(self):
        r = cliente.post("/api/lote", json={"csv": cliente.get("/api/plantilla").text}).json()
        self.assertEqual(len(r["resultados"]), len(lote.EJEMPLOS))
        self.assertEqual(r["errores"], [])

    def test_csv_con_punto_y_coma_y_fila_mala(self):
        texto = "edad_meses;sexo;departamento;area\n12;Niña;Áncash;Rural\n99;nino;Lima;urbano\n"
        r = cliente.post("/api/lote", json={"csv": texto}).json()
        self.assertEqual(len(r["resultados"]), 1)
        self.assertEqual(r["errores"][0]["fila"], 3)

    def test_csv_hecho_en_excel(self):
        """Coma decimal, palabras alternativas y filas vacías al final."""
        texto = "edad_meses;sexo;departamento;area;talla_madre_cm\n12;Femenino;Lima;Urbana;150,5\n;;;;\n"
        r = cliente.post("/api/lote", json={"csv": texto}).json()
        self.assertEqual(r["errores"], [])
        self.assertEqual(len(r["resultados"]), 1)

    def test_errores_en_espanol(self):
        r = cliente.post("/api/evaluar", json={**MINIMO, "peso_nacer_g": 100})
        self.assertEqual(r.json()["detail"], "Peso al nacer: el mínimo es 500.0.")

    def test_primer_hijo_no_es_dato_faltante(self):
        r = cliente.post("/api/evaluar", json={**MINIMO, "primer_hijo": True}).json()
        self.assertNotIn("Tiempo desde el hermano anterior", r["faltantes"])

    def test_csv_sin_columnas(self):
        self.assertEqual(cliente.post("/api/lote", json={"csv": "a,b\n1,2\n"}).status_code, 400)

    def test_paginas(self):
        for ruta in ("/", "/js/app.js", "/css/estilos.css", "/api/catalogo", "/api/modelo"):
            self.assertEqual(cliente.get(ruta).status_code, 200, ruta)


if __name__ == "__main__":
    unittest.main()
