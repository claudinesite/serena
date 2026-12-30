/* serēna : mouvements lents, comme une respiration */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var ok = !!(window.gsap && window.ScrollTrigger);
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.matchMedia('(max-width: 860px)').matches;
  var calme = reduit;           // true : tout est immobile
  var boucles = [];             // animations continues, à mettre en pause
  var lenis = null;
  if (ok) gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);

  /* ---- défilement ---- */
  if (ok && !reduit && window.Lenis) {
    lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.85 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  function aller(cible, focus) {
    if (lenis) lenis.scrollTo(cible, { duration: 2, offset: cible.id === 'accueil' ? 0 : -20 });
    else cible.scrollIntoView();
    if (focus) { cible.setAttribute('tabindex', '-1'); cible.focus({ preventScroll: true }); }
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var c = document.getElementById(a.getAttribute('href').slice(1));
      if (!c) return;
      e.preventDefault();
      if (a.dataset.formule) $('#formule').value = a.dataset.formule;
      aller(c, a.classList.contains('saut'));
      if (history.replaceState && location.protocol !== 'file:') history.replaceState(null, '', a.getAttribute('href'));
    });
  });

  /* ---- vagues dessinées ---- */
  // Trois rubans : bord haut et bord bas calculés à part, pour une épaisseur « à la main ».
  var RUBANS = [
    { y: .25, e: 20, a: 15, p: 0 }, { y: .54, e: 18, a: 14, p: .42 }, { y: .80, e: 9.5, a: 13, p: .85 }
  ];
  // La rive : deux rubans, puis le champ sauge
  var RIVE = [{ y: .15, e: 5, a: 12, p: .85 }, { y: .42, e: 13, a: 13, p: .42 }, { y: .76, e: 1, a: 14, p: 0 }];
  function Vague(el) {
    var assis = $('.chat', el.parentNode), svg = $('svg', el), rive = el.classList.contains('rive'), R = rive ? RIVE : RUBANS, ch = $$('svg > path', el), w = 0, h = 0;
    function tracer(t) {
      var pas = Math.max(26, w / 46), k = h / 190, lg = Math.max(430, Math.min(760, w * .52));
      ch.forEach(function (c, i) {
        var r = R[i], haut = [], bas = [];
        for (var x = -pas; x <= w + pas; x += pas) {
          var u = x / lg * Math.PI * 2;
          var m = Math.sin(u + r.p - t * .32) * r.a + Math.sin(u * .47 + r.p * 2 + t * .19) * r.a * .62 + Math.sin(u * 2.9 + i) * 1.1;
          var ep = r.e * (.66 + .30 * Math.sin(u * .8 + i * 1.7 + t * .14)) + Math.sin(u * 5.3 + i * 2) * .9;
          if (i === 2) ep *= .55 + .45 * Math.sin(u * .55 + 1.1 + t * .1);
          ep = Math.max(.7, ep);
          haut.push([x, r.y * h + (m - ep) * k]); bas.unshift([x, r.y * h + (m + ep) * k]);
        }
        if (!i && assis) {               // le chat flotte avec la première vague
          var q = haut[Math.max(0, Math.min(haut.length - 1, Math.round((assis.offsetLeft + assis.offsetWidth * .5) / pas) + 1))];
          assis.style.transform = 'translateY(' + (q[1] + assis.offsetWidth * .075).toFixed(2) + 'px)';
        }
        if (rive && i === 2) { c.setAttribute('d', lisse(haut, 'M') + 'V' + (h + 2) + 'H' + (-pas) + 'Z'); return; }
        c.setAttribute('d', lisse(haut, 'M') + lisse(bas, 'L') + 'Z');
      });
    }
    function lisse(p, deb) {
      var d = deb + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
      for (var j = 1; j < p.length - 1; j++) d += 'Q' + p[j][0].toFixed(1) + ' ' + p[j][1].toFixed(1) + ' ' + ((p[j][0] + p[j + 1][0]) / 2).toFixed(1) + ' ' + ((p[j][1] + p[j + 1][1]) / 2).toFixed(1);
      var z = p[p.length - 1]; return d + 'L' + z[0].toFixed(1) + ' ' + z[1].toFixed(1);
    }
    this.vu = false; this.tracer = tracer; var self = this;
    this.taille = function () { w = el.clientWidth; h = el.clientHeight; svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); tracer(self.t || 0); };
    this.taille(); this.el = el;
  }
  var vagues = $$('.vagues').map(function (e) { return new Vague(e); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { vagues.forEach(function (v) { if (v.el === e.target) v.vu = e.isIntersecting; }); });
  }, { rootMargin: '80px' });
  vagues.forEach(function (v) { io.observe(v.el); });
  if (window.ResizeObserver) { var ro = new ResizeObserver(function () { vagues.forEach(function (v) { v.taille(); }); }); vagues.forEach(function (v) { ro.observe(v.el); }); }
  var tv = 0, der = 0, cadence = mobile ? 40 : 30;
  function mer(n) {
    if (!calme && n - der > cadence) { tv += Math.min(n - der, 80) / 1000; der = n; vagues.forEach(function (v) { if (v.vu) { v.t = tv; v.tracer(tv); } }); }
    else if (calme) der = n;
    requestAnimationFrame(mer);
  }
  requestAnimationFrame(mer);

  /* ---- vidéo : chargée seulement à l'approche ---- */
  var video = $('.cadre video'), videoVue = false;
  function jouer() { if (videoVue && !calme && video.src) { var p = video.play(); if (p) p.catch(function () {}); } else video.pause(); }
  new IntersectionObserver(function (es) {
    videoVue = es[0].isIntersecting;
    if (videoVue && !video.src && !calme) video.src = mobile ? video.dataset.srcMobile : video.dataset.src;
    jouer();
  }, { rootMargin: '300px' }).observe(video);

  /* ---- postures ---- */
  var TEXTES = {
    respiration: ['Respiration', '(01)', 'Assis, les mains se rejoignent au-dessus de la tête. On inspire en montant, on expire en redescendant. Six fois, sans compter vraiment.', 0],
    ancrage: ['Ancrage', '(02)', 'Les pieds larges, le genou plié, les bras ouverts. On sent le poids descendre dans le sol. Quand les jambes tremblent, on sourit et on continue de respirer.', 1],
    equilibre: ['Équilibre', '(03)', $('.p-desc').textContent, 2]
  };
  var anneau = $('.anneau'), change = $('.p-change'), choisie = 'equilibre';
  $$('.postures button').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.p, t = TEXTES[k];
      if (k === choisie) return; choisie = k;
      $$('.postures button').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      function ecrire() { $('.p-titre span').textContent = t[0]; $('.p-titre sup').textContent = t[1]; $('.p-desc').textContent = t[2]; }
      if (!ok || calme) { ecrire(); anneau.style.transform = 'translateX(' + t[3] * 100 + '%)'; return; }
      gsap.to(anneau, { xPercent: t[3] * 100, rotation: (t[3] - 2) * 40, duration: 1.5, ease: 'sine.inOut', overwrite: true });
      gsap.timeline({ defaults: { overwrite: true } }).to(change, { autoAlpha: 0, y: 6, duration: .5, ease: 'sine.in' }).add(ecrire).to(change, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'sine.out' });
      dessiner($('.pose', b), 1.9);
    });
  });
  function dessiner(svg, duree, st) {
    var o = { duration: duree || 2.6, ease: 'sine.inOut', overwrite: 'auto' };
    var tl = gsap.timeline(st ? { scrollTrigger: st } : {});
    return tl.fromTo($$('.p-trait', svg), { drawSVG: '0%' }, Object.assign({ drawSVG: '100%', stagger: .12 }, o))
      .fromTo($$('.p-fond', svg), { opacity: 0 }, { opacity: 1, duration: 1.5, ease: 'sine.inOut' }, '-=1.1');
  }
  $('#btn-cours').addEventListener('click', function () {
    var o = $('#cours').classList.toggle('ouvert'); this.setAttribute('aria-expanded', o);
    setTimeout(function () { if (ok) ScrollTrigger.refresh(); }, 1150);
  });

  /* ---- accordéon ---- */
  $$('details').forEach(function (d) {
    var s = $('summary', d), r = $('.rep', d);
    s.addEventListener('click', function (e) {
      if (!ok || calme) { d.classList.toggle('ouvert', !d.open); return; }
      e.preventDefault();
      var ouvrir = !d.classList.contains('ouvert');
      d.classList.toggle('ouvert', ouvrir);
      if (ouvrir) { d.open = true; gsap.fromTo(r, { height: r.offsetHeight === r.scrollHeight ? 0 : r.offsetHeight, opacity: .0 }, { height: 'auto', opacity: 1, duration: .95, ease: 'power2.out', overwrite: true, onComplete: rafraichir }); }
      else gsap.to(r, { height: 0, opacity: 0, duration: .75, ease: 'power2.inOut', overwrite: true, onComplete: function () { d.open = false; r.style.height = ''; r.style.opacity = ''; rafraichir(); } });
    });
  });
  function rafraichir() { ScrollTrigger.refresh(); }

  /* ---- formulaire (aucun envoi tant qu'il n'est pas branché) ---- */
  var form = $('form'), etat = $('.etat');
  function valider(c) {
    var v = c.value.trim(), m = '';
    if (c.name === 'nom' && !v) m = 'Écrivez votre nom.';
    if (c.name === 'courriel') m = !v ? 'Écrivez votre courriel.' : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Vérifiez le courriel, par exemple nom@domaine.ca.');
    $('#e-' + c.name).textContent = m;
    if (m) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
    return !m;
  }
  ['nom', 'courriel'].forEach(function (n) { form[n].addEventListener('input', function () { if (this.getAttribute('aria-invalid')) valider(this); }); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var a = valider(form.nom), b = valider(form.courriel);
    if (!a || !b) { etat.textContent = ''; (a ? form.courriel : form.nom).focus(); return; }
    etat.textContent = 'Merci, tout est bien rempli. Ce site est un projet de démonstration : votre demande n’a pas été envoyée.';
  });

  /* ---- programme : la ligne active, l'image et le petit soleil ---- */
  var lignes = $$('.ligne'), scenes = $$('.scene img');
  function chargerScene() { if (!mobile) scenes.forEach(function (i) { if (i.dataset.src) { i.src = i.dataset.src; i.removeAttribute('data-src'); } }); }
  new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { chargerScene(); o.disconnect(); } }, { rootMargin: '1200px' }).observe($('.jour'));
  function activer(i) { lignes.forEach(function (l, j) { l.classList.toggle('actif', i === j); }); scenes.forEach(function (l, j) { l.classList.toggle('actif', i === j); }); }

  /* ---- barre de navigation ---- */
  var barre = $('.barre');
  new IntersectionObserver(function (es) { barre.classList.toggle('vue', !es[0].isIntersecting && es[0].boundingClientRect.top < 0); }, { rootMargin: '-80px 0px 0px' }).observe($('.hero'));
  var liens = $$('.barre-liens a');
  var visite = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) liens.forEach(function (l) { if (l.getAttribute('href') === '#' + e.target.id) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); }); });
  }, { rootMargin: '-45% 0px -50%' });
  $$('main section[id]').forEach(function (s) { visite.observe(s); });

  /* ---- le chat ---- */
  $('.chat').addEventListener('click', function () {
    var s = $('span', this);
    if (!ok || calme) { s.style.opacity = 1; setTimeout(function () { s.style.opacity = 0; }, 2200); return; }
    gsap.timeline({ defaults: { overwrite: true } }).fromTo(s, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 1.1, ease: 'sine.out' }).to(s, { opacity: 0, y: -10, duration: 1.4, ease: 'sine.in' }, '+=1');
  });

  if (!ok) return;
  lignes.forEach(function (l, i) { ScrollTrigger.create({ trigger: l, start: 'top 52%', end: 'bottom 52%', onToggle: function (s) { if (s.isActive) activer(i); } }); });
  if (reduit) return;

  /* ================= animations ================= */
  gsap.set(anneau, { clearProps: 'transform' }); gsap.set(anneau, { x: 0, xPercent: 200 });

  // Hero : le nom se lève derrière un masque, très lentement
  var h = '.logo-hero ';
  gsap.set('.hero-photo img', { scale: 1.07, transformOrigin: '50% 100%' });
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .to('.hero-photo img', { scale: 1, duration: 5, ease: 'sine.out' }, 0)
    .from(h + '.lettre', { y: 120, opacity: 0, duration: 2.8, stagger: .15 }, .25)
    .from(h + '.macron', { drawSVG: '50% 50%', duration: 1.8, ease: 'sine.inOut' }, 2.2)
    .from('.etiquettes > *', { opacity: 0, y: 10, duration: 1.8, stagger: .22 }, 1.9)
    .from('.hero-pied > *', { opacity: 0, y: 10, duration: 1.8, stagger: .22 }, 2.4);
  gsap.to('.hero-photo', { yPercent: mobile ? 4 : 9, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-tete', { yPercent: mobile ? 0 : 26, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // Respiration : 4 s à l'inspiration, 5 s à l'expiration
  var mots = $$('.souffle b');
  boucles.push(gsap.timeline({ repeat: -1, delay: 3, defaults: { ease: 'sine.inOut' } })
    .to('.souffle svg', { y: -7, scaleY: 1.1, transformOrigin: '50% 100%', duration: 4 }, 0)
    .to(mots[0], { opacity: 0, duration: .9 }, 3.4).to(mots[1], { opacity: 1, duration: .9 }, 4)
    .to('.souffle svg', { y: 0, scaleY: 1, duration: 5 }, 4)
    .to(mots[1], { opacity: 0, duration: .9 }, 8.200).to(mots[0], { opacity: 1, duration: .9 }, 8.600));
  boucles.push(gsap.timeline({ repeat: -1, defaults: { ease: 'sine.inOut' } })
    .to('.respire', { scale: 1.06, transformOrigin: '50% 90%', duration: 4 }).to('.respire', { scale: 1, duration: 5 }));

  // Ombre de feuillage dans la brise
  boucles.push(gsap.fromTo('.ombre', { rotation: -2 }, { rotation: 2.4, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  // L'heure flotte dans la brume
  gsap.fromTo('.heure', { opacity: 0 }, { opacity: 1, duration: 2.8, ease: 'sine.inOut', scrollTrigger: { trigger: '.cadre', start: 'top 45%', once: true } });
  gsap.fromTo('.heure', { y: 40 }, { y: -40, ease: 'none', scrollTrigger: { trigger: '.cadre', start: 'top bottom', end: 'bottom top', scrub: 1 } });

  // Badge, queue du chat
  var tb = gsap.to('.tourne', { rotation: 360, svgOrigin: '60 60', duration: 46, ease: 'none', repeat: -1 }); boucles.push(tb);
  boucles.push(gsap.fromTo('.queue', { rotation: -5 }, { rotation: 9, svgOrigin: '112 186', duration: 3.400, ease: 'sine.inOut', yoyo: true, repeat: -1 }));

  // Dessin des postures
  $$('.pose.trace').forEach(function (p) { dessiner(p, 3, { trigger: p, start: 'top 86%', once: true }); });
  gsap.from(anneau.firstElementChild, { drawSVG: '0%', duration: 3, ease: 'sine.inOut', scrollTrigger: { trigger: '.postures', start: 'top 82%', once: true } });
  $$('.dessin').forEach(function (d) { gsap.from($$('path', d), { drawSVG: '0%', duration: 2.200, stagger: .13, ease: 'sine.inOut', scrollTrigger: { trigger: d, start: 'top 86%', once: true } }); });
  $$('.retraites .soleil, .envoi .soleil').forEach(function (d) { gsap.from($$('path', d), { drawSVG: '0%', duration: 1.600, stagger: .12, ease: 'sine.inOut', scrollTrigger: { trigger: d, start: 'top 92%', once: true } }); });

  // Photos : masque qui s'ouvre, puis parallaxe léger
  $$('.masque').forEach(function (m) {
    var i = $('img', m);
    gsap.fromTo(m, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 2.600, ease: 'power3.inOut', scrollTrigger: { trigger: m.parentNode, start: 'top 74%', once: true } });
    gsap.fromTo(i, { scale: 1.12 }, { scale: 1, duration: 3.400, ease: 'power2.out', scrollTrigger: { trigger: m.parentNode, start: 'top 74%', once: true } });
    if (!mobile) gsap.fromTo(i, { yPercent: 0 }, { yPercent: m.closest('.p-photo') ? -6 : -8, ease: 'none', scrollTrigger: { trigger: m.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.from('.badge', { opacity: 0, scale: .7, rotation: -60, duration: 2.600, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: '.p-photo', start: 'top 45%', once: true } });

  // Fenêtre : le cadre s'élargit jusqu'aux bords
  gsap.fromTo('.cadre', { clipPath: mobile ? 'inset(5% 6% 5% 6%)' : 'inset(9% 19% 9% 19%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.cadre', start: 'top 92%', end: 'top 12%', scrub: 1 } });

  // Soleil qui descend le long de la journée, lumière qui tiédit
  gsap.to('.fil i', { top: '100%', yPercent: -100, ease: 'none', scrollTrigger: { trigger: '.liste', start: 'top 52%', end: 'bottom 52%', scrub: 1 } });
  gsap.timeline({ scrollTrigger: { trigger: '.liste', start: 'center 60%', end: 'bottom 0%', scrub: 1 } })
    .to(['body', '.fil i'], { backgroundColor: '#F7EBD3', duration: 1, ease: 'none' }).to(['body', '.fil i'], { backgroundColor: '#FAF6EC', duration: .8, ease: 'none' }, '+=.4');

  // Signature
  gsap.from('#clsig rect', { attr: { width: 0 }, duration: 3, ease: 'sine.inOut', scrollTrigger: { trigger: '.signature', start: 'top 86%', once: true } });

  // Logo du pied
  gsap.from('.logo-pied .lettre', { y: 120, opacity: 0, duration: 2.400, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.logo-pied', start: 'top 92%', once: true } });
  gsap.from('.logo-pied .macron', { drawSVG: '50% 50%', duration: 1.600, delay: 1.300, ease: 'sine.inOut', scrollTrigger: { trigger: '.logo-pied', start: 'top 92%', once: true } });

  // Apparitions légères
  gsap.set('.rev', { opacity: 0, y: 18 });
  ScrollTrigger.batch('.rev', { start: 'top 88%', once: true, onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: 1.700, stagger: .16, ease: 'power2.out', clearProps: 'transform' }); } });

  // Titres, ligne par ligne, une fois la police prête
  var police = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  gsap.set('.titre', { autoAlpha: 0 });
  police.then(function () {
    $$('.titre').forEach(function (t) {
      gsap.set(t, { autoAlpha: 1 });
      SplitText.create(t, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: function (s) {
        return gsap.from(s.lines, { yPercent: 108, opacity: 0, duration: 2.100, stagger: .2, ease: 'power3.out', scrollTrigger: { trigger: t, start: 'top 86%', once: true } });
      } });
    });
    ScrollTrigger.refresh();
  });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
