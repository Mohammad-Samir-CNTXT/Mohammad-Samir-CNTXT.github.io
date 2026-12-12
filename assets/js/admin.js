/* ============================================================
   لوحة التحكم — تحرير المحتوى
   المسودة تُحفظ في المتصفح، والتصدير ينتج assets/content.js
   ============================================================ */
(function () {
  "use strict";

  var DRAFT_KEY = "mms-site-draft";
  var BASE = window.SITE_CONTENT || {};
  var state = clone(BASE);
  var currentTab = "meta";
  var draftLoaded = false;

  var panel = document.getElementById("panel");
  var statusEl = document.getElementById("status");
  var draftNote = document.getElementById("draftNote");

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj || {}));
  }

  /* ---------------------------------------------------------- مسودة */
  try {
    var raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.meta) {
        state = parsed;
        draftLoaded = true;
      }
    }
  } catch (e) {
    draftLoaded = false;
  }

  function setStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.className = kind === "ok" ? "is-ok" : kind === "warn" ? "is-warn" : "";
  }

  function markDirty() {
    setStatus("فيه تعديلات لسه ماتحفظتش. اضغط «حفظ المسودة» أو «تصدير content.js».", "warn");
  }

  /* ---------------------------------------------------------- عناصر */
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
    (children || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function field(opts, value, onInput) {
    var id = "f-" + Math.random().toString(36).slice(2, 9);
    var control;
    if (opts.type === "textarea") {
      control = el("textarea", { id: id, rows: opts.rows || 3 });
      control.value = value || "";
    } else if (opts.type === "select") {
      control = el("select", { id: id });
      opts.options.forEach(function (o) {
        var option = el("option", { value: o.value, text: o.label });
        if ((value || "") === o.value) option.selected = true;
        control.appendChild(option);
      });
    } else {
      control = el("input", {
        id: id,
        type: opts.type === "url" ? "url" : "text",
        dir: opts.dir || (opts.type === "url" ? "ltr" : null),
        placeholder: opts.placeholder || null
      });
      control.value = value || "";
    }
    control.addEventListener("input", function () {
      onInput(control.value);
      markDirty();
    });
    if (opts.type === "select") {
      control.addEventListener("change", function () {
        onInput(control.value);
        markDirty();
      });
    }
    return el("div", { class: "admin-field" }, [
      el("label", { for: id, text: opts.label }),
      control,
      opts.hint ? el("span", { class: "hint", text: opts.hint }) : null
    ]);
  }

  function panelHead(title, note) {
    return el("div", { class: "panel-head" }, [
      el("h2", { text: title }),
      note ? el("p", { text: note }) : null
    ]);
  }

  function iconBtn(label, title, onClick, danger) {
    var b = el("button", { type: "button", class: "icon-btn" + (danger ? " danger" : ""), title: title }, [label]);
    b.addEventListener("click", onClick);
    return b;
  }

  /* ------------------------------------------------------ محرر قائمة */
  function listEditor(arr, spec, opts) {
    var wrap = el("div");
    if (!arr.length) {
      wrap.appendChild(el("p", { class: "empty", text: opts.emptyText || "مفيش عناصر. اضغط «إضافة» عشان تبدأ." }));
    }
    arr.forEach(function (item, index) {
      var head = el("div", { class: "item-head" }, [
        el("span", { class: "item-index", text: (opts.itemLabel || "عنصر") + " " + (index + 1) }),
        el("div", { class: "item-tools" }, [
          iconBtn("▲", "تحريك لأعلى", function () {
            if (index === 0) return;
            arr.splice(index - 1, 0, arr.splice(index, 1)[0]);
            markDirty(); render();
          }),
          iconBtn("▼", "تحريك لأسفل", function () {
            if (index === arr.length - 1) return;
            arr.splice(index + 1, 0, arr.splice(index, 1)[0]);
            markDirty(); render();
          }),
          iconBtn("✕", "حذف", function () {
            if (!window.confirm("تحذف «" + (item[opts.titleKey] || (opts.itemLabel + " " + (index + 1))) + "»؟")) return;
            arr.splice(index, 1);
            markDirty(); render();
          }, true)
        ])
      ]);
      var card = el("div", { class: "item-card" }, [head]);
      spec.forEach(function (f) {
        card.appendChild(field(f, item[f.key], function (v) { item[f.key] = v; }));
      });
      wrap.appendChild(card);
    });

    var addBtn = el("button", { type: "button", class: "add-btn" }, ["+ إضافة " + (opts.itemLabel || "عنصر")]);
    addBtn.addEventListener("click", function () {
      arr.push(clone(opts.blank));
      markDirty(); render();
    });
    wrap.appendChild(addBtn);
    return wrap;
  }

  /* ----------------------------------------------------------- الأقسام */
  var TABS = {
    meta: {
      title: "الهوية والتواصل",
      note: "الاسم والوصف والبريد اللي بيظهروا في الصفحة الرئيسية وفي نتائج البحث.",
      render: function () {
        var m = state.meta = state.meta || {};
        var box = el("div");
        box.appendChild(panelHead(this.title, this.note));
        box.appendChild(field({ label: "الاسم", type: "text" }, m.name, function (v) { m.name = v; }));
        box.appendChild(field({ label: "السطر التعريفي (تحت الاسم)", type: "text" }, m.role, function (v) { m.role = v; }));
        box.appendChild(field({ label: "السطر الصغير فوق الاسم", type: "text" }, m.eyebrow, function (v) { m.eyebrow = v; }));
        box.appendChild(field({ label: "الجملة المختصرة", type: "textarea", rows: 3 }, m.tagline, function (v) { m.tagline = v; }));
        box.appendChild(field({ label: "البريد الإلكتروني", type: "text", dir: "ltr", hint: "بيظهر في قسم «تواصل» وفي نموذج المراسلة." }, m.email, function (v) { m.email = v; }));
        box.appendChild(field({ label: "رابط الصورة الشخصية", type: "text", dir: "ltr", hint: "مسار صورة جوه المستودع زي assets/img/portrait.jpg، أو رابط صورة مباشر (لازم يفتح صورة لوحده مش صفحة عرض زي روابط جوجل درايف). لو فاضي، بيظهر رسم القوس بدل الصورة." }, m.portrait, function (v) { m.portrait = v; }));
        box.appendChild(field({ label: "رابط ساوند كلاود", type: "url", hint: "اختياري. لو موجود، بيظهر زرار «استمع للقصائد»." }, m.soundcloud, function (v) { m.soundcloud = v; }));
        return box;
      }
    },

    about: {
      title: "عن الكاتب",
      note: "كل سطر في الخانة الكبيرة = فقرة مستقلة.",
      render: function () {
        var a = state.about = state.about || {};
        if (!Array.isArray(a.paragraphs)) a.paragraphs = [];
        if (!Array.isArray(a.facts)) a.facts = [];
        var box = el("div");
        box.appendChild(panelHead(this.title, this.note));

        var ta = el("textarea", { id: "about-paras", rows: 8 });
        ta.value = a.paragraphs.join("\n\n");
        ta.addEventListener("input", function () {
          a.paragraphs = ta.value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
          markDirty();
        });
        box.appendChild(el("div", { class: "admin-field" }, [
          el("label", { for: "about-paras", text: "الفقرات" }),
          ta
        ]));

        box.appendChild(el("h3", { class: "sub-title", text: "بيانات سريعة" }));
        box.appendChild(listEditor(a.facts, [
          { key: "label", label: "العنوان", type: "text" },
          { key: "value", label: "القيمة", type: "text" }
        ], {
          itemLabel: "بيان",
          titleKey: "label",
          blank: { label: "", value: "" },
          emptyText: "مفيش بيانات. اضغط «إضافة» لو عايز تضيف سطر."
        }));
        return box;
      }
    },

    books: {
      title: "الإصدارات",
      note: "الكتب والديوانات. الغلاف بيترسم تلقائيًا من العنوان والناشر.",
      render: function () {
        state.books = state.books || [];
        var box = el("div");
        box.appendChild(panelHead(this.title, this.note));
        box.appendChild(listEditor(state.books, [
          { key: "title", label: "العنوان", type: "text" },
          { key: "publisher", label: "الناشر", type: "text" },
          { key: "date", label: "تاريخ الإصدار", type: "text", placeholder: "ديسمبر 2015" },
          { key: "description", label: "وصف قصير", type: "textarea", rows: 2 },
          { key: "url", label: "الرابط", type: "url" },
          { key: "urlLabel", label: "نص الرابط", type: "text", placeholder: "الكتاب على جودريدز" }
        ], {
          itemLabel: "إصدار",
          titleKey: "title",
          blank: { title: "", publisher: "", date: "", description: "", url: "", urlLabel: "" }
        }));
        return box;
      }
    },

    articles: {
      title: "المقالات",
      note: "ترتيب الكروت في الصفحة هو ترتيب القائمة هنا.",
      render: function () {
        state.articles = state.articles || [];
        var box = el("div");
        box.appendChild(panelHead(this.title, this.note));
        box.appendChild(listEditor(state.articles, [
          { key: "title", label: "عنوان المقال", type: "text" },
          { key: "outlet", label: "المنصة", type: "text", placeholder: "مدى مصر" },
          { key: "date", label: "التاريخ", type: "text", placeholder: "9 نوفمبر 2020" },
          { key: "excerpt", label: "مقتطف", type: "textarea", rows: 2 },
          { key: "url", label: "رابط المقال", type: "url" }
        ], {
          itemLabel: "مقال",
          titleKey: "title",
          blank: { title: "", outlet: "", date: "", excerpt: "", url: "" }
        }));
        return box;
      }
    },

    poems: {
      title: "القصائد",
      note: "اختياري. أي قصيدة أو مقطع صوتي بيظهر تحت الإصدارات.",
      render: function () {
        state.poems = state.poems || [];
        var box = el("div");
        box.appendChild(panelHead(this.title, this.note));
        box.appendChild(listEditor(state.poems, [
          { key: "title", label: "العنوان", type: "text" },
          { key: "description", label: "وصف قصير", type: "text" },
          { key: "url", label: "الرابط (ساوند كلاود أو غيره)", type: "url" }
        ], {
          itemLabel: "قصيدة",
          titleKey: "title",
          blank: { title: "", description: "", url: "" },
          emptyText: "مفيش قصائد مضافة."
        }));
        return box;
      }
    },

    links: {
      title: "الروابط",
      note: "الروابط الاجتماعية في قسم «تواصل» وآخر الصفحة.",
      render: function () {
        state.links = state.links || [];
        var box = el("div");
        box.appendChild(panelHead(this.title, this.note));
        box.appendChild(listEditor(state.links, [
          { key: "label", label: "الاسم الظاهر", type: "text" },
          {
            key: "icon",
            label: "الأيقونة",
            type: "select",
            options: [
              { value: "goodreads", label: "جودريدز" },
              { value: "linkedin", label: "لينكد إن" },
              { value: "mail", label: "بريد" },
              { value: "soundcloud", label: "ساوند كلاود" },
              { value: "link", label: "رابط عام" }
            ]
          },
          { key: "url", label: "الرابط", type: "url" }
        ], {
          itemLabel: "رابط",
          titleKey: "label",
          blank: { label: "", icon: "link", url: "" }
        }));
        return box;
      }
    }
  };

  function render() {
    var spec = TABS[currentTab];
    panel.innerHTML = "";
    panel.appendChild(spec.render());
  }

  /* -------------------------------------------------------- الإجراءات */
  function save() {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
      draftLoaded = true;
      draftNote.hidden = false;
      setStatus("اتحفظت المسودة في المتصفح. شوفها في «معاينة»، ولما ترتاح صدّر الملف.", "ok");
    } catch (e) {
      setStatus("المتصفح مش سامح بالتخزين المحلي، فالمسودة مش هتتحفظ. جرّب «تصدير content.js» مباشرة.", "warn");
    }
  }

  function download(filename, text) {
    var blob = new Blob([text], { type: "text/javascript;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }

  function exportFile() {
    var stamp = new Date().toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
    var text = "/* ============================================================\n" +
      "   محمد سمير مصباح — ملف المحتوى\n" +
      "   آخر تعديل: " + stamp + "\n" +
      "   ============================================================ */\n\n" +
      "window.SITE_CONTENT = " + JSON.stringify(state, null, 2) + ";\n";
    download("content.js", text);
    save();
    setStatus("نزّل ملف content.js. استبدله في assets/content.js على GitHub واعمل Commit.", "ok");
  }

  document.getElementById("btnSave").addEventListener("click", save);
  document.getElementById("btnExport").addEventListener("click", exportFile);
  document.getElementById("btnPreview").addEventListener("click", function () {
    window.open("index.html?preview=1", "_blank");
  });
  document.getElementById("btnDiscard").addEventListener("click", function () {
    if (!window.confirm("هتترجع لنسخة الموقع المنشورة وتضيع تعديلات المسودة. تكمل؟")) return;
    try { window.localStorage.removeItem(DRAFT_KEY); } catch (e) { /* تجاهل */ }
    window.location.reload();
  });

  document.getElementById("adminNav").addEventListener("click", function (ev) {
    var btn = ev.target.closest(".tab");
    if (!btn) return;
    currentTab = btn.getAttribute("data-tab");
    Array.prototype.forEach.call(this.querySelectorAll(".tab"), function (t) {
      t.classList.toggle("is-active", t === btn);
    });
    render();
  });

  if (draftLoaded) {
    draftNote.hidden = false;
    setStatus("بتشتغل على مسودة محفوظة من قبل. «تجاهل المسودة» بيرجعك لنسخة الموقع.");
  }
  render();
})();
