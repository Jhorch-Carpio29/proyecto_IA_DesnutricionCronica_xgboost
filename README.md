# Clasificación de desnutrición crónica infantil con XGBoost (ENDES 2025)

Proyecto del curso IS-484 Inteligencia Artificial I (UNSCH). Con datos de la ENDES 2025 (INEI) se estima qué niños menores
de 5 años tienen mayor riesgo de desnutrición crónica (puntaje Z de talla para la edad menor que −2), y se usa el modelo
en una aplicación web. Es una herramienta de **tamizaje y priorización, no un diagnóstico**.

## Carpetas, en orden

| Carpeta | Contenido |
|---|---|
| `1 datos/` | Archivos originales de la ENDES 2025 con sus diccionarios |
| `2 notebooks/` | El análisis paso a paso |
| `3 datos_procesados/` | Tablas que generan los notebooks |
| `4 modelo/` | Modelos entrenados y sus métricas |
| `5 app/` | Aplicación web ([cómo usarla](5%20app/README.md)) |

## Notebooks

| Notebook | Qué hace | Genera |
|---|---|---|
| `01_Integracion_Dimensiones` | Une los módulos de la ENDES | `dataset_integrado_crudo.csv` |
| `02_EDA_Datos_Crudos` | Explora los datos sin limpiar | |
| `03_Limpieza_de_Datos` | Versión larga de la limpieza (trabajo previo) | |
| `05_Tratamiento_de_Datos_Completo` | **Tratamiento de datos definitivo** | `dataset_limpio_final.csv` |
| `06_Entrenamiento_XGBoost` | **Entrenamiento, prueba y métricas** | todo `4 modelo/` |

## Resultados principales

18 023 niños; entrenamiento con 14 421 y prueba con 3 602 de conglomerados distintos.

| Modelo | Variables | AUROC | AUPRC | Uso |
|---|---|---|---|---|
| A | 42 | 0.815 | 0.405 | Referencia con todos los datos |
| B | 38 | 0.791 | 0.376 | Sin variables que requieren instrumentos |
| C | 15 | 0.791 | 0.380 | App, sin talla de la madre |
| D | 16 | 0.807 | 0.404 | App, con talla de la madre |

## Abrir la aplicación

Doble clic en `5 app/Iniciar_app.bat`.
