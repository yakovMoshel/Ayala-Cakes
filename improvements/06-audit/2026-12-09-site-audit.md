# Site audit · 9 December 2026

A full audit of the store: SEO, content accuracy, business consistency, performance, security, and code quality. These are **findings and recommendations only**. Nothing here has been fixed yet. Mark `- [x]` when a task is done.

Back to the [README](../README.md).

## Scope and method

- **Code:** `main` at `e2e83f9` (after PR #96). Production build passes (`next build`).
- **Live site:** all 55 URLs in `https://ayacakes.biz/sitemap.xml`, crawled on 9 December 2026. Checked status codes, titles, descriptions, canonicals, H1, JSON-LD, image alt text, cache headers, internal links, and visible text.
- **Dependencies:** `npm audit --omit=dev`.
- **Not covered:** Lighthouse runs, Google Search Console data, the admin UI by hand, and real order or email delivery.

Open facts that need Ayala's answer are marked **[TBD]**. See [Open questions](#open-questions).

## Summary

| Priority | Count | Themes |
| --- | ---: | --- |
| P1 · Fix now | 5 | Caching, lost orders, gluten-free claim, copied testimonials, vulnerable dependencies |
| P2 · Contradictions and stale content | 7 | Size vs price, flavors, brand name, summer page, terms, address, post dates |
| P3 · SEO and quality | 7 | Product slugs, overlapping posts, shop meta, alt text, product page markup, admin login, maintenance |

## Work plan

Findings are grouped into phases by what they need: no decision, a decision from Ayala, or content work. Task IDs link to the details below.

| Phase | What | Tasks | Needs a decision? | Effort |
| --- | --- | --- | --- | --- |
| 0 · Security | Vulnerable and unused packages, admin login, `.gitignore`, ESLint | A5, C6, C7 | No. Mostly done; Next.js 16, `react-quill`, and ESLint remain. | Small–medium |
| 1 · Quick technical wins | Caching, order-failure fallback, typos, terms wording, schema, markup, meta, alt text, bulk-edit dates | A1, A2 (fallback only), B4 (typos), B5, B6 (`sameAs`), B7, C3, C4, C5 | No | Small each |
| 2 · Business decisions | Gluten-free, Paint & Cake testimonials, size vs price, flavors, brand name, summer page, address, order date and delivery | A2 (form fields), A3, A4, B1, B2, B3, B4 (page), B6 (address) | Yes. See [Open questions](#open-questions). | Small once decided |
| 3 · SEO content | Product slugs and overlapping blog posts | C1, C2 | Yes. Which posts to merge or rewrite. | Medium |

**Suggested order**

1. **Phase 0** now. It is all technical and has no visible effect on the site.
2. **Phase 1, starting with A1 (caching).** It has the biggest effect on speed and on every product and post page. Then A2's fallback, so no order is lost.
3. **Phase 2** as soon as Ayala answers. A3 (gluten-free) and A4 (testimonials) come first because they carry health, legal, and trust risk.
4. **Phase 3** last. It is slower, and the benefit is gradual.

Each phase ships as its own small PR.

**What already works:** every internal link resolves (200 after encoding). Product prices on the page match the price in the Product JSON-LD. There are no duplicate titles or descriptions. `www` and `http` redirect to `https://ayacakes.biz` with 308. View tracking and Google Analytics run only after analytics-cookie consent, which matches the privacy policy.

## P1 · Fix now

### A1. Product, blog, and landing pages are never cached

- [x] **Make `[slug]` pages cache with ISR as intended** (branch `cache-dynamic-pages`)
  - **Done:** the three routes re-export `generateStaticParams` from `utils/onDemandIsr.js`. The build marks them `● (SSG)`. Locally, the second request is `x-nextjs-cache: HIT` (product 1.9 s → 0.01 s). `revalidatePublicContent` also revalidates the percent-encoded form of Hebrew paths. Confirm `HIT` on the live headers after deploy.
  - **Evidence:** live response headers on `/shop/products/*`, `/blog/*`, `/bento-workshop`, `/paint-cake-workshop`, `/summer`: `Cache-Control: private, no-cache, no-store` and `X-Vercel-Cache: MISS` on every request. In contrast, `/`, `/shop`, and `/about` return `HIT`. Measured TTFB on uncached pages: 0.6–1.6 s. The build marks these routes `ƒ (Dynamic)`.
  - **Cause:** the routes export `revalidate = 3600` but have no `generateStaticParams`, so Next.js 14 renders them dynamically. Every view opens a MongoDB query.
  - **Files:** `app/shop/products/[slug]/page.jsx`, `app/blog/[slug]/page.jsx`, `app/[slug]/page.jsx`.
  - **Fix:** export `generateStaticParams` (an empty array is enough for on-demand ISR), then confirm `HIT` on the live headers. Check that on-demand revalidation from the admin still works.

### A2. Orders can be lost, and key order details are missing

- [x] **Add event date and delivery or pickup to the order form** (branch `order-form-whatsapp`)
  - **Evidence:** `Components/OrderPopup/index.jsx` sent size, color, flavor, filling, gluten-free, dairy-free, notes, name, and phone. There was no date and no delivery or pickup choice.
  - **Done:** optional event date and a delivery or pickup choice were added.
- [x] **Offer a fallback when sending fails** (branch `order-form-whatsapp`)
  - **Evidence:** on failure the user saw only "שגיאה בשליחת ההזמנה. אנא נסה שוב." There was no WhatsApp or phone link, so the lead was lost if email delivery failed.
  - **Done (decision 9 Dec 2026, temporary):** the form no longer sends email. It opens WhatsApp with the choices as a prefilled message, and shows a "פתיחת וואטסאפ" link if it does not open. The `order` branch of `/api/send-email` was removed; the contact form still emails.
- [x] **Fix the order popup crash when a product has no filling list** (branch `order-form-whatsapp`)
  - **Evidence:** on the live site, "הזמנה" on `/shop/products/butterfly` showed "Application error" (`item.filling` is missing). The other 17 products have the field.
  - **Done:** missing option lists default to empty, and an empty filling group is hidden. Consider adding fillings to that product in the admin.

### A3. "Gluten-free option" contradicts the terms

- [ ] **Align the gluten-free wording with the terms [TBD]**
  - **Evidence:** 8 of 18 products show "אופציה ללא גלוטן" (hearts-bento, red-vintage, bow-tie-vintage, butterfly-bento, panda-bento, bow-ties-bento, avgt-ym-vtzdpvt, avgt-bntv-lbbvt). Terms section 4.1 says the home kitchen is not free of allergens, including gluten.
  - **Risk:** health risk for people with celiac disease, and legal exposure.
  - **Fix:** per Ayala's answer, either remove the option or reword it, for example "ללא גלוטן ברכיבים (לא מתאים לצליאקים)".

### A4. The Paint & Cake page reuses the bento testimonials

- [ ] **Replace the testimonials on `/paint-cake-workshop` [TBD]**
  - **Evidence:** the six "הודעות אמיתיות שקיבלתי אחרי הסדנאות" (רוית, נועה, מירי, עמית, דנה, אגם) are identical on `/bento-workshop` and `/paint-cake-workshop`, including the timestamps. They describe the bento workshop.
  - **Fix:** use real Paint & Cake feedback, or remove the section until there is some.

### A5. Vulnerable dependencies

- [x] **Upgrade or remove vulnerable packages** (branch `security-deps-cleanup`)
  - **Evidence:** `npm audit --omit=dev`: 40 vulnerabilities (8 critical, 20 high, 10 moderate, 2 low). Direct packages at high or critical: `next` 14.2.35, `mongoose`, `swiper`, `nodemailer`, `axios`, `cloudinary`, `next-cloudinary`, `js-cookie`, `sharp`, `bcrypt`, `next-auth`, `@next-auth/mongodb-adapter`.
  - **Done:** removed the unused packages (C7). Applied non-breaking fixes (`axios`, `cloudinary`, `sanitize-html`, `sharp`, and transitive packages). Upgraded `mongoose` 8 → 9, `nodemailer` 6 → 10, and `swiper` 11 → 12.2 (12.1.2 fixes the advisory; swiper 14 stopped the workshop gallery autoplay). Result: 40 → 4 vulnerabilities.
- [ ] **Upgrade Next.js (remaining: `next` critical, `postcss` high via `next`)**
  - The only fix is Next.js 16, which also needs React 19 and async `params`. This needs its own spec.
- [ ] **Replace `react-quill` (moderate, admin editor only)**
  - The package is unmaintained, and `npm audit` has no fixed version. Choose a replacement editor.

## P2 · Contradictions and stale content

### B1. Size choice vs fixed size and price

- [x] **Decide whether size changes the price** (decided 9 Dec 2026: remove the field; branch `order-form-whatsapp`)
  - **Evidence:** the order form required קטן / בינוני / גדול. Every product page shows one diameter and one price.
  - **Done:** the size field was removed from the order form. A different size can be asked for in the notes.

### B2. Flavors field is inconsistent

- [ ] **Fix the flavors data per product [TBD]**
  - **Evidence:** some products list "שוקולד, וניל" and others "קינדר, נוטלה, אוראו, פיסטוק". Every description says "טורט שוקולד/וניל" with "קרם לבחירתכם", so the second list looks like fillings.

### B3. Two spellings of the brand name

- [ ] **Use one brand name everywhere [TBD]**
  - **Evidence:** titles of `amanda-heart-cake`, `mini-vintage-cake`, and `lana-del-rey-cake` use "עוגות איילה". All other pages use "אילה".

### B4. Summer course page is live in winter, with typos

- [ ] **Decide what to do with `/summer` [TBD]**
  - **Evidence:** a July–August course page, live in December. It is in the sitemap.
- [x] **Fix typos on `/summer`** (database, 9 Dec 2026)
  - "אני מתאימים את הקצב" → "אני מתאימה את הקצב". Fixed in the landing page content.
  - "מתאים לכווולם" is intentional and stays.

### B5. Errors in the terms

- [x] **Fix the cross-reference in section 5.3** (branch `audit-phase1-fixes`; terms date set to 09/12/2026)
  - It points to "סעיף 7" for cancellations. Order cancellations are section 8. Section 7 covers workshops.
- [ ] **Fix "48 שעות (2 ימי עסקים)" in sections 7.3 and 8.2**
  - 48 hours and 2 business days are not the same. Pick one.

### B6. Address and social profiles in structured data

- [ ] **Align the business address in JSON-LD [TBD]**
  - **Evidence:** terms section 14 shows a street address in Kiryat Ata. The `Bakery` schema in `app/layout.js` has only `addressLocality: 'קריות'`.
- [x] **Add Facebook to `sameAs`** (branch `audit-phase1-fixes`)
  - The footer links to `https://www.facebook.com/Ayalacake/`, but `sameAs` lists only Instagram and TikTok.

### B7. All blog posts show the same modified date

- [x] **Spread the bulk-bumped `updatedAt` dates** (database, 9 Dec 2026)
  - The 27 published posts bumped on 2026-12-06 got random dates between their publish date and 2026-12-04. One post edited on 2026-12-09 was left as is. A backup of the old values was kept outside the repo.
- [ ] **Stop bulk edits from bumping `updatedAt`**
  - **Evidence:** all 28 posts have `dateModified` on 2026-12-06 between 07:27 and 09:19 UTC, which suggests a bulk script. The sitemap `lastmod` follows. Search engines may read this as false freshness.
  - **Fix:** scripts that change data in bulk should use `timestamps: false`. Keep `dateModified` for real content edits.

## P3 · SEO and quality

### C1. Broken transliterated product slugs

- [ ] **Rename 7 product slugs (keep 308 redirects via `previousSlugs`)**
  - `avgt-ktr-vntzntzym`, `avgt-prchym-vyntg`, `avgt-ktr-ksvp-vntzntzym`, `avgt-yar-ksvm`, `avgt-hryvn`, `avgt-ym-vtzdpvt`, `avgt-bntv-lbbvt`.

### C2. Blog posts compete for the same topics

- [ ] **Merge or differentiate overlapping posts**
  - Gift for a girlfriend: `מתנה-רומנטית-לבת-זוג`, `רעיון-למתנה-לבת-זוג`, `למה-עוגת-בנטו-היא-המתנה-הכי-מדויקת-לבת-הזוג-שלך`.
  - Dates: `5-רעיונות-לדייטים`, `5-רעיונות-לדייטים-בחורף-כשקר-מדי-לצאת-מהבית`.
  - Bento workshop: `סדנת-בנטו`, `סדנת-בנטו-בצפון`.
  - Bento by area: `בנטו-בקריות`, `בנטו-בחיפה`, `המדריך-השלם-מה-חשוב-לבדוק-לפני-שמזמינים-עוגת-בנטו-בקריות`.
  - Bat mitzvah: `עוגה-לבת-מצווה`, `רעיונות-לבת-מצווה-בבית`, `רעיון-לבת-מצווה-או-יום-הולדת`.

### C3. Shop page meta

- [x] **Shorten the `/shop` title (81 characters) and add an OG image** (branch `audit-phase1-fixes`)
  - File: `app/shop/page.jsx`. The blog title is also long (67 characters).
  - **Done (decided 9 Dec 2026):** no place name in the title. `/shop`: "אילה אברהם - קונדיטורית | עוגות מעוצבות להזמנה", with Ayala's photo (`/ayala-avraham.webp`) as the share image. `/blog`: "הבלוג של אילה אברהם - טיפים ורעיונות לעוגות".

### C4. Images without alt text in posts

- [ ] **Add alt text to images in 13 posts**
  - Each of these has one image with `alt=""`: posts 34, 37, 38, 41, 43–45, 47–52 in the crawl (for example `what-is-bento-cake`, `bento-advantages`, `gender-reveal-party`, `סדנת-בנטו`, `בנטו-בחיפה`).

### C5. Product page markup

- [ ] **Clean up `app/shop/products/[slug]/page.jsx`**
  - [x] Each description line becomes its own `<ul>`. Use one list. Fixed; the layout is unchanged.
  - [x] When there is no gluten-free option, an empty item and separator still render. Fixed (branch `audit-phase1-fixes`).
  - `notDairyOption` is never shown, though the order form offers dairy-free.
  - [x] `item.structuredData` from the database overrides the generated schema. If it is stale, the schema price can drift from the page price. Prices match today. Fixed: the Product schema is always built from live data, and the Gemini SEO prompt no longer asks for `structuredData`.

### C6. Admin login hardening

- [x] **Rate-limit `/api/auth` and use one generic error message** (branch `security-deps-cleanup`)
  - `server/functions/auth.js` returned "User not found" or "Invalid password", which revealed whether an email exists. There was no attempt limit.
  - **Done:** one generic error, string-only `email` and `password`, and 10 attempts per IP per 15 minutes. The login form shows Hebrew messages. The limiter is in memory per instance (best effort, like `send-email`).

### C7. Maintenance

- [x] **Repair `.gitignore`** (branch `security-deps-cleanup`)
  - It contained UTF-16 lines (`. e n v`), and `.env.local` was not ignored. Rewritten as UTF-8 with `.env*.local`.
- [x] **Configure ESLint** (decided 9 Dec 2026: Base; branch `audit-phase1-fixes`)
  - Added `.eslintrc.json` (`next`), `eslint` 8, and `eslint-config-next` 14.2.35. `next build` now lints and fails on errors.
  - Fixed the errors it found, including a crash in the admin landing-page editor: `Section` was not defined after its helpers moved to `parts.jsx`. Warnings (`<img>`, missing `alt` in admin forms) remain.
- [x] **Remove unused dependencies** (branch `security-deps-cleanup`)
  - Removed: `twilio`, `multer`, `next-auth`, `@next-auth/mongodb-adapter`, `next-cloudinary`, `bcrypt` (the code uses `bcryptjs`), `cookie`, `cookies-next`, `js-cookie`, and the placeholder package `fs`.
  - Kept: `sharp` (used by `next/image` in production) and `dotenv` (used by `scripts/migrate-products-slug-simple.js`).

## Open questions

Ayala needs to answer these before the related tasks can be done.

- [ ] Is there a real gluten-free option, and is it suitable for people with celiac disease? (A3)
- [ ] Are there real testimonials for Paint & Cake? (A4)
- [x] Does size change the price, or should the size field be removed from the order form? (B1: removed)
- [ ] Which flavors and fillings are correct for each product? (B2)
- [ ] "אילה" or "איילה"? (B3)
- [ ] Keep `/summer` live for municipalities, or hide it until spring? (B4)
- [ ] Publish the full street address in the business schema? (B6)
