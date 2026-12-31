// React vem do CDN, fora do bundle. As duas URLs usam a mesma versão.
import { createElement, useState } from 'https://esm.sh/react@19.3.1';
import { createRoot } from 'https://esm.sh/react-dom@19.3.1/client?deps=react@19.3.1';
import { skills } from '../data/skills.js';
import { iconUrl } from '../data/tags.js';
import { bounceIcon } from './iconBounce.js';

function SkillList({ bouncing, onBounce, ...props }) {
  return (
    <ul className="list-unstyled d-flex mb-0" {...props}>
      {skills.map(({ name, icon, white }) => (
        <li className="d-flex align-items-center" key={name}>
          {/* Sem botão: o quique é só enfeite, não uma ação da página. */}
          <img
            className={[white && 'icon-white', bouncing.has(name) && 'icon-bouncing'].filter(Boolean).join(' ') || undefined}
            onClick={(event) => onBounce(name, event.currentTarget)}
            src={iconUrl(icon)}
            alt={name}
            title={name}
            width="48"
            height="48"
          />
        </li>
      ))}
    </ul>
  );
}

// A segunda cópia emenda o loop e fica fora dos leitores de tela.
function SkillsCarousel() {
  // Ícones quicando: o lugar deles fica vazio nas duas cópias.
  const [bouncing, setBouncing] = useState(() => new Set());

  async function bounce(name, icon) {
    if (bouncing.has(name) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setBouncing((names) => new Set(names).add(name));
    await bounceIcon(icon);
    setBouncing((names) => new Set([...names].filter((other) => other !== name)));
  }

  const label = document.documentElement.lang === 'en' ? 'Technologies' : 'Tecnologias';

  return (
    <div className="marquee-track">
      <SkillList aria-label={label} bouncing={bouncing} onBounce={bounce} />
      <SkillList aria-hidden="true" bouncing={bouncing} onBounce={bounce} />
    </div>
  );
}

createRoot(document.querySelector('.marquee')).render(<SkillsCarousel />);
