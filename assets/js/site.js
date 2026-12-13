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

  /* Formulaire de demande de démo / contact */
  const form = document.getElementById('demande');
  if (form) {
    const EMAIL = 'contact@kdactech.com';
    const LABELS = { komtara: 'Komtara', 'mounaach-akari': 'Mounaach Akari', wassit: 'Wassit', mounassiq: 'MounassiQ', services: 'Intégration ou étude', publicite: 'Espace publicitaire', autre: 'Autre besoin' };
    const FREE = /@(gmail|hotmail|outlook|live|yahoo|icloud|aol|gmx|proton(mail)?|menara)\./i;

    /* Pré-sélection depuis ?produit=… ou #… */
    const want = new URLSearchParams(location.search).get('produit') || location.hash.slice(1);
    const pre = want && form.querySelector(`input[name="besoin"][value="${CSS.escape(want)}"]`);
    if (pre) pre.checked = true;

    const rules = {
      besoin: () => form.querySelector('input[name="besoin"]:checked') ? '' : 'Choisissez le produit ou le besoin qui vous intéresse.',
      nom: v => v.trim().length >= 3 ? '' : 'Indiquez votre nom et prénom.',
      societe: v => v.trim().length >= 2 ? '' : 'Indiquez le nom de votre entreprise.',
      email: v => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return 'Saisissez une adresse e-mail valide, par exemple nom@entreprise.ma.';
        return '';
      },
      tel: v => {
        const d = v.replace(/[\s.\-()]/g, '');
        return /^(\+212|00212|0)[5-7]\d{8}$/.test(d) ? '' : 'Saisissez un numéro marocain valide, par exemple 06 12 34 56 78.';
      },
      consent: (v, el) => el.checked ? '' : 'Votre accord est nécessaire pour que nous puissions vous répondre.'
    };

    const field = name => name === 'besoin' ? form.querySelector('input[name="besoin"]') : form.elements[name];
    const show = (name, msg) => {
      const err = document.getElementById(`err-${name}`);
      if (err) err.textContent = msg;
      if (name === 'besoin') { form.querySelector('fieldset.need-set').setAttribute('aria-invalid', String(!!msg)); return; }
      const el = form.elements[name];
      if (el) el.setAttribute('aria-invalid', String(!!msg));
    };
    const check = name => {
      const el = field(name);
      const msg = rules[name](el && el.value || '', el);
      show(name, msg);
      return msg;
    };

    /* Avertissement doux pour les messageries gratuites (non bloquant) */
    const warn = document.getElementById('hint-email');
    form.elements.email.addEventListener('input', () => {
      if (warn) warn.textContent = FREE.test(form.elements.email.value) ? 'Une adresse à votre nom de domaine d’entreprise nous permet de vous répondre plus vite.' : 'Adresse professionnelle de préférence.';
    });

    Object.keys(rules).forEach(n => {
      if (n === 'besoin') { form.querySelectorAll('input[name="besoin"]').forEach(r => r.addEventListener('change', () => check('besoin'))); return; }
      const el = form.elements[n];
      el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') check(n); });
      el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(n); });
      if (el.type === 'checkbox') el.addEventListener('change', () => check(n));
    });

    const summary = document.getElementById('summary');
    const submit = form.querySelector('[type=submit]');

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.elements.site_web && form.elements.site_web.value) return; /* piège à robots */
      const bad = Object.keys(rules).map(n => [n, check(n)]).filter(([, m]) => m);
      if (bad.length) {
        summary.hidden = false;
        summary.innerHTML = '';
        const p = document.createElement('p'); p.style.margin = '0';
        p.textContent = bad.length === 1 ? 'Un champ est à corriger :' : `${bad.length} champs sont à corriger :`;
        const ul = document.createElement('ul');
        bad.forEach(([n, m]) => {
          const li = document.createElement('li'); const a = document.createElement('a');
          a.href = '#' + (n === 'besoin' ? 'besoin-komtara' : n); a.textContent = m; li.append(a); ul.append(li);
        });
        summary.append(p, ul);
        summary.focus({ preventScroll: true });
        summary.scrollIntoView({ block: 'center' });
        return;
      }
      summary.hidden = true;

      const data = Object.fromEntries(new FormData(form));
      data.besoin_libelle = LABELS[data.besoin] || data.besoin;
      delete data.site_web;

      submit.disabled = true; submit.textContent = 'Envoi en cours…';
      let sent = false;
      const endpoint = form.dataset.endpoint;
      if (endpoint) {
        try {
          const payload = Object.assign({ _subject: `Demande ${data.besoin_libelle} — ${data.societe}`, _template: 'table', _captcha: 'false', _replyto: data.email }, data);
          const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
          const json = await res.json().catch(() => ({}));
          sent = res.ok && String(json.success) === 'true';
        } catch (err) { sent = false; }
      }
      done(data, sent);
    });

    function done(data, sent) {
      const box = document.getElementById('confirmation');
      const subject = `Demande ${data.besoin_libelle} — ${data.societe}`;
      const body = [
        `Besoin : ${data.besoin_libelle}`, `Nom : ${data.nom}`, `Fonction : ${data.fonction || '—'}`, `Société : ${data.societe}`,
        `Ville : ${data.ville || '—'}`, `E-mail : ${data.email}`, `Téléphone : ${data.tel}`, '', data.message || ''
      ].join('\n');
      box.querySelectorAll('[data-k=besoin]').forEach(el => { el.textContent = data.besoin_libelle; });
      box.querySelectorAll('[data-k=email]').forEach(el => { el.textContent = data.email; });
      box.querySelector('.sent').hidden = !sent;
      const fb = box.querySelector('.fallback');
      fb.hidden = sent;
      if (!sent) {
        const a = fb.querySelector('a.btn');
        a.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        fb.querySelector('pre').textContent = `À : ${EMAIL}\nObjet : ${subject}\n\n${body}`;
        const copy = fb.querySelector('.copy');
        copy.onclick = async () => {
          try { await navigator.clipboard.writeText(`${subject}\n\n${body}`); copy.textContent = 'Texte copié'; }
          catch (e) { copy.textContent = 'Copie impossible : sélectionnez le texte'; }
        };
      }
      form.hidden = true;
      box.hidden = false;
      box.focus();
      box.scrollIntoView({ block: 'start' });
    }
  }
}
