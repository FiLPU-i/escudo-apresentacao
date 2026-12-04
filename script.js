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

const reloadBtn = document.getElementById("btn-reload-proto");
const protoIframe = document.getElementById("proto-iframe");

if (reloadBtn && protoIframe) {
  reloadBtn.addEventListener("click", () => {
    protoIframe.src = `prototipo/index.html?intro=1&t=${Date.now()}`;
  });
}

const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".nav-links a");

const navObserver = new IntersectionObserver(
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

sections.forEach((sec) => navObserver.observe(sec));

const progressBar = document.createElement("div");
progressBar.className = "scroll-progress";
document.body.prepend(progressBar);

window.addEventListener("scroll", () => {
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const percent = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
  progressBar.style.width = `${percent}%`;
});

const revealTargets = document.querySelectorAll(
  ".rn-card, .table-wrapper, .svg-arch-wrapper, .ux-item, .phone-frame, .print-card, .case-box, .challenge-card, .team-card, .review-hub, .contrib-card"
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

function applyTilt3D(selector, maxTilt) {
  document.querySelectorAll(selector).forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const rect = el.getBoundingClientRect();
      const rotateX = ((e.clientY - rect.top - rect.height / 2) / (rect.height / 2)) * -maxTilt;
      const rotateY = ((e.clientX - rect.left - rect.width / 2) / (rect.width / 2)) * maxTilt;
      el.style.transform = `perspective(950px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.01)`;
    });

    el.addEventListener("mouseleave", () => {
      el.style.transform = "perspective(950px) rotateX(0deg) rotateY(0deg) scale(1)";
    });
  });
}

applyTilt3D(".phone-frame", 5);
applyTilt3D(".team-card, .review-hub", 4);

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

  activeRns = [];
  renderCalculation();

  seq1.forEach((rn) => {
    t += 750;
    schedule(() => {
      activeRns.push(rn);
      renderCalculation();
    }, t);
  });

  t += 3500;
  schedule(() => {
    activeRns = [];
    renderCalculation();
  }, t);

  t += 600;
  seq2.forEach((rn) => {
    t += 650;
    schedule(() => {
      activeRns.push(rn);
      renderCalculation();
    }, t);
  });

  t += 4000;
  schedule(() => {
    activeRns = [];
    renderCalculation();
  }, t);

  t += 2200;
  schedule(() => {
    runCycle();
  }, t);
}

function startAutoLoop(initialDelay = 1200) {
  if (isLoopRunning || manualOverride) return;
  isLoopRunning = true;
  renderCalculation();
  schedule(() => runCycle(), initialDelay);
}

function stopAutoLoop() {
  isLoopRunning = false;
  clearDemoTimers();
  renderCalculation();
}

if (problemaSection) {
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
  calcObserver.observe(problemaSection);
}

ruleChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    manualOverride = true;
    stopAutoLoop();
    const rn = chip.dataset.rn;
    activeRns = activeRns.includes(rn)
      ? activeRns.filter((item) => item !== rn)
      : [...activeRns, rn];
    renderCalculation();
  });
});

if (radarTrigger) {
  radarTrigger.addEventListener("click", () => {
    if (isLoopRunning) {
      manualOverride = true;
      stopAutoLoop();
    } else {
      manualOverride = false;
      startAutoLoop(300);
    }
  });
}

if (btnResetCalc) {
  btnResetCalc.addEventListener("click", () => {
    manualOverride = false;
    stopAutoLoop();
    activeRns = [];
    startAutoLoop(1000);
  });
}

const reviewHub = document.getElementById("reviewHub");
const reviewStatus = document.getElementById("reviewStatus");

if (reviewHub && reviewStatus) {
  reviewHub.querySelectorAll(".rm-cell[data-info]").forEach((cell) => {
    const show = () => { reviewStatus.textContent = cell.dataset.info; };
    cell.addEventListener("mouseenter", show);
    cell.addEventListener("click", show);
  });
}

const contribCard = document.getElementById("contribCard");
if (contribCard) {
  const barObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        contribCard.classList.toggle("bars-ready", entry.isIntersecting);
      });
    },
    { threshold: 0.25 }
  );
  barObserver.observe(contribCard);
}
