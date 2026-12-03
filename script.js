// Troca de abas na seção Engenharia & Código
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".code-panel");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;

    tabButtons.forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    tabPanels.forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    document.getElementById(`tab-${target}`).classList.add("active");
  });
});

// Botão para reiniciar o protótipo interativo na 1ª abertura
const reloadBtn = document.getElementById("btn-reload-proto");
const protoIframe = document.getElementById("proto-iframe");

reloadBtn.addEventListener("click", () => {
  protoIframe.src = `prototipo/index.html?intro=1&t=${Date.now()}`;
});

// Destaque automático do link ativo na barra de navegação
const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".nav-links a");

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute("id");
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
        });
      }
    });
  },
  { rootMargin: "-40% 0px -55% 0px" }
);

sections.forEach((sec) => observer.observe(sec));
// === MOTION DESIGN: BARRA DE PROGRESSO ===
const progressBar = document.createElement("div");
progressBar.className = "scroll-progress";
document.body.prepend(progressBar);

window.addEventListener("scroll", () => {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const percent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  progressBar.style.width = `${percent}%`;
});

// === MOTION DESIGN: SCROLL REVEAL ===
const revealTargets = document.querySelectorAll(
  ".card, .arch-box, .ux-item, .team-card, .highlight-box, .media-slot, .video-slot, .phone-frame"
);

revealTargets.forEach((el) => el.classList.add("reveal"));

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

revealTargets.forEach((el) => revealObserver.observe(el));

// === MOTION 3D: TILT INTERATIVO NOS CARDS E CELULAR ===
const tiltElements = document.querySelectorAll(".card, .arch-box, .team-card, .phone-frame");

tiltElements.forEach((el) => {
  el.addEventListener("mousemove", (e) => {
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const maxTilt = el.classList.contains("phone-frame") ? 6 : 8;
    const rotateX = ((y - centerY) / centerY) * -maxTilt;
    const rotateY = ((x - centerX) / centerX) * maxTilt;

    el.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.01)`;
  });

  el.addEventListener("mouseleave", () => {
    el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)";
  });
});

// === SIMULADOR ANIMADO DE CÁLCULO (RN10-RN15) ===
const problemaSection = document.getElementById("problema");
const ruleChips = Array.from(document.querySelectorAll(".radar-chip[data-rn]"));
const radarTrigger = document.getElementById("radar-trigger");
const radarScoreEl = document.getElementById("radar-score");
const radarStatusEl = document.getElementById("radar-status");
const formulaStepsEl = document.getElementById("formula-steps");
const formulaResultEl = document.getElementById("formula-result");
const btnResetCalc = document.getElementById("btn-reset-calc");

let activeRns = [];
let demoTimers = [];
let isLoopRunning = false;
let manualOverride = false;

function clearDemoTimers() {
  demoTimers.forEach((t) => clearTimeout(t));
  demoTimers = [];
}

function schedule(fn, ms) {
  const id = setTimeout(fn, ms);
  demoTimers.push(id);
  return id;
}

function renderCalculation() {
  const activeChips = activeRns
    .map((rn) => ruleChips.find((c) => c.dataset.rn === rn))
    .filter(Boolean);

  ruleChips.forEach((chip) => {
    chip.classList.toggle("active", activeRns.includes(chip.dataset.rn));
  });

  const totalPenalty = activeChips.reduce((sum, c) => sum + Number(c.dataset.weight), 0);
  const rawScore = 100 - totalPenalty;
  const finalScore = Math.max(0, rawScore);
  const hasCritical = activeChips.some((c) => c.dataset.critical === "true");

  let level = "Seguro";
  let stateClass = "state-safe";
  let ruleHint = "≥ 80";

  if (hasCritical || finalScore < 50) {
    level = "Crítico";
    stateClass = "state-crit";
    ruleHint = hasCritical && finalScore >= 50 ? "Veto Root · RN15" : "< 50";
  } else if (finalScore < 80) {
    level = "Atenção";
    stateClass = "state-warn";
    ruleHint = "50–79";
  }

  radarScoreEl.textContent = finalScore;
  radarStatusEl.textContent = isLoopRunning ? `${level} · Auto` : `${level} · Pausado`;
  radarTrigger.classList.remove("state-safe", "state-warn", "state-crit");
  radarTrigger.classList.add(stateClass);

  formulaStepsEl.innerHTML = `<span class="f-token f-base">Total = 100</span>`;
  activeChips.forEach((chip) => {
    const token = document.createElement("span");
    token.className = "f-token f-penalty";
    token.textContent = `- ${chip.dataset.weight} (${chip.dataset.label})`;
    formulaStepsEl.appendChild(token);
  });

  if (rawScore < 0) {
    const clampToken = document.createElement("span");
    clampToken.className = "f-token f-clamp";
    clampToken.textContent = `= ${rawScore} → 0 (RN11)`;
    formulaStepsEl.appendChild(clampToken);
  }

  formulaResultEl.innerHTML = `
    <span>Resultado:</span>
    <strong class="res-score ${stateClass}">${finalScore}</strong>
    <span class="res-badge ${stateClass}">${level} (${ruleHint})</span>
  `;
}

function runCycle() {
  if (!isLoopRunning) return;
  clearDemoTimers();

  const seq1 = ["RN02", "RN03"];
  const seq2 = ["RN01", "RN02", "RN03", "RN05", "RN07"];
  let t = 0;

  // Cenário 1: Atenção (65)
  activeRns = [];
  renderCalculation();

  seq1.forEach((rn) => {
    t += 750;
    schedule(() => {
      activeRns.push(rn);
      renderCalculation();
    }, t);
  });

  // Pausa para explicar o cenário 1
  t += 3500;
  schedule(() => {
    activeRns = [];
    renderCalculation();
  }, t);

  // Cenário 2: Negativo travado em 0 (RN11)
  t += 600;
  seq2.forEach((rn) => {
    t += 650;
    schedule(() => {
      activeRns.push(rn);
      renderCalculation();
    }, t);
  });

  // Pausa para explicar o cenário 2
  t += 4000;
  schedule(() => {
    activeRns = [];
    renderCalculation();
  }, t);

  // Pausa em Seguro (100) e reinicia o loop
  t += 2200;
  schedule(() => {
    runCycle();
  }, t);
}

function startAutoLoop(initialDelay = 1200) {
  if (isLoopRunning || manualOverride) return;
  isLoopRunning = true;
  renderCalculation();
  schedule(() => {
    runCycle();
  }, initialDelay);
}

function stopAutoLoop() {
  isLoopRunning = false;
  clearDemoTimers();
  renderCalculation();
}

// Liga quando a seção entra na tela e desliga ao sair
const calcObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        startAutoLoop(1200);
      } else {
        stopAutoLoop();
        manualOverride = false;
      }
    });
  },
  { threshold: 0.3 }
);

if (problemaSection) {
  calcObserver.observe(problemaSection);
}

// Clique manual nos cards pausa o loop
ruleChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    manualOverride = true;
    stopAutoLoop();
    const rn = chip.dataset.rn;
    if (activeRns.includes(rn)) {
      activeRns = activeRns.filter((item) => item !== rn);
    } else {
      activeRns.push(rn);
    }
    renderCalculation();
  });
});

// Clique no círculo alterna entre pausar e retomar o loop
radarTrigger.addEventListener("click", () => {
  if (isLoopRunning) {
    manualOverride = true;
    stopAutoLoop();
  } else {
    manualOverride = false;
    startAutoLoop(300);
  }
});

// Botão Limpar zera e retoma o modo automático
btnResetCalc.addEventListener("click", () => {
  manualOverride = false;
  stopAutoLoop();
  activeRns = [];
  startAutoLoop(1000);
});

// === TILT 3D INTERATIVO NA TABELA COMPARATIVA ===
document.querySelectorAll('.table-wrapper').forEach((tableBox) => {
  tableBox.addEventListener('mousemove', (e) => {
    const rect = tableBox.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -4;
    const rotateY = ((x - centerX) / centerX) * 4;

    tableBox.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.01)`;
  });

  tableBox.addEventListener('mouseleave', () => {
    tableBox.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
  });
});
