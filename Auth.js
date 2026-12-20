// Confere a chave de acesso enviada pelo app.
// A chave esperada fica nas Propriedades do script (não no código):
// Configurações do projeto → Propriedades do script → APP_KEY
function checkKey(key) {
  const expected = PropertiesService
    .getScriptProperties()
    .getProperty("APP_KEY");

  if (!expected) {
    throw new Error("APP_KEY is not set in Script Properties.");
  }

  if (String(key || "") !== expected) {
    throw new Error("Invalid key.");
  }
}
