// Demon "Prova Mina sidor": allt sker i webbläsaren, inget sparas eller skickas.
(() => {
  const $ = id => document.getElementById(id);
  const scr = document.querySelector('.scr');
  const spegla = (fran, till) => $(fran).addEventListener('input', e => { $(till).textContent = e.target.value; });
  spegla('labRubrik', 'sRubrik'); spegla('labText', 'sText');
  $('labLedig').addEventListener('change', e => { $('sLed').hidden = !e.target.checked; });
  $('labFarg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $('labFarg').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    scr.style.setProperty('--hus', b.dataset.c);
  });

  const flikar = [['tabSida', 'panSida'], ['tabKund', 'panKund']];
  const visa = (id, fokus) => flikar.forEach(([t, p]) => {
    const pa = t === id; $(t).setAttribute('aria-selected', String(pa)); $(t).tabIndex = pa ? 0 : -1; $(p).hidden = !pa; if (pa && fokus) $(t).focus();
  });
  flikar.forEach(([t], i) => {
    $(t).addEventListener('click', () => visa(t));
    $(t).addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') visa(flikar[1 - i][0], true); });
  });

  const STEG = ['Ny', 'Kontaktad', 'Offert', 'Vunnen'];
  $('labLista').addEventListener('click', e => {
    const b = e.target.closest('.st'); if (!b) return;
    const n = (Number(b.dataset.s) + 1) % STEG.length; b.dataset.s = n; b.textContent = STEG[n];
  });
  $('sForm').addEventListener('submit', e => {
    e.preventDefault();
    const jobb = $('sJobb').value.trim(); if (!jobb) return;
    const li = document.createElement('li'); li.className = 'in';
    const d = document.createElement('div'), s = document.createElement('strong'), t = document.createElement('span'), b = document.createElement('button');
    s.textContent = 'Du, nyss'; t.textContent = jobb; b.className = 'st'; b.dataset.s = 0; b.textContent = STEG[0];
    d.append(s, t); li.append(d, b); $('labLista').prepend(li);
    while ($('labLista').children.length > 5) $('labLista').lastElementChild.remove();
    $('labAntal').textContent = $('labLista').children.length;
    $('labAntal').classList.remove('ny'); void $('labAntal').offsetWidth; $('labAntal').classList.add('ny');
    $('sJobb').value = ''; $('sOk').textContent = 'Tack! Förfrågan ligger nu på Mina sidor.';
    visa('tabKund');
    // I mobilen ligger Mina sidor ovanför telefonen: visa var förfrågan landade.
    if (innerWidth <= 1000) document.querySelector('.desk').scrollIntoView({ block: 'start' });
  });

  new IntersectionObserver(([e]) => document.getElementById('game').classList.toggle('vid-slut', e.isIntersecting)).observe(document.querySelector('.foot'));
})();
