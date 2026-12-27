// React vem do CDN, fora do bundle. As duas URLs usam a mesma versão.
import { createElement } from 'https://esm.sh/react@19.3.1';
import { createRoot } from 'https://esm.sh/react-dom@19.3.1/client?deps=react@19.3.1';
import { skills } from '../data/skills.js';

const devicon = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.18.0/icons';

function SkillList(props) {
  return (
    <ul className="list-unstyled d-flex mb-0" {...props}>
      {skills.map(({ name, icon, white }) => (
        <li className="d-flex align-items-center" key={name}>
          <img
            className={white ? 'icon-white' : undefined}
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
  return (
    <div className="marquee-track">
      <SkillList aria-label="Tecnologias" />
      <SkillList aria-hidden="true" />
    </div>
  );
}

createRoot(document.querySelector('.marquee')).render(<SkillsCarousel />);
