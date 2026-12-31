import './photos.js';

// Menu: destaca o botão da seção que está logo abaixo do menu fixo.
const menu = document.querySelector('.site-nav');
const nav = menu.querySelector('nav');
const links = [...nav.querySelectorAll('a')];
const targets = links.map((link) => document.querySelector(link.hash));

function highlight(current) {
  if (current.hasAttribute('aria-current')) return;
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  // Sem o painel do celular, o menu desliza: deixa o botão atual no meio.
  const { left, width } = current.getBoundingClientRect();
  const area = nav.getBoundingClientRect();
  nav.scrollBy({ left: left + width / 2 - area.left - area.width / 2 });
}

function highlightByScroll() {
  const line = menu.offsetHeight + 24;
  const index = targets.findLastIndex((section) => section.getBoundingClientRect().top <= line);
  highlight(links[Math.max(index, 0)]);
}

// Depois de um clique, a rolagem suave passa por outras seções: o destaque
// fica no botão clicado até a rolagem parar. Quem avisa é o scrollend: um
// intervalo entre eventos não basta, porque um quadro demorado também o cria.
// Sem scrollend no navegador, ou se o clique não rolar nada, vale o tempo.
const hasScrollEnd = 'onscrollend' in window;
let held = false;
let holdTimer = null;

function release() {
  clearTimeout(holdTimer);
  held = false;
}

function holdClick() {
  held = true;
  clearTimeout(holdTimer);
  holdTimer = setTimeout(release, 150);
}

for (const link of links) {
  link.addEventListener('click', () => {
    highlight(link);
    holdClick();
  });
}

window.addEventListener('scroll', () => {
  if (!held) highlightByScroll();
  else if (hasScrollEnd) clearTimeout(holdTimer);
  else holdClick();
}, { passive: true });

window.addEventListener('scrollend', release);

highlightByScroll();

// Menu do celular: o navegador já abre e fecha o painel pelos botões, com Esc e
// no toque fora. Aqui ficam os outros casos.
if ('popover' in nav) {
  const opener = menu.querySelector('.menu-open');
  const close = () => {
    if (nav.matches(':popover-open')) nav.hidePopover();
  };

  opener.setAttribute('aria-expanded', 'false');
  nav.addEventListener('beforetoggle', ({ newState }) => {
    opener.setAttribute('aria-expanded', String(newState === 'open'));
  });
  for (const link of links) link.addEventListener('click', close);
  // O foco que vai para trás do painel ficaria escondido.
  nav.addEventListener('focusout', ({ relatedTarget }) => {
    if (relatedTarget && !nav.contains(relatedTarget)) close();
  });
  // Mesma largura do CSS: acima dela, o menu cabe na página.
  matchMedia('(max-width: 48em)').addEventListener('change', close);
}

// Link direto (#projetos): a fonte do Google Fonts pode chegar depois da
// rolagem e mudar a altura do texto, então a seção é alinhada de novo.
const anchor = location.hash && document.getElementById(location.hash.slice(1));

if (anchor) {
  let moved = false;
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(type, () => { moved = true; }, { once: true, passive: true });
  }
  window.addEventListener('load', async () => {
    await document.fonts.ready;
    // A rolagem suave do navegador até a seção pode estar em andamento, e
    // alinhar no mesmo quadro para no lugar errado: espera dois quadros.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    // Se a pessoa já mexeu na página, não puxa a rolagem de volta.
    if (!moved) anchor.scrollIntoView({ behavior: 'instant' });
  });
}

// Compartilhar: menu do aparelho ou, onde ele não existir, cópia do link.
const shareButton = document.querySelector('.share-button');
const shareStatus = document.querySelector('.share-status');
const address = document.querySelector('link[rel="canonical"]').href;

shareButton.addEventListener('click', async () => {
  shareStatus.textContent = '';
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url: address });
      return;
    } catch ({ name }) {
      // Cancelado, ou o menu já está aberto. Nos outros erros, copia.
      if (name === 'AbortError' || name === 'InvalidStateError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(address);
    shareStatus.textContent = 'Link copiado';
  } catch {
    shareStatus.textContent = `Não foi possível copiar. O endereço é ${address}`;
  }
});
shareButton.hidden = false;

// Fotos: abre em um <dialog>, que já cuida do Esc, do foco preso e da volta do foco.
const viewer = document.querySelector('.viewer');
const viewerImage = viewer.querySelector('img');

for (const button of document.querySelectorAll('.photo')) {
  button.addEventListener('click', () => {
    const { src, alt } = button.querySelector('img');
    viewerImage.src = button.dataset.zoom ?? src;
    viewerImage.alt = alt;
    viewer.showModal();
  });
}

viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());

// O <dialog> ocupa a tela toda: clicar fora da foto é clicar nele mesmo.
viewer.addEventListener('click', ({ target }) => {
  if (target === viewer) viewer.close();
});

// Vídeos e Projetos: o CSS esconde os extras enquanto o botão está recolhido.
for (const toggle of document.querySelectorAll('.toggle')) {
  const moreLabel = toggle.textContent;

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'false';
    const { top } = toggle.getBoundingClientRect();
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? 'Ver menos' : moreLabel;
    if (expanded) return;
    // Ao recolher, o que some está acima do botão: a página volta junto, e ele
    // continua no mesmo lugar da tela. Se já estava fora dela (pelo teclado,
    // logo depois de abrir), é trazido de volta.
    window.scrollBy({ top: toggle.getBoundingClientRect().top - top, behavior: 'instant' });
    toggle.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });
}

// Logo do KM2S: em tela larga, tem a altura do título mais o parágrafo, que
// muda com a largura e com a fonte. Fica no meio do espaço que sobra ao lado.
const intro = document.querySelector('.card-intro-layout');
const introTitle = intro.querySelector('h3');
const introLead = intro.querySelector('.card-lead');
const logo = intro.querySelector('.card-logo');
const logoRatio = logo.getAttribute('width') / logo.getAttribute('height');

function fitLogo() {
  // Sem a coluna do logo (tela estreita), volta ao tamanho do CSS.
  if (getComputedStyle(intro).paddingRight === '0px') {
    intro.style.removeProperty('--logo-width');
    return;
  }
  const height = introLead.getBoundingClientRect().bottom - introTitle.getBoundingClientRect().top;
  intro.style.setProperty('--logo-width', `${height * logoRatio}px`);
  // Onde as letras terminam, já com a largura do logo descontada.
  const range = document.createRange();
  const right = Math.max(...[introTitle, introLead].flatMap((element) => {
    range.selectNodeContents(element);
    return [...range.getClientRects()].map((line) => line.right);
  }));
  intro.style.setProperty('--text-width', `${right - intro.getBoundingClientRect().left}px`);
}

// Um logo maior estreita o texto e pode aumentar a altura: o observador mede
// de novo, no quadro seguinte, até estabilizar.
const introSizes = new ResizeObserver(() => requestAnimationFrame(fitLogo));
for (const element of [introTitle, introLead]) introSizes.observe(element);
// A fonte pode mudar o fim das linhas sem mudar o tamanho dos blocos.
document.fonts.ready.then(fitLogo);
