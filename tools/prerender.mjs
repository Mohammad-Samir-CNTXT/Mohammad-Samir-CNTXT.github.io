#!/usr/bin/env node
/* ============================================================
   يولّد المحتوى الثابت لملف index.html + sitemap.xml
   من assets/content.js، عشان محركات البحث تلاقي النص في HTML
   نفسه من غير ما تشغّل JavaScript.

   الاستخدام بعد أي تعديل في المحتوى:
       node tools/prerender.mjs
   ============================================================ */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://mohammad-samir-mesbah.github.io/";

/* ------------------------------------------------ تحميل المحتوى */
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(readFileSync(resolve(ROOT, "assets/content.js"), "utf8"), sandbox, {
  filename: "assets/content.js"
});
const C = sandbox.window.SITE_CONTENT;
if (!C) throw new Error("SITE_CONTENT مش موجود في assets/content.js");

/* ------------------------------------------------------ أدوات */
const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function safeUrl(url) {
  if (!url) return "";
  const u = String(url).trim();
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(u)) return u;
  if (/^[a-z0-9._\/-]+$/i.test(u) && u.indexOf("..") === -1) return u;
  return "";
}

const abs = (u) => (safeUrl(u) ? new URL(safeUrl(u), SITE).href : "");

const AR_MONTHS = {
  "يناير": 1, "فبراير": 2, "مارس": 3, "أبريل": 4, "ابريل": 4, "مايو": 5, "يونيو": 6,
  "يوليو": 7, "أغسطس": 8, "اغسطس": 8, "سبتمبر": 9, "أكتوبر": 10, "اكتوبر": 10,
  "نوفمبر": 11, "ديسمبر": 12
};

/* "ديسمبر 2015" -> "2015-12"؛ لو مفيش شهر معروف نرجّع السنة بس */
function isoDate(text) {
  const s = String(text || "");
  const year = /(19|20)\d{2}/.exec(s);
  if (!year) return null;
  const month = Object.keys(AR_MONTHS).find((m) => s.indexOf(m) !== -1);
  return month ? year[0] + "-" + String(AR_MONTHS[month]).padStart(2, "0") : year[0];
}

/* "4 يناير 2022" أو "٤ ديسمبر ٢٠١٢" أو "١–٢ يونيو ٢٠١١" -> "YYYY-MM-DD" */
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const toLatinDigits = (s) =>
  String(s || "").replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));

function isoDay(text) {
  const s = toLatinDigits(text);
  const year = /(19|20)\d{2}/.exec(s);
  const day = /(\d{1,2})/.exec(s);
  const month = Object.keys(AR_MONTHS).find((m) => s.indexOf(m) !== -1);
  if (!year || !day || !month) return null;
  return year[0] + "-" + String(AR_MONTHS[month]).padStart(2, "0") + "-" + String(day[1]).padStart(2, "0");
}

/* "YYYY-MM-DD" -> "Tue, 16 Dec 2026 00:00:00 +0200" (التاريخ يوم كامل، فالساعة منتصف ليل القاهرة) */
const RFC_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const RFC_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function rfc822(day) {
  if (!day) return "";
  const [y, m, d] = day.split("-").map(Number);
  const wd = RFC_DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${wd}, ${String(d).padStart(2, "0")} ${RFC_MONTHS[m - 1]} ${y} 00:00:00 +0200`;
}

/* ---------------------------------------------------- الأقسام */
const meta = C.meta || {};
const about = C.about || {};

const aboutHtml = (about.paragraphs || [])
  .filter((p) => p && p.trim())
  .map((p) => `<p>${esc(p)}</p>`)
  .join("\n          ");

const factsHtml = (about.facts || [])
  .filter((f) => f && (f.label || f.value))
  .map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`)
  .join("\n          ");

const books = (C.books || []).filter((b) => b && b.title);
const worksHtml = books
  .map((b) => {
    const coverSrc = safeUrl(b.cover);
    const cover = coverSrc
      ? `<div class="book-cover book-cover--photo"><img class="cover-img" src="${esc(
          coverSrc
        )}" alt="${esc(b.coverAlt || "غلاف " + b.title)}" loading="lazy" decoding="async" width="600" height="804"></div>`
      : `<div class="book-cover" aria-hidden="true"><span class="cover-title">${esc(
          b.title
        )}</span><span class="cover-pub">${esc(b.publisher || "")}</span></div>`;
    const metaLine = [b.publisher, b.date].filter(Boolean).join(" · ");
    const links = [];
    const download = safeUrl(b.downloadUrl);
    if (download) links.push({ href: download, label: b.downloadLabel || "تحميل الكتاب", download: true });
    const url = safeUrl(b.url);
    if (url) links.push({ href: url, label: b.urlLabel || "تفاصيل الكتاب" });
    const buy = safeUrl(b.buyUrl);
    if (buy) links.push({ href: buy, label: b.buyLabel || "للشراء" });
    const linksHtml = links.length
      ? `<div class="book-links">${links
          .map(
            (l) =>
              l.download
                ? `<a class="btn btn-primary" href="${esc(l.href)}" target="_blank" rel="noopener"><span aria-hidden="true">⤓</span>${esc(l.label)}</a>`
                : `<a class="book-link" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(
                    l.label
                  )}<span aria-hidden="true">↗</span></a>`
          )
          .join("")}</div>`
      : "";
    const desc = b.description ? `<p class="book-desc">${esc(b.description)}</p>` : "";
    return `        <article class="book">
          ${cover}
          <div class="book-body">
            <h3>${esc(b.title)}</h3>
            <p class="book-meta">${esc(metaLine)}</p>
            ${desc}
            ${linksHtml}
          </div>
        </article>`;
  })
  .join("\n");

const articles = (C.articles || []).filter((a) => a && a.title);

/* القصائد المنشورة على الموقع (assets/poems.js) */
const poemsSandbox = { window: {} };
vm.createContext(poemsSandbox);
vm.runInContext(readFileSync(resolve(ROOT, "assets/poems.js"), "utf8"), poemsSandbox, {
  filename: "assets/poems.js"
});
const poems = (poemsSandbox.window.SITE_POEMS || []).filter((p) => p && p.title && p.slug);
const articlesHtml = articles
  .map((a) => {
    const url = safeUrl(a.url);
    const title = url
      ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(a.title)}</a>`
      : `<span>${esc(a.title)}</span>`;
    const metaBits = [
      a.outlet ? `<span class="card-outlet">${esc(a.outlet)}</span>` : "",
      a.date ? `<span>${esc(a.date)}</span>` : ""
    ]
      .filter(Boolean)
      .join("");
    const excerpt = a.excerpt ? `<p class="card-excerpt">${esc(a.excerpt)}</p>` : "";
    return `        <article class="card">
          <div class="card-meta">${metaBits}</div>
          <h3 class="card-title">${title}</h3>
          ${excerpt}
          <span class="card-more">اقرأ المقال<span aria-hidden="true">←</span></span>
        </article>`;
  })
  .join("\n");

const links = (C.links || []).filter((l) => l && l.label && safeUrl(l.url));
const socialHtml = links
  .map(
    (l) =>
      `<li><a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`
  )
  .join("\n          ");
const footerHtml = links
  .map(
    (l) => `<a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label)}</a>`
  )
  .join("\n      ");

/* --------------------------------------------- البيانات المنظمة */
const personId = SITE + "#person";
const siteId = SITE + "#website";
const pageId = SITE + "#webpage";

const graph = [
  {
    "@type": "WebSite",
    "@id": siteId,
    url: SITE,
    name: meta.name || "محمد سمير مصباح",
    inLanguage: "ar",
    publisher: { "@id": personId }
  },
  {
    "@type": "WebPage",
    "@id": pageId,
    url: SITE,
    name: "محمد سمير مصباح — شاعر عامية وصحفي ثقافي",
    isPartOf: { "@id": siteId },
    inLanguage: "ar",
    about: { "@id": personId },
    primaryImageOfPage: { "@type": "ImageObject", url: abs("assets/img/portrait.jpg") }
  },
  {
    "@type": "Person",
    "@id": personId,
    name: meta.name || "محمد سمير مصباح",
    alternateName: "Mohamed Samir Mesbah",
    url: SITE,
    image: abs("assets/img/portrait-square.jpg"),
    jobTitle: "مدير مشاريع بيانات الذكاء الاصطناعي",
    description: (meta.role ? meta.role + ". " : "") + (meta.tagline || ""),
    email: "mailto:" + (meta.email || ""),
    knowsLanguage: ["ar", "en"],
    nationality: { "@type": "Country", name: "مصر" },
    address: { "@type": "PostalAddress", addressLocality: "القاهرة", addressCountry: "EG" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "جامعة المنصورة" },
    worksFor: { "@type": "Organization", name: "CNTXT AI" },
    sameAs: (C.links || []).map((l) => safeUrl(l.url)).filter((u) => /^https?:/.test(u))
  }
];

books.forEach((b, i) => {
  const node = {
    "@type": "Book",
    "@id": SITE + "#book-" + (i + 1),
    name: b.title,
    author: { "@id": personId },
    inLanguage: "ar",
    description: b.description || "",
    url: safeUrl(b.url) || SITE + "#works"
  };
  if (b.publisher) node.publisher = { "@type": "Organization", name: b.publisher };
  const iso = isoDate(b.date);
  if (iso) node.datePublished = iso;
  const pages = /(\d+)\s*صفحة/.exec(b.date || "");
  if (pages) node.numberOfPages = Number(pages[1]);
  if (b.cover) node.image = abs(b.cover);
  if (safeUrl(b.url) && /^https?:/.test(safeUrl(b.url))) node.sameAs = safeUrl(b.url);
  graph.push(node);
});

if (articles.length) {
  graph.push({
    "@type": "ItemList",
    "@id": SITE + "#articles",
    name: "مقالات منشورة",
    numberOfItems: articles.length,
    itemListElement: articles.map((a, i) => {
      const item = {
        "@type": "Article",
        headline: a.title,
        url: safeUrl(a.url),
        inLanguage: "ar",
        author: { "@id": personId }
      };
      const day = isoDay(a.date);
      if (day) item.datePublished = day;
      if (a.excerpt) item.description = a.excerpt;
      if (a.outlet) item.publisher = { "@type": "Organization", name: a.outlet };
      return { "@type": "ListItem", position: i + 1, item };
    })
  });
}

const jsonld = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2);

/* ------------------------------------------- ملء المناطق في HTML */
let html = readFileSync(resolve(ROOT, "index.html"), "utf8");

function fill(name, content) {
  const re = new RegExp(
    "(<!--prerender:" + name + "-->)[\\s\\S]*?(<!--/prerender:" + name + "-->)"
  );
  if (!re.test(html)) throw new Error("علامة ناقصة في index.html: prerender:" + name);
  html = html.replace(re, (m, open, close) => open + content + close);
}

fill("eyebrow", esc(meta.eyebrow || ""));
fill("role", esc(meta.role || ""));
fill("tagline", esc(meta.tagline || ""));
fill("about", aboutHtml);
fill("facts", factsHtml);
fill("works", worksHtml);
fill("articles", articlesHtml);
fill("social", socialHtml);
fill("footer", footerHtml);
fill(
  "mail",
  `<a id="mailLink" href="mailto:${esc(meta.email || "")}">${esc(meta.email || "")}</a>`
);
fill("jsonld", `<script type="application/ld+json">\n${jsonld}\n</script>`);

/* ------------------------------------------------- sitemap.xml */
const today = new Date().toISOString().slice(0, 10);
const images = [
  ["assets/img/portrait.jpg", "صورة محمد سمير مصباح"],
  ["assets/img/hashashat-alwai-cover.jpg", books[1] ? books[1].coverAlt || "" : ""]
]
  .map(
    ([src, caption]) =>
      `    <image:image>\n      <image:loc>${abs(src)}</image:loc>\n` +
      (caption ? `      <image:caption>${esc(caption)}</image:caption>\n` : "") +
      `    </image:image>`
  )
  .join("\n");

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
${images}
  </url>
  <url>
    <loc>${SITE}poems.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${SITE}feed.xml</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.5</priority>
  </url>
</urlset>
`;

/* -------------------------------------------------------- feed.xml */
const feedEntries = [];

articles.forEach((a) => {
  const link = safeUrl(a.url);
  if (!/^https?:/i.test(link)) return;
  feedEntries.push({
    title: a.title,
    link,
    day: isoDay(a.date),
    category: a.outlet || "",
    description: a.excerpt || ""
  });
});

poems.forEach((p) => {
  const body = String(p.body || "").replace(/\s+/g, " ").trim();
  feedEntries.push({
    title: p.title,
    link: SITE + "poems.html#" + encodeURIComponent(p.slug),
    day: isoDay(p.date),
    category: "شعر",
    description: body.length > 240 ? body.slice(0, 240).trim() + "…" : body
  });
});

feedEntries.sort((a, b) => String(b.day || "").localeCompare(String(a.day || "")));

const feedItemsXml = feedEntries
  .map((e) => {
    const parts = [
      `      <title>${esc(e.title)}</title>`,
      `      <link>${esc(e.link)}</link>`,
      `      <guid isPermaLink="true">${esc(e.link)}</guid>`
    ];
    if (e.day) parts.push(`      <pubDate>${rfc822(e.day)}</pubDate>`);
    if (e.category) parts.push(`      <category>${esc(e.category)}</category>`);
    if (e.description) parts.push(`      <description>${esc(e.description)}</description>`);
    return `    <item>\n${parts.join("\n")}\n    </item>`;
  })
  .join("\n");


const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc((meta.name || "محمد سمير مصباح") + " — مقالات وقصائد")}</title>
    <link>${SITE}</link>
    <atom:link href="${SITE}feed.xml" rel="self" type="application/rss+xml" />
    <description>${esc("مقالات وقصائد " + (meta.name || "محمد سمير مصباح") + " المنشورة.")}</description>
    <language>ar-eg</language>
    <lastBuildDate>${rfc822(today)}</lastBuildDate>
${feedItemsXml}
  </channel>
</rss>
`;

writeFileSync(resolve(ROOT, "index.html"), html, "utf8");
writeFileSync(resolve(ROOT, "sitemap.xml"), sitemap, "utf8");
writeFileSync(resolve(ROOT, "feed.xml"), feed, "utf8");

console.log(
  `تم: ${books.length} كتاب، ${articles.length} مقال، ${poems.length} قصيدة، ${links.length} رابط، ${feedEntries.length} عنصر في feed.xml. sitemap lastmod=${today}`
);
