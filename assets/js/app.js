/* ============================================================
   محمد سمير مصباح — تشغيل الموقع
   يقرأ المحتوى من assets/content.js ويرسم الصفحة.
   معاينة المسودة: index.html?preview=1
   ============================================================ */
(function () {
  "use strict";

  var DRAFT_KEY = "mms-site-draft";
  var content = window.SITE_CONTENT || {};
  var isPreview = false;

  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get("preview") === "1") {
      var raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        content = JSON.parse(raw);
        isPreview = true;
      }
    }
  } catch (e) {
    /* لا مسودة محفوظة أو التخزين غير متاح */
  }

  /* -------------------------------------------------- أدوات مساعدة */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "text") node.textContent = v;
        else if (k === "class") node.className = v;
        else node.setAttribute(k, v);
      });
    }
    (children || []).forEach(function (child) {
      if (child === null || child === undefined) return;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  function safeUrl(url) {
    if (!url) return "";
    var u = String(url).trim();
    if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(u)) return u;
    if (/^[a-z0-9._\/-]+$/i.test(u) && u.indexOf("..") === -1) return u;
    return "";
  }

  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function $(sel) { return document.querySelector(sel); }

  /* ------------------------------------------------------------ أيقونات */
  var ICONS = {
    linkedin: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.3c0-1.27-.02-2.9-1.77-2.9-1.77 0-2.04 1.38-2.04 2.8V21h-4z",
    goodreads: "M6 3h12a1 1 0 0 1 1 1v16l-7-4-7 4V4a1 1 0 0 1 1-1zm2 3v9.6l4-2.3 4 2.3V6z",
    mail: "M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7.2L4.4 7h15.2z",
    soundcloud: "M4 14a3 3 0 0 1 3-3v9H4zm5-1a4 4 0 0 1 4 4v3H9zm6-6a6 6 0 0 1 6 6 4 4 0 0 1-4 4h-1V7z",
    link: "M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1-1"
  };

  function icon(name) {
    var d = ICONS[name] || ICONS.link;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", name === "link" ? "none" : "currentColor");
    svg.setAttribute("aria-hidden", "true");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", d);
    if (name === "link") {
      p.setAttribute("stroke", "currentColor");
      p.setAttribute("stroke-width", "1.8");
      p.setAttribute("stroke-linecap", "round");
    }
    svg.appendChild(p);
    return svg;
  }

  /* ------------------------------------------------------------- الهوية */
  function renderMeta() {
    var meta = content.meta || {};
    var name = meta.name || "محمد سمير مصباح";

    document.querySelectorAll('[data-bind="name"]').forEach(function (n) {
      n.textContent = name;
    });
    var eyebrow = $('[data-bind="eyebrow"]');
    if (eyebrow) eyebrow.textContent = meta.eyebrow || "";
    var role = $('[data-bind="role"]');
    if (role) role.textContent = meta.role || "";
    var tag = $('[data-bind="tagline"]');
    if (tag) tag.textContent = meta.tagline || "";

    document.title = name + " — شاعر عامية وصحفي ثقافي";
    var desc = document.querySelector('meta[name="description"]');
    if (desc && meta.role) {
      desc.setAttribute("content", name + ": " + meta.role + ". " + (meta.tagline || ""));
    }
    var ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", name + " — شاعر عامية وصحفي ثقافي");
    var ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && meta.role) ogDesc.setAttribute("content", meta.role + ". " + (meta.tagline || ""));

    var poemsBtn = $("#poemsBtn");
    var poemsHref = safeUrl(meta.poemsUrl);
    if (poemsBtn && poemsHref) poemsBtn.href = poemsHref;

    var listen = $("#listenBtn");
    var sc = safeUrl(meta.soundcloud);
    if (listen && sc) {
      listen.href = sc;
      listen.target = "_blank";
      listen.rel = "noopener";
      listen.hidden = false;
    }

    /* الصورة الشخصية جوه فتحة القوس. لو الصورة ما اتحمّلتش، القوس الشبكي يرجع يظهر
       بدل ما مكانها يفضل فاضي. */
    var portrait = $("#portraitImg");
    var lattice = document.querySelector(".hero-art .arch-fill");
    function showPortrait() {
      if (lattice) lattice.style.display = "none";
      if (portrait) portrait.style.display = "";
    }
    function showArch() {
      if (portrait) portrait.style.display = "none";
      if (lattice) lattice.style.display = "";
    }
    if (portrait) {
      portrait.addEventListener("load", showPortrait);
      portrait.addEventListener("error", showArch);
      var pUrl = safeUrl(meta.portrait);
      if (pUrl) {
        if (portrait.getAttribute("href") !== pUrl) portrait.setAttribute("href", pUrl);
        showPortrait();
      } else {
        showArch();
      }
    }
  }

  /* ------------------------------------------------------- عن الكاتب */
  function renderAbout() {
    var about = content.about || {};
    var box = $("#aboutParagraphs");
    var facts = $("#aboutFacts");
    if (!box || !facts) return;
    clear(box);
    clear(facts);
    (about.paragraphs || []).forEach(function (p) {
      if (!p || !p.trim()) return;
      box.appendChild(el("p", { text: p }));
    });
    (about.facts || []).forEach(function (f) {
      if (!f || (!f.label && !f.value)) return;
      facts.appendChild(el("div", null, [
        el("dt", { text: f.label || "" }),
        el("dd", { text: f.value || "" })
      ]));
    });
    if (!facts.children.length) facts.hidden = true;
  }

  /* --------------------------------------------------------- الإصدارات */
  function renderWorks() {
    var list = $("#worksList");
    if (!list) return;
    clear(list);
    var books = (content.books || []).filter(function (b) { return b && b.title; });
    books.forEach(function (b) {
      var coverSrc = safeUrl(b.cover);
      var cover = coverSrc
        ? el("div", { class: "book-cover book-cover--photo" }, [
            el("img", {
              class: "cover-img",
              src: coverSrc,
              alt: b.coverAlt || ("غلاف " + b.title),
              loading: "lazy",
              decoding: "async",
              width: "600",
              height: "804"
            })
          ])
        : el("div", { class: "book-cover", "aria-hidden": "true" }, [
            el("span", { class: "cover-title", text: b.title }),
            el("span", { class: "cover-pub", text: b.publisher || "" })
          ]);
      var body = el("div", { class: "book-body" }, [
        el("h3", { text: b.title }),
        el("p", { class: "book-meta", text: [b.publisher, b.date].filter(Boolean).join(" · ") }),
        b.description ? el("p", { class: "book-desc", text: b.description }) : null
      ]);
      var links = [];
      var downloadUrl = safeUrl(b.downloadUrl);
      if (downloadUrl) links.push({ href: downloadUrl, label: b.downloadLabel || "تحميل الكتاب", download: true });
      var url = safeUrl(b.url);
      if (url) links.push({ href: url, label: b.urlLabel || "تفاصيل الكتاب" });
      var buyUrl = safeUrl(b.buyUrl);
      if (buyUrl) links.push({ href: buyUrl, label: b.buyLabel || "للشراء" });
      if (links.length) {
        body.appendChild(el("div", { class: "book-links" }, links.map(function (l) {
          if (l.download) {
            return el("a", {
              class: "btn btn-primary",
              href: l.href,
              target: "_blank",
              rel: "noopener"
            }, [el("span", { text: "⤓", "aria-hidden": "true" }), l.label]);
          }
          return el("a", {
            class: "book-link",
            href: l.href,
            target: "_blank",
            rel: "noopener"
          }, [l.label, el("span", { text: "↗", "aria-hidden": "true" })]);
        })));
      }
      list.appendChild(el("article", { class: "book" }, [cover, body]));
    });

    var poemsBlock = $("#poemsBlock");
    var poemsList = $("#poemsList");
    var poems = (content.poems || []).filter(function (p) { return p && p.title; });
    if (poemsBlock && poemsList && poems.length) {
      clear(poemsList);
      poems.forEach(function (p) {
        var url = safeUrl(p.url);
        var inner = url
          ? el("a", { href: url, target: "_blank", rel: "noopener", text: p.title })
          : el("strong", { text: p.title });
        poemsList.appendChild(el("li", null, [
          inner,
          p.description ? el("span", { text: " — " + p.description }) : null
        ]));
      });
      poemsBlock.hidden = false;
    }
  }

  /* ---------------------------------------------------------- المقالات */
  function renderArticles() {
    var list = $("#articlesList");
    var section = $("#articles");
    if (!list) return;
    clear(list);
    var items = (content.articles || []).filter(function (a) { return a && a.title; });
    if (!items.length) {
      if (section) section.hidden = true;
      return;
    }
    items.forEach(function (a) {
      var url = safeUrl(a.url);
      var titleNode = url
        ? el("a", { href: url, target: "_blank", rel: "noopener", text: a.title })
        : el("span", { text: a.title });
      var card = el("article", { class: "card" }, [
        el("div", { class: "card-meta" }, [
          a.outlet ? el("span", { class: "card-outlet", text: a.outlet }) : null,
          a.date ? el("span", { text: a.date }) : null
        ]),
        el("h3", { class: "card-title" }, [titleNode]),
        a.excerpt ? el("p", { class: "card-excerpt", text: a.excerpt }) : null,
        el("span", { class: "card-more" }, ["اقرأ المقال", el("span", { text: "←", "aria-hidden": "true" })])
      ]);
      list.appendChild(card);
    });
  }

  /* ------------------------------------------------------------ التواصل */
  function renderContact() {
    var meta = content.meta || {};
    var mail = safeUrl(meta.email ? "mailto:" + meta.email : "");
    var mailLink = $("#mailLink");
    if (mailLink && mail) {
      mailLink.href = mail;
      mailLink.textContent = meta.email;
    }

    var social = $("#socialList");
    var footer = $("#footerLinks");
    if (social) clear(social);
    if (footer) clear(footer);
    (content.links || []).forEach(function (l) {
      var url = safeUrl(l.url);
      if (!url || !l.label) return;
      if (social) {
        social.appendChild(el("li", null, [
          el("a", { href: url, target: "_blank", rel: "noopener" }, [icon(l.icon), l.label])
        ]));
      }
      if (footer) {
        footer.appendChild(el("a", { href: url, target: "_blank", rel: "noopener", text: l.label }));
      }
    });

    var form = $("#contactForm");
    var note = $("#formNote");
    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var name = form.elements.name.value.trim();
        var email = form.elements.email.value.trim();
        var message = form.elements.message.value.trim();
        if (!name || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          note.textContent = "اكتب الاسم والبريد الإلكتروني والرسالة.";
          note.classList.add("is-error");
          return;
        }
        note.classList.remove("is-error");
        var subject = "رسالة من " + name;
        var body = message + "\n\n— " + name + "\n" + email;
        window.location.href = "mailto:" + meta.email +
          "?subject=" + encodeURIComponent(subject) +
          "&body=" + encodeURIComponent(body);
        note.textContent = "تم فتح برنامج البريد عندك بالرسالة جاهزة للإرسال.";
      });
    }
  }

  /* ------------------------------------------------------ تفاعل الواجهة */
  function initChrome() {
    var toggle = $("#navToggle");
    var nav = $("#siteNav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      nav.addEventListener("click", function (ev) {
        if (ev.target.tagName === "A") {
          nav.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        }
      });
    }

    var header = document.querySelector(".site-header");
    var onScroll = function () {
      if (!header) return;
      header.classList.toggle("is-stuck", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());

    if ("IntersectionObserver" in window) {
      var links = Array.prototype.slice.call(document.querySelectorAll(".site-nav a"));
      var map = {};
      links.forEach(function (a) {
        var id = a.getAttribute("href").slice(1);
        var sec = document.getElementById(id);
        if (sec) map[id] = a;
      });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            links.forEach(function (a) { a.classList.remove("is-active"); });
            var link = map[entry.target.id];
            if (link) link.classList.add("is-active");
          }
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      Object.keys(map).forEach(function (id) {
        io.observe(document.getElementById(id));
      });
    }

    if (isPreview) {
      var flag = $("#previewFlag");
      if (flag) flag.hidden = false;
    }
  }

  function boot() {
    renderMeta();
    renderAbout();
    renderWorks();
    renderArticles();
    renderContact();
    initChrome();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
