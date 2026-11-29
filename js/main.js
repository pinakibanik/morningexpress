/* Morning Tea — small, optional enhancements. Every page still works without this file. */
(function () {
  'use strict';

  var WA_NUMBER = '919732165274';
  var FORM_KEY_PLACEHOLDER = 'YOUR_WEB3FORMS_ACCESS_KEY';

  function waLink(text) {
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
  }

  // window.open with "noopener" always returns null, so open the chat via a temporary link instead.
  function openWhatsApp(text) {
    var a = document.createElement('a');
    a.href = waLink(text);
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function formatNumber(value, digits) {
    return value.toLocaleString('en-IN', { maximumFractionDigits: digits });
  }

  /* ---- Mobile navigation ---- */
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });
    window.matchMedia('(min-width: 900px)').addEventListener('change', function (event) {
      if (event.matches) setOpen(false);
    });
  }

  /* ---- Current year in the footer ---- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---- Click-to-load map (contact page) ---- */
  document.querySelectorAll('[data-map-src]').forEach(function (map) {
    var button = map.querySelector('[data-map-load]');
    if (!button) return;
    button.hidden = false;
    button.addEventListener('click', function () {
      var frame = document.createElement('iframe');
      frame.src = map.getAttribute('data-map-src');
      frame.title = map.getAttribute('data-map-title') || 'Map';
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      frame.allowFullscreen = true;
      map.replaceChildren(frame);
      frame.focus();
    });
  });

  /* ---- Cup calculator (products page) ---- */
  var calc = document.querySelector('[data-cup-calc]');
  if (calc) {
    var cupsInput = calc.querySelector('[name="cups"]');
    var strengthInput = calc.querySelector('[name="strength"]');
    var daysInput = calc.querySelector('[name="days"]');
    var out = function (key) { return calc.querySelector('[data-out="' + key + '"]'); };

    var compute = function () {
      var cups = Math.max(0, Math.round(Number(cupsInput.value) || 0));
      var grams = Number(strengthInput.value) || 2.5;
      var days = Math.min(31, Math.max(1, Math.round(Number(daysInput.value) || 30)));
      var kg = (cups * grams * days) / 1000;
      return { cups: cups, grams: grams, days: days, kg: kg };
    };

    var render = function () {
      var r = compute();
      out('kg').textContent = formatNumber(r.kg, 1);
      out('jars').textContent = formatNumber(Math.ceil(r.kg / 2), 0);
      out('perkg').textContent = formatNumber(Math.round(1000 / r.grams), 0);
    };

    calc.addEventListener('input', render);
    calc.addEventListener('submit', function (event) { event.preventDefault(); });

    var calcWa = calc.querySelector('[data-calc-wa]');
    if (calcWa) {
      calcWa.addEventListener('click', function (event) {
        event.preventDefault();
        var r = compute();
        openWhatsApp(
          'Hi Morning Tea! My tea stall serves about ' + r.cups + ' cups a day, ' + r.days +
          ' days a month (' + r.grams + ' g of tea per cup). That is roughly ' + formatNumber(r.kg, 1) +
          ' kg of tea a month. Please share your best monthly price.'
        );
      });
    }
    render();
  }

  /* ---- Enquiry form (contact page) ---- */
  var form = document.querySelector('[data-enquiry-form]');
  if (form) {
    var statusEl = form.querySelector('[data-form-status]');
    var waButton = form.querySelector('[data-form-wa]');
    var submitButton = form.querySelector('[type="submit"]');
    var accessKey = form.elements.access_key;

    form.setAttribute('novalidate', '');
    if (waButton) waButton.hidden = false;

    // Pre-select from links such as contact.html?product=relax-ctc&type=stall
    var params = new URLSearchParams(window.location.search);
    var wantedProduct = params.get('product');
    var wantedType = params.get('type');
    form.querySelectorAll('[data-product]').forEach(function (el) {
      if (el.getAttribute('data-product') === wantedProduct) el.checked = true;
    });
    form.querySelectorAll('[data-type]').forEach(function (el) {
      if (el.getAttribute('data-type') === wantedType) el.checked = true;
    });

    var rules = {
      name: {
        test: function () { return form.elements.name.value.trim().length >= 2; },
        message: 'Please enter your name.'
      },
      phone: {
        test: function () {
          return /^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/.test(form.elements.phone.value.trim());
        },
        message: 'Please enter a 10-digit mobile number, for example 98765 43210.'
      },
      email: {
        test: function () {
          var v = form.elements.email.value.trim();
          return v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        },
        message: 'Please check the email address, or leave it blank.'
      },
      buyer_type: {
        test: function () { return Boolean(form.querySelector('[name="buyer_type"]:checked')); },
        message: 'Please choose who you are buying for.'
      },
      consent: {
        test: function () { return form.elements.consent.checked; },
        message: 'Please tick this box so we can reply to your enquiry.'
      }
    };

    var setFieldError = function (name, message) {
      form.querySelectorAll('[name="' + name + '"]').forEach(function (input) {
        if (message) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      });
      var errorEl = form.querySelector('[data-error-for="' + name + '"]');
      if (errorEl) {
        errorEl.textContent = message || '';
        errorEl.hidden = !message;
      }
    };

    var validate = function (names) {
      var firstInvalid = null;
      names.forEach(function (name) {
        var ok = rules[name].test();
        setFieldError(name, ok ? '' : rules[name].message);
        if (!ok && !firstInvalid) firstInvalid = form.querySelector('[name="' + name + '"]');
      });
      if (firstInvalid) firstInvalid.focus();
      return !firstInvalid;
    };

    var setStatus = function (message, kind) {
      statusEl.textContent = message;
      statusEl.className = 'form__status' + (kind ? ' is-' + kind : '');
    };

    var collect = function () {
      var data = new FormData(form);
      var get = function (key) { return String(data.get(key) || '').trim(); };
      return {
        name: get('name'),
        phone: get('phone'),
        email: get('email'),
        buyer_type: get('buyer_type'),
        products: data.getAll('products').join(', '),
        quantity: get('quantity'),
        area: get('area'),
        message: get('message')
      };
    };

    form.addEventListener('input', function (event) {
      var name = event.target.name;
      if (rules[name] && event.target.getAttribute('aria-invalid') === 'true' && rules[name].test()) {
        setFieldError(name, '');
      }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!validate(['name', 'phone', 'email', 'buyer_type', 'consent'])) {
        setStatus('Please fix the highlighted fields.', 'error');
        return;
      }
      if (form.elements.botcheck && form.elements.botcheck.checked) {
        window.location.href = 'thank-you.html';
        return;
      }
      if (!accessKey || !accessKey.value || accessKey.value === FORM_KEY_PLACEHOLDER) {
        setStatus('Email enquiries are not switched on yet. Please tap "Send on WhatsApp" — it reaches us straight away.', 'info');
        if (waButton) waButton.focus();
        return;
      }

      var d = collect();
      var payload = {
        access_key: accessKey.value,
        subject: 'New enquiry: ' + d.name + ' (' + d.buyer_type + ')',
        from_name: 'Morning Tea website'
      };
      Object.keys(d).forEach(function (key) {
        if (d[key]) payload[key] = d[key];
      });

      submitButton.disabled = true;
      setStatus('Sending your enquiry…', 'info');
      fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (json) {
            if (!response.ok || json.success === false) throw new Error(json.message || 'Request failed');
          });
        })
        .then(function () {
          form.reset();
          window.location.href = 'thank-you.html';
        })
        .catch(function () {
          setStatus('Sorry, we could not send that right now. Please use "Send on WhatsApp" or call +91 96413 54347.', 'error');
        })
        .finally(function () {
          submitButton.disabled = false;
        });
    });

    if (waButton) {
      waButton.addEventListener('click', function () {
        if (!validate(['name', 'buyer_type'])) {
          setStatus('Please add your name and who you are buying for.', 'error');
          return;
        }
        var d = collect();
        var lines = ['Hi Morning Tea! I have an enquiry.', 'Name: ' + d.name];
        if (d.phone) lines.push('Phone: ' + d.phone);
        lines.push('Buying for: ' + d.buyer_type);
        if (d.products) lines.push('Teas: ' + d.products);
        if (d.quantity) lines.push('Quantity: ' + d.quantity);
        if (d.area) lines.push('Area: ' + d.area);
        if (d.message) lines.push('Message: ' + d.message);
        openWhatsApp(lines.join('\n'));
        setStatus('Opening WhatsApp — just press send there.', 'success');
      });
    }
  }
})();
