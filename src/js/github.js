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

// Nome, linguagem e data de um repositório.
function repoLine({ name, language, pushed_at: pushedAt, html_url: url }) {
  const link = element('a', name, 'fw-semibold me-2');
  link.href = url;

  const updated = new Date(pushedAt).toLocaleDateString('pt-BR', {
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const details = [language, `atualizado em ${updated}`].filter(Boolean).join(' · ');

  const line = element('div', '');
  line.append(link, element('small', details, 'text-body-secondary'));
  return line;
}

function projectItem({ title, description, repos }) {
  const item = element('li', '', 'card card-body mb-3');
  if (title) item.append(element('h3', title, 'h5'));
  const text = description ?? repos[0].description;
  if (text) item.append(element('p', text, 'mb-2'));
  item.append(...repos.map(repoLine));
  return item;
}

// Do atualizado mais recentemente para o mais antigo; "isLast" vai para o fim.
function selectProjects(allRepos) {
  const latest = ({ repos }) => repos.map((repo) => repo.pushed_at).sort().at(-1);

  return projects
    .map((project) => ({
      ...project,
      repos: project.repos.flatMap((name) => allRepos.filter((repo) => repo.name === name)),
    }))
    .filter(({ repos }) => repos.length > 0)
    .sort((a, b) => Boolean(a.isLast) - Boolean(b.isLast) || latest(b).localeCompare(latest(a)));
}

async function showRepos() {
  const items = selectProjects(await fetchRepos()).map(projectItem);

  document.querySelector('#repos').replaceChildren(...items);
  document.querySelector('#repos-fallback').hidden = items.length > 0;
}

// Se falhar, o link para o perfil continua na página.
showRepos().catch((error) => console.warn(error));
