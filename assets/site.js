/* LoveVolv static site: the little script that replaces jQuery + Elementor's front-end JS.
   1. mobile menu toggle  2. floating form labels  3. contact form submit (fetch to form action)
   No dependencies. */
(function () {
  'use strict';

  /* 1. Mobile menu ---------------------------------------------------- */
  var btn = document.querySelector('.mobnav-btn');

  // Elementor stretched the dropdown to the viewport width with inline width/left. Same here.
  function stretchMenus() {
    var vw = document.documentElement.clientWidth;
    document.querySelectorAll('.elementor-nav-menu--stretch .elementor-nav-menu--dropdown').forEach(function (dd) {
      var widget = dd.closest('.elementor-widget-nav-menu');
      if (!widget) { return; }
      dd.style.width = vw + 'px';
      dd.style.left = -widget.getBoundingClientRect().left + 'px';
    });
  }
  stretchMenus();
  window.addEventListener('resize', stretchMenus);

  if (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var open = !btn.classList.contains('toggled');
      btn.classList.toggle('toggled', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.querySelectorAll('.mobnav-box, .elementor-nav-menu__container').forEach(function (el) {
        el.classList.toggle('active', open);
      });
      stretchMenus();
    });
  }

  /* 2. Floating labels in the form ------------------------------------ */
  document.querySelectorAll('.elementor-field-textual').forEach(function (field) {
    field.addEventListener('focus', function () { field.parentNode.classList.add('field-in-focus'); });
    field.addEventListener('blur', function () {
      if (field.value.trim() === '') { field.parentNode.classList.remove('field-in-focus'); }
    });
  });

  /* 3. Contact form --------------------------------------------------- */
  var MESSAGES = {
    success: 'Saatmine õnnestus!',
    error: 'Saatmine ebaõnnestus. Proovige uuesti!',
    server: 'Kriitiline viga. Võtke ühendust veebihalduriga.',
    invalid: 'Saatmine ebaõnnestus. Täitke nõutud väljad.'
  };

  var form = document.querySelector('form[data-lv-form]');
  if (!form) { return; }

  function showMessage(kind, text) {
    var old = form.querySelector('.elementor-message');
    if (old) { old.remove(); }
    var div = document.createElement('div');
    div.className = 'elementor-message elementor-message-' + (kind === 'success' ? 'success' : 'danger');
    div.setAttribute('role', 'alert');
    div.textContent = text;
    form.appendChild(div);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); showMessage('danger', MESSAGES.invalid); return; }

    var data = new FormData(form);
    // Spam trap: a human never fills the hidden "website" field. Pretend it worked, send nothing.
    if (String(data.get('website') || '').trim() !== '') {
      showMessage('success', MESSAGES.success);
      form.reset();
      return;
    }
    data.delete('website');
    // Consent is an acceptance box: send a readable value rather than "on".
    if (data.get('consent')) { data.set('consent', 'jah'); }
    data.set('page_url', location.href);

    var submit = form.querySelector('button[type=submit]');
    form.classList.add('elementor-form-waiting');
    if (submit) { submit.disabled = true; }

    var request = { method: 'POST', body: data, headers: { 'Accept': 'application/json' } };
    if (form.getAttribute('data-encoding') === 'urlencoded') {
      // Netlify Forms wants application/x-www-form-urlencoded for fetch posts.
      request.body = new URLSearchParams(data).toString();
      request.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }
    fetch(form.getAttribute('action'), request)
      .then(function (res) {
        return res.text().then(function (txt) {
          var json = null;
          try { json = JSON.parse(txt); } catch (err) { /* plain text answer */ }
          var ok = res.ok && !(json && (json.success === false || json.ok === false));
          if (ok) {
            showMessage('success', MESSAGES.success);
            form.reset();
            form.querySelectorAll('.field-in-focus').forEach(function (g) { g.classList.remove('field-in-focus'); });
          } else if (res.status === 400 || res.status === 422) {
            showMessage('danger', MESSAGES.invalid);
          } else if (res.status >= 500) {
            showMessage('danger', MESSAGES.server);
          } else {
            showMessage('danger', MESSAGES.error);
          }
        });
      })
      .catch(function () { showMessage('danger', MESSAGES.server); })
      .then(function () {
        form.classList.remove('elementor-form-waiting');
        if (submit) { submit.disabled = false; }
      });
  });
})();
