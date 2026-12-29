import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';

// sha256 de cada arquivo original: o site tem que entregar os mesmos bytes, sem compactar nem converter.
const originals = {
  'Foto de Gabriel Ribeiro': 'bc6a64632d1325157d9075c9ca4d1e3a19e585a2454427910878c76a10e911f4',
  'Tela do Bilros e Algoritmos com os comandos que desenham a renda': '947624e93d3c8aee387e73a8251efe8c4ba531b2938e866bf2b086babeee876d',
  'Visitantes usando o Bilros e Algoritmos em um computador': '7e37ca4a4f3a303912451c6cc1307ef50e02a4047421d8966db3e0b335f778df',
  'Visitantes em volta de um computador durante a apresentação': '6667a93361914572282042fe555b0c96ed86fee6039e04f705b69ebaf50b51c3',
  'Grupo reunido na apresentação do projeto': '08edabf9c8066088db6015be2b68adaa9f203c6acc233b2ca937665b7c7e8c8e',
  'Equipe ao lado do pôster sobre a construção da caixa de areia': '64bb5b14d53a69f98aac4cb37ba89013d3d90e64324d706e127be8410e433722',
  'Mapa topográfico projetado sobre a caixa de areia': '3835f3d0d4027180db788195147493cc07dda66706d076d2f4db799489a8f140',
  'Três participantes no IFRJ de Portas Abertas 2018': '10fe35c66f71de69ef36d8afceee75e4460609bd79ca5021c5e586457e551e80',
  'Duas pessoas junto à caixa de areia com o mapa projetado': '7e9917ed4fcd861ec5716ba6b12ec3b5ca66b321b5c6bb2881957c0470cf030a',
  'Gabriel Ribeiro com a camiseta da Maratona de Programação': '83975c2136512b83a832b9d1d9ae59d46320c9f5b409c259c6aa4e8fbe44c93c',
  'Grupo com balões na Maratona de Programação': 'a5e9577a20306a8c6222bcb9097dde08363b9f91c85026d65456dbc947871cfc',
  'Participantes da Maratona de Programação em volta de uma mesa': 'a1370caffcd3683fbf0b1553ec738e9e74c42c47afb08504b76f8b2762606544',
  'Treinamento para a Olimpíada Brasileira de Informática em um laboratório, em 2016': 'adfa8ad40d406acaee8c6de49f0971622bffebddf0b66b757778b4715db6ed85',
};

for (const [description, hash] of Object.entries(originals)) {
  test(`entrega o arquivo original: ${description}`, async ({ page }) => {
    await page.goto('/#destaques');
    const image = page.locator(`img[alt="${description}"]`).first();
    const response = await page.request.get(new URL(await image.getAttribute('src'), page.url()).href);

    expect(createHash('sha256').update(await response.body()).digest('hex')).toBe(hash);
  });
}

// width e height reservam o espaço: têm que ser os do arquivo (a foto de perfil usa o tamanho na tela).
test('as fotos dos cards declaram as dimensões do arquivo', async ({ page }) => {
  await page.goto('/#destaques');

  for (const description of Object.keys(originals).slice(1)) {
    const image = page.locator(`img[alt="${description}"]`).first();
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
    const size = await image.evaluate((element) => [element.naturalWidth, element.naturalHeight]);
    expect(size.map(String), description).toEqual([
      await image.getAttribute('width'),
      await image.getAttribute('height'),
    ]);
  }
});
