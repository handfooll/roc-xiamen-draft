// Usage: node build.mjs            -> dist/ preview (form does not send)
//        API=/api/lead node build.mjs -> dist/ for the server
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync, cpSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { page } from './src/page.mjs';

const out = 'dist';
const api = process.env.API || '';
const lang = process.env.LANG_MAIN || 'zh';
rmSync(out, { recursive: true, force: true });
mkdirSync(out);

const hashed = (file, ext) => {
  const body = readFileSync(`src/${file}`);
  const name = `${file.split('.')[0]}.${createHash('sha256').update(body).digest('hex').slice(0, 10)}.${ext}`;
  writeFileSync(`${out}/${name}`, body);
  return name;
};
const css = hashed('style.css', 'css');
const js = hashed('app.js', 'js');
const t = JSON.parse(readFileSync(`content/${lang}.json`, 'utf8'));
const unis = JSON.parse(readFileSync('content/universities.json', 'utf8'));

const site = process.env.SITE_URL || ''; // e.g. https://example.com/ so chat apps can load og.png
// partner logos: every image in src/img/partners/ is shown, sorted by file name;
// the name (without an optional "01-" order prefix) becomes the alt text
const pdir = 'src/img/partners';
const partners = existsSync(pdir) ? readdirSync(pdir).filter(f => /\.(webp|png|jpe?g|svg)$/i.test(f)).sort((a, b) => a.localeCompare(b, 'zh'))
  .map(file => ({ file, name: file.replace(/\.[^.]+$/, '').replace(/^\d+[-_ ]/, '') })) : [];
const other = lang === 'zh' ? 'ru' : 'zh';
const t2 = JSON.parse(readFileSync(`content/${other}.json`, 'utf8'));
const sw = { zh: { lang: 'zh-CN', label: '中文', title: '中文版' }, ru: { lang: 'ru', label: 'RU', title: 'Русская версия' } };
writeFileSync(`${out}/index.html`, page(t, unis, { css, js, api, site, partners, alt: { ...sw[other], href: `${other}/` } }));
mkdirSync(`${out}/${other}`);
writeFileSync(`${out}/${other}/index.html`, page(t2, unis, { css, js, api, site, partners, base: '../', alt: { ...sw[lang], href: '../' } }));
writeFileSync(`${out}/404.html`, readFileSync('src/404.html', 'utf8').replace('__CSS__', css));
cpSync('src/img', `${out}/img`, { recursive: true });
for (const f of ['favicon.png', 'apple-touch-icon.png', 'og.png', 'robots.txt']) if (existsSync(`src/${f}`)) copyFileSync(`src/${f}`, `${out}/${f}`);
console.log(`built ${out}/ (${lang}, ${other} in /${other}/, api=${api || 'preview'})`);
