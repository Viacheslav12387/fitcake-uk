// Opinie z profilu Google (Fit Cake Mitcham) – wybrane przez klienta, przepisane dosłownie do data/reviews.json.
// Format: [{ "author": "Imię N.", "rating": 5, "text": "…", "date": "2026-11", "lang": "en" }]
// Bez opinii lista zostaje ukryta, a sekcja pokazuje tylko przyciski do Google.
import { LANG } from '../core/i18n.js';
import { esc, fetchJSON } from '../core/util.js';
import { DATA } from '../core/config.js';

const LABEL = { en: 'Google review', pl: 'Opinia z Google' };
const ORIGINAL = { en: '', pl: ' (oryginał po angielsku)' };

function monthLabel(ym) {
  const [y, m] = String(ym).split('-').map(Number);
  if (!y || !m) return esc(ym);
  return new Intl.DateTimeFormat(LANG === 'pl' ? 'pl-PL' : 'en-GB', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
}

export async function initReviews(list) {
  try {
    const reviews = (await fetchJSON(DATA.reviews)).filter((r) => r && r.text && r.author);
    if (!reviews.length) return;
    list.innerHTML = reviews.map((r) => {
      const stars = Math.max(0, Math.min(5, Math.round(r.rating || 5)));
      return `<li class="review">
        <p class="review-stars" aria-label="${stars}/5">${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}</p>
        <blockquote class="review-text"${r.lang ? ` lang="${esc(r.lang)}"` : ''}><p>${esc(r.text)}</p></blockquote>
        <p class="review-meta"><strong>${esc(r.author)}</strong> · ${LABEL[LANG]}${r.lang && r.lang !== LANG ? ORIGINAL[LANG] : ''}${r.date ? ` · ${monthLabel(r.date)}` : ''}</p>
      </li>`;
    }).join('');
    list.hidden = false;
  } catch {
    /* brak opinii nie blokuje strony */
  }
}
