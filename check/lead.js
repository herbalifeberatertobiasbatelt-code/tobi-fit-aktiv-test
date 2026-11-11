/* lead.js: "Ergebnis per E-Mail erhalten" nach dem Selbsttest.
   Solange unten KEINE Adresse (Endpoint) eingetragen ist, wird das Formular NICHT angezeigt.
   Einrichtung (später): scripts/selbsttest_check_leads.gs in Google Apps Script einfügen, als Web-App
   bereitstellen (Zugriff: Jeder) und die /exec-Adresse unten bei LEAD_ENDPOINT eintragen.
   Test ohne Google: Seite mit ?mailtest=1 öffnen, das Formular erscheint und sendet nichts. */
(function(){
  var LEAD_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyK7vZLwfB7Sj8JvvdDXeyIK-1q1lRJeVBPS7Z_sywOTzcD_8rZxrH23DeXRI0lZq9xeg/exec';                       // <- hier später die Web-App-Adresse eintragen
  var test = /[?&]mailtest=1/.test(location.search);
  function sichtbar(){ return !!LEAD_ENDPOINT || test; }

  function quelle(){
    var m = location.search.match(/[?&]quelle=([^&]+)/);
    return m ? decodeURIComponent(m[1]).slice(0, 40) : '';
  }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

  /* mount(el, holePayload, opts): holePayload() liefert { ergebnis:'Text für die E-Mail', ... } */
  window.faLead = {
    mount: function(el, holePayload, opts){
      if(!el || !sichtbar()) return;
      opts = opts || {};
      var inp = 'font:inherit;padding:12px;border:2px solid #e2ddd0;border-radius:10px';
      el.innerHTML =
        '<div style="margin-top:16px;background:#fff;border:1px solid #e2ddd0;border-radius:16px;padding:18px">' +
        '<div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#1b5e20;font-weight:700">' + esc(opts.kicker || 'Ergebnis mitnehmen') + '</div>' +
        '<h2 style="margin:6px 0 6px;font-size:22px;line-height:1.2">' + esc(opts.titel || 'Ergebnis per E-Mail erhalten') + '</h2>' +
        '<p style="margin:0 0 12px;color:#6b7a70">' + esc(opts.text || 'Ich schicke dir dein Ergebnis zum Nachlesen. Das ist freiwillig, dein Ergebnis siehst du auch ohne E-Mail.') + '</p>' +
        '<form id="fa-lead" novalidate style="display:grid;gap:10px">' +
        '<label style="display:grid;gap:4px;font-weight:600">E-Mail-Adresse<input type="email" name="email" required autocomplete="email" placeholder="deine@email.de" style="' + inp + '"></label>' +
        '<label style="display:grid;gap:4px;font-weight:600">Telefon (freiwillig)<input type="tel" name="telefon" autocomplete="tel" placeholder="für einen Rückruf, wenn du magst" style="' + inp + '"></label>' +
        '<input type="text" name="firma" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;height:0;width:0;opacity:0">' +
        '<label style="display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45"><input type="checkbox" name="einwilligung" required style="margin-top:3px;width:18px;height:18px"><span>Ich möchte mein Ergebnis per E-Mail erhalten und bin damit einverstanden, dass meine Angaben dafür verarbeitet werden. Mehr in der <a href="datenschutz.html" target="_blank" rel="noopener">Datenschutzerklärung</a>. Ich kann das jederzeit widerrufen.</span></label>' +
        '<button type="submit" style="justify-self:start;cursor:pointer;border:0;background:#2e7d32;color:#fff;font:inherit;font-weight:700;padding:13px 22px;border-radius:12px">Ergebnis senden</button>' +
        '<p id="fa-lead-msg" role="status" aria-live="polite" style="margin:0;font-size:14px;color:#6b7a70"></p>' +
        '</form></div>';
      var form = el.querySelector('#fa-lead'), msg = el.querySelector('#fa-lead-msg');
      form.addEventListener('submit', function(e){
        e.preventDefault();
        var d = new FormData(form);
        var mail = String(d.get('email') || '').trim();
        if(d.get('firma')) return;                                   // Spam-Falle
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)){ msg.textContent = 'Bitte gib eine gültige E-Mail-Adresse ein.'; return; }
        if(!d.get('einwilligung')){ msg.textContent = 'Bitte stimme der Verarbeitung zu, damit ich dir das Ergebnis senden kann.'; return; }
        var pl = holePayload ? holePayload() : {};
        pl.email = mail; pl.telefon = String(d.get('telefon') || '').trim().slice(0, 40);
        pl.einwilligung = new Date().toISOString(); pl.quelle = quelle(); pl.seite = opts.seite || 'selbsttest';
        var btn = form.querySelector('button[type=submit]'); btn.disabled = true; msg.textContent = 'Wird gesendet …';
        var fertig = function(){
          form.innerHTML = '<p style="margin:0;font-size:17px"><b>Danke!</b> ' + (test && !LEAD_ENDPOINT ? '(Testmodus: es wurde nichts gesendet.)' : 'Dein Ergebnis ist unterwegs. Schau auch im Spam-Ordner nach.') + '</p>';
          if(window.faTrack) window.faTrack('ergebnis_mail_gesendet', { seite: pl.seite });
        };
        if(!LEAD_ENDPOINT){ setTimeout(fertig, 400); return; }
        fetch(LEAD_ENDPOINT, { method:'POST', mode:'no-cors', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(pl) })
          .then(fertig)
          .catch(function(){ btn.disabled = false; msg.textContent = 'Das hat leider nicht geklappt. Bitte versuche es später noch einmal oder schreib mir direkt.'; });
      });
    }
  };
})();
