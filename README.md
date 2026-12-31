# Portfólio

Página estática de portfólio, em português (`/`) e em inglês (`/en/`).

## Idiomas

Cada idioma tem a própria página: `src/index.html` e `src/en/index.html`. **Toda mudança de conteúdo é feita nas duas.** O teste `tests/english.spec.js` compara a estrutura delas (seções, ordem, links, fotos, tags e números) e falha se uma mudar sem a outra; ele não confere se a tradução acompanha o texto. Na página em inglês, o que fica em português (nomes de cursos e de vídeos, o título do TCC e nomes próprios) leva `lang="pt-BR"`. Os poucos textos escritos pelo JavaScript ficam em `src/js/main.js` e `src/js/SkillsCarousel.jsx`.

## Stack

HTML, SCSS, Bootstrap e JavaScript, com o carrossel de Habilidades e as tags de stack em React, carregado por CDN (esm.sh), fora do `package.json` e do bundle. A lista de tecnologias fica em `src/data/skills.js`, e cada card diz em `data-stack` quais mostra; o build gera a versão reserva das tags. Build com Vite, testes com Playwright e publicação na Vercel: a `main` vai para produção, e cada PR ganha uma prévia.

## Fotos

Os originais ficam em `src/assets` e não são editados. No build, o `vite-imagetools` gera o que vai para o site: WebP com qualidade 75, com nitidez e sem metadados, em uma miniatura de 400 px e uma versão de até 1600 px para o zoom, que só é baixada ao ampliar. O print do KM2S, o logo e o certificado são publicados como estão. Sem JavaScript, as fotos tratadas não aparecem (só o texto alternativo).

Para adicionar uma foto:

1. Copie o original para uma das pastas `src/assets/bilro`, `maratonas` ou `sarndbox`, já na posição certa. Para uma pasta nova, inclua-a nas duas listas de `src/js/photos.js` e em `tests/photo-processing.spec.js`.
2. No `src/index.html` e no `src/en/index.html`, copie um botão `.photo`, sem `src`: ponha o caminho em `data-photo` (ex.: `bilro/foto5.jpeg`), o `alt` e as dimensões do original em `width` e `height`.
3. Ajuste a contagem de fotos nos testes e rode `npm test`.

Para recortar uma foto, importe-a à parte em `src/js/photos.js`, como `maratona3.jpeg`, cortada com `?crop=720x1000` a partir do canto superior esquerdo. Abaixo de 700 px, a foto do topo de um card vira a primeira miniatura dele.

## Comandos

- `npm run dev`: desenvolvimento, com atualização automática (http://localhost:5173)
- `npm run build`: gera o site em `dist/`
- `npm test`: compila e testa

## Fluxo

Git Flow (`main`, `develop`, `feature/*`), TDD e Conventional Commits.
Os requisitos estão nas issues do repositório.
