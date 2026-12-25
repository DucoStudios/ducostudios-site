// Skissförfrågan: postar till CRM:et (konto webb, magnet hemsida-skiss) så att den hamnar i Sälj under Trattar.
// Källan säger vilken knapp som ledde hit (topp, meny, demo, pris, mobilrad, sidfot, spel), plus ?k= från en kampanjlänk.
(() => {
  const f = document.getElementById('skissForm'); if (!f) return;
  const fel = document.getElementById('skissFel'), tack = document.getElementById('skissTack');
  const kampanj = (new URLSearchParams(location.search).get('k') || '').replace(/[^a-z0-9-]/gi, '').slice(0, 30);
  let knapp = 'direkt';
  document.addEventListener('click', e => { const a = e.target.closest('a[data-k]'); if (a) knapp = a.dataset.k; });
  const doman = s => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[?#\s]/)[0].replace(/\/$/, '');
  const visaFel = (text, falt) => {
    fel.textContent = text; fel.hidden = false;
    f.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
    if (falt) { falt.setAttribute('aria-invalid', 'true'); falt.focus(); }
  };
  f.addEventListener('submit', async e => {
    e.preventDefault(); fel.hidden = true;
    const d = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()]));
    if (!d.firma) return visaFel('Skriv vad firman heter.', f.firma);
    if (!d.namn) return visaFel('Skriv ditt namn, så vet jag vem jag ska fråga efter.', f.namn);
    if (d.telefon.replace(/\D/g, '').length < 7) return visaFel('Skriv numret jag ska ringa.', f.telefon);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return visaFel('Skriv en e-postadress, dit skickar jag länken till skissen.', f.email);
    const sajt = d.sajt ? doman(d.sajt) : '';
    const skicka = f.querySelector('button'); skicka.disabled = true;
    try {
      const r = await fetch('https://portal.ducomaison.fr/api/list/subscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          konto: 'webb', magnet: 'hemsida-skiss', email: d.email, namn: d.namn, telefon: d.telefon,
          meddelande: 'Företag: ' + d.firma.replace(/\./g, ' ') + '.' + (sajt ? ' Sajt: ' + sajt + '.' : ' Ingen sida angiven.'),
          kalla: ['skiss', knapp, kampanj].filter(Boolean).join('-'), webbplats: d.webbplats || ''
        })
      });
      if (!r.ok) throw new Error();
      document.getElementById('skissNamn').textContent = ', ' + d.namn.split(/\s+/)[0];
      document.getElementById('skissTel').textContent = d.telefon;
      f.hidden = true; tack.hidden = false; tack.focus({ preventScroll: true });
      tack.scrollIntoView({ block: 'center' });
    } catch {
      fel.innerHTML = 'Det gick inte att skicka just nu. Ring 076-174 60 33 eller <a href="mailto:david@ducostudios.com?subject=Gratis%20skiss%20p%C3%A5%20hemsida">mejla david@ducostudios.com</a>, så löser vi det ändå.';
      fel.hidden = false; skicka.disabled = false;
    }
  });

  // Mobilens knapprad: syns efter toppen, göms vid formuläret och sidfoten.
  const rad = document.getElementById('mrad'), topp = document.getElementById('top');
  if (!rad || !topp) return;
  const syns = new Set();
  const uppdatera = () => { rad.hidden = syns.size > 0; };
  const io = new IntersectionObserver(es => { es.forEach(x => x.isIntersecting ? syns.add(x.target) : syns.delete(x.target)); uppdatera(); });
  [topp, document.getElementById('skiss'), document.querySelector('.foot')].forEach(el => el && io.observe(el));
})();
