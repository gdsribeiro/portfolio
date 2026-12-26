// Itens da lista da aba Projetos. Repositórios no mesmo item aparecem agrupados.
// Sem "description", vale a descrição do GitHub.
export const projects = [
  { repos: ['simple-snake-rust'] },
  { repos: ['piada-pura-implementada'] },
  { repos: ['ResgatistasMQTT'], description: 'Projeto da disciplina de Sistemas Distribuídos.' },
  { repos: ['dadojs'] },
  {
    title: 'Linguagens Formais e Teoria da Computação',
    description: 'Trabalhos da disciplina de Linguagens Formais e Teoria da Computação na UFF.',
    repos: ['lftc-automato-gramatica', 'lftc-GLC-AP'],
  },
  {
    title: 'Agenda telefônica',
    description: 'Trabalho de Linguagens de Programação na UFF, reimplementado no paradigma funcional.',
    repos: ['lp-agenda-telefonica', 'lp-agenda-telefonica2'],
  },
  { repos: ['pre-processador'] },
  { repos: ['TAD_MaxHeap'] },
  { repos: ['LancaBolinhas'] },
  { repos: ['JavaForca'], description: 'Jogo da forca em Java, feito no ensino médio.', isLast: true },
];
