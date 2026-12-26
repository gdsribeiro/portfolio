// Menu: destaca o botão da seção que está logo abaixo do menu fixo.
const menu = document.querySelector('.site-nav');
const links = [...document.querySelectorAll('nav a')];
const targets = links.map((link) => document.querySelector(link.hash));

function highlight(current) {
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function highlightByScroll() {
  const line = menu.offsetHeight + 24;
  const index = targets.findLastIndex((section) => section.getBoundingClientRect().top <= line);
  highlight(links[Math.max(index, 0)]);
}

// Depois de um clique, a rolagem suave passa por outras seções: o destaque
// fica no botão clicado até a rolagem parar.
let clickTimer = null;

function holdClick() {
  clearTimeout(clickTimer);
  clickTimer = setTimeout(() => { clickTimer = null; }, 150);
}

for (const link of links) {
  link.addEventListener('click', () => {
    highlight(link);
    holdClick();
  });
}

window.addEventListener('scroll', () => {
  if (clickTimer) holdClick();
  else highlightByScroll();
}, { passive: true });

highlightByScroll();

// Fotos: abre em um <dialog>, que já cuida do Esc, do foco preso e da volta do foco.
const viewer = document.querySelector('.viewer');
const viewerImage = viewer.querySelector('img');

for (const button of document.querySelectorAll('.photo')) {
  button.addEventListener('click', () => {
    const { src, alt } = button.querySelector('img');
    viewerImage.src = src;
    viewerImage.alt = alt;
    viewer.showModal();
  });
}

viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());

// Vídeos: o CSS esconde os extras enquanto o botão está recolhido.
const toggle = document.querySelector('.toggle');
const moreLabel = toggle.textContent;

toggle.addEventListener('click', () => {
  const expanded = toggle.getAttribute('aria-expanded') === 'false';
  toggle.setAttribute('aria-expanded', String(expanded));
  toggle.textContent = expanded ? 'Ver menos' : moreLabel;
});
