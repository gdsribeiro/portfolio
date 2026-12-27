// Queda de um ícone do carrossel até o fim da página. Efeito decorativo.
const size = 48;
const gravity = 2600; // px/s²
const hop = 60;
const bounce = 80;

// Curvas que reproduzem a queda livre: parábola perdendo e ganhando velocidade.
const rise = 'cubic-bezier(0.33, 0.67, 0.67, 1)';
const fall = 'cubic-bezier(0.33, 0, 0.67, 0.33)';

const seconds = (distance) => Math.sqrt((2 * distance) / gravity);

// A camada cobre a página inteira e corta o que passar dela: o ícone não cria
// rolagem. O CSS a coloca entre o fundo das seções e os cards.
function dropLayer() {
  let layer = document.querySelector('.icon-drop-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'icon-drop-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
  }
  return layer;
}

// Solta uma cópia do ícone. A promessa resolve quando ela some.
export async function dropIcon(icon) {
  const { left, top, width } = icon.getBoundingClientRect();
  const layer = dropLayer();
  const copy = document.createElement('img');
  copy.className = icon.className;
  copy.src = icon.src;
  copy.alt = '';
  copy.width = copy.height = size;
  copy.style.left = `${left + (width - size) / 2 + window.scrollX}px`;
  copy.style.top = `${top + window.scrollY}px`;
  layer.append(copy);

  // Distância até o fim da página.
  const floor = layer.offsetHeight - (top + window.scrollY) - size;
  const spin = Math.random() < 0.5 ? -1 : 1;
  const frame = (y, turns, scale = 1) => `translateY(${y}px) rotate(${spin * turns}deg) scale(${scale})`;

  const times = [
    0.12, // cresce
    seconds(hop), // salta
    seconds(floor + hop), // cai
    seconds(bounce), // quica
    seconds(bounce), // volta ao chão
    0.25, // some
  ];
  const total = times.reduce((sum, time) => sum + time, 0);
  const at = (step) => times.slice(0, step).reduce((sum, time) => sum + time, 0) / total;

  const animation = copy.animate(
    [
      { offset: 0, transform: frame(0, 0), easing: 'ease-out' },
      { offset: at(1), transform: frame(0, 0, 1.35), easing: rise },
      { offset: at(2), transform: frame(-hop, 40, 1.35), easing: fall },
      { offset: at(3), transform: frame(floor, 630), easing: rise },
      { offset: at(4), transform: frame(floor - bounce, 675), easing: fall },
      { offset: at(5), transform: frame(floor, 720), opacity: 1 },
      { offset: 1, transform: frame(floor, 720), opacity: 0 },
    ],
    { duration: total * 1000, fill: 'forwards' },
  );

  await animation.finished.catch(() => {});
  copy.remove();
}
