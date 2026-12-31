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

  /* Fil d'infos (en haut de l'accueil, en bas des autres pages) : titres du jour, défilement de droite à gauche.
     Sans fichier récent (4 jours), le message de bienvenue reste affiché. */
  let fil = document.querySelector('.fil');
  if (!fil) {
    /* Autres pages : le même bandeau, fixé en bas de l'écran */
    fil = document.createElement('section');
    fil.className = 'fil fil-bas';
    fil.setAttribute('aria-label', 'Fil d’infos IA et tech');
    fil.innerHTML = '<p class="fil-t" hidden>Infos IA <span>et tech</span></p><div class="fil-v"><div class="fil-p"><ul>'
      + '<li><span>Bienvenue chez KDAC TECH</span></li>'
      + '<li><a href="/produits/komtara/">ERP Komtara, la gestion de l’entreprise</a></li>'
      + '<li><a href="/produits/mounassiq/">MounassiQ, les agents IA sur mobile</a></li>'
      + '<li><a href="/produits/mounaach-akari/">Mounaach Akari, la promotion immobilière</a></li>'
      + '<li><a href="/produits/wassit/">Wassit, la reprise d’entreprises</a></li></ul></div></div>';
    document.body.append(fil);
    root.classList.add('a-fil-bas');
  }
  if (fil) {
    const vue = fil.querySelector('.fil-v');
    const piste = fil.querySelector('.fil-p');
    const liste = piste.querySelector('ul');
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    const VITESSE = 45; /* pixels par seconde */
    let origine = [];

    const copie = li => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('a').forEach(a => { a.tabIndex = -1; });
      return c;
    };
    const lancer = () => {
      piste.querySelectorAll('ul + ul').forEach(u => u.remove());
      liste.replaceChildren(...origine);
      fil.classList.toggle('run', !calme.matches);
      vue.scrollLeft = 0;
      if (calme.matches) return;
      /* Assez de titres pour couvrir l'écran, puis une seconde liste identique pour la boucle */
      for (let n = 0; n < 12 && liste.offsetWidth < vue.offsetWidth; n++) liste.append(...origine.map(copie));
      const double = document.createElement('ul');
      double.setAttribute('aria-hidden', 'true');
      double.append(...[...liste.children].map(copie));
      piste.append(double);
      fil.style.setProperty('--fil-d', `${Math.round(liste.offsetWidth / VITESSE)}s`);
    };
    const info = i => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      const s = document.createElement('small');
      a.href = i.url; a.target = '_blank'; a.rel = 'noopener';
      s.textContent = i.source;
      a.append(i.titre, s);
      li.append(a);
      return li;
    };
    const demarrer = () => {
      origine = [...liste.children];
      lancer();
      calme.addEventListener('change', lancer);
      let largeur = innerWidth, t;
      addEventListener('resize', () => {
        if (innerWidth === largeur) return;
        largeur = innerWidth; clearTimeout(t); t = setTimeout(lancer, 200);
      });
    };
    fetch('/assets/data/infos.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => {
        const infos = d.infos.filter(i => i.titre && i.source && /^https:\/\//.test(i.url));
        if (!infos.length || Date.now() - Date.parse(d.maj) > 4 * 864e5) return;
        liste.replaceChildren(liste.firstElementChild, ...infos.map(info));
        fil.querySelector('.fil-t').hidden = false;
      })
      .catch(() => {})
      .then(() => document.fonts ? document.fonts.ready : null)
      .then(demarrer);
  }

  /* Formulaire de demande de démo / contact
     La confirmation ne s'affiche qu'après un envoi réussi ; sinon un message d'erreur
     invite à écrire directement à contact@kdactech.com. */
  const form = document.getElementById('demande');
  if (form) {
    const EMAIL = 'contact@kdactech.com';
    const LABELS = { mounassiq: 'MounassiQ', wassit: 'Wassit', 'mounaach-akari': 'Mounaach Akari', autre: 'Autre ou projet sur mesure', komtara: 'ERP Komtara', contact: 'Message', publicite: 'Espace publicitaire' };
    const FREE = /@(gmail|hotmail|outlook|live|yahoo|icloud|aol|gmx|proton(mail)?|menara)\./i;

    /* MounassiQ : le demandeur dit s'il le veut avec Komtara ou s'il a un autre ERP (dont il donne le nom).
       /contact/?produit=mounassiq présélectionne le logiciel. */
    const besoin = form.elements.besoin, gestion = form.elements.gestion;
    const mounassiq = () => !!gestion && besoin.value === 'mounassiq';
    const autreErp = () => mounassiq() && gestion.value === 'Autre ERP';
    const majGestion = () => { document.getElementById('f-gestion').hidden = !mounassiq(); document.getElementById('f-erp_nom').hidden = !autreErp(); };
    if (gestion) {
      const p = new URLSearchParams(location.search).get('produit');
      if (p && [...besoin.options].some(o => o.value === p)) besoin.value = p;
      besoin.addEventListener('change', majGestion); gestion.addEventListener('change', majGestion); majGestion();
    }

    const rules = {
      gestion: v => !mounassiq() || v ? '' : 'Indiquez si vous voulez MounassiQ avec Komtara ou si vous avez un autre ERP.',
      erp_nom: v => !autreErp() || v.trim().length >= 2 ? '' : 'Indiquez le nom de votre ERP.',
      nom: v => v.trim().length >= 3 ? '' : 'Indiquez votre nom et prénom.',
      societe: v => v.trim().length >= 2 ? '' : 'Indiquez le nom de votre société.',
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Saisissez une adresse e-mail valide, par exemple nom@entreprise.ma.',
      tel: v => /^(\+212|00212|0)[5-7]\d{8}$/.test(v.replace(/[\s.\-()]/g, '')) ? '' : 'Saisissez un numéro marocain valide, par exemple 06 12 34 56 78.'
    };
    /* Un formulaire peut n'avoir qu'une partie des champs (liste d'attente : e-mail seul) */
    Object.keys(rules).forEach(n => { if (!form.elements[n]) delete rules[n]; });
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
      if (!mounassiq()) delete data.gestion; else data.gestion += autreErp() ? ' : ' + data.erp_nom.trim() : '';
      delete data.erp_nom;
      data.besoin_libelle = LABELS[data.besoin] || data.besoin;

      submit.disabled = true; submit.textContent = 'Envoi en cours…';
      let sent = false;
      try {
        const payload = Object.assign({ _subject: [form.dataset.subject || 'Demande', data.besoin_libelle, data.societe || data.email].join(' — '), _template: 'table', _captcha: 'false', _replyto: data.email }, data);
        const res = await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        const json = await res.json().catch(() => ({}));
        sent = res.ok && String(json.success) === 'true';
      } catch (err) { sent = false; }
      submit.disabled = false; submit.textContent = label;

      if (!sent) {
        const body = [`Intérêt : ${data.besoin_libelle}`, `Nom : ${data.nom}`, `Société : ${data.societe}`, `E-mail : ${data.email}`, `Téléphone : ${data.tel}`, ...(data.gestion ? [`Logiciel de gestion : ${data.gestion}`] : []), '', data.message || ''].join('\n');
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

/* « Être prévenu du lancement » : le mini-formulaire ne s'affiche que si data-endpoint est renseigné ; sinon le lien e-mail reste. */
document.querySelectorAll('form.prevenir').forEach(form => {
  const url = form.dataset.endpoint; if (!url) return;
  const note = form.previousElementSibling, lien = note && note.querySelector('a[href^="mailto:"]');
  const msg = form.querySelector('[role=status]'), btn = form.querySelector('button'), ts = form.querySelector('.pv-ts');
  form.hidden = false; if (lien) lien.hidden = true;
  if (ts && form.dataset.sitekey) {
    ts.className = 'pv-ts cf-turnstile'; ts.dataset.sitekey = form.dataset.sitekey; ts.dataset.language = 'fr'; ts.dataset.size = 'flexible';
    const sc = document.createElement('script'); sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'; sc.async = true; document.head.appendChild(sc);
  }
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = form.elements, email = f.email.value.trim().toLowerCase();
    if (f.site_web.value) return;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = 'Indiquez une adresse e-mail valide.'; f.email.focus(); return; }
    const jeton = form.querySelector('[name="cf-turnstile-response"]');
    btn.disabled = true; let ok = false;
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email, produit: f.produit.value, 'cf-turnstile-response': jeton ? jeton.value : '' }) });
      ok = r.ok;
    } catch (e) { ok = false; }
    btn.disabled = false;
    if (ok) { form.querySelector('.pv-row').hidden = true; msg.textContent = 'C’est noté : nous vous écrirons le jour du lancement de ' + f.produit.value + '.'; }
    else { msg.textContent = 'L’envoi n’a pas abouti. '; if (lien) { const a = lien.cloneNode(true); a.hidden = false; a.textContent = 'Écrivez-nous par e-mail'; msg.appendChild(a); } }
  });
});

/* Menu « Produits » : bouton qui ouvre la liste des logiciels (clic, clavier, Échap, clic ailleurs) */
{
  const b = document.querySelector('.nav-btn'), sub = document.getElementById('nav-produits');
  if (b && sub) {
    const ouvrir = o => { sub.hidden = !o; b.setAttribute('aria-expanded', String(o)); };
    b.addEventListener('click', () => ouvrir(sub.hidden));
    document.addEventListener('click', e => { if (!sub.hidden && !e.target.closest('.nav-prod')) ouvrir(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sub.hidden) { ouvrir(false); b.focus(); } });
    b.parentElement.addEventListener('focusout', e => { if (!b.parentElement.contains(e.relatedTarget)) ouvrir(false); });
  }
}
