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