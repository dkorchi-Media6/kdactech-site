/* v165 — Réservation d'essai de Komtara : formulaire de www.kdactech.com, envoyé au serveur Komtara.
   Mêmes contrôles que le serveur (qui les refait tous) : ICE à 15 chiffres, RC pour les sociétés, e-mail professionnel,
   mobile 06/07 obligatoire, fixe 05 facultatif, accord sur les données. */
(function(){
  var API = (document.documentElement.getAttribute("data-api-komtara") || "https://www.komtara.com");
  var f = document.querySelector("form.essai-form"); if(!f) return;
  var SOCIETES = ["SARL","SARL AU","SA","SNC"];
  var GRATUITS = ["gmail.com","googlemail.com","hotmail.com","hotmail.fr","outlook.com","outlook.fr","live.com","live.fr","msn.com","yahoo.com","yahoo.fr","ymail.com",
    "rocketmail.com","icloud.com","me.com","mac.com","aol.com","aol.fr","gmx.com","gmx.fr","gmx.net","mail.com","protonmail.com","proton.me","pm.me","yandex.com",
    "yandex.ru","zoho.com","zohomail.com","laposte.net","orange.fr","wanadoo.fr","free.fr","sfr.fr","tutanota.com","tuta.io","hey.com","inbox.com","qq.com","163.com","mail.ru","caramail.com"];
  var act = f.querySelector('[name="activite"]');
  function remplir(L){
    act.innerHTML = '<option value="">Choisissez…</option>' + L.map(function(x){var o=document.createElement("option");o.textContent=x;return o.outerHTML}).join("") + '<option>Autre</option>';
  }
  remplir([]);
  fetch(API + "/api/reservation/activites").then(function(r){return r.json()}).then(function(d){ if(d && d.activites) remplir(d.activites) }).catch(function(){});
  if(!f.querySelector('[name="site_web"]')){
    var h=document.createElement("input"); h.type="text"; h.name="site_web"; h.tabIndex=-1; h.autocomplete="off"; h.setAttribute("aria-hidden","true");
    h.style.cssText="position:absolute;left:-9999px;width:1px;height:1px;opacity:0"; f.appendChild(h);
  }
  function tel(v){ var s=String(v||"").replace(/[\s.\-()]/g,""); if(s.indexOf("+212")===0) s="0"+s.slice(4); else if(s.indexOf("00212")===0) s="0"+s.slice(5); return /^0\d{9}$/.test(s)?s:"" }
  function champ(n){ return f.querySelector('[name="'+n+'"]') }
  function nettoyer(){
    f.querySelectorAll(".msg-err").forEach(function(e){e.remove()});
    f.querySelectorAll("[aria-invalid]").forEach(function(e){e.removeAttribute("aria-invalid"); e.removeAttribute("aria-describedby")});
    var z=f.querySelector(".essai-msg"); if(z) z.remove();
  }
  function erreur(n, t){
    var c=champ(n); if(!c) return;
    var id="err-"+n, m=document.createElement("span"); m.className="msg-err"; m.id=id; m.textContent=t;
    c.setAttribute("aria-invalid","true"); c.setAttribute("aria-describedby",id);
    (c.type==="checkbox" ? c.closest("label") : c).insertAdjacentElement("afterend", m);
  }
  function message(t, ok){
    var z=document.createElement("p"); z.className="essai-msg"; z.setAttribute("role", ok?"status":"alert");
    z.style.cssText="grid-column:1/-1;margin:0;padding:12px 14px;border-radius:8px;font-size:15px;"+(ok?"background:#E7F4EC;color:#1B5E31":"background:#FDECEC;color:#9B1C1C");
    z.textContent=t; f.querySelector('button[type="submit"]').insertAdjacentElement("beforebegin", z);
  }
  function lire(){
    var v=function(n){var c=champ(n);return c?String(c.value||"").trim():""};
    return {raison:v("raison"), forme:v("forme"), ice:v("ice").replace(/\s/g,""), rc:v("rc").replace(/\s/g,""), rc_ville:v("rc_ville"), ville:v("ville"),
            activite:v("activite"), nom:v("nom"), fonction:v("fonction"), email:v("email").toLowerCase(), mobile:v("mobile"), fixe:v("fixe"),
            accord:!!(champ("accord")&&champ("accord").checked), site_web:v("site_web")};
  }
  function controler(d){
    var E=[];
    if(!d.raison) E.push(["raison","Indiquez la raison sociale."]);
    if(!d.forme) E.push(["forme","Choisissez la forme juridique."]);
    if(!/^\d{15}$/.test(d.ice)) E.push(["ice","L'ICE compte 15 chiffres."]);
    if(SOCIETES.indexOf(d.forme)>=0){ if(!d.rc) E.push(["rc","Le RC est obligatoire pour une société."]); if(!d.rc_ville) E.push(["rc_ville","Indiquez la ville du tribunal."]) }
    if(d.rc && !/^\d{1,8}$/.test(d.rc)) E.push(["rc","Le RC ne contient que des chiffres."]);
    if(!d.ville) E.push(["ville","Indiquez la ville."]);
    if(!d.activite) E.push(["activite","Choisissez l'activité."]);
    if(!d.nom) E.push(["nom","Indiquez votre nom et prénom."]);
    if(!d.fonction) E.push(["fonction","Indiquez votre fonction."]);
    var dom=d.email.split("@")[1]||"";
    if(!/^[^@\s,;<>]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/.test(d.email)) E.push(["email","Adresse e-mail incorrecte."]);
    else if(GRATUITS.indexOf(dom)>=0) E.push(["email","Indiquez l'e-mail de votre entreprise : les messageries gratuites (Gmail, Hotmail, Outlook, Yahoo…) ne sont pas acceptées."]);
    var m=tel(d.mobile); if(!m || "67".indexOf(m.charAt(1))<0) E.push(["mobile","Numéro marocain commençant par 06 ou 07."]);
    if(d.fixe){ var x=tel(d.fixe); if(!x || x.charAt(1)!=="5") E.push(["fixe","Numéro marocain commençant par 05."]) }
    if(!d.accord) E.push(["accord","Cochez la case pour continuer."]);
    return E;
  }
  f.addEventListener("submit", function(ev){
    ev.preventDefault(); nettoyer();
    var d=lire(), E=controler(d);
    if(E.length){ E.forEach(function(e){erreur(e[0],e[1])}); var c=champ(E[0][0]); if(c) c.focus(); message("Merci de corriger "+(E.length>1?"les "+E.length+" champs indiqués.":"le champ indiqué."), false); return }
    var b=f.querySelector('button[type="submit"]'), t=b.textContent; b.disabled=true; b.textContent="Envoi en cours…";
    fetch(API+"/api/reservation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(d)})
      .then(function(r){ return r.json().then(function(x){return {ok:r.ok, x:x}}) })
      .then(function(r){
        if(!r.ok){ b.disabled=false; b.textContent=t; message(r.x.erreur||"La réservation n'a pas pu être enregistrée.", false); return }
        f.innerHTML='<div style="grid-column:1/-1;display:flex;flex-direction:column;gap:10px" role="status"><h3 style="margin:0">Vérifiez votre boîte e-mail</h3>'
          +'<p style="margin:0">Nous avons envoyé un lien de confirmation à <b></b>. Ouvrez-le pour confirmer votre adresse : il est valable 48 heures.</p>'
          +'<p style="margin:0;color:#5A607A;font-size:15px">Ensuite, nous vérifions votre entreprise (ICE et registre de commerce) et vous recevez votre accès à Komtara. Pensez à regarder dans les courriers indésirables.</p></div>';
        f.querySelector("b").textContent=d.email;
      })
      .catch(function(){ b.disabled=false; b.textContent=t; message("Connexion impossible. Réessayez dans un instant, ou appelez le 05 20 07 15 81.", false) });
  });
})();
