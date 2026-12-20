function doPost(e) {
  // Evita que dois envios simultâneos gravem na mesma linha
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(30000);

    const data = JSON.parse(e.postData.contents);

    checkKey(data.key);

    // Exclusão de uma despesa existente
    if (data.action === "delete") {
      return deleteDespesa(data);
    }

    // Validação
    if (!data.description || !data.category || !data.paidBy || data.totalExpense == null) {
      throw new Error("Missing required fields.");
    }

    const sheet = SpreadsheetApp
      .getActiveSpreadsheet()
      .getSheetByName("Despesas");

    const startRow = 8;

    // Lê a coluna A onde você grava a descrição
    const values = sheet.getRange("A8:A").getValues();

    let lastUsedRow = startRow - 1;

    for (let i = 0; i < values.length; i++) {
      const value = String(values[i][0]).trim();

      if (value !== "") {
        lastUsedRow = startRow + i;
      }
    }

    const nextRow = lastUsedRow + 1;

    // Copia a linha anterior inteira para manter:
    // - formatação
    // - merges
    // - dropdowns
    // - validações
    // - fórmulas
    if (lastUsedRow >= startRow) {
      sheet
        .getRange(lastUsedRow, 1, 1, 10) // A:J
        .copyTo(sheet.getRange(nextRow, 1, 1, 10));
    }

    // Limpa os campos editáveis
    sheet.getRange(nextRow, 1).clearContent(); // Descrição
    sheet.getRange(nextRow, 6).clearContent(); // Categoria
    sheet.getRange(nextRow, 7).clearContent(); // Pago por
    sheet.getRange(nextRow, 9).clearContent(); // Valor

    // Preenche os dados
    sheet.getRange(nextRow, 1).setValue(data.description);
    sheet.getRange(nextRow, 6).setValue(data.category);
    sheet.getRange(nextRow, 7).setValue(data.paidBy);
    sheet.getRange(nextRow, 9).setValue(Number(data.totalExpense));
    sheet.getRange(nextRow, 13).setValue(data.registeredBy);
    sheet.getRange(nextRow, 14).setValue(new Date().toLocaleDateString('en-GB'));

    SpreadsheetApp.flush();

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        row: nextRow,
        message: "Expense added successfully."
      }))
      .setMimeType(ContentService.MimeType.JSON);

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
