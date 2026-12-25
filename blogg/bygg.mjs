// Bygger bloggen och branschsidorna: blogg/artiklar/*.md -> blogg/<slug>/index.html, bransch/*.md -> /<slug>/index.html,
// blogg/index.html och sitemap.xml.
// Kör: node blogg/bygg.mjs (inga beroenden). Tankesättet är "They Ask, You Answer":
// varje artikel svarar ärligt på en fråga kunden faktiskt ställer (pris, problem, jämförelser, bäst i, recensioner).
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BLOGG = dirname(fileURLToPath(import.meta.url));
const ROT = join(BLOGG, '..');
const SAJT = 'https://ducostudios.com';

// Sidtitel: företagsnamnet läggs till bara om titeln då ryms i sökresultatet (65 tecken).
const sidtitel = t => (t.length + 15 <= 65 ? `${t} | Duco Studios` : t);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function lasArtikel(fil, mapp = join(BLOGG, 'artiklar'), krav = ['titel', 'beskrivning', 'datum', 'kategori']) {
  const rå = readFileSync(join(mapp, fil), 'utf8');
  const m = rå.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${fil}: saknar frontmatter`);
  const meta = {};
  for (const rad of m[1].split('\n')) {
    const i = rad.indexOf(':');
    if (i > 0) meta[rad.slice(0, i).trim()] = rad.slice(i + 1).trim().replace(/^"(.*)"$/, '$1');
  }
  for (const k of krav) if (!meta[k]) throw new Error(`${fil}: saknar ${k}`);
  meta.slug = fil.replace(/\.md$/, '');
  meta.utkast = meta.utkast === 'ja';
  return { ...meta, html: markdown(m[2]) };
}

// Liten markdown: ##/### rubriker, stycken, listor (- och 1.), > citat, **fet**, *kursiv*, [länk](url).
function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => {
      const extern = /^https?:/.test(u) && !u.startsWith(SAJT);
      return `<a href="${u}"${extern ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
    });
}
function markdown(text) {
  const ut = [];
  const block = text.trim().split(/\n\s*\n/);
  for (const b of block) {
    const rader = b.split('\n');
    if (/^### /.test(b)) ut.push(`<h3>${inline(b.slice(4))}</h3>`);
    else if (/^## /.test(b)) ut.push(`<h2>${inline(b.slice(3))}</h2>`);
    else if (rader.every(r => /^- /.test(r))) ut.push(`<ul>${rader.map(r => `<li>${inline(r.slice(2))}</li>`).join('')}</ul>`);
    else if (rader.every(r => /^\d+\. /.test(r))) ut.push(`<ol>${rader.map(r => `<li>${inline(r.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`);
    else if (rader.every(r => /^> ?/.test(r))) ut.push(`<blockquote><p>${inline(rader.map(r => r.replace(/^> ?/, '')).join(' '))}</p></blockquote>`);
    else ut.push(`<p>${inline(rader.join(' '))}</p>`);
  }
  return ut.join('\n');
}

const MANAD = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
const datumText = d => { const [y, m, dd] = d.split('-').map(Number); return `${dd} ${MANAD[m - 1]} ${y}`; };

const IKON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%231737c4'/%3E%3Crect x='17' y='6' width='9' height='9' fill='%23ff503c'/%3E%3Crect x='6' y='17' width='9' height='9' fill='%23fbf0dc'/%3E%3C/svg%3E";

function sida({ titel, beskrivning, kanon, upp, innehall, jsonld, typ }) {
  return `<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(beskrivning)}">
<link rel="canonical" href="${kanon}">
<meta property="og:title" content="${esc(titel)}">
<meta property="og:description" content="${esc(beskrivning)}">
<meta property="og:type" content="${typ || 'website'}">
<meta property="og:url" content="${kanon}">
<meta property="og:site_name" content="Duco Studios">
<meta property="og:locale" content="sv_SE">
<meta property="og:image" content="${SAJT}/bilder/delning.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1737c4">
<link rel="icon" href="${IKON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&family=Schibsted+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
<link rel="stylesheet" href="${upp}style.css">
<link rel="stylesheet" href="${upp}blogg/blogg.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
<script src="https://portal.ducomaison.fr/t.js" defer></script>
</head>
<body class="b">
<a class="skip" href="#innehall">Hoppa till innehållet</a>
<header class="nav solid" id="nav">
  <a class="nav-logo" href="${upp}" aria-label="Duco Studios, till startsidan"><img src="${upp}bilder/logo.png" alt="Duco Studios" width="900" height="473"></a>
  <nav class="nav-links" aria-label="Huvudmeny">
    <a href="${upp}#exempel">Exempel</a>
    <a href="${upp}#pris">Pris</a>
    <a href="${upp}blogg/" aria-current="${kanon.endsWith('/blogg/') ? 'page' : 'false'}">Frågor och svar</a>
  </nav>
  <a class="nav-cta" href="${upp}#skiss">Få en gratis skiss <span class="fa-solid fa-arrow-right" aria-hidden="true"></span></a>
</header>
<main id="innehall">
${innehall}
</main>
<footer class="foot">
  <div class="wrap foot-legal">
    <p>Duco Studios är nom commercial för David Bergqvist EI, SIREN 108 215 542, Languedoc, Frankrike. Vi arbetar på svenska med kunder i Sverige.</p>
    <p><a href="${upp}">Till startsidan</a></p>
  </div>
</footer>
</body>
</html>
`;
}

const filer = readdirSync(join(BLOGG, 'artiklar')).filter(f => f.endsWith('.md'));
const alla = filer.map(f => lasArtikel(f)).sort((a, b) => b.datum.localeCompare(a.datum) || a.titel.localeCompare(b.titel, 'sv'));
const publicerade = alla.filter(a => !a.utkast);

const kort = a => `<li class="b-kort"><a href="${a.slug}/"><span class="b-kat">${esc(a.kategori)}</span><strong>${esc(a.titel)}</strong><span class="b-ing">${esc(a.beskrivning)}</span></a></li>`;

for (const a of alla) {
  const andra = publicerade.filter(x => x.slug !== a.slug).slice(0, 3);
  const kanon = `${SAJT}/blogg/${a.slug}/`;
  const innehall = `<article class="b-art">
  <div class="b-wrap">
    <p class="b-meta"><a href="../">Frågor och svar</a><span aria-hidden="true">/</span>${esc(a.kategori)}</p>
    <h1 class="b-titel">${esc(a.titel)}</h1>
    <p class="b-ingress">${esc(a.beskrivning)}</p>
    <p class="b-av">David Bergqvist, Duco Studios. <time datetime="${a.datum}">${datumText(a.datum)}</time></p>
    <div class="b-text">
${a.html}
    </div>
    <aside class="b-cta">
      <p class="b-cta-h">Vill du se hur din kunde se ut?</p>
      <p>Du får en gratis skiss på startsidan. Gillar du den inte är vi klara där.</p>
      <a class="btn btn-red" href="../../?k=blogg#skiss">Få en gratis skiss <span class="fa-solid fa-arrow-right" aria-hidden="true"></span></a>
    </aside>
  </div>
</article>
${andra.length ? `<section class="b-mer"><div class="b-wrap"><h2>Fler frågor vi får</h2><ul class="b-lista">${andra.map(x => kort(x).replace(`href="${x.slug}/"`, `href="../${x.slug}/"`)).join('')}</ul></div></section>` : ''}`;
  const jsonld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a.titel, description: a.beskrivning, datePublished: a.datum, inLanguage: 'sv', author: { '@type': 'Person', name: 'David Bergqvist' }, publisher: { '@type': 'Organization', name: 'Duco Studios' }, mainEntityOfPage: kanon };
  const ut = join(BLOGG, a.slug);
  mkdirSync(ut, { recursive: true });
  let html = sida({ titel: sidtitel(a.sidtitel || a.titel), beskrivning: a.beskrivning, kanon, upp: '../../', innehall, jsonld, typ: 'article' });
  if (a.utkast) html = html.replace('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"');
  writeFileSync(join(ut, 'index.html'), html);
}

const index = `<section class="b-topp">
  <div class="b-wrap">
    <p class="b-meta">Frågor och svar</p>
    <h1 class="b-titel">Det du undrar innan du köper en hemsida</h1>
    <p class="b-ingress">Vad det kostar, vad som kan gå fel och när du ska välja någon annan än oss. Raka svar på frågorna hantverkare och småföretagare ställer till oss.</p>
  </div>
</section>
<section class="b-mer b-mer-index"><div class="b-wrap"><ul class="b-lista">${publicerade.map(kort).join('')}</ul>
<p class="b-fraga">Saknar du en fråga? Mejla <a href="mailto:david@ducostudios.com?subject=Fr%C3%A5ga%20till%20bloggen">david@ducostudios.com</a>, så svarar vi här.</p></div></section>`;
writeFileSync(join(BLOGG, 'index.html'), sida({ titel: 'Frågor och svar om hemsidor för småföretag | Duco Studios', beskrivning: 'Vad kostar en hemsida, vad ska den innehålla och vad händer om du slutar? Raka svar för hantverkare och småföretag.', kanon: `${SAJT}/blogg/`, upp: '../', innehall: index }));

// Branschsidor: bransch/*.md -> /<slug>/index.html. En sida per yrke med egen text, inte kopior med utbytt ord.
const BRANSCH = join(ROT, 'bransch');
const branscher = readdirSync(BRANSCH).filter(f => f.endsWith('.md')).map(f => lasArtikel(f, BRANSCH, ['titel', 'h1', 'beskrivning', 'yrke', 'kod'])).sort((x, y) => x.yrke.localeCompare(y.yrke, 'sv'));
for (const b of branscher) {
  const kanon = `${SAJT}/${b.slug}/`;
  const andra = branscher.filter(x => x.slug !== b.slug);
  const innehall = `<article class="b-art">
  <div class="b-wrap">
    <p class="b-meta"><a href="../">Hemsidor för hantverkare</a><span aria-hidden="true">/</span>${esc(b.yrke)}</p>
    <h1 class="b-titel">${esc(b.h1)}</h1>
    <p class="b-ingress">${esc(b.beskrivning)}</p>
    <div class="b-text">
${b.html}
    </div>
    <aside class="b-cta">
      <p class="b-cta-h">Vill du se hur din kunde se ut?</p>
      <p>Du får en gratis skiss på startsidan, gjord för just din firma. Gillar du den inte är vi klara där.</p>
      <a class="btn btn-red" href="../?k=${b.kod}#skiss">Få en gratis skiss <span class="fa-solid fa-arrow-right" aria-hidden="true"></span></a>
      <a class="b-cta-tel" href="tel:+46761746033"><span class="fa-solid fa-phone" aria-hidden="true"></span> 076-174 60 33</a>
    </aside>
  </div>
</article>
<section class="b-mer"><div class="b-wrap"><h2>Fler yrken</h2><ul class="b-yrken">${andra.map(x => `<li><a href="../${x.slug}/">${esc(x.h1)}</a></li>`).join('')}<li><a href="../#exempel">Se en exempelsida</a></li></ul></div></section>`;
  const jsonld = { '@context': 'https://schema.org', '@type': 'Service', name: b.titel, description: b.beskrivning, serviceType: 'Webbdesign och drift av hemsida', areaServed: { '@type': 'Country', name: 'Sverige' }, provider: { '@type': 'ProfessionalService', name: 'Duco Studios', url: `${SAJT}/`, telephone: '+46761746033' }, url: kanon };
  mkdirSync(join(ROT, b.slug), { recursive: true });
  writeFileSync(join(ROT, b.slug, 'index.html'), sida({ titel: sidtitel(b.titel), beskrivning: b.beskrivning, kanon, upp: '../', innehall, jsonld }));
}

// Sitemap med senaste ändring: artiklarnas datum, övriga sidor dagens bygge.
const idag = new Date().toISOString().slice(0, 10);
const urls = [[`${SAJT}/`, idag], ...branscher.map(b => [`${SAJT}/${b.slug}/`, idag]), [`${SAJT}/hemsidekoll/`, idag], [`${SAJT}/guide/`, idag], [`${SAJT}/blogg/`, idag], ...publicerade.map(a => [`${SAJT}/blogg/${a.slug}/`, a.datum > idag ? idag : a.datum])];
writeFileSync(join(ROT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `<url><loc>${u}</loc><lastmod>${d}</lastmod></url>`).join('\n')}\n</urlset>\n`);

console.log(`Byggde ${alla.length} artiklar (${publicerade.length} publicerade), ${branscher.length} branschsidor, blogg/index.html och sitemap.xml.`);
