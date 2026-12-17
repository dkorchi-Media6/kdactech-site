/* KDAC TECH — script unique du site (aucune dépendance) */
{
  const root = document.documentElement;

  /* Menu mobile */
  const menu = document.querySelector('.menu');
  const nav = document.getElementById('nav');
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.focus(); }
    });
  }

  /* Pause des images animées (WCAG 2.2.2), mémorisée pour la visite */
  const KEY = 'kdac-anim-pause';
  let still = false;
  try { still = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
  const pauses = document.querySelectorAll('.pause');
  const apply = () => {
    root.classList.toggle('still', still);
    pauses.forEach(b => { b.setAttribute('aria-pressed', String(still)); b.textContent = still ? 'Relancer l’animation' : 'Mettre en pause'; });
  };
  pauses.forEach(b => b.addEventListener('click', () => {
    still = !still;
    try { sessionStorage.setItem(KEY, still ? '1' : '0'); } catch (e) {}
    apply();
  }));
  apply();

  /* Les animations hors écran sont suspendues : moins de travail pour le navigateur */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => en.target.classList.toggle('off', !en.isIntersecting)), { rootMargin: '80px' });
    document.querySelectorAll('.scene').forEach(s => io.observe(s));
  }

  /* Formulaire de demande de démo / contact
     La confirmation ne s'affiche qu'après un envoi réussi ; sinon un message d'erreur
     invite à écrire directement à contact@kdactech.com. */
  const form = document.getElementById('demande');
  if (form) {
    const EMAIL = 'contact@kdactech.com';
    const LABELS = { mounassiq: 'MounassiQ', wassit: 'Wassit', 'mounaach-akari': 'Mounaach Akari', autre: 'Autre ou projet sur mesure', komtara: 'ERP Komtara', publicite: 'Espace publicitaire' };
    const FREE = /@(gmail|hotmail|outlook|live|yahoo|icloud|aol|gmx|proton(mail)?|menara)\./i;
    const sel = form.elements.besoin;

    /* Pré-sélection depuis ?produit=… */
    const want = new URLSearchParams(location.search).get('produit');
    if (want && LABELS[want]) sel.value = want;

    const rules = {
      nom: v => v.trim().length >= 3 ? '' : 'Indiquez votre nom et prénom.',
      societe: v => v.trim().length >= 2 ? '' : 'Indiquez le nom de votre société.',
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Saisissez une adresse e-mail valide, par exemple nom@entreprise.ma.',
      tel: v => /^(\+212|00212|0)[5-7]\d{8}$/.test(v.replace(/[\s.\-()]/g, '')) ? '' : 'Saisissez un numéro marocain valide, par exemple 06 12 34 56 78.',
      besoin: v => v ? '' : 'Choisissez ce qui vous intéresse.'
    };
    const check = name => {
      const el = form.elements[name];
      const msg = rules[name](el.value || '');
      const err = document.getElementById(`err-${name}`);
      if (err) err.textContent = msg;
      el.setAttribute('aria-invalid', String(!!msg));
      return msg;
    };

    const warn = document.getElementById('hint-email');
    form.elements.email.addEventListener('input', () => {
      if (warn) warn.textContent = FREE.test(form.elements.email.value) ? 'Une adresse à votre nom de domaine d’entreprise nous permet de vous répondre plus vite.' : 'Adresse professionnelle de préférence.';
    });
    Object.keys(rules).forEach(n => {
      const el = form.elements[n];
      el.addEventListener('blur', () => { if (el.value) check(n); });
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { if (el.getAttribute('aria-invalid') === 'true') check(n); });
    });

    const summary = document.getElementById('summary');
    const sendError = document.getElementById('send-error');
    const submit = form.querySelector('[type=submit]');
    const label = submit.textContent;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      sendError.hidden = true;
      if (form.elements.site_web && form.elements.site_web.value) return; /* piège à robots */
      const bad = Object.keys(rules).map(n => [n, check(n)]).filter(([, m]) => m);
      if (bad.length) {
        summary.hidden = false;
        summary.innerHTML = '';
        const p = document.createElement('p'); p.style.margin = '0';
        p.textContent = bad.length === 1 ? 'Un champ est à corriger :' : `${bad.length} champs sont à corriger :`;
        const ul = document.createElement('ul');
        bad.forEach(([n, m]) => { const li = document.createElement('li'); const a = document.createElement('a'); a.href = '#' + n; a.textContent = m; li.append(a); ul.append(li); });
        summary.append(p, ul);
        summary.focus({ preventScroll: true });
        summary.scrollIntoView({ block: 'center' });
        return;
      }
      summary.hidden = true;

      const data = Object.fromEntries(new FormData(form));
      delete data.site_web;
      data.besoin_libelle = LABELS[data.besoin] || data.besoin;

      submit.disabled = true; submit.textContent = 'Envoi en cours…';
      let sent = false;
      try {
        const payload = Object.assign({ _subject: `${form.dataset.subject || 'Demande'} — ${data.besoin_libelle} — ${data.societe}`, _template: 'table', _captcha: 'false', _replyto: data.email }, data);
        const res = await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        const json = await res.json().catch(() => ({}));
        sent = res.ok && String(json.success) === 'true';
      } catch (err) { sent = false; }
      submit.disabled = false; submit.textContent = label;

      if (!sent) {
        const body = [`Intérêt : ${data.besoin_libelle}`, `Nom : ${data.nom}`, `Société : ${data.societe}`, `E-mail : ${data.email}`, `Téléphone : ${data.tel}`, '', data.message || ''].join('\n');
        sendError.querySelector('a').href = `mailto:${EMAIL}?subject=${encodeURIComponent((form.dataset.subject || 'Demande') + ' — ' + data.besoin_libelle + ' — ' + data.societe)}&body=${encodeURIComponent(body)}`;
        sendError.hidden = false;
        sendError.focus();
        return;
      }
      const box = document.getElementById('confirmation');
      box.querySelectorAll('[data-k=besoin]').forEach(el => { el.textContent = data.besoin_libelle; });
      box.querySelectorAll('[data-k=email]').forEach(el => { el.textContent = data.email; });
      form.hidden = true;
      box.hidden = false;
      box.focus();
    });
  }
}
