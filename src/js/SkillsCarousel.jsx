// React vem do CDN, fora do bundle. As duas URLs usam a mesma versão.
import { createElement, useState } from 'https://esm.sh/react@19.3.1';
import { createRoot } from 'https://esm.sh/react-dom@19.3.1/client?deps=react@19.3.1';
import { skills } from '../data/skills.js';
import { dropIcon } from './iconDrop.js';

const devicon = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.18.0/icons';

function SkillList({ falling, onDrop, ...props }) {
  return (
    <ul className="list-unstyled d-flex mb-0" {...props}>
      {skills.map(({ name, icon, white }) => (
        <li className="d-flex align-items-center" key={name}>
          {/* Sem botão: a queda é só enfeite, não uma ação da página. */}
          <img
            className={[white && 'icon-white', falling.has(name) && 'icon-fallen'].filter(Boolean).join(' ') || undefined}
            onClick={(event) => onDrop(name, event.currentTarget)}
            src={`${devicon}/${icon}/${icon}-original.svg`}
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
  // Ícones em queda: o lugar deles fica vazio nas duas cópias.
  const [falling, setFalling] = useState(() => new Set());

  async function drop(name, icon) {
    if (falling.has(name) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setFalling((names) => new Set(names).add(name));
    await dropIcon(icon);
    setFalling((names) => new Set([...names].filter((other) => other !== name)));
  }

  return (
    <div className="marquee-track">
      <SkillList aria-label="Tecnologias" falling={falling} onDrop={drop} />
      <SkillList aria-hidden="true" falling={falling} onDrop={drop} />
    </div>
  );
}

createRoot(document.querySelector('.marquee')).render(<SkillsCarousel />);
