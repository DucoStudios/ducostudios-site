// Bygger guiden "Vad är en hemsida värd för ett byggföretag?" (lead magnet för bolag utan hemsida).
// Texten ligger i guide/guide.md och är den version David godkände 2026-12-23 (granskningspost 212).
// Kör: node guide/bygg.mjs   (skriver guide/index.html och guide/print.html, inga beroenden)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAPP = dirname(fileURLToPath(import.meta.url));
const SAJT = 'https://ducostudios.com';
const TITEL = 'Vad är en hemsida värd för ett byggföretag? Guide med uträkning';
const SAMTYCKE = 'Jag vill att David på Duco Studios hör av sig om guiden och en skiss.';
const PDF = 'hemsidans-varde-for-byggforetag.pdf';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');

function markdown(text) {
  const ut = [];
  // Rubriker i guide.md står direkt ovanför sin text utan blankrad: dela dem till egna block.
  const block = text.trim().replace(/^(### .+)\n(?!\n)/gm, '$1\n\n').split(/\n\s*\n/);
  for (const b of block) {
    const rader = b.split('\n');
    if (/^### /.test(b)) ut.push(`<h2>${inline(b.slice(4))}</h2>`);
    else if (rader.every(r => /^- /.test(r))) ut.push(`<ul>${rader.map(r => `<li>${inline(r.slice(2))}</li>`).join('')}</ul>`);
    else if (rader.every(r => /^\d+\. /.test(r))) ut.push(`<ol>${rader.map(r => `<li>${inline(r.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`);
    else if (rader.every(r => /^\|/.test(r))) {
      const rad = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const [huvud, , ...kropp] = rader;
      ut.push(`<table><thead><tr>${rad(huvud).map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${kropp.map(r => `<tr>${rad(r).map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    } else ut.push(`<p>${inline(rader.join(' '))}</p>`);
  }
  return ut.join('\n');
}

const guide = markdown(readFileSync(join(MAPP, 'guide.md'), 'utf8'));
const IKON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%231737c4'/%3E%3C/svg%3E";

const form = `<aside class="g-form" id="pdf">
  <h2>Ladda ner guiden som PDF</h2>
  <p>Fyll i dina uppgifter så får du PDF:en direkt på sidan. E-postadress behövs, telefon är frivilligt.</p>
  <form id="gForm" novalidate>
    <label>Namn<input name="namn" autocomplete="name" required></label>
    <label>Företag<input name="foretag" autocomplete="organization"></label>
    <label>E-post<input name="email" type="email" autocomplete="email" required></label>
    <label>Telefon (frivilligt)<input name="telefon" type="tel" autocomplete="tel"></label>
    <input class="g-hp" name="webbplats" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label class="g-check"><input type="checkbox" name="samtycke" required> <span>${esc(SAMTYCKE)}</span></label>
    <button class="btn btn-red" type="submit">Ladda ner PDF <span class="fa-solid fa-arrow-down" aria-hidden="true"></span></button>
    <p class="g-fel" id="gFel" role="alert" hidden></p>
  </form>
  <div class="g-tack" id="gTack" hidden>
    <p><strong>Tack.</strong> Här är guiden:</p>
    <a class="btn btn-red" href="${PDF}" download>Öppna PDF:en <span class="fa-solid fa-arrow-down" aria-hidden="true"></span></a>
    <p>Du kan när som helst be oss sluta höra av oss, genom att svara på ett mejl eller skriva till david@ducostudios.com.</p>
  </div>
  <p class="g-liten">Dina uppgifter används bara för att skicka guiden och höra av oss om den, om du kryssat i rutan. Du kan be oss ta bort dem.</p>
</aside>`;

const skript = `
const f = document.getElementById('gForm'), fel = document.getElementById('gFel');
const kod = new URLSearchParams(location.search).get('k') || 'qr';
f.addEventListener('submit', async e => {
  e.preventDefault(); fel.hidden = true;
  const d = Object.fromEntries(new FormData(f));
  if (!f.samtycke.checked || !d.namn || !d.email) { fel.textContent = 'Fyll i namn och e-post och kryssa i rutan.'; fel.hidden = false; return; }
  const knapp = f.querySelector('button'); knapp.disabled = true;
  try {
    const r = await fetch('https://portal.ducomaison.fr/api/list/subscribe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ konto: 'webb', magnet: 'hemsida-guide', email: d.email, namn: d.namn, telefon: d.telefon || undefined,
        meddelande: 'Företag: ' + (d.foretag || '') + '. Samtycke: ${SAMTYCKE.replace(/'/g, "\\'")}', kalla: 'guide-' + kod, webbplats: d.webbplats || '' })
    });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Något gick fel.');
    f.hidden = true; document.getElementById('gTack').hidden = false;
  } catch (x) { fel.textContent = x.message + ' Mejla david@ducostudios.com så skickar jag guiden.'; fel.hidden = false; knapp.disabled = false; }
});`;

const sida = `<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(TITEL)} | Duco Studios</title>
<meta name="description" content="Vad en hemsida gör för ett byggföretag, vad den inte gör, och en uträkning av vad den kostar mot vad ett jobb är värt.">
<meta name="robots" content="noindex">
<link rel="canonical" href="${SAJT}/guide/">
<meta name="theme-color" content="#1737c4">
<link rel="icon" href="${IKON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&family=Schibsted+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
<link rel="stylesheet" href="../style.css">
<link rel="stylesheet" href="../blogg/blogg.css">
<link rel="stylesheet" href="guide.css">
<meta property="og:type" content="website">
<meta property="og:url" content="https://ducostudios.com/guide/">
<meta property="og:site_name" content="Duco Studios">
<meta property="og:image" content="https://ducostudios.com/bilder/delning.jpg">
<meta name="twitter:card" content="summary_large_image">
<script src="https://portal.ducomaison.fr/t.js" defer></script>
</head>
<body class="b">
<a class="skip" href="#innehall">Hoppa till innehållet</a>
<header class="nav solid" id="nav">
  <a class="nav-logo" href="../" aria-label="Duco Studios, till startsidan"><img src="../bilder/logo.png" alt="Duco Studios" width="900" height="473"></a>
  <nav class="nav-links" aria-label="Huvudmeny"><a href="../#pris">Pris</a><a href="../blogg/">Frågor och svar</a></nav>
  <a class="nav-cta" href="#pdf">Ladda ner PDF <span class="fa-solid fa-arrow-down" aria-hidden="true"></span></a>
</header>
<main id="innehall">
<article class="b-art"><div class="b-wrap">
  <p class="b-meta">Guide</p>
  <h1 class="b-titel">${esc(TITEL)}</h1>
  <p class="b-av">David Bergqvist, Duco Studios.</p>
  <div class="b-text">
${guide}
  </div>
  ${form}
</div></article>
</main>
<footer class="foot"><div class="wrap foot-legal">
  <p>Duco Studios är nom commercial för David Bergqvist EI, SIREN 108 215 542, Languedoc, Frankrike.</p>
  <p><a href="../">Till startsidan</a></p>
</div></footer>
<script>${skript}</script>
</body>
</html>
`;
writeFileSync(join(MAPP, 'index.html'), sida);

// Utskriftsversionen blir PDF:en. Samma text, ingen navigering eller formulär.
const tryck = `<!doctype html><html lang="sv"><head><meta charset="utf-8"><title>${esc(TITEL)}</title>
<style>
@page { size: A4; margin: 18mm 18mm 20mm; }
body { font: 11pt/1.55 "Helvetica Neue", Arial, sans-serif; color: #0a0e24; }
h1 { font: 800 25pt/1.1 "Arial Black", Arial, sans-serif; margin: 0 0 6mm; color: #1737c4; }
h2 { font-size: 14pt; margin: 8mm 0 2mm; color: #1737c4; break-after: avoid; }
p, li { margin: 0 0 2.4mm; } ul, ol { padding-left: 6mm; }
table { border-collapse: collapse; margin: 2mm 0 4mm; } th, td { border: 1px solid #0a0e24; padding: 1.6mm 4mm; text-align: left; }
th { background: #fbf0dc; } .av { color: #555; margin-bottom: 4mm; } .fot { margin-top: 10mm; padding-top: 3mm; border-top: 1px solid #0a0e24; font-size: 9pt; color: #555; }
</style></head><body>
<h1>${esc(TITEL)}</h1><p class="av">David Bergqvist, Duco Studios</p>
${guide}
<p class="fot">Duco Studios är nom commercial för David Bergqvist EI, SIREN 108 215 542, Languedoc, Frankrike. ducostudios.com</p>
</body></html>
`;
writeFileSync(join(MAPP, 'print.html'), tryck);
console.log('Byggde guide/index.html och guide/print.html');
