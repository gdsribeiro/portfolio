// Quique de um ícone do carrossel dentro da própria faixa. Efeito decorativo.
const size = 48;
const gravity = 1400; // px/s²
const hop = 24; // salto inicial, sem alcançar o topo da faixa
const bounces = [44, 26, 12]; // altura de cada quique, a partir do chão
const tilt = 12; // graus: inclina só no ar, para não passar do chão

// Curvas que reproduzem a queda livre: parábola perdendo e ganhando velocidade.
const rise = 'cubic-bezier(0.33, 0.67, 0.67, 1)';
const fall = 'cubic-bezier(0.33, 0, 0.67, 0.33)';

const seconds = (distance) => Math.sqrt((2 * distance) / gravity);

// A camada cobre só a faixa e corta o que passar dela.
function bounceLayer(strip) {
  let layer = strip.querySelector('.icon-bounce-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'icon-bounce-layer';
    layer.setAttribute('aria-hidden', 'true');
    strip.append(layer);
  }
  return layer;
}

// Quica uma cópia do ícone. A promessa resolve quando ela some.
export async function bounceIcon(icon) {
  const layer = bounceLayer(icon.closest('.skills'));
  const area = layer.getBoundingClientRect();
  const { left, top } = icon.getBoundingClientRect();
  const copy = document.createElement('img');
  copy.className = icon.className;
  copy.src = icon.src;
  copy.alt = '';
  copy.width = copy.height = size;
  copy.style.left = `${left - area.left}px`;
  copy.style.top = `${top - area.top}px`;
  layer.append(copy);

  const floor = area.bottom - top - size;
  let side = Math.random() < 0.5 ? -1 : 1;
  const frame = (y, angle = 0) => `translateY(${y}px) rotate(${angle}deg)`;

  // Cada passo: quanto dura, onde termina e a curva até o próximo.
  const steps = [
    { time: 0, transform: frame(0), easing: rise },
    { time: seconds(hop), transform: frame(-hop, side * tilt), easing: fall },
    { time: seconds(floor + hop), transform: frame(floor), easing: rise },
  ];
  for (const height of bounces) {
    side = -side;
    steps.push(
      { time: seconds(height), transform: frame(floor - height, side * tilt), easing: fall },
      { time: seconds(height), transform: frame(floor), easing: rise },
    );
  }
  steps.at(-1).opacity = 1;
  steps.push({ time: 0.35, transform: frame(floor), opacity: 0 }); // some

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
