// Ponto de entrada para requisições GET do Web App.
// Ex.: .../exec?action=listDespesas
function doGet(e) {
  const action = e && e.parameter ? e.parameter.action : "";

  if (action === "listDespesas" || action === "getAcerto") {
    try {
      checkKey(e.parameter.key);
    } catch (err) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: err.message
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    return action === "getAcerto" ? getAcerto() : listDespesas(e);
  }

  return ContentService
    .createTextOutput(JSON.stringify({
      success: false,
      error: "Unknown action."
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

function listDespesas(e) {
  try {
    const sheet = SpreadsheetApp
      .getActiveSpreadsheet()
      .getSheetByName("Despesas");

    const lastRow = sheet.getLastRow();

    if (lastRow < 8) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          data: []
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const values = sheet
      .getRange(8, 1, lastRow - 7, 13)
      .getValues(); 

    const data = values
      // Guarda o número real da linha na planilha (começa na linha 8)
      .map((row, i) => ({ row: row, sheetRow: 8 + i }))
      // Ignora linhas onde "Despesa Total" (coluna I) está vazia
      .filter(item => item.row[8] !== "" && item.row[8] !== null)
      .map(item => ({
        row: item.sheetRow,
        description: item.row[0],
        category: item.row[5],
        paidBy: item.row[6],
        totalExpense: item.row[8],
      }));

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        data: data
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: err.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
// Lê o sumário "Total a Pagar" da aba Despesas (J2:L5).
// O Delta fica em K5, que é a célula de origem da mescla K5:L5.
// Positivo = Alex paga à Samya; negativo = Samya paga ao Alex.
function getAcerto() {
  try {
    const sheet = SpreadsheetApp
      .getActiveSpreadsheet()
      .getSheetByName("Despesas");

    const raw = sheet.getRange("K5").getValue();

    // Number("") dá 0, então célula vazia precisa ser recusada à parte
    if (raw === "" || raw === null) {
      throw new Error("Delta (K5) is empty.");
    }

    const delta = Number(raw);

    if (typeof raw === "boolean" || isNaN(delta)) {
      throw new Error("Delta (K5) is not a number: " + raw);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        delta: delta
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: err.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
