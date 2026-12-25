// Räkna själv: besökaren skriver vad ett vanligt jobb fakturerar, sidan visar vad hemsidan kostar i samma mått.
// Bara priset från sidan och besökarens egen siffra. Inget sparas eller skickas.
(() => {
  const inp = document.getElementById('raknaJobb'), svar = document.getElementById('raknaSvar'); if (!inp || !svar) return;
  const START = 14900, MAN = 495, AR1 = START + 12 * MAN, AR = 12 * MAN;
  const kr = (n, mellan = '\u00a0') => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, mellan); // hårt mellanslag i löptext, så att talet inte bryts på två rader
  const grund = svar.textContent;
  const knappar = [...document.querySelectorAll('.rakna-snabb button')];
  const rakna = () => {
    const v = Number(inp.value.replace(/\D/g, ''));
    knappar.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === v)));
    if (!v || v < 500) { svar.textContent = grund; return; }
    const n = AR1 / v;
    const forsta = n <= 1
      ? `Första året kostar hemsidan ${kr(AR1)} kronor. Det är mindre än ett enda sådant jobb.`
      : `Första året kostar hemsidan ${kr(AR1)} kronor. Det är lika mycket som ${n < 10 ? String(Math.ceil(n * 10) / 10).replace('.', ',') : Math.ceil(n)} sådana jobb.`;
    const sedan = AR / v;
    svar.textContent = forsta + ` Därefter ${kr(AR)} kronor om året, ${sedan < 1 ? `ungefär ${Math.max(1, Math.round(sedan * 100))} procent av ett jobb` : `som ${String(Math.ceil(sedan * 10) / 10).replace('.', ',')} jobb`}.`;
  };
  inp.addEventListener('input', () => {
    const siffror = inp.value.replace(/\D/g, '').slice(0, 8);
    inp.value = siffror ? kr(Number(siffror), ' ') : '';
    rakna();
  });
  knappar.forEach(b => b.addEventListener('click', () => { inp.value = kr(Number(b.dataset.v), ' '); rakna(); }));
})();
