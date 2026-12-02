const ONBOARDING_KEY = "escudo_onboarding_done";
const LAST_SCAN_KEY = "escudo_last_scan";
const SPLASH_MS = 2000;
const STEP_MS = 320;
const RING_CIRCUMFERENCE = 2 * Math.PI * 68;

const CHECKS = [
  { id: "SCREEN_LOCK", label: "Bloqueio de tela" },
  { id: "USB_DEBUG", label: "Depuração USB" },
  { id: "DEV_OPTIONS", label: "Opções do desenvolvedor" },
  { id: "PATCH", label: "Patch de segurança" },
  { id: "OLD_ANDROID", label: "Suporte da versão Android" },
  { id: "ROOT", label: "Integridade do sistema (root)" },
];

const USB_FINDING = {
  id: "USB_DEBUG",
  severity: "Alto",
  sevClass: "sev-high",
  status: "warn",
  title: "Depuração USB ativada",
  recommendation: "Desative a depuração USB nas Opções do desenvolvedor quando não estiver usando.",
  why: "Com a depuração USB ligada, um computador desconhecido conectado ao cabo pode ler dados do aparelho ou enviar comandos avançados.",
  steps: [
    "Abra as Configurações do aparelho.",
    "Vá em Sistema → Opções do desenvolvedor.",
    "Desative a chave Depuração USB.",
    "Volte ao Escudo e toque em Analisar novamente.",
  ],
  settingsLabel: "Abrir Opções do desenvolvedor",
  settingsHint: "No Android: abre Configurações → Opções do desenvolvedor",
};

const ROOT_FINDING = {
  id: "ROOT",
  severity: "Crítico",
  sevClass: "sev-critical",
  status: "danger",
  title: "Indícios de root detectados",
  recommendation: "O aparelho apresenta sinais de acesso root ou build não oficial (test-keys).",
  why: "O acesso root remove barreiras de proteção do Android, permitindo que aplicativos maliciosos acessem dados de outros apps ou modifiquem o sistema.",
  steps: [
    "Se você não desbloqueou o aparelho propositalmente, evite usar apps bancários nele.",
    "Verifique se o sistema instalado é uma ROM oficial do fabricante.",
    "Para restaurar a integridade completa, pode ser necessário reinstalar o firmware original.",
  ],
  settingsLabel: null,
  settingsHint: null,
};

const SCENARIOS = {
  seguro: {
    score: 100,
    level: "SEGURO",
    levelClass: "seguro",
    findings: [],
  },
  atencao: {
    score: 70,
    level: "ATENÇÃO",
    levelClass: "atencao",
    findings: [USB_FINDING],
  },
  critico: {
    score: 10,
    level: "CRÍTICO",
    levelClass: "critico",
    findings: [ROOT_FINDING, USB_FINDING],
  },
};

let currentScenario = "seguro";
let currentFinding = null;
let toastTimer = null;

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((el) => el.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function updateLastScanUI() {
  const raw = localStorage.getItem(LAST_SCAN_KEY);
  const valueEl = document.getElementById("last-scan-value");
  const dotEl = document.getElementById("last-scan-dot");
  if (!raw) {
    valueEl.textContent = "Ainda não analisado";
    dotEl.className = "last-scan-dot";
    return;
  }
  const data = JSON.parse(raw);
  valueEl.textContent = `${data.time} · ${data.score}/100 (${data.level})`;
  dotEl.className = `last-scan-dot ${data.levelClass}`;
}

function saveLastScan(scenario) {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  localStorage.setItem(
    LAST_SCAN_KEY,
    JSON.stringify({
      time: `Hoje às ${hh}:${mm}`,
      score: scenario.score,
      level: scenario.level,
      levelClass: scenario.levelClass,
    })
  );
  updateLastScanUI();
}

function startSplash() {
  const forceIntro = new URLSearchParams(window.location.search).get("intro") === "1";
  showScreen("screen-splash");
  setTimeout(() => {
    const seen = !forceIntro && localStorage.getItem(ONBOARDING_KEY) === "true";
    showScreen(seen ? "screen-home" : "screen-onboarding");
  }, SPLASH_MS);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runScanAnimation() {
  const scenario = SCENARIOS[currentScenario];
  const findingsById = new Map(scenario.findings.map((f) => [f.id, f]));
  const listEl = document.getElementById("scan-steps");
  listEl.innerHTML = "";

  const items = CHECKS.map((check) => {
    const li = document.createElement("li");
    li.className = "scan-step";
    li.innerHTML = `<span class="step-icon">○</span><span>${check.label}</span>`;
    listEl.appendChild(li);
    return { check, li };
  });

  showScreen("screen-scanning");

  for (const { check, li } of items) {
    li.classList.add("running");
    li.querySelector(".step-icon").innerHTML = `<div class="spinner"></div>`;
    await sleep(STEP_MS);

    li.classList.remove("running");
    const found = findingsById.get(check.id);
    if (!found) {
      li.classList.add("ok");
      li.querySelector(".step-icon").textContent = "✓";
    } else if (found.status === "danger") {
      li.classList.add("danger");
      li.querySelector(".step-icon").textContent = "✕";
    } else {
      li.classList.add("warn");
      li.querySelector(".step-icon").textContent = "!";
    }
  }

  await sleep(320);
  saveLastScan(scenario);
  renderResult(scenario);
  showScreen("screen-result");
}

function renderResult(scenario) {
  const gauge = document.getElementById("score-gauge");
  gauge.className = `score-gauge ${scenario.levelClass}`;
  document.getElementById("result-score").textContent = scenario.score;
  document.getElementById("result-level").textContent = scenario.level;

  const ring = document.getElementById("ring-progress");
  ring.style.transition = "none";
  ring.style.strokeDashoffset = RING_CIRCUMFERENCE;
  ring.getBoundingClientRect();
  ring.style.transition = "";
  const targetOffset = RING_CIRCUMFERENCE * (1 - scenario.score / 100);
  requestAnimationFrame(() => {
    ring.style.strokeDashoffset = targetOffset;
  });

  const container = document.getElementById("findings-container");
  container.innerHTML = "";

  if (scenario.findings.length === 0) {
    container.innerHTML = `
      <div class="safe-card">
        <div class="safe-badge">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <path d="M32 6L10 15v15c0 14.5 9.4 27.6 22 31 12.6-3.4 22-16.5 22-31V15L32 6z" fill="#16a34a" fill-opacity="0.16" stroke="#16a34a" stroke-width="3.5" stroke-linejoin="round"/>
            <path d="M23 33l6 6 12-14" fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="safe-title">6 de 6 verificações em conformidade</div>
        <p class="safe-desc">Excelente! Nenhum ponto de risco foi detectado nos critérios avaliados neste aparelho.</p>
        <p class="safe-note">Nenhuma ferramenta garante segurança absoluta, mas o seu dispositivo segue todas as boas práticas verificadas pelo Escudo.</p>
      </div>
    `;
    return;
  }

  for (const f of scenario.findings) {
    const card = document.createElement("div");
    card.className = "finding-card";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.innerHTML = `
      <div class="finding-header">
        <span class="finding-severity ${f.sevClass}">Risco ${f.severity}</span>
        <span class="finding-more">Ver como resolver ›</span>
      </div>
      <span class="finding-title">${f.title}</span>
      <span class="finding-rec">${f.recommendation}</span>
    `;
    card.addEventListener("click", () => openSheet(f));
    container.appendChild(card);
  }
}

function openSheet(finding) {
  currentFinding = finding;
  const sevEl = document.getElementById("sheet-severity");
  sevEl.textContent = `Risco ${finding.severity}`;
  sevEl.className = `finding-severity ${finding.sevClass}`;

  document.getElementById("sheet-title").textContent = finding.title;
  document.getElementById("sheet-why").textContent = finding.why;

  const stepsEl = document.getElementById("sheet-steps");
  stepsEl.innerHTML = "";
  for (const step of finding.steps) {
    const li = document.createElement("li");
    li.textContent = step;
    stepsEl.appendChild(li);
  }

  const actionBtn = document.getElementById("sheet-action-btn");
  if (finding.settingsLabel) {
    actionBtn.textContent = finding.settingsLabel;
    actionBtn.classList.remove("hidden");
  } else {
    actionBtn.classList.add("hidden");
  }

  const overlay = document.getElementById("sheet-overlay");
  overlay.classList.add("open");
  overlay.setAttribute("aria-hidden", "false");
}

function closeSheet() {
  const overlay = document.getElementById("sheet-overlay");
  overlay.classList.remove("open");
  overlay.setAttribute("aria-hidden", "true");
}

function openDrawer() {
  const overlay = document.getElementById("drawer-overlay");
  overlay.classList.add("open");
  overlay.setAttribute("aria-hidden", "false");
}

function closeDrawer() {
  const overlay = document.getElementById("drawer-overlay");
  overlay.classList.remove("open");
  overlay.setAttribute("aria-hidden", "true");
}

function openInfoSheet(title, htmlContent) {
  closeDrawer();
  document.getElementById("info-title").textContent = title;
  document.getElementById("info-body").innerHTML = htmlContent;
  const overlay = document.getElementById("info-overlay");
  overlay.classList.add("open");
  overlay.setAttribute("aria-hidden", "false");
}

function closeInfoSheet() {
  const overlay = document.getElementById("info-overlay");
  overlay.classList.remove("open");
  overlay.setAttribute("aria-hidden", "true");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

// Eventos principais
document.getElementById("btn-onboarding-next").addEventListener("click", () => {
  localStorage.setItem(ONBOARDING_KEY, "true");
  showScreen("screen-home");
});

document.getElementById("btn-start-scan").addEventListener("click", runScanAnimation);
document.getElementById("btn-rescan").addEventListener("click", runScanAnimation);
document.getElementById("btn-back-home").addEventListener("click", () => {
  closeSheet();
  showScreen("screen-home");
});

// Eventos do Menu (☰)
document.getElementById("btn-open-menu").addEventListener("click", openDrawer);
document.getElementById("btn-close-menu").addEventListener("click", closeDrawer);
document.getElementById("drawer-overlay").addEventListener("click", (e) => {
  if (e.target.id === "drawer-overlay") closeDrawer();
});



document.getElementById("menu-faq").addEventListener("click", () => {
  openInfoSheet(
    "Perguntas frequentes",
    `
      <div class="faq-item">
        <strong>O que o Escudo verifica?</strong>
        <p>Avalia 6 pontos da postura do Android: bloqueio de tela, depuração USB, opções do desenvolvedor, patch de segurança, suporte da versão do Android e indícios de root.</p>
      </div>
      <div class="faq-item">
        <strong>O app envia dados para a internet?</strong>
        <p>Não. Toda a análise roda 100% localmente no aparelho, sem internet e sem declarar nenhuma permissão no Android.</p>
      </div>
      <div class="faq-item">
        <strong>O Escudo altera configurações sozinho?</strong>
        <p>Não. Ele apenas diagnostica e orienta passo a passo o que você pode ajustar com segurança.</p>
      </div>
    `
  );
});

document.getElementById("menu-about").addEventListener("click", () => {
  openInfoSheet(
    "Sobre o Escudo",
    `
      <div class="faq-item">
        <strong>Escudo · Auditoria Local de Segurança</strong>
        <p>Desenvolvido na Trilha B (Cibersegurança) do Projeto SELDON (UEA / Motorola).</p>
      </div>
      <div class="faq-item">
        <strong>Princípios do projeto</strong>
        <p>Transparência, zero permissões, processamento 100% offline e orientações em linguagem simples.</p>
      </div>
    `
  );
});

// Eventos das gavetas
document.getElementById("sheet-close-btn").addEventListener("click", closeSheet);
document.getElementById("sheet-overlay").addEventListener("click", (e) => {
  if (e.target.id === "sheet-overlay") closeSheet();
});
document.getElementById("sheet-action-btn").addEventListener("click", () => {
  if (currentFinding?.settingsHint) showToast(currentFinding.settingsHint);
});

document.getElementById("info-close-btn").addEventListener("click", closeInfoSheet);
document.getElementById("info-overlay").addEventListener("click", (e) => {
  if (e.target.id === "info-overlay") closeInfoSheet();
});

document.querySelectorAll(".pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    currentScenario = pill.dataset.scenario;
  });
});

updateLastScanUI();
startSplash();