// Entrada do carrossel, separada do main.js. O React só é baixado quando a faixa
// está chegando à tela, com folga para os ícones já aparecerem prontos. O import
// é dinâmico: assim, se o CDN falhar, só o carrossel deixa de aparecer.
const observer = new IntersectionObserver((entries) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  observer.disconnect();
  import('./SkillsCarousel.jsx');
}, { rootMargin: '1000px 0px' });

observer.observe(document.querySelector('.marquee'));
