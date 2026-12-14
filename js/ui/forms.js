// Formularze statyczne (tort na zamówienie, franczyza).
// 1) shop.json → "form_endpoint" ustawiony: wysyłka przez fetch na ten adres (Formspree, skrypt PHP itp.),
//    potem przejście na stronę z atrybutu action (podziękowanie).
// 2) Hosting statyczny bez obsługi formularzy (GitHub Pages, podgląd lokalny): strona podziękowania w trybie demo.
// 3) W pozostałych przypadkach (Netlify) formularz wysyła się zwykłym POST-em – Netlify Forms.
import { loadShop } from '../shop/catalog.js';
import { t } from '../core/i18n.js';

const STATIC_HOSTS = [/\.github\.io$/, /^localhost$/, /^127\.0\.0\.1$/];

function thanksUrl(form, demo) {
  const url = new URL(form.getAttribute('action') || './thank-you.html', location.href);
  if (demo) url.searchParams.set('demo', '1');
  return url;
}

export async function initForms(forms) {
  const { form_endpoint: endpoint } = await loadShop();
  const isStatic = STATIC_HOSTS.some((re) => re.test(location.hostname));
  if (!endpoint && !isStatic) return;
  forms.forEach((form) => {
    form.addEventListener('submit', async (e) => {
      if (!form.reportValidity()) return;
      e.preventDefault();
      if (!endpoint) { location.assign(thanksUrl(form, true)); return; }
      const btn = form.querySelector('[type="submit"]');
      const error = form.querySelector('[data-form-error]') || form.appendChild(Object.assign(document.createElement('p'), { className: 'form-error' }));
      error.setAttribute('data-form-error', '');
      error.setAttribute('role', 'alert');
      error.hidden = true;
      if (btn) btn.disabled = true;
      try {
        const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(`form ${res.status}`);
        location.assign(thanksUrl(form, false));
      } catch {
        error.textContent = t.formError;
        error.hidden = false;
        if (btn) btn.disabled = false;
      }
    });
  });
}

// Strona podziękowania: komunikat, że w wersji demo formularz nie został wysłany.
export function initDemoThanks(note) {
  if (new URLSearchParams(location.search).get('demo') === '1') note.hidden = false;
}
