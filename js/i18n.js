/**
 * ============================================================================
 * I18N.JS — Lightweight JSON Localization Engine (Default: EN)
 * ============================================================================
 * Loads ./locales/en.json or ./locales/ru.json, populates all [data-i18n] and
 * [data-i18n-html] elements, persists choice in localStorage, and broadcasts
 * a 'lilith:lang' CustomEvent so interactive modules update live.
 */
(() => {
  const SUPPORTED = ['en', 'ru'];
  const STORAGE_KEY = 'lilith_sigil_lang';
  const cache = {};

  function getNested(obj, path) {
    return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
  }

  function detectInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const qLang = params.get('lang');
    if (qLang && SUPPORTED.includes(qLang)) return qLang;

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && SUPPORTED.includes(saved)) return saved;

    return 'en';
  }

  const api = {
    lang: detectInitialLang(),
    dict: null,
    t(path, fallback = '') {
      const val = getNested(api.dict, path);
      return val !== undefined ? val : fallback;
    },
    async setLang(lang) {
      if (!SUPPORTED.includes(lang)) lang = 'en';

      try {
        if (!cache[lang]) {
          const res = await fetch(`./locales/${lang}.json`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          cache[lang] = await res.json();
        }
      } catch (err) {
        console.warn(`[i18n] Failed to load ./locales/${lang}.json (run via Live Server / HTTP):`, err);
        return;
      }

      api.lang = lang;
      api.dict = cache[lang];
      localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;

      // Apply plain-text bindings
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const val = getNested(api.dict, el.dataset.i18n);
        if (val !== undefined) el.textContent = val;
      });

      // Apply rich-HTML bindings (<strong>, <em>, <sub>)
      document.querySelectorAll('[data-i18n-html]').forEach((el) => {
        const val = getNested(api.dict, el.dataset.i18nHtml);
        if (val !== undefined) el.innerHTML = val;
      });

      // Update active state on header language switcher
      document.querySelectorAll('.site-nav__lang-btn').forEach((btn) => {
        const active = btn.dataset.lang === lang;
        btn.classList.toggle('site-nav__lang-btn_state_active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      // Notify interactive modules (lab-engine, shadow-trial, sephirot-tree)
      window.dispatchEvent(new CustomEvent('lilith:lang', {
        detail: { lang: api.lang, dict: api.dict }
      }));
    }
  };

  window.LILITH_I18N = api;

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.site-nav__lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => api.setLang(btn.dataset.lang));
    });
    api.setLang(api.lang);
  });
})();
