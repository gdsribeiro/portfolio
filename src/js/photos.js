// Fotos tratadas no build pelo vite-imagetools: WebP com qualidade 75, com
// nitidez e sem metadados. Os originais ficam em src/assets e não vão para o site.
// O plugin só enxerga imagens importadas aqui: no HTML, cada foto diz em
// data-photo qual arquivo mostra. O Vite exige os parâmetros escritos por extenso.
import profile from '../assets/perfil.png?w=432&format=webp&quality=75&sharpen';
// A foto das competições é cortada em um quadrado, a partir do topo.
import portrait from '../assets/maratonas/maratona3.jpeg?w=800&aspect=1:1&position=top&format=webp&quality=75&sharpen';
import portraitZoom from '../assets/maratonas/maratona3.jpeg?w=1600&aspect=1:1&position=top&format=webp&quality=75&sharpen';

const thumbnails = import.meta.glob(
  ['../assets/{bilro,maratonas,sarndbox}/*.{jpg,jpeg}', '!**/maratona3.jpeg'],
  { eager: true, import: 'default', query: { w: '400', format: 'webp', quality: '75', sharpen: '' } },
);
const zooms = import.meta.glob(
  ['../assets/{bilro,maratonas,sarndbox}/*.{jpg,jpeg}', '!**/maratona3.jpeg'],
  { eager: true, import: 'default', query: { w: '1600', format: 'webp', quality: '75', sharpen: '' } },
);

document.querySelector('img[data-photo="perfil.png"]').src = profile;

for (const image of document.querySelectorAll('.photo img[data-photo]')) {
  const button = image.closest('.photo');
  const isPortrait = image.dataset.photo === 'maratonas/maratona3.jpeg';
  const path = `../assets/${image.dataset.photo}`;
  const zoom = isPortrait ? portraitZoom : zooms[path];
  // A foto do topo do card é larga: em tela retina, precisa da versão do zoom.
  const large = button.classList.contains('photo-main') ? zoom : thumbnails[path];
  image.src = isPortrait ? portrait : large;
  button.dataset.zoom = zoom;
}
