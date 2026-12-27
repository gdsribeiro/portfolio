# Portfólio

Página estática de portfólio. Hoje em português; o inglês está planejado (RF12).

## Stack

HTML, SCSS, Bootstrap e JavaScript, com o carrossel de Habilidades e as tags de stack em React, carregado por CDN (esm.sh), fora do `package.json` e do bundle. A lista de tecnologias fica em `src/data/skills.js`, e cada card diz em `data-stack` quais mostra; o build gera a versão reserva das tags. Build com Vite, testes com Playwright e publicação na Vercel: a `main` vai para produção, e cada PR ganha uma prévia.

## Comandos

- `npm run dev`: desenvolvimento, com atualização automática (http://localhost:5173)
- `npm run build`: gera o site em `dist/`
- `npm test`: compila e testa

## Fluxo

Git Flow (`main`, `develop`, `feature/*`), TDD e Conventional Commits.
Os requisitos estão nas issues do repositório.
