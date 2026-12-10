# CreceSano

Aplicación web que estima el **riesgo de desnutrición crónica** en menores de 5 años con el modelo XGBoost entrenado en el notebook 06.
Funciona en tu computadora, sin internet. Es una herramienta para **priorizar, no para diagnosticar**.

## Cómo abrirla

Haz doble clic en **`Iniciar_app.bat`**. Se abre sola en el navegador en <http://localhost:8000>.
Para cerrarla, cierra la ventana negra.

## Qué tiene

| Pantalla | Para qué sirve |
|---|---|
| **Evaluar** | Un niño en 3 pasos. Muestra el porcentaje, el nivel (bajo, medio, alto), qué hacer y qué respuestas suben o bajan el riesgo. |
| **Varios niños** | Subes un CSV y obtienes la lista ordenada de mayor a menor riesgo, descargable. |
| **Sobre el modelo** | Cómo aprendió, qué tan bien funciona y sus límites. |

Solo son obligatorios 4 datos: edad, sexo, departamento y zona. Los demás mejoran la estimación.
Si se ingresa la talla de la madre se usa el **modelo D** (16 variables); si no, el **modelo C** (15 variables).

## Arquitectura

```
5 app/
├── Iniciar_app.bat          arranque con doble clic
├── servidor/                backend (Python + FastAPI)
│   ├── main.py              rutas de la API y entrega de la web
│   ├── esquemas.py          valida las respuestas y las traduce a las variables del modelo
│   ├── predictor.py         carga el modelo, predice y explica (SHAP)
│   ├── lote.py              evaluación de un CSV
│   ├── catalogo.py          códigos de la ENDES y sus nombres
│   └── config.py            rutas
├── web/                     interfaz (HTML, CSS y JavaScript, sin librerías externas)
│   ├── index.html
│   ├── css/estilos.css
│   └── js/                  un archivo por pantalla
├── datos/referencias.json   cifras de prueba que muestra la app
├── herramientas/            genera referencias.json
└── tests/                   pruebas automáticas
```

El recorrido de una evaluación:

```
formulario  →  /api/evaluar  →  esquemas (valida y traduce)  →  predictor (XGBoost de "4 modelo")  →  resultado en pantalla
```

La app **no entrena**: solo lee los modelos guardados en `4 modelo/`.

## Para desarrollar

Todos los comandos se ejecutan desde la carpeta principal del proyecto.

Instalar dependencias:

```powershell
venv_ia1/Scripts/python.exe -m pip install -r "5 app/requirements.txt"
```

Correr las pruebas (comprueban que la app predice igual que el notebook; tardan cerca de un minuto):

```powershell
venv_ia1/Scripts/python.exe -m unittest discover -s "5 app/tests" -v
```

Si vuelves a entrenar el modelo, actualiza las cifras que muestra la app:

```powershell
venv_ia1/Scripts/python.exe "5 app/herramientas/generar_referencias.py"
```
