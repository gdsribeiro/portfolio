// Fotos tratadas no build pelo vite-imagetools: WebP com qualidade 75, com
// nitidez e sem metadados. Os originais ficam em src/assets e não vão para o site.
// O plugin só enxerga imagens importadas aqui: no HTML, cada foto diz em
// data-photo qual arquivo mostra. O Vite exige os parâmetros escritos por extenso.
import profile from '../assets/perfil.png?w=432&format=webp&quality=75&sharpen';
// A foto das competições vai inteira quando fica ao lado do texto. No celular,
// em cima dele, mantém a altura e perde a direita, no card e no zoom.
import portrait from '../assets/maratonas/maratona3.jpeg?w=800&format=webp&quality=75&sharpen';
import portraitZoom from '../assets/maratonas/maratona3.jpeg?w=1600&format=webp&quality=75&sharpen';
import portraitNarrow from '../assets/maratonas/maratona3.jpeg?aspect=9:16&fit=cover&position=left&format=webp&quality=75&sharpen';

const thumbnails = import.meta.glob(
  ['../assets/{bilro,maratonas,sarndbox}/*.{jpg,jpeg}', '!**/maratona3.jpeg'],
  { eager: true, import: 'default', query: { w: '400', format: 'webp', quality: '75', sharpen: '' } },
);
const zooms = import.meta.glob(
  ['../assets/{bilro,maratonas,sarndbox}/*.{jpg,jpeg}', '!**/maratona3.jpeg'],
  { eager: true, import: 'default', query: { w: '1600', format: 'webp', quality: '75', sharpen: '' } },
);

document.querySelector('img[data-photo="perfil.png"]').src = profile;

const portraitName = 'maratonas/maratona3.jpeg';

for (const image of document.querySelectorAll(`.photo img[data-photo]:not([data-photo="${portraitName}"])`)) {
  const button = image.closest('.photo');
  const path = `../assets/${image.dataset.photo}`;
  const zoom = zooms[path];
  // A foto do topo do card é larga: em tela retina, precisa da versão do zoom.
  const large = button.classList.contains('photo-main') ? zoom : thumbnails[path];
  image.src = large;
  button.dataset.zoom = zoom;
}

const portraitImage = document.querySelector(`img[data-photo="${portraitName}"]`);
// A mesma largura em que o main.scss põe a foto acima do texto.
const narrow = window.matchMedia('(width < 34.25em)');

function showPortrait() {
  portraitImage.src = narrow.matches ? portraitNarrow : portrait;
  portraitImage.closest('.photo').dataset.zoom = narrow.matches ? portraitNarrow : portraitZoom;
}

narrow.addEventListener('change', showPortrait);
showPortrait();
