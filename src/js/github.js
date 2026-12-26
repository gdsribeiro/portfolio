import { projects } from './repos.js';

const API = 'https://api.github.com/users/gdsribeiro/repos?per_page=100';
const CACHE_KEY = 'github-repos';

// A API sem token aceita 60 requisições por hora, por isso o cache na sessão.
async function fetchRepos() {
  const cached = sessionStorage.getItem(CACHE_KEY);
  if (cached) return JSON.parse(cached);

  const response = await fetch(API);
  if (!response.ok) throw new Error(`GitHub respondeu ${response.status}`);

  const repos = await response.json();
  sessionStorage.setItem(CACHE_KEY, JSON.stringify(repos));
  return repos;
}

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

const latestPush = ({ repos }) => repos.map((repo) => repo.pushed_at).sort().at(-1);

// Título à esquerda e data à direita, como nos cards de Experiência.
function cardHeader(title, pushedAt) {
  const updated = new Date(pushedAt).toLocaleDateString('pt-BR', {
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const date = element('small', `atualizado em ${updated}`, 'text-body-secondary ms-auto');
  date.dataset.testid = 'period';

  const header = element('div', '', 'd-flex flex-wrap justify-content-between align-items-baseline gap-2 mb-2');
  header.append(element('h4', title, 'h5 mb-0'), date);
  return header;
}

// Link e linguagem de um repositório.
function repoLine({ language, html_url: url }, label) {
  const link = element('a', label, 'me-2');
  link.href = url;

  const line = element('div', '');
  line.append(link);
  if (language) line.append(element('small', language, 'text-body-secondary'));
  return line;
}

function projectItem(project) {
  const { title, description, repos } = project;
  const grouped = repos.length > 1;

  const body = element('div', '', 'card-body');
  body.append(cardHeader(title ?? repos[0].name, latestPush(project)));
  const text = description ?? repos[0].description;
  if (text) body.append(element('p', text, 'mb-2'));
  body.append(...repos.map((repo) => repoLine(repo, grouped ? repo.name : 'GitHub')));

  const item = element('li', '', 'card mb-3');
  item.append(body);
  return item;
}

// Do atualizado mais recentemente para o mais antigo; "isLast" vai para o fim.
function selectProjects(allRepos) {
  return projects
    .map((project) => ({
      ...project,
      repos: project.repos.flatMap((name) => allRepos.filter((repo) => repo.name === name)),
    }))
    .filter(({ repos }) => repos.length > 0)
    .sort((a, b) => Boolean(a.isLast) - Boolean(b.isLast) || latestPush(b).localeCompare(latestPush(a)));
}

async function showRepos() {
  const items = selectProjects(await fetchRepos()).map(projectItem);

  document.querySelector('#repos').replaceChildren(...items);
  document.querySelector('#repos-fallback').hidden = items.length > 0;
}

// Se falhar, o link para o perfil continua na página.
showRepos().catch((error) => console.warn(error));
