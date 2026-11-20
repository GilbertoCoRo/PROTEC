/* PROTEC — Datos del sitio público (Supabase REST, sin librerías).
   Todo se guarda y se lee en el servidor: nada de localStorage. */
(function () {
  'use strict';
  var C = window.PROTEC_CONFIG;

  function req(path, body) {
    if (!C) return Promise.reject(new Error('Sin configuración'));
    var h = { apikey: C.anonKey, Authorization: 'Bearer ' + C.anonKey };
    if (body) { h['Content-Type'] = 'application/json'; h.Prefer = 'return=minimal'; }
    return fetch(C.url + '/rest/v1/' + path, { method: body ? 'POST' : 'GET', headers: h, body: body || undefined })
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(t || String(r.status)); });
        return body ? null : r.json();
      });
  }
  function hoy() { return new Date().toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  function limpia(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max || 2000); }

  /* Guarda una solicitud en la tabla `solicitudes` (la misma que lee el panel admin). */
  window.protecEnviarSolicitud = function (d) {
    var fila = {};
    Object.keys(d).forEach(function (k) { fila[k] = typeof d[k] === 'string' ? limpia(d[k]) : d[k]; });
    fila.fecha = fila.fecha || hoy();
    return req('solicitudes', JSON.stringify([fila]));
  };

  /* Título y descripción de cada página: tabla `contenido_global` (categoria / clave / valor). */
  window.protecCargarContenido = function (categoria, idTitulo, idDesc) {
    req('contenido_global?select=clave,valor&categoria=eq.' + encodeURIComponent(categoria))
      .then(function (rows) {
        (rows || []).forEach(function (r) {
          var el = document.getElementById(r.clave === 'titulo' ? idTitulo : r.clave === 'descripcion' ? idDesc : '__none__');
          if (el && r.valor) el.textContent = r.valor;
        });
      }).catch(function () {});
  };

  function enviar(form, datos, okMsg, cierraModal) {
    var btn = form.querySelector('button[type="submit"]'), txt = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Enviando...'; }
    window.protecEnviarSolicitud(datos).then(function () {
      (window.protecToast || alert)(okMsg, 'ok'); form.reset();
      if (cierraModal && typeof window.closeModal === 'function') window.closeModal('modalCotizar');
    }).catch(function (e) {
      console.error('Error al enviar solicitud:', e);
      (window.protecToast || alert)('No se pudo enviar la solicitud. Intenta de nuevo o llámanos por teléfono.', 'error');
    }).then(function () { if (btn) { btn.disabled = false; btn.textContent = txt; } });
    return false;
  }

  /* Cajón "Solicitar cotización" de las páginas de servicio. */
  window.protecModalCotizar = function (e) {
    e.preventDefault();
    var f = e.target, x = f.querySelectorAll('input,select,textarea');
    return enviar(f, { nombre: x[0].value, telefono: x[1].value, servicio: x[2].value, mensaje: x[3].value }, 'Solicitud enviada. Te contactaremos pronto.', true);
  };

  /* Formulario de contacto del index. */
  window.protecIndexForm = function (e) {
    e.preventDefault();
    var f = e.target, x = f.querySelectorAll('input,select,textarea');
    var mapa = { 'Seguridad CCTV': 'CCTV', 'Control de Acceso': 'CCTV', 'Sistemas POS': 'POS', 'Desarrollo Web': 'Web', 'Mantenimiento': 'Mantenimiento' };
    var email = limpia(x[2].value, 254);
    return enviar(f, { nombre: x[0].value, telefono: x[1].value, servicio: mapa[x[3].value] || 'Otro',
      mensaje: (email ? 'Email: ' + email + '\n' : '') + x[4].value }, 'Mensaje enviado. Te contactaremos pronto.', false);
  };
})();
