#!/usr/bin/env node
// Przełączenie strony z wersji testowej na produkcyjną (fitcake.uk).
// Użycie: npm run go-live -- [--mode=order|stripe|off] [--endpoint=https://…] [--final-legal]
//   --mode         tryb zamówień w data/shop.json (domyślnie: order – płatność przy odbiorze)
//   --endpoint     adres odbioru formularzy poza Netlify (Formspree, skrypt PHP…); puste = Netlify Forms
//   --final-legal  usuwa plakietki „Draft / Wersja robocza” z regulaminu i polityki prywatności
//                  (tylko po zatwierdzeniu tekstów przez Fit Cake London Ltd)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, v] = a.replace(/^--/, '').split('=');
  return [k, v ?? true];
}));
const mode = args.mode || 'order';
if (!['order', 'stripe', 'off'].includes(mode)) { console.error(`Nieznany tryb: ${mode}`); process.exit(1); }

const read = (f) => readFileSync(f, 'utf8');
const write = (f, s) => writeFileSync(f, s);
const log = [];

// 1. robots.txt – pozwalamy Google indeksować i wskazujemy mapę strony.
write('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: https://fitcake.uk/sitemap.xml\n');
log.push('robots.txt: indeksowanie włączone, sitemap fitcake.uk');

// 2. noindex – zostaje tylko na stronach podziękowania (nie powinny trafiać do Google).
const KEEP_NOINDEX = new Set(['thank-you.html', 'order-success.html']);
const NOINDEX = /\n?\s*<meta name="robots" content="noindex, nofollow">/;
let pages = 0;
for (const lang of ['en', 'pl']) {
  for (const file of readdirSync(lang).filter((f) => f.endsWith('.html'))) {
    const path = join(lang, file);
    let html = read(path);
    const before = html;
    if (!KEEP_NOINDEX.has(file)) html = html.replace(NOINDEX, '');
    if (args['final-legal']) html = html.replace(/\s*<p class="draft-tag">[^<]*<\/p>/g, '');
    if (html !== before) { write(path, html); pages += 1; }
  }
}
log.push(`HTML: zaktualizowano ${pages} stron (noindex${args['final-legal'] ? ', plakietki Draft' : ''})`);

// 3. Tryb zamówień i adres formularzy.
const shop = JSON.parse(read('data/shop.json'));
shop.mode = mode;
if (typeof args.endpoint === 'string') shop.form_endpoint = args.endpoint;
write('data/shop.json', `${JSON.stringify(shop, null, 2)}\n`);
log.push(`data/shop.json: mode = ${mode}, form_endpoint = ${shop.form_endpoint || '(Netlify Forms)'}`);

// 4. Nowy numer wersji plików (?v=), żeby przeglądarki pobrały świeże CSS/JS/dane.
const config = read('js/core/config.js');
const old = config.match(/VERSION = '([^']+)'/)[1];
const now = new Date();
const next = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}live`;
const files = ['js/core/config.js', 'index.html', '404.html',
  ...['en', 'pl'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.html')).map((f) => join(d, f)))];
for (const f of files) write(f, read(f).replaceAll(old, next));
log.push(`wersja plików: ${old} → ${next}`);

console.log(`Gotowe – wersja produkcyjna:\n- ${log.join('\n- ')}`);
if (!args['final-legal']) console.log('Uwaga: plakietki „Draft” zostały. Po zatwierdzeniu regulaminu uruchom ponownie z --final-legal.');
if (mode !== 'off' && !shop.form_endpoint) console.log('Uwaga: brak form_endpoint – zamówienia działają tylko na Netlify (Netlify Forms). Na innym serwerze ustaw --endpoint.');
