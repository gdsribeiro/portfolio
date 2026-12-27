// O ícone clicado bate uma vez no chão da faixa e cai até sair da página.
// Efeito decorativo.
const size = 48;
const gravity = 1400; // px/s²
const hop = 24; // salto inicial, sem alcançar o topo da faixa
const bounce = 44; // altura da batida, a partir do chão da faixa

// Curvas que reproduzem a queda livre: parábola perdendo e ganhando velocidade.
const rise = 'cubic-bezier(0.33, 0.67, 0.67, 1)';
const fall = 'cubic-bezier(0.33, 0, 0.67, 0.33)';

const seconds = (distance) => Math.sqrt((2 * distance) / gravity);

// A camada cobre a página inteira e corta o que passar dela: o ícone não cria
// rolagem. O CSS a coloca entre o fundo das seções e os cards.
function bounceLayer() {
  let layer = document.querySelector('.icon-bounce-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'icon-bounce-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
  }
  return layer;
}

// Solta uma cópia do ícone. A promessa resolve quando ela sai da página.
export async function bounceIcon(icon) {
  const layer = bounceLayer();
  const area = layer.getBoundingClientRect();
  const strip = icon.closest('.skills').getBoundingClientRect();
  const { left, top } = icon.getBoundingClientRect();
  const copy = document.createElement('img');
  copy.className = icon.className;
  copy.src = icon.src;
  copy.alt = '';
  copy.width = copy.height = size;
  copy.style.left = `${left - area.left}px`;
  copy.style.top = `${top - area.top}px`;
  layer.append(copy);

  const floor = strip.bottom - top - size;
  const end = area.bottom - top;
  const side = Math.random() < 0.5 ? -1 : 1;
  const frame = (y, angle) => `translateY(${y}px) rotate(${side * angle}deg)`;

  // Cada passo: quanto dura, onde termina e a curva até o próximo.
  const steps = [
    { time: 0, transform: frame(0, 0), easing: rise },
    { time: seconds(hop), transform: frame(-hop, 12), easing: fall },
    { time: seconds(floor + hop), transform: frame(floor, 0), easing: rise },
    { time: seconds(bounce), transform: frame(floor - bounce, -12), easing: fall },
    { time: seconds(end - floor + bounce), transform: frame(end, -720) },
  ];

  const total = steps.reduce((sum, { time }) => sum + time, 0);
  let elapsed = 0;
  const keyframes = steps.map(({ time, ...step }) => {
    elapsed += time;
    return { ...step, offset: Math.min(elapsed / total, 1) };
  });

  const animation = copy.animate(keyframes, { duration: total * 1000, fill: 'forwards' });
  await animation.finished.catch(() => {});
  copy.remove();
}
