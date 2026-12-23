// Apaga a linha informada, mas só se ela ainda for a mesma despesa que o app
// mostrou (confere descrição e valor). Chamada de dentro do doPost
// (doPost.js), que já confere a chave e segura o lock.
function deleteDespesa(data) {
  const startRow = 8;
  const row = Number(data.row);

  if (!Number.isInteger(row) || row < startRow) {
    throw new Error("Invalid row.");
  }

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName("Despesas");

  if (row > sheet.getLastRow()) {
    throw new Error("Row not found. Reload the list.");
  }

  const description = String(sheet.getRange(row, 1).getValue()).trim();
  const total = Number(sheet.getRange(row, 9).getValue());

  const sameDescription = description === String(data.description).trim();
  const sameTotal = Math.abs(total - Number(data.totalExpense)) < 0.005;

  if (!sameDescription || !sameTotal) {
    throw new Error("The sheet changed. Reload the list and try again.");
  }

  sheet.deleteRow(row);
  SpreadsheetApp.flush();

  return ContentService
    .createTextOutput(JSON.stringify({
      success: true,
      message: "Expense deleted successfully."
    }))
    .setMimeType(ContentService.MimeType.JSON);
}
