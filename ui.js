/* PROTEC — Interfaz compartida: modo claro/oscuro, notificaciones (toast) y flujo "Cotizar". */
(function () {
  'use strict';

  /* ───────────── Utilidades ───────────── */
  window.protecEsc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };

  /* ───────────── Tema claro / oscuro ───────────── */
  var KEY = 'protec_theme';
  function getTheme() { try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; } }
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'light' ? '#F4F6FA' : '#0F1115');
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      var txt = t === 'light' ? 'Activar modo oscuro' : 'Activar modo claro';
      b.setAttribute('aria-label', txt); b.title = txt;
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (!b) return;
    var t = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(KEY, t); } catch (err) {}
    applyTheme(t);
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) applyTheme(getTheme()); });
  applyTheme(getTheme());

  /* ───────────── Notificaciones (toast) ───────────── */
  var ICONS = {
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    error: '<path d="M12 8v5M12 16.5h.01"/><circle cx="12" cy="12" r="9"/>',
    info: '<path d="M12 11v5M12 7.5h.01"/><circle cx="12" cy="12" r="9"/>'
  };
  var TITLES = { ok: 'Listo', error: 'Error', info: 'Aviso' };
  var host = null;
  function root() {
    if (!host) {
      host = document.createElement('div');
      host.className = 'toasts'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    return host;
  }
  function guess(msg) {
    var s = String(msg).toLowerCase();
    if (/(error|no se pudo|incorrect|inv[aá]lid|fall[oó]|no pudo|denegad|sin permiso|requerid|obligatori)/.test(s)) return 'error';
    if (/(enviad|guardad|registrad|recibid|correctamente|[eé]xito|actualizad|eliminad|creado|agregad|copiad|descargad|listo|gracias)/.test(s)) return 'ok';
    return 'info';
  }
  window.protecToast = function (msg, type, ms) {
    type = ICONS[type] ? type : guess(msg);
    var h = root();
    while (h.children.length >= 4) h.removeChild(h.firstChild);
    var d = ms || (type === 'error' ? 6500 : 4500);
    var el = document.createElement('div');
    el.className = 'toast toast--' + type; el.style.setProperty('--d', d + 'ms');
    el.innerHTML = '<span class="toast__ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[type] + '</svg></span>' +
      '<div class="toast__body"><div class="toast__t"></div><div class="toast__m"></div></div>' +
      '<button type="button" class="toast__x" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><span class="toast__bar"></span>';
    el.querySelector('.toast__t').textContent = TITLES[type];
    el.querySelector('.toast__m').textContent = String(msg == null ? '' : msg);
    var timer;
    function close() { clearTimeout(timer); if (!el.parentNode) return; el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300); }
    el.querySelector('.toast__x').addEventListener('click', close);
    el.addEventListener('mouseenter', function () { clearTimeout(timer); el.classList.add('paused'); });
    el.addEventListener('mouseleave', function () { el.classList.remove('paused'); timer = setTimeout(close, 2000); });
    h.appendChild(el);
    timer = setTimeout(close, d);
    return el;
  };
  window.alert = function (m) { window.protecToast(m); };   // las alertas nativas pasan a ser toasts

  /* ───────────── Flujo "COTIZAR" de productos, kits y planes ───────────── */
  window.protecCotizar = function (btn) {
    var d = btn.dataset || {}, card = btn.closest('.plan-card, .card');
    var precio = d.precio || '';
    if (!precio && card) { var p = card.querySelector('.plan-price'); if (p) precio = p.textContent.replace(/\s+/g, ' ').trim(); }
    var tipo = d.tipo || 'Plan';
    var nombre = d.item || (card && card.querySelector('.plan-name, h3') ? card.querySelector('.plan-name, h3').textContent.trim() : '');
    var pref = ['cctv', 'pos', 'web', 'mant'].filter(function (x) { return document.getElementById(x + '-mensaje'); })[0];
    var sec = document.getElementById('section-contacto');
    if (!pref || !sec) { var m = document.getElementById('modalCotizar'); if (m) m.style.display = 'flex'; return; }

    var msg = 'Me interesa cotizar: ' + tipo + ' "' + nombre + '"' + (d.marca ? ' (' + d.marca + ')' : '') + '.\n' +
              (precio ? 'Precio de referencia: ' + precio + '.\n' : '') + '\nDetalles adicionales: ';
    var area = document.getElementById(pref + '-mensaje'); area.value = msg;

    document.querySelectorAll('.section-content').forEach(function (s) { s.classList.remove('active'); });
    document.querySelectorAll('.section-btn').forEach(function (b) { b.classList.remove('active'); });
    sec.classList.add('active');
    var tab = [].filter.call(document.querySelectorAll('.section-btn'), function (b) { return /contacto/.test(b.getAttribute('onclick') || ''); })[0];
    if (tab) tab.classList.add('active');
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(function () { var n = document.getElementById(pref + '-nombre'); if (n) n.focus({ preventScroll: true }); }, 600);
    window.protecToast('Agregamos "' + nombre + '" a tu solicitud. Solo falta tu nombre y teléfono.', 'info', 5000);
  };
})();
