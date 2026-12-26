import { expect, test } from '@playwright/test';

// Textos revisados card a card.
const highlights = [
  ['Keep My Secrets Secret (KM2S)', 'navegadores agênticos através do treinamento de modelos'],
  ['Bilros e Algoritmos', 'Fiquei responsável pelo interpretador'],
];

const cards = [
  ['simple-snake-rust', 'feito para testar a linguagem'],
  ['piada-pura-implementada', 'Tópicos Especiais em Redes e Sistemas Distribuídos'],
  ['ResgatistasMQTT', 'geolocalização, que é exibida em um mapa', 'JavaScript', 'MQTT'],
  ['dadojs', 'desenhar os dados só com CSS'],
  [
    'Linguagens Formais e Teoria da Computação',
    'autômato finito não determinístico em uma gramática regular',
    'gramática livre de contexto em um autômato de pilha',
  ],
  ['Agenda telefônica', 'Agenda telefônica em Java.', 'reimplementada em Haskell'],
  ['pre-processador', 'resolve #include e #define'],
  ['TAD_MaxHeap', 'disciplina de Estrutura de Dados'],
  ['LancaBolinhas', 'lançamento oblíquo'],
  ['JavaForca', 'ensino médio', '2017'],
];

test.beforeEach(async ({ page }) => {
  await page.goto('/#projetos');
});

for (const [id, list] of [['destaques', highlights], ['projetos', cards]]) {
  for (const [title, ...texts] of list) {
    test(`o card ${title} de #${id} tem o texto revisado`, async ({ page }) => {
      const card = page.locator(`#${id} .card`).filter({ has: page.getByRole('heading', { name: title, exact: true }) });

      for (const text of texts) await expect(card).toContainText(text);
    });
  }
}

test('o JavaForca mostra o ano, e não a última atualização', async ({ page }) => {
  const card = page.locator('#projetos .card').filter({ hasText: 'JavaForca' });

  await expect(card.getByTestId('period')).toHaveText('2017');
});
