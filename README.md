# Portfólio

Página estática de portfólio. Hoje em português; o inglês está planejado (RF12).

## Stack

HTML, SCSS, Bootstrap e JavaScript, com o carrossel de Habilidades e as tags de stack em React, carregado por CDN (esm.sh), fora do `package.json` e do bundle. A lista de tecnologias fica em `src/data/skills.js`, e cada card diz em `data-stack` quais mostra; o build gera a versão reserva das tags. Build com Vite, testes com Playwright e publicação na Vercel: a `main` vai para produção, e cada PR ganha uma prévia.

## Comandos

- `npm run dev`: desenvolvimento, com atualização automática (http://localhost:5173)
- `npm run build`: gera o site em `dist/`
- `npm test`: compila e testa
- `npm run cdn:record`: regrava as cópias do que vem de fora (usa a rede)
- `npm run cdn:check`: confere, com a rede real, se os endereços que o site usa existem

## Testes sem internet

Os testes não baixam nada de fora: Bootstrap, ícones, React, fontes e miniaturas vêm das cópias em `tests/cdn/`, entregues por `tests/fixtures.js`. Todo teste importa `test` e `expect` desse arquivo, e não de `@playwright/test`. Um pedido externo sem cópia faz o teste falhar, com o endereço na mensagem.

Depois de mudar uma versão do CDN ou incluir um ícone, uma fonte ou um vídeo, rode `npm run cdn:record` e versione o resultado. O comando abre o site com a rede real, apaga `tests/cdn/` e grava de novo; se algo não carregar, nada é alterado.

Como as cópias escondem um endereço que deixou de existir, o workflow `CDN` roda `npm run cdn:check` toda semana, e também pela aba Actions. Ele não faz parte das verificações dos PRs.

## Fluxo

Git Flow (`main`, `develop`, `feature/*`), TDD e Conventional Commits.
Os requisitos estão nas issues do repositório.
