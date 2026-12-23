// ---------- Configurações (guardadas só neste aparelho) ----------
const STORAGE_KEYS = {
  url: "appsScriptUrl",
  key: "appKey",
  user: "registeredBy",
};

function loadSettings() {
  try {
    return {
      url: localStorage.getItem(STORAGE_KEYS.url) || "",
      key: localStorage.getItem(STORAGE_KEYS.key) || "",
      user: localStorage.getItem(STORAGE_KEYS.user) || "",
    };
  } catch (e) {
    return { url: "", key: "", user: "" };
  }
}

function saveSettings(cfg) {
  localStorage.setItem(STORAGE_KEYS.url, cfg.url);
  localStorage.setItem(STORAGE_KEYS.key, cfg.key);
  localStorage.setItem(STORAGE_KEYS.user, cfg.user);
}

let settings = loadSettings();

// ---------- Tema (auto | light | dark) ----------
function getTheme() {
  try {
    const t = localStorage.getItem("theme");
    return t === "light" || t === "dark" ? t : "auto";
  } catch (e) {
    return "auto";
  }
}

function applyTheme(theme) {
  if (theme === "light" || theme === "dark") {
    document.documentElement.dataset.theme = theme;
  } else {
    delete document.documentElement.dataset.theme;
  }
  try {
    localStorage.setItem("theme", theme);
  } catch (e) {}
}

function isConfigured(cfg) {
  return Boolean(cfg.url && cfg.key && cfg.user);
}

// ---------- Chamadas ao Apps Script ----------
// text/plain evita o preflight CORS, que o Apps Script não suporta
async function apiPost(payload, cfg) {
  cfg = cfg || settings;
  const response = await fetch(cfg.url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(Object.assign({ key: cfg.key }, payload)),
  });
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error || "Erro desconhecido");
  }
  return result;
}

async function apiList(cfg) {
  cfg = cfg || settings;
  const url =
    cfg.url + "?action=listDespesas&key=" + encodeURIComponent(cfg.key);
  const response = await fetch(url, { method: "GET" });
  const result = await response.json();
  if (!result.success || !Array.isArray(result.data)) {
    throw new Error(result.error || "Resposta inválida");
  }
  return result.data;
}

async function apiAcerto(cfg) {
  cfg = cfg || settings;
  const url =
    cfg.url + "?action=getAcerto&key=" + encodeURIComponent(cfg.key);
  const response = await fetch(url, { method: "GET" });
  const result = await response.json();
  if (!result.success || typeof result.delta !== "number") {
    throw new Error(result.error || "Resposta inválida");
  }
  return result.delta;
}

const form = document.getElementById("expenseForm");
const submitBtn = document.getElementById("submitBtn");
const toast = document.getElementById("toast");
const toastMsg = document.getElementById("toastMsg");
const toastIcon = document.getElementById("toastIcon");
const tabButtons = document.querySelectorAll(".tab-button");
const views = document.querySelectorAll(".view");
const headerSubtitle = document.getElementById("headerSubtitle");
const reportStatus = document.getElementById("reportStatus");
const reportList = document.getElementById("reportList");
const reportSummary = document.getElementById("reportSummary");
const reportTotal = document.getElementById("reportTotal");
const reportCount = document.getElementById("reportCount");
const dashboardStatus = document.getElementById("dashboardStatus");
const dashboardCharts = document.getElementById("dashboardCharts");
const settleStatus = document.getElementById("settleStatus");
const settleMessage = document.getElementById("settleMessage");

let cachedReportData = null;
let toastTimer = null;

function showToast(type, message) {
  clearTimeout(toastTimer);
  toast.className = "toast visible " + type;
  toastIcon.dataset.icon = type === "success" ? "✓" : "✕";
  toastMsg.textContent = message;
  toastTimer = setTimeout(hideToast, 3000);
}

function hideToast() {
  toast.className = "toast";
}

function setLoading(loading) {
  if (loading) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span>Enviando…';
  } else {
    submitBtn.disabled = false;
    submitBtn.textContent = "Registrar despesa";
  }
}

// Máscara de valor: os dígitos digitados são centavos (111052 -> 1.110,52)
const expenseTotalInput = document.getElementById("expenseTotal");

expenseTotalInput.addEventListener("input", function () {
  const digits = expenseTotalInput.value.replace(/\D/g, "");
  if (!digits) {
    expenseTotalInput.value = "";
    return;
  }
  expenseTotalInput.value = (parseInt(digits, 10) / 100).toLocaleString(
    "pt-BR",
    { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  );
});

// "1.110,52" -> 1110.52
function parseMaskedValue(text) {
  return parseFloat(text.replace(/\./g, "").replace(",", "."));
}

function formatCurrency(value) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function renderReportRows(items) {
  reportList.innerHTML = "";

  // Mais recentes primeiro
  items
    .slice()
    .reverse()
    .forEach(function (item) {
      const row = document.createElement("div");
      row.className = "item";

      const paidBy = item.paidBy || "";
      const avatar = document.createElement("div");
      avatar.className = "avatar" + (paidBy === "Samya" ? " alt" : "");
      avatar.textContent = paidBy ? paidBy.charAt(0).toUpperCase() : "?";

      const main = document.createElement("div");
      main.className = "item-main";

      const title = document.createElement("div");
      title.className = "item-title";
      title.textContent = item.description || "(sem descrição)";

      const sub = document.createElement("div");
      sub.className = "item-sub";
      sub.textContent = [item.category, paidBy]
        .filter(Boolean)
        .join(" · ");

      main.appendChild(title);
      main.appendChild(sub);

      const amount = document.createElement("div");
      amount.className = "item-amount";
      amount.textContent = formatCurrency(item.totalExpense || 0);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "delete-btn";
      deleteBtn.setAttribute("aria-label", "Excluir despesa");
      deleteBtn.innerHTML =
        '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" /></svg>';
      deleteBtn.addEventListener("click", function () {
        deleteExpense(item, row);
      });

      row.appendChild(avatar);
      row.appendChild(main);
      row.appendChild(amount);
      row.appendChild(deleteBtn);
      reportList.appendChild(row);
    });
}

async function deleteExpense(item, rowElement) {
  const label =
    (item.description || "(sem descrição)") +
    " — " +
    formatCurrency(item.totalExpense || 0);

  if (!confirm("Excluir esta despesa?\n\n" + label)) return;

  rowElement.classList.add("removing");

  try {
    await apiPost({
      action: "delete",
      row: item.row,
      description: item.description,
      totalExpense: item.totalExpense,
    });

    showToast("success", "Despesa excluída.");
  } catch (err) {
    rowElement.classList.remove("removing");
    showToast(
      "error",
      "Não foi possível excluir: " +
        (err && err.message ? err.message : err),
    );
    return;
  }

  // Recarrega, pois os números das linhas mudam depois de uma exclusão
  cachedReportData = null;
  loadReport();
}

async function fetchData() {
  if (cachedReportData) return cachedReportData;
  cachedReportData = await apiList();
  return cachedReportData;
}

async function loadReport() {
  reportStatus.hidden = false;
  reportStatus.textContent = "Carregando despesas...";
  reportSummary.hidden = true;
  reportList.innerHTML = "";

  try {
    const data = await fetchData();

    if (!data.length) {
      reportStatus.textContent = "Nenhuma despesa cadastrada.";
      return;
    }

    const total = data.reduce(function (sum, item) {
      return sum + (parseFloat(item.totalExpense) || 0);
    }, 0);

    reportTotal.textContent = formatCurrency(total);
    reportCount.textContent =
      data.length + (data.length === 1 ? " despesa" : " despesas");
    reportSummary.hidden = false;
    reportStatus.hidden = true;

    renderReportRows(data);
  } catch (error) {
    reportStatus.textContent =
      "Não foi possível carregar o relatório neste momento.";
  }
}

async function loadDashboard() {
  dashboardStatus.hidden = false;
  dashboardStatus.textContent = "Carregando dados...";
  dashboardCharts.innerHTML = "";

  try {
    const data = await fetchData();

    if (!data.length) {
      dashboardStatus.textContent = "Nenhuma despesa cadastrada.";
      return;
    }

    const totals = {};
    data.forEach(function (item) {
      const cat = item.category || "Outros";
      totals[cat] =
        (totals[cat] || 0) + (parseFloat(item.totalExpense) || 0);
    });

    const entries = Object.entries(totals).sort(function (a, b) {
      return b[1] - a[1];
    });

    const maxVal = entries[0][1];

    dashboardStatus.hidden = true;

    const title = document.createElement("div");
    title.className = "chart-title";
    title.textContent = "Total por categoria";
    dashboardCharts.appendChild(title);

    const wrapper = document.createElement("div");
    wrapper.className = "bars";

    entries.forEach(function (entry, idx) {
      const cat = entry[0];
      const val = entry[1];
      const pct = (val / maxVal) * 100;

      const row = document.createElement("div");
      row.className = "bar-row";

      const labelRow = document.createElement("div");
      labelRow.className = "bar-label";
      const catSpan = document.createElement("span");
      catSpan.textContent = cat;
      const valSpan = document.createElement("span");
      valSpan.textContent = formatCurrency(val);
      labelRow.appendChild(catSpan);
      labelRow.appendChild(valSpan);

      const track = document.createElement("div");
      track.className = "bar-track";
      const bar = document.createElement("div");
      bar.className = "bar-fill";
      track.appendChild(bar);

      row.appendChild(labelRow);
      row.appendChild(track);
      wrapper.appendChild(row);

      setTimeout(
        function () {
          bar.style.width = pct + "%";
        },
        30 + idx * 50,
      );
    });

    dashboardCharts.appendChild(wrapper);
  } catch (error) {
    dashboardStatus.hidden = false;
    dashboardStatus.textContent =
      "Não foi possível carregar o dashboard neste momento.";
  }
}

// Delta (L5 da planilha): positivo = Alex paga à Samya; negativo = o inverso.
// Diferença de até R$ 1 conta como quitado.
async function loadSettle() {
  settleStatus.hidden = false;
  settleStatus.textContent = "Carregando acerto...";
  settleMessage.hidden = true;

  try {
    const delta = await apiAcerto();

    settleMessage.classList.remove("done");
    if (Math.abs(delta) <= 1) {
      settleMessage.textContent = "Tudo quitado";
      settleMessage.classList.add("done");
    } else if (delta > 0) {
      settleMessage.textContent =
        "Alex deve pagar " + formatCurrency(delta) + " à Samya";
    } else {
      settleMessage.textContent =
        "Samya deve pagar " + formatCurrency(-delta) + " ao Alex";
    }

    settleStatus.hidden = true;
    settleMessage.hidden = false;
  } catch (error) {
    settleStatus.textContent =
      "Não foi possível carregar o acerto neste momento. (" +
      (error && error.message ? error.message : error) +
      ")";
  }
}

function showView(targetView, subtitle) {
  tabButtons.forEach(function (tabButton) {
    tabButton.classList.toggle(
      "active",
      tabButton.dataset.view === targetView,
    );
  });

  views.forEach(function (view) {
    view.classList.toggle("active", view.id === targetView);
  });

  headerSubtitle.textContent = subtitle;
  window.scrollTo({ top: 0 });

  if (targetView === "reportView") {
    loadReport();
  } else if (targetView === "dashboardView") {
    loadDashboard();
  } else if (targetView === "settleView") {
    loadSettle();
  }
}

tabButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    // Sem configuração, só a tela de configurações pode ser usada
    if (!isConfigured(settings)) {
      openSettings();
      return;
    }
    showView(button.dataset.view, button.dataset.subtitle);
  });
});

// ---------- Tela de configurações ----------
const settingsBtn = document.getElementById("settingsBtn");
const settingsForm = document.getElementById("settingsForm");
const settingsNotice = document.getElementById("settingsNotice");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const cfgUrl = document.getElementById("cfgUrl");
const cfgKey = document.getElementById("cfgKey");
const toggleKey = document.getElementById("toggleKey");

function openSettings() {
  cfgUrl.value = settings.url;
  cfgKey.value = settings.key;
  cfgKey.type = "password";
  toggleKey.textContent = "Mostrar";

  settingsForm.registeredBy.value = settings.user;
  settingsForm.theme.value = getTheme();
  settingsNotice.hidden = isConfigured(settings);

  tabButtons.forEach(function (tabButton) {
    tabButton.classList.remove("active");
  });
  showView("settingsView", "Configurações deste aparelho");
}

function closeSettings() {
  const formTab = document.querySelector('[data-view="formView"]');
  showView("formView", formTab.dataset.subtitle);
}

settingsBtn.addEventListener("click", openSettings);

// O tema é aplicado e guardado na hora, sem precisar de "Salvar e testar"
document.querySelectorAll('input[name="theme"]').forEach(function (r) {
  r.addEventListener("change", function () {
    applyTheme(r.value);
  });
});

toggleKey.addEventListener("click", function () {
  const show = cfgKey.type === "password";
  cfgKey.type = show ? "text" : "password";
  toggleKey.textContent = show ? "Ocultar" : "Mostrar";
});

settingsForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  hideToast();

  const next = {
    url: cfgUrl.value.trim(),
    key: cfgKey.value.trim(),
    user: settingsForm.registeredBy.value,
  };

  if (!next.url || !next.key || !next.user) {
    showToast("error", "Preencha a URL, a chave e quem é você.");
    return;
  }

  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(next.url)) {
    showToast(
      "error",
      "A URL deve começar com https://script.google.com/ e terminar em /exec.",
    );
    return;
  }

  saveSettingsBtn.disabled = true;
  saveSettingsBtn.innerHTML =
    '<span class="spinner"></span>Testando conexão…';

  try {
    // Só salva se o script responder com esta URL e esta chave
    await apiList(next);
    saveSettings(next);
    settings = next;
    cachedReportData = null;
    showToast("success", "Configurações salvas.");
    closeSettings();
  } catch (err) {
    showToast(
      "error",
      "Não foi possível conectar: " +
        (err && err.message ? err.message : err),
    );
  } finally {
    saveSettingsBtn.disabled = false;
    saveSettingsBtn.textContent = "Salvar e testar";
  }
});

// Primeira abertura (ou configuração apagada): abre as configurações
if (!isConfigured(settings)) {
  openSettings();
}

form.addEventListener("submit", async function (e) {
  e.preventDefault();
  hideToast();

  const description = form.description.value.trim();
  const category = form.category.value;
  const paidBy = form.paidBy.value;
  const expenseTotal = form.expenseTotal.value;

  const totalValue = parseMaskedValue(expenseTotal);

  if (
    !description ||
    !category ||
    !paidBy ||
    !expenseTotal ||
    !(totalValue > 0)
  ) {
    showToast(
      "error",
      "Por favor, preencha todos os campos antes de enviar.",
    );
    return;
  }

  const data = {
    description: description,
    category: category,
    paidBy: paidBy,
    totalExpense: totalValue,
    registeredBy: settings.user,
  };

  setLoading(true);

  try {
    await apiPost(data);

    showToast("success", "Despesa registrada com sucesso!");
    form.reset();
  } catch (err) {
    showToast(
      "error",
      "Não foi possível registrar a despesa: " +
        (err && err.message ? err.message : err),
    );
  } finally {
    setLoading(false);
    cachedReportData = null;
  }
});
