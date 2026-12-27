/** @OnlyCurrentDoc  Este permiso alcanza solo a la planilla donde vive el código. */
// Recibe las respuestas de "¿Te resultó?" y agrega una fila por cada una.
// Se pega en la planilla: Extensiones > Apps Script. Después: Implementar > Aplicación web,
// "Ejecutar como: yo" y "Acceso: cualquier usuario".
const COLUMNAS = ['fecha', 'prenda', 'lugar', 'resulto', 'paso', 'comentario', 'version'];

function doPost(e) {
  const candado = LockService.getScriptLock();
  try {
    candado.waitLock(10000);
    const datos = JSON.parse(e.postData.contents);
    if (!['sí', 'no'].includes(datos.resulto) || !/^[a-z-]{1,30}$/.test(datos.prenda)) throw new Error('datos');
    const libro = SpreadsheetApp.getActiveSpreadsheet();
    const hoja = libro.getSheetByName('Respuestas') || libro.insertSheet('Respuestas');
    if (hoja.getLastRow() === 0) hoja.appendRow(COLUMNAS);
    hoja.appendRow(COLUMNAS.map(c => c === 'fecha' ? new Date() : limpiar(datos[c])));
    return responder({ ok: true });
  } catch (error) {
    return responder({ ok: false });
  } finally {
    candado.releaseLock();
  }
}

// Corta textos largos y evita que un comentario se ejecute como fórmula
function limpiar(valor) {
  const texto = String(valor ?? '').slice(0, 300);
  return /^[=+\-@]/.test(texto) ? "'" + texto : texto;
}

function responder(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}
