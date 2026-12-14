// Opinie z profilu Google (Fit Cake London Mitcham) – przepisane dosłownie do data/reviews.json.
// Format: { "rating": 4.6, "count": 11, "as_of": "2026-12", "url": "…", "reviews": [{ "author", "rating", "text", "date": "2026-11", "lang": "en" }] }
// Podsumowanie (ocena, liczba opinii) aktualizuje się ręcznie – to stan z dnia "as_of".
// Karuzela: przewijanie palcem (scroll-snap) + strzałki; długie opinie skrócone z przyciskiem „Czytaj dalej”.
import { LANG } from '../core/i18n.js';
import { esc, fetchJSON } from '../core/util.js';
import { DATA } from '../core/config.js';

const TXT = {
  en: { label: 'Google review', original: '', basedOn: (n) => `Based on <strong>${n} reviews</strong>`, rated: 'Rated', more: 'Read more', less: 'Show less', asOf: 'as of' },
  pl: { label: 'Opinia z Google', original: ' · oryginał po angielsku', basedOn: (n) => `Na podstawie <strong>${n} opinii</strong>`, rated: 'Ocena', more: 'Czytaj dalej', less: 'Zwiń', asOf: 'stan na' },
}[LANG];
const AVATAR_COLORS = ['#1e6fb8', '#0f8a7e', '#c2560e', '#7a4cc2', '#b8325a', '#3c7a2a'];

function monthLabel(ym) {
  const [y, m] = String(ym).split('-').map(Number);
  if (!y || !m) return esc(ym);
  return new Intl.DateTimeFormat(LANG === 'pl' ? 'pl-PL' : 'en-GB', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
}

/** Gwiazdki z dokładnością do ułamka: tło szare, wierzch złoty przycięty do procentu oceny. */
function stars(value, size = '') {
  const pct = Math.max(0, Math.min(100, (Number(value) / 5) * 100));
  return `<span class="stars${size}" role="img" aria-label="${String(value).replace('.', LANG === 'pl' ? ',' : '.')}/5"><span class="stars-on" style="width:${pct}%">★★★★★</span>★★★★★</span>`;
}

function avatar(name, i) {
  const letter = name.trim().charAt(0).toUpperCase() || '?';
  return `<span class="review-avatar" style="background-color:${AVATAR_COLORS[i % AVATAR_COLORS.length]}" aria-hidden="true">${esc(letter)}</span>`;
}

function card(r, i) {
  return `<li class="review">
    <div class="review-head">
      ${avatar(r.author, i)}
      <p class="review-who"><strong>${esc(r.author)}</strong><span>${r.date ? monthLabel(r.date) : ''}</span></p>
      <span class="review-g" title="Google" aria-hidden="true">G</span>
    </div>
    ${stars(r.rating || 5)}
    <blockquote class="review-text"${r.lang ? ` lang="${esc(r.lang)}"` : ''}><p>${esc(r.text)}</p></blockquote>
    <button class="review-more" type="button" hidden aria-expanded="false">${TXT.more}</button>
    <p class="review-meta">${TXT.label}${r.lang && r.lang !== LANG ? TXT.original : ''}</p>
  </li>`;
}

function summary(d) {
  const rating = Number(d.rating);
  const asOf = d.as_of ? ` <span class="reviews-asof">(${TXT.asOf} ${monthLabel(d.as_of)})</span>` : '';
  return `<p class="reviews-score">${String(rating.toFixed(1)).replace('.', LANG === 'pl' ? ',' : '.')}</p>
    ${stars(rating, ' stars-lg')}
    <p class="reviews-count">${TXT.basedOn(d.count)}${asOf}</p>
    <p class="reviews-source">Google</p>`;
}

function initMore(track) {
  track.querySelectorAll('.review').forEach((li) => {
    const text = li.querySelector('.review-text');
    const btn = li.querySelector('.review-more');
    if (text.scrollHeight <= text.clientHeight + 2) return;
    btn.hidden = false;
    btn.addEventListener('click', () => {
      const open = li.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? TXT.less : TXT.more;
    });
  });
}

function initCarousel(root, track) {
  const prev = root.querySelector('[data-reviews-prev]');
  const next = root.querySelector('[data-reviews-next]');
  const step = () => (track.querySelector('.review')?.getBoundingClientRect().width || track.clientWidth) + 20;
  const update = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max;
    root.classList.toggle('is-static', max <= 0);
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

export async function initReviews(root) {
  try {
    const raw = await fetchJSON(DATA.reviews);
    const data = Array.isArray(raw) ? { reviews: raw } : raw;
    const reviews = (data.reviews || []).filter((r) => r && r.text && r.author);
    if (!reviews.length) return;
    const track = root.querySelector('[data-reviews-track]');
    const sum = root.querySelector('[data-reviews-summary]');
    track.innerHTML = reviews.map(card).join('');
    if (data.rating && data.count) sum.innerHTML = summary(data); else sum.remove();
    root.hidden = false;
    initMore(track);
    initCarousel(root, track);
  } catch {
    /* brak opinii nie blokuje strony – zostają przyciski do Google */
  }
}
