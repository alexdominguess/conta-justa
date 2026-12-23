// Ponto de entrada de todos os POSTs do Web App.
// Lê data.action e repassa para a função certa:
//   "add" (ou sem action) → addDespesa    (AddDespesas.js)
//   "delete"              → deleteDespesa (DeleteDespesas.js)
function doPost(e) {
  // Evita que dois envios simultâneos gravem na mesma linha
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(30000);

    const data = JSON.parse(e.postData.contents);

    checkKey(data.key);

    // O app não manda action ao lançar uma despesa, então vazio = "add"
    const action = data.action || "add";

    switch (action) {
      case "add":
        return addDespesa(data);
      case "delete":
        return deleteDespesa(data);
      default:
        throw new Error("Unknown action.");
    }

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: err.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
