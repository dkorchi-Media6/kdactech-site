/* KDAC TECH — essai gratuit de Komtara (14 jours) : formulaire relié directement à la console Komtara (réservation vérifiée).
   Les mêmes contrôles que la console (ICE 15 chiffres, RC pour une société, mobile 06/07…) ; la source de la publicité
   (utm_source, utm_medium, utm_campaign) est gardée pour savoir quelle annonce amène les essais. */
{
  const form = document.getElementById('essai');
  if (form) {
    const SOCIETES = ['SARL', 'SARL AU', 'SA', 'SNC'];
    const ACTIVITES = ["BTP, sanitaires, cuisines et menuiserie", "Cafés, hôtels, restaurants (CHR)", "Alimentation générale / épicerie", "Garage automobile / pièces auto", "Parapharmacie", "Quincaillerie", "Électricité / plomberie", "Peinture / droguerie", "Prêt-à-porter", "Chaussures / maroquinerie", "Optique", "Informatique / téléphonie", "Électroménager", "Jardinage / motoculture", "Boulangerie / pâtisserie", "Boucherie / volailles", "Poissonnerie", "Papeterie / fournitures de bureau", "Sport / fitness", "Décoration / ameublement", "Animalerie", "Pressing / blanchisserie", "Coiffure / esthétique", "Services / maintenance", "Droguerie / produits d'entretien", "Pharmacie", "Immobilier / location", "Nettoyage industriel / 3D (hygiène)", "Verrerie / miroiterie / aluminium", "Transit / commissionnaire en douane"];
    const COURT = !!form.dataset.court;                                  /* formulaire court : société, nom, e-mail, mobile */
    const sel = form.elements.activite;
    const GROUPES = [['Commerce', /alimentation|quincaillerie|droguerie|prêt-à-porter|chaussures|informatique|électroménager|jardinage|papeterie|sport|décoration|animalerie|garage/i], ['BTP et artisanat', /btp|électricité|verrerie/i], ['Restauration et alimentation', /cafés|boulangerie|boucherie|poissonnerie/i], ['Santé', /pharmacie|optique/i], ['Services', /pressing|coiffure|services|nettoyage|transit/i], ['Immobilier', /immobilier/i]];
    /* Les valeurs envoyées (value) restent les libellés d'origine ; seuls des groupes sont ajoutés. */
    const remplir = L => { if (!sel) return; sel.length = 1; sel.querySelectorAll('optgroup').forEach(g => g.remove());
      const rangs = new Map(); L.forEach(a => { const g = GROUPES.find(x => x[1].test(a)); const k = g ? g[0] : 'Autres activités'; if (!rangs.has(k)) rangs.set(k, []); rangs.get(k).push(a); });
      [...GROUPES.map(g => g[0]), 'Autres activités'].forEach(k => { if (!rangs.has(k)) return; const og = document.createElement('optgroup'); og.label = k; rangs.get(k).forEach(a => og.appendChild(new Option(a, a))); sel.appendChild(og); });
      sel.add(new Option('Autre', 'Autre')); };
    remplir(ACTIVITES);
    if (form.dataset.activites) fetch(form.dataset.activites).then(r => r.ok ? r.json() : null).then(j => { if (j && Array.isArray(j.activites) && j.activites.length) { const v = sel.value; remplir(j.activites); sel.value = v; } }).catch(() => {});

    /* Source de la publicité, gardée pour la visite (le visiteur peut passer par d'autres pages avant de s'inscrire) */
    const q = new URLSearchParams(location.search);
    let source = {};
    try { source = JSON.parse(sessionStorage.getItem('kdac-source') || '{}'); } catch (e) {}
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(k => { if (q.get(k)) source[k] = q.get(k).slice(0, 40); });
    try { sessionStorage.setItem('kdac-source', JSON.stringify(source)); } catch (e) {}

    const tel = v => { let s = String(v || '').replace(/[\s.\-()]/g, ''); if (s.startsWith('+212')) s = '0' + s.slice(4); else if (s.startsWith('00212')) s = '0' + s.slice(5); return /^0\d{9}$/.test(s) ? s : ''; };
    /* Choix du logiciel : Komtara passe par la console (espace créé après confirmation de l'e-mail) ; les autres logiciels arrivent par e-mail à l'équipe. */
    const prod = form.elements.produit;
    const komtara = () => !prod || prod.value === 'ERP Komtara';
    /* MounassiQ : le demandeur dit s'il le veut avec Komtara ou s'il a un autre ERP (dont il donne le nom). */
    const mounassiq = () => !!prod && prod.value === 'MounassiQ';
    const autreErp = () => mounassiq() && form.elements.gestion && form.elements.gestion.value === 'Autre ERP';
    const majProduit = () => {
      const k = komtara(), o = prod ? prod.selectedOptions[0] : null;
      document.querySelectorAll('.si-mounassiq').forEach(x => { x.hidden = !mounassiq(); });
      document.querySelectorAll('.si-autre-erp').forEach(x => { x.hidden = !autreErp(); });
      document.querySelectorAll('.si-komtara').forEach(x => { x.hidden = !k; });
      document.querySelectorAll('.si-autre').forEach(x => { x.hidden = k; });
      if (o) document.querySelectorAll('[data-k=produit]').forEach(x => { x.textContent = o.dataset.art; });
    };
    if (prod) {
      const h = location.hash.slice(1), o = [...prod.options].find(x => x.dataset.slug === h);
      if (o) prod.value = o.value;
      prod.addEventListener('change', majProduit); majProduit();
      if (form.elements.gestion) form.elements.gestion.addEventListener('change', majProduit);
    }
    const societe = () => !COURT && SOCIETES.includes(form.elements.forme.value);
    const rules = {
      raison: v => v.trim().length >= 2 ? '' : (form.dataset.court ? 'Indiquez le nom de votre société.' : 'Indiquez la raison sociale de votre entreprise.'),
      forme: v => v ? '' : 'Choisissez la forme juridique.',
      ice: v => /^\d{15}$/.test(v.replace(/\s/g, '')) ? '' : 'L’ICE compte 15 chiffres.',
      rc: v => { const s = v.replace(/\s/g, ''); if (societe() && !s) return 'Le n° RC est obligatoire pour une société.'; return !s || /^\d{1,8}$/.test(s) ? '' : 'Le n° RC ne contient que des chiffres.'; },
      rc_ville: v => societe() && !v.trim() ? 'Indiquez la ville du tribunal du RC.' : '',
      ville: v => v.trim() ? '' : 'Indiquez votre ville.',
      activite: v => v || !komtara() ? '' : 'Choisissez votre activité.',
      gestion: v => v || !mounassiq() ? '' : 'Indiquez si vous voulez MounassiQ avec Komtara ou si vous avez un autre ERP.',
      erp_nom: v => !autreErp() || v.trim().length >= 2 ? '' : 'Indiquez le nom de votre ERP.',
      nom: v => v.trim().length >= 3 ? '' : 'Indiquez votre nom et prénom.',
      fonction: v => v.trim() ? '' : 'Indiquez votre fonction, par exemple Gérant.',
      email: v => /^[^\s@,;<>]+@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/.test(v.trim()) ? '' : 'Saisissez une adresse e-mail valide, par exemple nom@entreprise.ma.',
      mobile: v => { const m = tel(v); return m && '67'.includes(m[1]) ? '' : 'Saisissez un mobile marocain commençant par 06 ou 07.'; },
      fixe: v => { if (!v.trim()) return ''; const m = tel(v); return m && m[1] === '5' ? '' : 'Le fixe commence par 05.'; },
      accord: (v, el) => el.checked ? '' : 'Votre accord est nécessaire pour ouvrir votre essai.'
    };
    Object.keys(rules).forEach(n => { if (!form.elements[n]) delete rules[n]; });   /* seuls les champs présents sont contrôlés */
    const show = (n, msg) => { const e = document.getElementById('err-' + n); if (e) e.textContent = msg; form.elements[n].setAttribute('aria-invalid', String(!!msg)); };
    const check = n => { const el = form.elements[n]; const m = rules[n](el.value || '', el); show(n, m); return m; };
    const majRc = () => { form.querySelectorAll('.rc-opt').forEach(s => { s.hidden = societe(); }); form.querySelectorAll('.f.rc').forEach(f => { f.hidden = !societe(); }); };   /* RC demandé seulement pour une société */
    if (!COURT) form.elements.forme.addEventListener('change', () => { majRc(); if (form.elements.rc.getAttribute('aria-invalid') === 'true') { check('rc'); check('rc_ville'); } });
    majRc();
    Object.keys(rules).forEach(n => {
      const el = form.elements[n];
      el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') check(n); });
      el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => { if (el.getAttribute('aria-invalid') === 'true') check(n); });
    });

    const summary = document.getElementById('summary');
    const submit = form.querySelector('[type=submit]');
    let erreur = null;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.elements.site_web.value) return;                          /* piège à robots */
      const bad = Object.keys(rules).map(n => [n, check(n)]).filter(([, m]) => m);
      if (erreur) { erreur.remove(); erreur = null; }
      if (bad.length) {
        summary.hidden = false; summary.innerHTML = '';
        const p = document.createElement('p'); p.style.margin = '0';
        p.textContent = bad.length === 1 ? 'Un champ est à corriger :' : `${bad.length} champs sont à corriger :`;
        const ul = document.createElement('ul');
        bad.forEach(([n, m]) => { const li = document.createElement('li'); const a = document.createElement('a'); a.href = '#' + n; a.textContent = m; li.append(a); ul.append(li); });
        summary.append(p, ul); summary.focus({ preventScroll: true }); summary.scrollIntoView({ block: 'center' });
        return;
      }
      summary.hidden = true;
      const f = form.elements;
      const data = COURT ? { court: true, raison: f.raison.value.trim(), nom: f.nom.value.trim(), email: f.email.value.trim().toLowerCase(), mobile: f.mobile.value, activite: f.activite ? f.activite.value : '',
        accord: true, site_web: f.site_web ? f.site_web.value : '', jeton_robot: (form.querySelector('[name="cf-turnstile-response"]') || {}).value || '', source: Object.assign({ page: location.pathname }, source) } : { raison: f.raison.value.trim(), forme: f.forme.value, ice: f.ice.value.replace(/\s/g, ''), rc: f.rc.value.replace(/\s/g, ''), rc_ville: f.rc_ville.value.trim(),
        ville: f.ville.value.trim(), activite: f.activite.value, nom: f.nom.value.trim(), fonction: f.fonction.value.trim(), email: f.email.value.trim().toLowerCase(),
        mobile: f.mobile.value, fixe: f.fixe.value, accord: f.accord.checked, site_web: '', source: Object.assign({ page: location.pathname }, source) };
      submit.disabled = true; submit.textContent = 'Envoi en cours…';
      let msg = '', renvoi = false;
      if (!komtara()) {
        try {
          const r = await fetch(form.dataset.endpointAutres, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ _subject: 'Demande d’essai gratuit — ' + prod.value + ' — ' + data.raison, _template: 'table', _captcha: 'false', _replyto: data.email,
              logiciel: prod.value, ...(mounassiq() ? { logiciel_de_gestion: f.gestion.value + (autreErp() ? ' : ' + f.erp_nom.value.trim() : '') } : {}), nom: data.nom, societe: data.raison, email: data.email, mobile: data.mobile }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || String(j.success) !== 'true') msg = 'Votre demande n’a pas pu être envoyée. Réessayez dans un instant, ou appelez-nous au 05 20 07 15 81.';
        } catch (x) { msg = 'Connexion impossible. Vérifiez votre connexion Internet et réessayez, ou appelez-nous au 05 20 07 15 81.'; }
      } else
      try {
        const r = await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) msg = j.erreur || 'Votre demande n’a pas pu être envoyée. Réessayez dans un instant.';
        renvoi = !r.ok && j.renvoi === true;
      } catch (x) { msg = 'Connexion impossible. Vérifiez votre connexion Internet et réessayez, ou appelez-nous au 05 20 07 15 81.'; }
      submit.disabled = false; submit.textContent = 'Démarrer mon essai gratuit';
      if (msg) {
        const robot = form.querySelector('.cf-turnstile');
        if (robot) {
          if (!data.jeton_robot && /anti-robot/i.test(msg)) msg = 'Le contrôle anti-robot ne s’est pas chargé. Désactivez votre bloqueur de publicité, rechargez la page et réessayez, ou appelez-nous au 05 20 07 15 81.';
          try { if (window.turnstile) window.turnstile.reset(robot); } catch (x) {}
        }
        erreur = document.createElement('p'); erreur.className = 'err-envoi'; erreur.setAttribute('role', 'alert'); erreur.textContent = msg;
        submit.closest('.actions').after(erreur);
        if (renvoi) {                                                     /* e-mail pas encore confirmé : nouveau lien, sans rien révéler de la demande */
          const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-s renvoi'; b.textContent = 'Recevoir un nouveau lien';
          erreur.append(document.createElement('br'), b);
          b.addEventListener('click', async () => {
            b.disabled = true; b.textContent = 'Envoi en cours…';
            let m = 'Si une demande est en attente pour cette adresse, un nouveau lien vient de vous être envoyé. Il est valable 1 heure.';
            try {
              const r2 = await fetch(form.dataset.endpoint + '/renvoyer', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: data.email, jeton_robot: (form.querySelector('[name="cf-turnstile-response"]') || {}).value || '' }) });
              if (!r2.ok) m = ((await r2.json().catch(() => ({}))).erreur) || 'Le lien n’a pas pu être envoyé. Réessayez dans un instant.';
            } catch (x) { m = 'Connexion impossible. Vérifiez votre connexion Internet et réessayez.'; }
            if (erreur) { erreur.textContent = m; erreur.classList.add('info'); }
            try { if (window.turnstile && robot) window.turnstile.reset(robot); } catch (x) {}
          });
        }
        return;
      }
      const box = document.getElementById('confirmation');
      box.querySelectorAll('[data-k=email]').forEach(el => { el.textContent = data.email; });
      form.hidden = true; box.hidden = false; box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'start' });
    });
  }
}
