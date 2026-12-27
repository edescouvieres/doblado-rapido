# Doblado rápido

Guía visual en 3D de técnicas rápidas para doblar y guardar ropa, paso a paso y con las dos manos.

**Probar:** https://edescouvieres.github.io/doblado-rapido/

## Archivos

- `index.html`: pantallas y estilos.
- `prendas.js`: catálogo. Contorno, pasos, textos y formas de guardar de cada prenda.
- `app.js`: motor 3D (tela, manos, guardado) e interfaz. Usa [three.js](https://threejs.org/).
- `feedback/Codigo.gs`: Apps Script que recibe el "¿Te resultó?" en una planilla de Google.

No tiene compilación. Para probarla en el computador: `python3 -m http.server` y abrir `http://localhost:8000`.

## Opiniones

Se guarda prenda, lugar, si resultó, el paso donde la persona se perdió y un comentario opcional. No se pide nombre, correo ni cuenta.
