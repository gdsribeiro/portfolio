// React vem do CDN, fora do bundle, na mesma versão do carrossel.
import { createElement } from 'https://esm.sh/react@19.3.1';
import { createRoot } from 'https://esm.sh/react-dom@19.3.1/client?deps=react@19.3.1';
import { describeTag, parseStack } from '../data/tags.js';

// A versão reserva do build (vite.config.js) precisa sair igual a esta.
function StackTag({ label, eager }) {
  const { className, icon } = describeTag(label);

  return (
    <li className={className}>
      {icon && (
        <img
          className={icon.className}
          src={icon.src}
          alt=""
          width="16"
          height="16"
          loading={eager ? undefined : 'lazy'}
        />
      )}
      {label}
    </li>
  );
}

// Cada lista da página diz em data-stack quais tecnologias mostra. Só o
// primeiro ícone aparece ao abrir a página; os outros são adiados.
document.querySelectorAll('[data-stack]').forEach((list, listIndex) => {
  createRoot(list).render(parseStack(list.dataset.stack).map((label, index) => (
    <StackTag key={label} label={label} eager={listIndex === 0 && index === 0} />
  )));
});
