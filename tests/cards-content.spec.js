import { expect, test } from '@playwright/test';

// Textos revisados card a card.
const highlights = [
  ['Keep My Secrets Secret (KM2S)', 'navegadores agênticos através do treinamento de modelos'],
  ['Bilros e Algoritmos', 'Fiquei responsável pelo interpretador'],
  ['Organização do OstraTech', 'Participei da organização do evento, gerenciei o Instagram, com posts montados no Canva, e participei da apresentação como organizador.'],
  ['Edição de vídeo na Semana de Computação', 'Editei os vídeos abaixo, publicados no canal do Instituto de Ciência e Tecnologia da UFF.'],
];

const cards = [
  ['Este portfólio', 'O site que você está vendo. Tem testes automatizados em Playwright, que o CI do GitHub Actions roda a cada envio de código.'],
  ['Keep My Secrets Secret (KM2S)', 'Extensão de navegador que mascara dados sensíveis e os retira da página enquanto estão ocultos. É o projeto do meu TCC na UFF.'],
  ['Jogo da cobrinha em Rust', 'O clássico jogo da cobrinha, que fiz para experimentar a linguagem Rust.'],
  ['PIADA PURA', 'Cliente e servidor em C para troca de mensagens, com um protocolo próprio: o Protocolo Interativo de Amigos com Diversão A rodo. O servidor usa threads para atender vários clientes.'],
  ['Resgatistas MQTT', 'Mostra em um mapa a localização de pessoas, transmitida pelo celular delas via MQTT.'],
  ['DadoJS', 'Simulador de dados em React. O desafio foi desenhar os dados só com CSS.'],
  ['Bilros e Algoritmos', 'Cria renda de bilros a partir de comandos escritos, como em um programa. Fui responsável pelo interpretador dos comandos.'],
  ['Conversores de autômatos e gramáticas', 'Dois programas feitos em grupo: um converte autômato finito não determinístico em gramática regular; o outro, gramática livre de contexto em autômato de pilha.'],
  ['Agenda telefônica em dois paradigmas', 'A mesma agenda feita duas vezes: orientada a objetos, em Java, e funcional, em Haskell.'],
  ['Pré-processador de C/C++', 'Escrito em Python, resolve #include e #define e remove comentários, espaços e quebras de linha.'],
  ['Max-heap genérica em C', 'Tipo abstrato de dados que aceita qualquer tipo de elemento, com um exemplo que usa carros.'],
  ['Lança Bolinhas', 'Jogo educacional 2D sobre lançamento oblíquo, em C com a biblioteca PIG. O jogador ajusta o ângulo para acertar os alvos e passar de fase.'],
  ['Jogo da forca em Java', 'Um dos meus primeiros programas, feito no ensino médio.'],
];

test.beforeEach(async ({ page }) => {
  await page.goto('/#projetos');
});

for (const [title, ...texts] of highlights) {
  test(`o card ${title} de #destaques tem o texto revisado`, async ({ page }) => {
    const card = page.locator('#destaques .card').filter({ has: page.getByRole('heading', { name: title, exact: true }) });

    for (const text of texts) await expect(card).toContainText(text);
  });
}

const repoCard = (page, title) => page.locator('#projetos .card')
  .filter({ has: page.getByRole('heading', { name: title, exact: true }) });

for (const [title, text] of cards) {
  test(`o card ${title} de #projetos tem o texto revisado`, async ({ page }) => {
    await expect(repoCard(page, title).locator('p:not([data-testid])')).toHaveText(text);
  });
}

test('o pre-processador mostra #include e #define como código', async ({ page }) => {
  await expect(repoCard(page, 'Pré-processador de C/C++').locator('code')).toHaveText(['#include', '#define']);
});

test('o JavaForca mostra o ano, e não a última atualização', async ({ page }) => {
  const card = repoCard(page, 'Jogo da forca em Java');

  await expect(card.getByTestId('period')).toHaveText('2017');
});
