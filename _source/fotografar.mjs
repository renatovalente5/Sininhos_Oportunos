// Tira do próprio 3D as imagens dos sininhos (assets/img/sino-*.webp) e a de partilha (assets/img/og.jpg).
// Só é preciso quando se muda o desenho dos sininhos. Precisa do Playwright (com o Chromium) e do cwebp:
//   PLAYWRIGHT=<pasta de um projeto que o tenha instalado> node _source/fotografar.mjs
import { createRequire } from 'module'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process';
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { chromium } = createRequire(path.resolve(process.env.PLAYWRIGHT || RAIZ, 'package.json'))('playwright');
const TIPOS = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', webp: 'image/webp' };
const LARGO = 640, UM = `<!doctype html><style>body{margin:0;height:1000px}i{position:absolute;left:180px;top:200px;width:${LARGO}px;height:${LARGO * .745}px}</style><div><i data-sino="@"></i></div><script src="/assets/js/sininhos.js"></script>`;
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sininhos-'));

async function pagina(largura, altura, densidade, html) {
  const p = await browser.newPage({ viewport: { width: largura, height: altura }, deviceScaleFactor: densidade });
  p.on('pageerror', e => { throw e; });
  await p.route('**/*', r => {
    const u = new URL(r.request().url()).pathname, f = path.join(RAIZ, u);
    if (u === '/') return r.fulfill({ contentType: 'text/html', body: html });
    fs.existsSync(f) ? r.fulfill({ contentType: TIPOS[f.split('.').pop()] || 'text/plain', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  await p.goto('http://sininhos.local/'); await p.evaluate(() => document.fonts.ready);
  return p;
}

// Cada sininho, parado e com o fundo transparente: 1,4 larguras por 1,4 (a argola em cima, a sombra em baixo)
for (const [id, nome] of [['loja', 'verde'], ['doar', 'claro'], ['aulas', 'dourado'], ['donativos', 'escuro']]) {
  const p = await pagina(1000, 1000, 1, UM.replace('@', id));
  const dados = await p.evaluate(L => {
    window.Sininhos.arrancar({ ja: true, quieto: true }); window.Sininhos.passo(2);
    const de = document.querySelector('.palco canvas'), a = document.createElement('canvas'); a.width = a.height = L * 1.4;
    a.getContext('2d').drawImage(de, -(180 - L * .2), -(200 - L * .2)); return a.toDataURL('image/png');
  }, LARGO);
  const f = path.join(tmp, nome + '.png'); fs.writeFileSync(f, Buffer.from(dados.split(',')[1], 'base64'));
  execFileSync('cwebp', ['-quiet', '-q', '82', '-alpha_q', '90', f, '-o', path.join(RAIZ, 'assets/img', `sino-${nome}.webp`)]);
  await p.close(); console.log(`sino-${nome}.webp`);
}

const p = await pagina(1200, 630, 1, fs.readFileSync(path.join(RAIZ, '_source/partilha.html'), 'utf8'));
await p.evaluate(() => { window.Sininhos.arrancar({ ja: true }); window.Sininhos.parar(1 / 60); window.Sininhos.vivos().forEach((b, i) => { b.fase = i * 1.7 + 1; }); window.Sininhos.passo(150); });
await p.screenshot({ path: path.join(RAIZ, 'assets/img/og.jpg'), type: 'jpeg', quality: 88 }); console.log('og.jpg');
await browser.close(); fs.rmSync(tmp, { recursive: true });
