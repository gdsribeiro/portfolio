// Fotos tratadas no build pelo vite-imagetools: WebP com qualidade 75, com
// nitidez e sem metadados. Os originais ficam em src/assets e não vão para o site.
// O plugin só enxerga imagens importadas aqui: no HTML, cada foto diz em
// data-photo qual arquivo mostra. O Vite exige os parâmetros escritos por extenso.
import profile from '../assets/perfil.png?w=432&format=webp&quality=75&sharpen';
// A foto das competições perde a direita e a parte de baixo, no card e no zoom.
import portrait from '../assets/maratonas/maratona3.jpeg?crop=720x1000&format=webp&quality=75&sharpen';
import portraitThumbnail from '../assets/maratonas/maratona3.jpeg?crop=720x1000&w=400&format=webp&quality=75&sharpen';

const thumbnails = import.meta.glob(
  ['../assets/{bilro,maratonas,sarndbox}/*.{jpg,jpeg}', '!**/maratona3.jpeg'],
  { eager: true, import: 'default', query: { w: '400', format: 'webp', quality: '75', sharpen: '' } },
);
const zooms = import.meta.glob(
  ['../assets/{bilro,maratonas,sarndbox}/*.{jpg,jpeg}', '!**/maratona3.jpeg'],
  { eager: true, import: 'default', query: { w: '1600', format: 'webp', quality: '75', sharpen: '' } },
);

thumbnails['../assets/maratonas/maratona3.jpeg'] = portraitThumbnail;
zooms['../assets/maratonas/maratona3.jpeg'] = portrait;

document.querySelector('img[data-photo="perfil.png"]').src = profile;

const file = (image) => `../assets/${image.dataset.photo}`;

for (const image of document.querySelectorAll('.photo img[data-photo]')) {
  const button = image.closest('.photo');
  button.dataset.zoom = zooms[file(image)];
  if (!button.classList.contains('photo-main')) image.src = thumbnails[file(image)];
}

// No celular, a foto do topo do card vira a primeira miniatura: é o mesmo botão,
// que muda de lugar. A mesma largura está em scss/main.scss.
const phone = window.matchMedia('(max-width: 699.98px)');

for (const button of document.querySelectorAll('.photo-main')) {
  const card = button.parentElement;
  const thumbs = card.querySelector('.thumbs');
  const image = button.querySelector('img');
  const place = () => {
    const parent = phone.matches ? thumbs : card;
    button.classList.toggle('photo-main', !phone.matches);
    if (button.parentElement !== parent) parent.prepend(button);
    // No topo a foto é larga: em tela retina, precisa da versão do zoom.
    image.src = (phone.matches ? thumbnails : zooms)[file(image)];
  };
  phone.addEventListener('change', place);
  place();
}
