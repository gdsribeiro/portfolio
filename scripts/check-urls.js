// Confere, com a rede real, se os endereços que o site usa existem: npm run cdn:check.
import { chromium } from '@playwright/test';
import { serveSite, visitSite } from './site.js';

const site = await serveSite();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const requested = new Set();
  page.on('request', (request) => {
    if (new URL(request.url()).hostname !== 'localhost') requested.add(request.url());
  });
  const broken = await visitSite(page, site.url);

  if (broken.length) {
    console.error(`Endereços com problema:\n${broken.join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log(`${requested.size} endereços externos conferidos, sem problema.`);
  }
} finally {
  await browser.close();
  await site.close();
}
