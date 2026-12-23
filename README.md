# Conta Justa

App web para registrar e acompanhar despesas compartilhadas de um casal (Alex e Samya). O front-end é uma página estática (HTML, CSS e JavaScript), pensada para uso no celular, e os dados ficam em uma planilha do Google Sheets, acessada por um Web App do Google Apps Script.

## Funcionalidades

- **Novo:** lança uma despesa com valor, descrição, categoria e quem pagou.
  - O valor usa máscara de centavos: digitar `111052` resulta em `1.110,52`.
- **Relatório:** lista as despesas lançadas, da mais recente para a mais antiga, com o total e a quantidade.
  - Cada item tem uma lixeira para excluir o lançamento, com confirmação.
- **Dashboard:** total gasto por categoria, em barras.
- **Acerto:** mostra quem deve pagar a quem, por exemplo "Alex deve pagar R$ 1.329,11 à Samya".
  - Lê o Delta do sumário "Total a Pagar" da planilha (célula `K5` da aba Despesas, que é a origem da mescla K5:L5). Positivo: Alex paga à Samya. Negativo: Samya paga ao Alex.
  - Com diferença de até R$ 1, mostra "Tudo quitado".

## Estrutura do projeto

```
.
├── index.html            Estrutura da página
├── manifest.json         Configuração do app instalável (PWA)
├── css/
│   └── style.css         Estilos
├── js/
│   └── app.js            Lógica do app (telas, chamadas ao script)
├── assets/
│   └── icons/            Ícones do app
└── google-scripts/       Código que roda no Google Apps Script
    ├── AddDespesas.js
    ├── ListDespesas.js
    ├── DeleteDespesas.js
    └── Auth.js
```

| Arquivo | O que faz |
| --- | --- |
| `index.html` | Estrutura da interface. |
| `css/style.css` | Estilos, incluindo tema claro e escuro. |
| `js/app.js` | Lógica do app: configurações, chamadas ao script e telas. |
| `google-scripts/AddDespesas.js` | `doPost`: ponto de entrada de todos os POSTs. Adiciona uma despesa, ou repassa para `deleteDespesa` quando recebe `action: "delete"`. |
| `google-scripts/ListDespesas.js` | `doGet`, `listDespesas` e `getAcerto`: devolvem as despesas e o delta do acerto em JSON. |
| `google-scripts/DeleteDespesas.js` | `deleteDespesa`: apaga uma linha da planilha, depois de conferir que ela é a despesa esperada. |
| `google-scripts/Auth.js` | `checkKey`: confere a chave de acesso enviada pelo app. |

Os arquivos de `google-scripts/` ficam todos no mesmo projeto do Apps Script e compartilham as funções entre si. Eles não são usados pelo site: só precisam ser colados no editor do Apps Script. Um projeto só pode ter um `doPost` e um `doGet`, por isso eles ficam como porta de entrada e chamam as demais funções.

## Como funciona

```
index.html  ──POST (lançar/excluir)──▶  doPost  ──▶ planilha "Despesas"
                  ◀──GET ?action=listDespesas── doGet  ──▶ planilha "Despesas"
```

### Estrutura da planilha

Aba chamada **Despesas**, com os dados a partir da **linha 8**:

| Coluna | Conteúdo |
| --- | --- |
| A | Descrição |
| F | Categoria |
| G | Pago por |
| I | Valor total |
| M | Registrado por |
| N | Data do lançamento (`dd/mm/aaaa`) |

Ao adicionar uma despesa, o script copia as colunas A:J da última linha preenchida para a próxima. Assim a formatação, as validações e as fórmulas da planilha são mantidas.

### Endpoints

Todos usam a mesma URL do Web App (`/exec`) e exigem a chave de acesso (`key`). Sem a chave certa, o script responde `Invalid key.` e não lê nem altera nada.

**Listar (GET)**

```
?action=listDespesas&key=SUA_CHAVE
→ { "success": true, "data": [ { "row": 8, "description": "...", "category": "...", "paidBy": "...", "totalExpense": 123.45 } ] }
```

**Acerto (GET)**

```
?action=getAcerto&key=SUA_CHAVE
→ { "success": true, "delta": 1329.11 }
```

**Adicionar (POST, corpo em JSON)**

```json
{ "key": "SUA_CHAVE", "description": "Jantar", "category": "Restaurante", "paidBy": "Alex", "totalExpense": 123.45, "registeredBy": "Samya" }
```

**Excluir (POST, corpo em JSON)**

```json
{ "key": "SUA_CHAVE", "action": "delete", "row": 12, "description": "Jantar", "totalExpense": 123.45 }
```

A exclusão só acontece se a linha informada ainda tiver a mesma descrição e o mesmo valor. Se a planilha mudou desde que a lista foi carregada, o script recusa, para não apagar a despesa errada. A linha é removida por inteiro, e as de baixo sobem.

O POST é enviado com `Content-Type: text/plain`, porque o Apps Script não responde ao preflight de CORS. O corpo continua sendo JSON.

## Instalação

1. Abra a planilha, vá em **Extensões → Apps Script** e crie os arquivos `AddDespesas`, `ListDespesas`, `DeleteDespesas` e `Auth`, colando o conteúdo dos `.js` da pasta `google-scripts/`.
2. Defina a chave de acesso: **Configurações do projeto (engrenagem) → Propriedades do script → Adicionar propriedade**, com o nome `APP_KEY` e uma senha longa e aleatória como valor. A chave não fica escrita no código.
3. Clique em **Implantar → Nova implantação → App da Web**:
   - **Executar como:** você.
   - **Quem pode acessar:** qualquer pessoa.
4. Copie a URL terminada em `/exec`.
5. Abra o `index.html` no celular (ou hospede o projeto, por exemplo no GitHub Pages). Na primeira abertura, a tela de configurações aparece sozinha: informe a URL, a chave e quem é você.

## Instalar no celular (tela cheia)

O app é instalável (PWA) e, depois de instalado, abre em tela cheia, sem a barra de endereço. Para isso o site precisa estar em `https://` (por exemplo, no GitHub Pages).

- **Android (Chrome):** abra o site, toque no menu ⋮ → **Instalar app** (ou **Adicionar à tela inicial**).
- **iPhone (Safari):** abra o site, toque em Compartilhar → **Adicionar à Tela de Início**.

Faça isso abrindo o link direto no Chrome ou no Safari, e não de dentro de outro app (como o WhatsApp). Depois de instalado, configure o app (URL, chave e nome) pelo ícone da tela inicial. As configurações ficam guardadas no navegador do aparelho.

Arquivos usados: `manifest.json` e os ícones da pasta `assets/icons/` (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png` e `apple-touch-icon.png`).

## Atualizar o código do script

Salvar o código no editor do Apps Script **não** atualiza o Web App. Depois de qualquer alteração nos `.js` de `google-scripts/`:

**Implantar → Gerenciar implantações → editar (lápis) → Versão: Nova versão → Implantar.**

Dessa forma a URL continua a mesma. Criar uma *Nova implantação* gera uma URL diferente, e aí é preciso atualizar a URL nas configurações do app, em cada celular.

## Configuração do app

Toque na engrenagem, no canto do cabeçalho, para abrir as configurações. Elas ficam guardadas no `localStorage` do navegador, só naquele aparelho, e **não** vão para o código nem para o repositório:

| Campo | Para que serve |
| --- | --- |
| URL do script | Endereço do Web App (`.../exec`). |
| Chave de acesso | Mesmo valor da propriedade `APP_KEY` do Apps Script. |
| Quem é você neste celular | Nome gravado na coluna "Registrado por". Não limita quem pagou: cada um pode lançar despesas pagas pelo outro. |

Há também a opção **Tema** (Automático, Claro ou Escuro). Ela é aplicada na hora, guardada no aparelho e não depende do botão de salvar. "Automático" segue a configuração de tema do sistema do celular, e não a do navegador.

Ao tocar em **Salvar e testar**, o app faz uma chamada de teste ao script e só guarda os dados se ela funcionar. Se as configurações estiverem vazias, o app abre direto nessa tela.

Cada celular precisa ser configurado uma vez. Se você limpar os dados do site no navegador, ou trocar de aparelho, é preciso configurar de novo.

Para trocar a chave: altere `APP_KEY` nas propriedades do script e atualize a chave nas configurações de cada celular.

As categorias e as opções de "Pago por" ficam no formulário do `index.html`.

## Problemas comuns

| Sintoma | Causa provável |
| --- | --- |
| `Missing required fields.` ao excluir | A implantação ainda roda o `doPost` antigo. Crie uma nova versão. |
| `Invalid row.` ao excluir | A lista não devolveu o campo `row`. O `ListDespesas.js` da implantação está desatualizado. |
| `The sheet changed. Reload the list and try again.` | A linha mudou desde que o relatório foi carregado, ou o relatório lê de uma implantação diferente da do envio. Abra o relatório de novo. |
| Relatório ou dashboard sem carregar | Falta o `doGet`, ou a implantação não está com acesso para "qualquer pessoa". |
| Erro de rede ao enviar | Implantação sem acesso público, ou URL errada nas configurações do app. |
| `Invalid key.` | A chave do app é diferente da propriedade `APP_KEY` do script. |
| `APP_KEY is not set in Script Properties.` | Falta criar a propriedade `APP_KEY` nas propriedades do script. |

## Limitações

- A proteção é uma chave única compartilhada, não um login por pessoa. Quem tiver a URL e a chave consegue ler, lançar e excluir despesas. Se a chave vazar, troque `APP_KEY` no script.
- A chave trafega na URL das chamadas de leitura (GET). Isso é seguro na conexão (HTTPS), mas ela pode aparecer em históricos de rede. Trate-a como uma senha comum.
- A coluna da data é gravada como texto no formato `dd/mm/aaaa`.
