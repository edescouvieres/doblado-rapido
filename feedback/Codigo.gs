/** @OnlyCurrentDoc  Este permiso alcanza solo a la planilla donde vive el código. */
// Recibe las respuestas de "¿Te resultó?" (pestaña Respuestas) y el uso anónimo (pestaña Uso).
// Se pega en la planilla: Extensiones > Apps Script. Después: Implementar > Aplicación web,
// "Ejecutar como: yo" y "Acceso: cualquier usuario".
const COLUMNAS = ['fecha', 'prenda', 'lugar', 'resulto', 'paso', 'comentario', 'version'];
const COLUMNAS_USO = ['fecha', 'sesion', 'evento', 'prenda', 'lugar', 'version'];

function doPost(e) {
  const candado = LockService.getScriptLock();
  try {
    candado.waitLock(10000);
    const datos = JSON.parse(e.postData.contents);
    if (datos.evento) {
      const prendaOk = datos.evento === 'entro' ? !datos.prenda : /^[a-z-]{1,30}$/.test(datos.prenda);
      if (!['entro', 'abrio', 'termino'].includes(datos.evento) || !prendaOk || !/^[a-z0-9]{8}$/.test(datos.sesion)) throw new Error('datos');
      agregar('Uso', COLUMNAS_USO, datos);
    } else {
      if (!['sí', 'no'].includes(datos.resulto) || !/^[a-z-]{1,30}$/.test(datos.prenda)) throw new Error('datos');
      agregar('Respuestas', COLUMNAS, datos);
    }
    return responder({ ok: true });
  } catch (error) {
    return responder({ ok: false });
  } finally {
    candado.releaseLock();
  }
}

function agregar(pestana, columnas, datos) {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const hoja = libro.getSheetByName(pestana) || libro.insertSheet(pestana);
  if (hoja.getLastRow() === 0) hoja.appendRow(columnas);
  hoja.appendRow(columnas.map(c => c === 'fecha' ? new Date() : limpiar(datos[c])));
}

// Corta textos largos y evita que un comentario se ejecute como fórmula
function limpiar(valor) {
  const texto = String(valor ?? '').slice(0, 300);
  return /^[=+\-@]/.test(texto) ? "'" + texto : texto;
}

function responder(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}
