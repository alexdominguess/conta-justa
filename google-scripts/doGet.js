// Ponto de entrada de todos os GETs do Web App.
// Ex.: .../exec?action=listDespesas&key=...
// Lê e.parameter.action e repassa para a função certa:
//   "listDespesas" → listDespesas (ListDespesas.js)
//   "getAcerto"    → getAcerto    (ListDespesas.js)
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};

    checkKey(params.key);

    switch (params.action) {
      case "listDespesas":
        return listDespesas();
      case "getAcerto":
        return getAcerto();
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
  }
}
