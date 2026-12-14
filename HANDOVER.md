# Fit Cake London – handover for the IT team

Website of **Fit Cake London Ltd** (company no. 17505872), café at 335 London Road, Mitcham CR4 4BE.
Built by [webdesignstudio.digital](https://webdesignstudio.digital). Technical overview: [README.md](README.md).

**In short:** a static website (HTML, CSS, vanilla JavaScript). No CMS, no database, no build step.
Any web server that can serve static files over HTTPS will run it. The only part that needs a server-side
service is **receiving form submissions** (online orders, custom cake orders, franchise enquiries) – see section 3.

---

## 1. Hosting requirements

| Requirement | Details |
|---|---|
| Web server | any static hosting (Apache, nginx, LiteSpeed, cloud storage + CDN …) |
| HTTPS | required (the site uses ES modules, `<dialog>`, `localStorage`) |
| Document root | the folder containing `index.html`, `en/`, `pl/`, `css/`, `js/`, `data/`, `images/`, `fonts/` |
| Domain | `https://fitcake.uk` – canonical URLs, sitemap and social previews already point there |
| Server-side code | none, except the optional form endpoint (section 3) |
| Error page | serve `404.html` for missing pages |

`/` redirects to `/en/` (meta refresh in `index.html`). Recommended at server level: `301 / → /en/`,
`301 /en/cafe.html → /en/locations.html`, `301 /pl/cafe.html → /pl/locations.html`, and `www` → apex (or the other way round).

**Files you can ignore outside Netlify:** `netlify.toml`, `_headers`, `_redirects`, `netlify/functions/`
(serverless online payments – only needed for Stripe on Netlify), `.github/` (CI), `tests/`, `package*.json`, `node_modules/`.

### Recommended headers

Caching follows one rule: HTML, CSS, JS and JSON are revalidated every time (files are versioned with `?v=`),
images and fonts are cached long.

**Apache (`.htaccess`):**
```apache
<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
  Header set X-Frame-Options "SAMEORIGIN"
  <FilesMatch "\.(html|css|js|json|svg)$">
    Header set Cache-Control "public, max-age=0, must-revalidate"
  </FilesMatch>
  <FilesMatch "\.(webp|jpg|png|mp4)$">
    Header set Cache-Control "public, max-age=604800"
  </FilesMatch>
  <FilesMatch "\.(woff2)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
</IfModule>
ErrorDocument 404 /404.html
```

**nginx:**
```nginx
add_header X-Content-Type-Options nosniff;
add_header Referrer-Policy strict-origin-when-cross-origin;
add_header X-Frame-Options SAMEORIGIN;
location ~* \.(html|css|js|json|svg)$ { add_header Cache-Control "public, max-age=0, must-revalidate"; }
location ~* \.(webp|jpg|png|mp4)$     { add_header Cache-Control "public, max-age=604800"; }
location ~* \.woff2$                  { add_header Cache-Control "public, max-age=31536000, immutable"; }
error_page 404 /404.html;
```

---

## 2. Go-live in 5 steps

1. **Switch to production** (needs Node.js 20+ on any machine, not on the server):
   ```bash
   npm run go-live -- --mode=order --endpoint=https://YOUR-FORM-ENDPOINT
   ```
   This: allows search engines in `robots.txt` and adds the sitemap, removes `noindex` from all pages
   (keeps it on thank-you pages), sets the ordering mode and form endpoint in `data/shop.json`
   and bumps the file version (`?v=`) so browsers load fresh files.
   Add `--final-legal` once Fit Cake London Ltd has approved the Terms and Privacy policy
   (removes the “Draft” labels).
2. **Upload** the whole folder to the document root (sections 1 and 5 list what can be skipped).
3. **Point the domain** `fitcake.uk` (and `www`) to the server and enable HTTPS.
4. **Test on a phone** (section 4).
5. **Google:** add the site in Google Search Console and submit `https://fitcake.uk/sitemap.xml`;
   add the website address and phone number in the café's Google Business Profile.

---

## 3. Forms – must be connected before launch ⚠️

On the test version the forms do not send anything. On the live site they need an endpoint that
**receives a POST and e-mails it to `london-mitcham@fitcakenosugarnoproblem.com`.**

Set the endpoint once in `data/shop.json` → `"form_endpoint"` (or with `--endpoint` above).
All three forms then send to it with `fetch` and show the thank-you page after a `2xx` response.

| Form (`form-name` field) | Page | Encoding | Main fields |
|---|---|---|---|
| `online-order` | cart checkout (all pages) | `application/x-www-form-urlencoded` | `reference` (FC-…), `items`, `total`, `cafe`, `collection_date`, `collection_time`, `name`, `email`, `phone`, `notes`, `allergens_read`, `terms_accepted` |
| `cake-order` | Contact | `multipart/form-data` (optional `photo` upload) | `cafe`, `date`, `servings`, `flavour`, `diet-*`, `name`, `email`, `phone`, `message`, `consent` |
| `franchise-enquiry` | Franchise | `multipart/form-data` (sent with `FormData`) | `name`, `email`, `phone`, `city`, `budget`, `why`, `message`, `consent` |

- The hidden field **`company` is a honeypot** – if it is not empty, discard the submission (spam bot).
- The endpoint should answer `200` (JSON is fine); any other status shows an error message and lets the customer retry.
- Allowed origin: `https://fitcake.uk` (CORS) if the endpoint is on another domain.

**Option A – form service (fastest):** e.g. Formspree – create one form, set the recipient e-mail,
paste its URL as `form_endpoint`. The `form-name` field tells the three forms apart.
Note: file uploads (cake photo) usually need a paid plan.

**Option B – your own script** (PHP, Node, etc.) on your server: validate required fields and the honeypot,
send the e-mail, return `200`. Add basic rate limiting.

**Option C – Netlify:** if the site is hosted on Netlify, leave `form_endpoint` empty – Netlify Forms work
out of the box (enable form detection, set e-mail notifications).

---

## 4. Test checklist after go-live

- [ ] `https://fitcake.uk` opens `/en/`, padlock (HTTPS) on, `www` redirects.
- [ ] EN ↔ PL switch keeps the same page.
- [ ] No yellow “Test version” bar at the top.
- [ ] Online order from a phone: add a cake → cart → checkout → e-mail arrives with reference FC-….
- [ ] Custom cake form (Contact) and franchise form → e-mails arrive.
- [ ] `https://fitcake.uk/robots.txt` shows `Allow: /`; page source has no `noindex` (except thank-you pages).
- [ ] A missing URL shows the 404 page.

---

## 5. Editing content (no coding)

| What | File | Notes |
|---|---|---|
| Cakes, descriptions, allergens, nutrition | `data/products.json` | one object per cake, EN + PL fields |
| Prices | `data/products.json` → `"prices"` | **integer pence**: `{"slice": 450, "whole-8": 3200}` = £4.50 / £32.00. A size without a price is not offered |
| Sizes, ordering mode, notice days | `data/shop.json` | modes: `off`, `order` (pay at collection), `stripe` (online payment, Netlify only), `demo` (presentation) |
| Café address, hours, phone, map | `data/locations.json` | opening status and checkout use these hours |
| Google reviews on the homepage | `data/reviews.json` | copy reviews **word for word**; keep the “See all reviews on Google” link |
| Interface texts (buttons, messages) | `js/core/i18n.js` | EN and PL |
| Page texts | `en/*.html`, `pl/*.html` | plain HTML |
| Product photos | `images/photos/NAME-480.webp` + `NAME-960.webp` | then `"image": "NAME"`, `"image_sizes": [480, 960]` |

After changing CSS, JS or data, raise `VERSION` in `js/core/config.js` and the `?v=` numbers in the HTML
(or run `npm run go-live` again) so visitors do not get cached files.

---

## 6. Open items from Fit Cake London Ltd

| Item | Where | Status |
|---|---|---|
| Final cake list and prices in £ | `data/products.json` | waiting for the client (catalog currently shows sample data) |
| Allergens and nutrition checked by the café | `data/products.json` | must be verified by Fit Cake before launch (UK food law) |
| Registered office address | `en/terms.html`, `pl/terms.html` (seller paragraph, marked with a `TODO` comment) | to be confirmed in Companies House; trading address is 335 London Road |
| Phone number | footer of all pages, Contact, `data/locations.json` | currently **+44 7540 314233** (temporary, Paweł). To replace: search the project for `+447540314233` and `7540` |
| Terms of sale and Privacy policy | `en/terms.html`, `en/privacy.html` + PL | drafts – to be approved by Fit Cake London Ltd, then `npm run go-live -- --final-legal` |
| Online payments (optional) | `data/shop.json` → `stripe` | needs a Stripe account of Fit Cake London Ltd and Netlify functions (see README) |

---

## 7. For developers

```bash
npm install     # dev tools only
npm run check   # unit tests + HTML validation
npm start       # http://localhost:8080/en/
```

Questions about the code: **webdesignstudio.digital**
