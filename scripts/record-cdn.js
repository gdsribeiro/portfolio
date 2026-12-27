// Regrava tests/cdn/ a partir da rede real: npm run cdn:record.
import { createHash } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { serveSite, visitSite } from './site.js';

const folder = new URL('../tests/cdn/', import.meta.url);
// Só o que o navegador precisa: o resto da resposta (cookies, datas) fica de fora.
const keptHeaders = ['content-type', 'access-control-allow-origin'];
const extensions = {
  'text/css': 'css',
  'application/javascript': 'js',
  'text/javascript': 'js',
  'image/svg+xml': 'svg',
  'image/jpeg': 'jpg',
  'font/woff2': 'woff2',
};

// Um arquivo por endereço, com nome legível, dentro de uma pasta por site.
function fileFor(address, contentType) {
  const url = new URL(address);
  const extension = extensions[contentType.split(';')[0]];
  if (!extension) throw new Error(`Tipo sem extensão conhecida: ${contentType} em ${address}`);

  let name = url.pathname.slice(1).replace(/[^\w.@-]+/g, '_').replace(new RegExp(`\\.${extension}$`), '');
  if (url.search) name += `_${createHash('sha1').update(url.search).digest('hex').slice(0, 8)}`;
  return `${url.hostname}/${name}.${extension}`;
}

const site = await serveSite();
const browser = await chromium.launch();
const responses = new Map();
let broken;
try {
  const page = await browser.newPage();
  page.on('response', (response) => {
    if (new URL(response.url()).hostname !== 'localhost') responses.set(response.url(), response);
  });
  broken = await visitSite(page, site.url);
  if (broken.length) throw new Error(`Nada foi gravado. Falharam:\n${broken.join('\n')}`);

  const copies = [];
  for (const [url, response] of [...responses].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (response.status() !== 200) throw new Error(`Resposta ${response.status()} em ${url}`);
    const all = await response.allHeaders();
    const headers = Object.fromEntries(keptHeaders.filter((name) => all[name]).map((name) => [name, all[name]]));
    copies.push({ url, file: fileFor(url, headers['content-type']), headers, body: await response.body() });
  }

  await rm(folder, { recursive: true, force: true });
  for (const { file, body } of copies) {
    await mkdir(new URL('./', new URL(file, folder)), { recursive: true });
    await writeFile(new URL(file, folder), body);
  }
  const manifest = Object.fromEntries(copies.map(({ url, file, headers }) => [url, { file, headers }]));
  await writeFile(new URL('manifest.json', folder), `${JSON.stringify(manifest, null, 2)}\n`);

  const bytes = copies.reduce((total, { body }) => total + body.length, 0);
  console.log(`${copies.length} cópias, ${(bytes / 1024).toFixed(0)} KiB`);
} finally {
  await browser.close();
  await site.close();
}
