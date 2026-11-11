/* Cyber Run Pro build: node build.js [--strict]
   Li index.old.html + gfx.js + pro.js, aplike koreksyon yo, ekri dist/index.html (yon sèl fichye).
   Avèti si li jwenn emoji nan rezilta a (--strict = echèk). */
const fs = require('fs'), path = require('path');
const rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const out = path.join(__dirname, 'dist');
let h = rd('index.old.html');
const js = (rd('gfx.js') + '\n' + rd('pro.js') + '\n' + rd('menu.js') + '\n' + rd('drive.js')).replace(/<\/script/gi, '<\\/script');

const fixes = [
  ["const ctx = canvas.getContext('2d');", "const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });"],
  ['let cameraX = playerX * roadWidth - x;', 'let cameraX = -playerX * roadWidth - x;'],
  ['(p2Scale * (playerX * roadWidth - (x + seg.curve))', '(p2Scale * (-playerX * roadWidth - (x + seg.curve))']
];
for (const [a, b] of fixes) {
  if (h.includes(a)) h = h.replace(a, () => b);
  else if (!h.includes(b)) throw new Error('Pa jwenn: ' + a);
}
const PWA = '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#05050f"><script>if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js"))<\/script>';
if (!h.includes('manifest.webmanifest')) {
  const i = h.indexOf('</head>'); if (i < 0) throw new Error('</head> manke');
  h = h.slice(0, i) + PWA + h.slice(i);
}
h = h.replace('</head>', () => '<script>\n' + rd('i18n.js').replace(/<\/script/gi, '<\\/script') + '\n<\/script>\n</head>');   // i18n chaje anvan tout lòt kòd
const j = h.lastIndexOf('</body>'); if (j < 0) throw new Error('</body> manke');
h = h.slice(0, j) + '<script>\n' + js + '\nCRLANG.init();\n<\/script>\n' + h.slice(j);

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), h);
// Keep runtime dependencies and screenshots alongside the bundled game.
const staticFiles = [
  'sw.js', 'privacy.html', 'manifest.webmanifest',
  'three-prototype.html', 'three-racing-prototype.js', 'traffic-ai.js',
  ...fs.readdirSync(__dirname).filter(f => f.endsWith('.png'))
];
for (const f of staticFiles)
  if (!fs.existsSync(path.join(__dirname, f))) throw new Error('Missing static asset: ' + f);
  else fs.copyFileSync(path.join(__dirname, f), path.join(out, f));

let bad = 0;
h.split('\n').forEach((l, i) => {
  const m = [...l.matchAll(/\p{Extended_Pictographic}/gu)].map(x => x[0]).filter(c => !'©®™'.includes(c));
  if (m.length) { bad++; console.warn('EMOJI liy ' + (i + 1) + ': ' + m.join(' ') + '  | ' + l.trim().slice(0, 70)); }
});
console.log('Build OK -> dist/index.html (' + (h.length / 1024).toFixed(1) + ' KB)' + (bad ? ' | ' + bad + ' liy ak emoji' : ' | pa gen emoji'));
if (bad && process.argv.includes('--strict')) process.exit(1);