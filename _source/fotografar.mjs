// Tira a imagem de partilha (assets/img/og.jpg) a partir de _source/partilha.html, com o estilo e o sininho do site.
// Só é preciso quando se muda o desenho. Precisa do Playwright, com o Chromium:
//   PLAYWRIGHT=<pasta de um projeto que o tenha instalado> node _source/fotografar.mjs
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { chromium } = createRequire(path.resolve(process.env.PLAYWRIGHT || RAIZ, 'package.json'))('playwright');
const TIPOS = { css: 'text/css', woff2: 'font/woff2', webp: 'image/webp' };
const sininho = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').match(/<svg class="sininho"[\s\S]*?<\/svg>/)[0];
const html = fs.readFileSync(path.join(RAIZ, '_source/partilha.html'), 'utf8').replaceAll('{{SININHO}}', sininho);

const browser = await chromium.launch(), p = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await p.route('**/*', r => {
  const u = new URL(r.request().url()).pathname, f = path.join(RAIZ, u);
  if (u === '/') return r.fulfill({ contentType: 'text/html', body: html });
  fs.existsSync(f) ? r.fulfill({ contentType: TIPOS[f.split('.').pop()] || 'text/plain', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
});
await p.goto('http://sininhos.local/', { waitUntil: 'networkidle' });
await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode())); });
await p.screenshot({ path: path.join(RAIZ, 'assets/img/og.jpg'), type: 'jpeg', quality: 88 }); console.log('og.jpg');
await browser.close();
