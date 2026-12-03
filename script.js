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
