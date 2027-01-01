/* KDAC TECH — script unique du site. Mouvement : GSAP + ScrollTrigger et Lenis (assets/js/vendor), facultatifs :
   sans eux, le site s'affiche et fonctionne à l'identique, sans animation d'entrée. */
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
    let defile = null; /* défilement piloté par GSAP quand il est chargé, sinon par le CSS */
    const frein = v => { if (defile) window.gsap.to(defile, { timeScale: v, duration: .35, overwrite: true }); };

    const copie = li => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('a').forEach(a => { a.tabIndex = -1; });
      return c;
    };
    const lancer = () => {
      if (defile) { defile.kill(); defile = null; window.gsap.set(piste, { clearProps: 'transform' }); }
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
      if (window.gsap) {
        const l = liste.getBoundingClientRect().width;
        fil.classList.add('gs');
        defile = window.gsap.to(piste, { x: -l, duration: l / VITESSE, ease: 'none', repeat: -1 });
      }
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
      /* Survol ou clavier : le bandeau ralentit jusqu'à l'arrêt, le lien reste cliquable */
      if (matchMedia('(hover:hover)').matches) {
        vue.addEventListener('pointerenter', () => frein(0));
        vue.addEventListener('pointerleave', () => { if (!vue.matches(':focus-within')) frein(1); });
      }
      vue.addEventListener('focusin', () => frein(0));
      vue.addEventListener('focusout', () => { if (!vue.matches(':hover')) frein(1); });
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
      tel: v => /^(\+212|00212|0)[5-7]\d{8}$/.test(v.replace(/[\s.\-()]/g, '')) ? '' : 'Saisissez un numéro valide, par exemple 06 12 34 56 78.'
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

/* Mouvement (GSAP, ScrollTrigger, Lenis) : entrée du haut de page, apparition des blocs au défilement,
   défilement fluide à la molette. Rien de tout cela si le visiteur a demandé moins d'animations. */
{
  const g = window.gsap, ST = window.ScrollTrigger;
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    if (g && ST) g.registerPlugin(ST);

    /* Défilement fluide (souris et pavé tactile ; le doigt garde le défilement du téléphone) */
    if (window.Lenis) {
      const lenis = new window.Lenis({ autoRaf: !g, anchors: true });
      if (g) {
        if (ST) lenis.on('scroll', ST.update);
        g.ticker.add(t => lenis.raf(t * 1000));
        g.ticker.lagSmoothing(0);
      }
    }

    if (g) {
      dalles3D(g);
      const FIN = 'opacity,visibility,transform';
      const haut = innerHeight;

      /* Haut de page : seulement si la page vient de s'ouvrir, pour ne jamais faire clignoter un texte déjà lu */
      const tete = document.querySelector('.hero, .page-head');
      if (tete && performance.now() < 2500 && scrollY < 40) {
        const wrap = tete.querySelector('.wrap') || tete;
        const col = wrap.querySelector(':scope > div') || wrap;
        const tl = g.timeline({ defaults: { duration: .65, ease: 'power3.out', clearProps: FIN } });
        /* Grand titre : les mots montent l'un après l'autre (effet « Split Text », esprit React Bits) */
        const h1 = col.querySelector('h1');
        const ST2 = window.SplitText;
        let reste = [...col.children].filter(e => !e.hidden);
        if (h1 && h1.classList.contains('titre')) {
          /* Accueil : les trois lignes montent, le mot en italique se précise, puis son trait se trace */
          const trait = h1.querySelector('.t-trait path');
          reste = reste.filter(e => e !== h1);
          if (trait) g.set(trait, { strokeDasharray: 1, strokeDashoffset: 1 });
          tl.from(h1.querySelectorAll('.t-l'), { autoAlpha: 0, y: 26, duration: .8, stagger: .14 });
          tl.from(h1.querySelector('.t-accent'), { filter: 'blur(8px)', duration: .9, clearProps: 'filter' }, '<+.1');
          if (trait) tl.to(trait, { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut', clearProps: 'none' }, '-=.35');
          tl.from(reste, { autoAlpha: 0, y: 18, stagger: .07 }, .5);
        } else if (h1 && ST2) {
          g.registerPlugin(ST2);
          const mots = ST2.create(h1, { type: 'words', aria: 'auto' });
          reste = reste.filter(e => e !== h1);
          tl.from(mots.words, { autoAlpha: 0, y: 22, duration: .7, stagger: .045, clearProps: 'none', onComplete: () => mots.revert() });
          tl.from(reste, { autoAlpha: 0, y: 18, stagger: .07 }, .12);
        } else tl.from(reste, { autoAlpha: 0, y: 18, stagger: .07 });
        const dalles = wrap.querySelectorAll('.suite:not(.t3d) a');
        const cote = wrap.querySelector(':scope > .suite, :scope > .scene, :scope > .showcase, :scope > figure');
        if (cote) tl.from(cote, { autoAlpha: 0, y: 24 }, .15);
        if (dalles.length) tl.from(dalles, { autoAlpha: 0, x: 22, stagger: .08 }, .3);
      }

      /* Halo qui suit la souris sur les dalles (effet « Spotlight Card », esprit React Bits) */
      if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
        document.querySelectorAll('.card-p, .gov section').forEach(c => {
          c.classList.add('halo');
          c.addEventListener('pointermove', e => {
            const r = c.getBoundingClientRect();
            c.style.setProperty('--mx', `${e.clientX - r.left}px`);
            c.style.setProperty('--my', `${e.clientY - r.top}px`);
          });
        });
      }

      /* Blocs sous la ligne de flottaison : ils montent en fondu à l'arrivée dans l'écran, une seule fois */
      if (ST) {
        const blocs = [];
        document.querySelectorAll('main section:not(.fil):not(.hero):not(.page-head), footer.foot > .wrap').forEach(sec => {
          const boite = sec.matches('section') ? (sec.querySelector(':scope > .wrap') || sec) : sec;
          [...boite.children].forEach(b => {
            const d = getComputedStyle(b).display;
            const n = b.children.length;
            const grille = (d === 'grid' || d === 'flex') && n > 1 && n <= 12 && !b.matches('form, .actions, .scene, figure, ul.social, .legal');
            /* la ligne légale du pied de page reste toujours visible : tout en bas, elle n'atteignait jamais le seuil d'apparition */
            if (b.matches('.legal')) return;
            (grille ? [...b.children] : [b]).forEach(e => { if (!e.hidden && e.getBoundingClientRect().top > haut) blocs.push(e); });
          });
        });
        if (blocs.length) {
          blocs.forEach(e => e.classList.add('rv'));
          g.set(blocs, { autoAlpha: 0, y: 26 });
          ST.batch(blocs, {
            start: 'top 90%', once: true, interval: .1,
            onEnter: lot => g.to(lot, { autoAlpha: 1, y: 0, duration: .7, ease: 'power3.out', stagger: .08, overwrite: true, clearProps: FIN })
          });
          addEventListener('load', () => ST.refresh());
        }
      }
    }
  }
}

/* Dalles des logiciels en 3D (accueil) : les 4 dalles deviennent un manège qui tourne, chacune avec un écran
   du logiciel dessiné en CSS. Chaque dalle porte sa propre perspective (même point de fuite, ordre par z-index) :
   plus sûr que preserve-3d, qui découpe mal les dalles qui se croisent. Rotation automatique en boucle, sans bouton lecture ; elle attend au survol de la dalle de devant et au clavier ; glisser au doigt ou à la souris.
   Sans GSAP ou si le visiteur a demandé moins d'animations, rien ne change : la liste d'origine reste. */
function dalles3D(g) {
  const nav = document.querySelector('.hero .suite');
  const liens = nav ? [...nav.querySelectorAll(':scope > a')] : [];
  const n = liens.length;
  if (n < 3) return;
  /* Écrans d'exemple : mêmes libellés et mêmes chiffres que les illustrations des cartes produits plus bas */
  const L = (t, v) => `<span class="e-l"><span>${t}</span><b>${v}</b></span>`;
  const SC = (t, v, r) => `<span class="e-sc${r ? ' ret' : ''}"><span>${t}</span><i style="--v:${v * 5}%"></i><b>${v} %</b></span>`;
  const AF = (t, d, r) => `<span class="e-aff${r ? ' ret' : ''}"><span><b>${t}</b><span>${d}</span></span>${r ? '<em>Retenue</em>' : ''}</span>`;
  const ECRANS = [
    ['Facture F-2027-0142', L('Ciment CPJ 45 · 40 sacs', '3 120,00') + L('Fer à béton Ø 12 · 1,2 t', '12 413,33') + L('Total HT', '15 533,33') + L('TVA 20 %', '3 106,67')
      + '<span class="e-tot"><span>Total TTC (DH)</span><span>18 640,00</span></span><span class="e-ok">Écriture CGNC : débit = crédit</span>'],
    ['Assistant commercial', '<span class="e-q">Quels sont mes impayés ?</span><span class="e-r"><b>3 factures en retard,</b> 148 500,00 MAD au total.<span class="e-s">Source : Komtara · 08:12</span></span>'
      + '<span class="e-s">Carte à confirmer</span><span class="e-carte">Rappel : relancer Atlas vendredi</span><span class="e-ok">Rien ne part sans votre accord</span>'],
    ['Faisabilité urbanistique', '<span class="e-kv"><span>Parcelle<b>2 450 m²</b></span><span>Emprise au sol max.<b>60 %</b></span><span>Hauteur autorisée<b>R+4</b></span><span>Logements estimés<b>84</b></span></span>'
      + '<span class="e-s">Marge nette par scénario</span>' + SC('A · R+3', 14) + SC('B · R+4', 19, 1) + SC('C · bureaux', 11)],
    ['Votre recherche', '<span class="e-chips"><span>Distribution alimentaire</span><span>Prix : 3 à 8 M DH</span><span>Apport : 30 %</span></span>'
      + AF('Affaire A', 'Industrie · 14 M DH') + AF('Affaire B', 'Distribution · 5,2 M DH', 1) + AF('Affaire C', 'Services · 1,6 M DH') + '<span class="e-ok">Emprunt et plan à 5 ans simulés</span>']
  ];
  const el = (t, c, h) => { const e = document.createElement(t); e.className = c; if (h) e.innerHTML = h; return e; };
  const scene = el('div', 't3d-scene'), ring = el('div', 't3d-ring');
  liens.forEach((a, i) => {
    const [t, h] = ECRANS[i % ECRANS.length];
    const e = el('span', 'ecr', `<span class="e-bar"><i></i><i></i><i></i><b>${t}</b><em>Exemple</em></span><span class="e-body">${h}</span>`);
    e.setAttribute('aria-hidden', 'true');
    a.prepend(e); a.draggable = false; ring.append(a);
  });
  scene.append(ring);
  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const cmd = el('div', 't3d-cmd',
    `<button type="button" data-d="-1" aria-label="Logiciel précédent">${ico('M15 5l-7 7 7 7')}</button>` +
    `<span class="t3d-pts" aria-hidden="true">${'<i></i>'.repeat(n)}</span>` +
    `<button type="button" data-d="1" aria-label="Logiciel suivant">${ico('M9 5l7 7-7 7')}</button>`);
  nav.append(scene, cmd);
  nav.classList.add('t3d');
  const pts = [...cmd.querySelectorAll('.t3d-pts i')];

  const inc = { x: 0, y: 0 };         // inclinaison vers la souris, en degrés
  const etat = { p: -1.4 };           // position du manège, en nombre de dalles
  let cible = 0, W = 276, R = 200, devant = -1, minuterie = null;
  const arrets = { survol: false, clavier: false, loin: false, glisse: false, onglet: false };
  const ecart = i => { let d = ((i - etat.p) % n + n) % n; if (d > n / 2) d -= n; return d; };
  const mesurer = () => { W = liens[0].offsetWidth || W; R = Math.max(60, Math.min(W * .76, (scene.clientWidth - W * .46) / 2)); };
  function rendre() {
    const pas = 2 * Math.PI / n;
    liens.forEach((a, i) => {
      const d = ecart(i), k = Math.abs(d);
      const ry = Math.max(-100, Math.min(100, d * 50));
      /* le bord intérieur d'une dalle de côté ne doit jamais passer devant la dalle de face (petits écrans) */
      const x = Math.sin(d * pas) * R, z = Math.min((Math.cos(d * pas) - 1) * R, -Math.abs(Math.sin(ry * Math.PI / 180)) * W / 2 - 14 * Math.min(k, 1));
      a.style.transform = `perspective(1150px) rotateX(${inc.x.toFixed(2)}deg) rotateY(${inc.y.toFixed(2)}deg) translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg)`;
      const o = k <= 1.08 ? 1 : Math.max(0, 1 - (k - 1.08) / .5);
      a.style.opacity = o.toFixed(3);
      a.style.visibility = o < .02 ? 'hidden' : '';
      a.style.zIndex = String(100 - Math.round(k * 20));
      a.style.setProperty('--t3d-dim', Math.min(.5, k * .4).toFixed(3));
    });
    const f = ((Math.round(etat.p) % n) + n) % n;
    if (f !== devant) {
      devant = f;
      liens.forEach((a, i) => a.classList.toggle('on', i === f));
      pts.forEach((p, i) => p.classList.toggle('on', i === f));
    }
  }
  function planifier() {
    if (minuterie) minuterie.kill();
    minuterie = null;
    if (Object.values(arrets).some(Boolean)) return;
    minuterie = g.delayedCall(3.2, () => aller(cible + 1));
  }
  function aller(k, duree = 1.15) {
    cible = k;
    if (minuterie) minuterie.kill();
    g.to(etat, { p: k, duration: duree, ease: 'power3.inOut', overwrite: true, onUpdate: rendre, onComplete: planifier });
  }
  const versDalle = i => aller(Math.round(etat.p) + Math.round(ecart(i)));
  const arret = (nom, v) => { arrets[nom] = v; planifier(); };

  cmd.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    aller(cible + Number(b.dataset.d), .9);
  });
  /* Un clic sur une dalle de côté l'amène devant ; un clic sur celle de devant ouvre sa page */
  let aGlisse = false;
  liens.forEach((a, i) => {
    a.addEventListener('click', e => {
      if (aGlisse) { e.preventDefault(); return; }
      if (i !== devant && !e.metaKey && !e.ctrlKey) { e.preventDefault(); versDalle(i); }
    });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) versDalle(i); });
  });
  nav.addEventListener('focusin', () => arret('clavier', nav.matches(':has(:focus-visible)')));
  nav.addEventListener('focusout', () => arret('clavier', false));
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    /* La rotation est automatique et sans bouton ; elle attend seulement tant que la souris est sur la dalle de devant, le temps de la lire */
    liens.forEach((a, i) => {
      a.addEventListener('pointerenter', () => arret('survol', i === devant));
      a.addEventListener('pointerleave', () => arret('survol', false));
    });
    nav.addEventListener('pointerleave', () => { arret('survol', false); g.to(inc, { x: 0, y: 0, duration: .8, ease: 'power3.out', overwrite: true, onUpdate: rendre }); });
    /* Le manège s'incline légèrement vers la souris */
    scene.addEventListener('pointermove', e => {
      const r = scene.getBoundingClientRect();
      g.to(inc, { y: ((e.clientX - r.left) / r.width - .5) * 9, x: -((e.clientY - r.top) / r.height - .5) * 7, duration: .6, ease: 'power3.out', overwrite: true, onUpdate: rendre });
    });
  }
  /* Glisser à la souris ou au doigt */
  let x0 = 0, p0 = 0, suivi = null;
  scene.addEventListener('pointerdown', e => {
    if (e.button) return;
    suivi = e.pointerId; x0 = e.clientX; p0 = etat.p; aGlisse = false;
  });
  scene.addEventListener('pointermove', e => {
    if (e.pointerId !== suivi) return;
    const dx = e.clientX - x0;
    if (!aGlisse && Math.abs(dx) < 8) return;
    if (!aGlisse) { aGlisse = true; g.killTweensOf(etat); scene.classList.add('glisse'); scene.setPointerCapture(suivi); arret('glisse', true); }
    etat.p = p0 - dx / (W * .85);
    rendre();
  });
  const lacher = e => {
    if (e.pointerId !== suivi) return;
    suivi = null;
    if (!aGlisse) return;
    scene.classList.remove('glisse');
    arrets.glisse = false;
    aller(Math.round(etat.p), .6);
    setTimeout(() => { aGlisse = false; }, 0);
  };
  scene.addEventListener('pointerup', lacher);
  scene.addEventListener('pointercancel', lacher);

  if ('IntersectionObserver' in window) new IntersectionObserver(es => arret('loin', !es[0].isIntersecting), { threshold: .2 }).observe(scene);
  document.addEventListener('visibilitychange', () => arret('onglet', document.hidden));
  addEventListener('resize', () => { mesurer(); rendre(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { mesurer(); rendre(); });
  mesurer(); rendre();
  aller(0, 1.7);                       // entrée : le manège arrive en tournant
}
