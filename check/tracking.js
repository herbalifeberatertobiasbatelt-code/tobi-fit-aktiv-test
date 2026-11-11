/* tracking.js: Messung nur nach Einwilligung.
   Solange unten KEIN Anbieter und KEINE ID eingetragen sind, passiert nichts:
   kein Banner, keine Cookies, kein lokaler Speicher, keine Verbindung zu Dritten.

   Einrichtung (später):
   1. Anbieter wählen: 'plausible' (id = Domain, z. B. nutzedeinemoeglichkeiten.info)
      oder 'ga4' (id = Messungs-ID, z. B. G-XXXXXXXXXX).
   2. Unten bei FA_TRACKING eintragen, dann Datenschutzerklärung (Abschnitt "Statistik") prüfen.
   Test ohne Anbieter: Seite mit ?trackingtest=1 öffnen (Banner erscheint, Ereignisse stehen in der Konsole). */
(function(){
  var FA_TRACKING = { anbieter:'', id:'' };          // <- hier später eintragen

  var test = /[?&]trackingtest=1/.test(location.search);
  if(test){ FA_TRACKING = { anbieter:'test', id:'test' }; }
  var aktiv = !!(FA_TRACKING.anbieter && FA_TRACKING.id);
  var KEY = 'fa_statistik';
  var geladen = false, queue = [];

  function lies(){ try{ return localStorage.getItem(KEY); }catch(e){ return null; } }
  function schreib(v){ try{ localStorage.setItem(KEY, v); }catch(e){} }

  function sende(name, props){
    if(FA_TRACKING.anbieter === 'plausible' && window.plausible){ window.plausible(name, {props:props||{}}); }
    else if(FA_TRACKING.anbieter === 'ga4' && window.gtag){ window.gtag('event', name, props||{}); }
    else if(FA_TRACKING.anbieter === 'test'){ console.log('[tracking-test]', name, props||{}); }
  }
  window.faTrack = function(name, props){
    if(!aktiv) return;
    if(!geladen){ queue.push([name, props]); return; }
    sende(name, props);
  };

  function laden(){
    if(geladen) return;
    var a = FA_TRACKING.anbieter;
    if(a === 'plausible'){
      var s = document.createElement('script'); s.defer = true; s.setAttribute('data-domain', FA_TRACKING.id);
      s.src = 'https://plausible.io/js/script.js'; document.head.appendChild(s);
      window.plausible = window.plausible || function(){ (window.plausible.q = window.plausible.q || []).push(arguments); };
    } else if(a === 'ga4'){
      var g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(FA_TRACKING.id);
      document.head.appendChild(g);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function(){ window.dataLayer.push(arguments); };
      window.gtag('js', new Date()); window.gtag('config', FA_TRACKING.id, { anonymize_ip:true });
    }
    geladen = true;
    queue.forEach(function(q){ sende(q[0], q[1]); }); queue = [];
  }

  function banner(){
    var b = document.createElement('div');
    b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Statistik');
    b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:0 auto;background:#fff;color:#23302a;border:1px solid #e2ddd0;border-radius:14px;box-shadow:0 12px 34px rgba(0,0,0,.18);padding:16px 18px;font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif';
    b.innerHTML = '<b style="display:block;margin-bottom:4px">Darf ich anonym zählen, was gut ankommt?</b>' +
      '<span style="color:#6b7a70">Mit deiner Einwilligung messe ich, wie viele Besucher kommen und welche Schaltflächen genutzt werden. Ohne Einwilligung passiert nichts. Du kannst das jederzeit über „Statistik-Einstellung“ im Fußbereich ändern. Mehr dazu in der <a href="datenschutz.html" style="color:#2e7d32">Datenschutzerklärung</a>.</span>' +
      '<span style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">' +
      '<button type="button" data-fa="ja" style="cursor:pointer;border:0;background:#2e7d32;color:#fff;padding:10px 18px;border-radius:10px;font:inherit;font-weight:700">Ja, gern</button>' +
      '<button type="button" data-fa="nein" style="cursor:pointer;border:2px solid #2e7d32;background:#fff;color:#1b5e20;padding:8px 18px;border-radius:10px;font:inherit;font-weight:700">Nein, danke</button></span>';
    b.addEventListener('click', function(e){
      var w = e.target && e.target.getAttribute && e.target.getAttribute('data-fa');
      if(!w) return;
      schreib(w === 'ja' ? 'ja' : 'nein'); b.remove();
      if(w === 'ja') laden();
    });
    document.body.appendChild(b);
  }

  function einstellung(){
    var f = document.querySelector('footer') || document.body;
    var a = document.createElement('a'); a.href = '#'; a.textContent = 'Statistik-Einstellung';
    a.style.cssText = 'margin:0 8px;color:inherit';
    a.addEventListener('click', function(e){ e.preventDefault(); schreib(''); banner(); });
    f.appendChild(a);
  }

  function klicks(){
    document.addEventListener('click', function(e){
      var el = e.target.closest ? e.target.closest('[data-track]') : null;
      if(el) window.faTrack(el.getAttribute('data-track'), { ziel: el.getAttribute('href') || '' });
    });
  }

  function start(){
    if(!aktiv) return;
    klicks(); einstellung();
    var v = lies();
    if(v === 'ja') laden(); else if(v !== 'nein') banner();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
