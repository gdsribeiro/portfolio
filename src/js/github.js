import { chosenRepos } from './repos.js';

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

function repoItem({ name, description, language, pushed_at: pushedAt, html_url: url }) {
  const link = element('a', name, 'fw-semibold');
  link.href = url;

  const updated = new Date(pushedAt).toLocaleDateString('pt-BR', {
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const details = [language, `atualizado em ${updated}`].filter(Boolean).join(' · ');

  const item = element('li', '', 'list-group-item');
  item.append(link);
  if (description) item.append(element('p', description, 'mb-1'));
  item.append(element('small', details, 'd-block text-body-secondary'));
  return item;
}

async function showRepos() {
  const repos = await fetchRepos();
  const chosen = repos
    .filter((repo) => chosenRepos.includes(repo.name))
    .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at));

  document.querySelector('#repos').replaceChildren(...chosen.map(repoItem));
  document.querySelector('#repos-fallback').hidden = chosen.length > 0;
}

// Se falhar, o link para o perfil continua na página.
showRepos().catch((error) => console.warn(error));
