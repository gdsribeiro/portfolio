// Tags de stack: usado pelo React no navegador e pelo build (versão reserva),
// para as duas versões saírem iguais.
import { technologies } from './skills.js';

export const devicon = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.18.0/icons';

export const iconUrl = (icon) => `${devicon}/${icon}/${icon}-original.svg`;

// Os rótulos do atributo data-stack, como aparecem na tag.
export const parseStack = (stack) => stack.split(',').map((label) => label.trim());

export function describeTag(label) {
  const technology = technologies.find(({ name, aliases }) => name === label || aliases?.includes(label));
  if (!technology) throw new Error(`Tecnologia fora da lista: ${label}`);

  const { icon, tag = icon, white, bright } = technology;
  return {
    className: `tag tag-${tag}`,
    icon: icon && {
      className: (white && 'icon-white') || (bright && 'icon-bright') || undefined,
      src: iconUrl(icon),
    },
  };
}
