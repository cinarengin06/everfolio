const viewerLabels = {
  tr: [
    "Sunum açılıyor…",
    "Portfolyo fotoğrafı",
    "Fotoğraflar",
    "Önceki fotoğraf",
    "Sonraki fotoğraf",
    "Kapat",
    "Özel sunum",
    "Herkese açık portfolyo",
    "İndir",
    "Sonraki",
    "Sunuma erişilemiyor. Paylaşım kaldırılmış olabilir.",
  ],
  en: [
    "Opening presentation…",
    "Portfolio photo",
    "Photos",
    "Previous photo",
    "Next photo",
    "Close",
    "Private presentation",
    "Public portfolio",
    "Download",
    "Next",
    "Unable to open this presentation. The link may have been revoked.",
  ],
  de: [
    "Präsentation wird geöffnet…",
    "Portfoliofoto",
    "Fotos",
    "Vorheriges Foto",
    "Nächstes Foto",
    "Schließen",
    "Private Präsentation",
    "Öffentliches Portfolio",
    "Herunterladen",
    "Weiter",
    "Die Präsentation ist nicht verfügbar. Der Link wurde möglicherweise deaktiviert.",
  ],
  it: [
    "Apertura presentazione…",
    "Foto del portfolio",
    "Foto",
    "Foto precedente",
    "Foto successiva",
    "Chiudi",
    "Presentazione privata",
    "Portfolio pubblico",
    "Scarica",
    "Avanti",
    "Presentazione non disponibile. Il link potrebbe essere stato revocato.",
  ],
  es: [
    "Abriendo presentación…",
    "Foto del portafolio",
    "Fotos",
    "Foto anterior",
    "Foto siguiente",
    "Cerrar",
    "Presentación privada",
    "Portafolio público",
    "Descargar",
    "Siguiente",
    "No se puede acceder a la presentación. El enlace puede haberse desactivado.",
  ],
  ar: [
    "جارٍ فتح العرض…",
    "صورة ملف الإنجاز",
    "الصور",
    "الصورة السابقة",
    "الصورة التالية",
    "إغلاق",
    "عرض خاص",
    "ملف إنجاز عام",
    "تنزيل",
    "التالي",
    "تعذر فتح العرض. ربما أُلغيت المشاركة.",
  ],
  ru: [
    "Открываем презентацию…",
    "Фото из портфолио",
    "Фотографии",
    "Предыдущее фото",
    "Следующее фото",
    "Закрыть",
    "Личная презентация",
    "Публичное портфолио",
    "Скачать",
    "Далее",
    "Презентация недоступна. Возможно, доступ был закрыт.",
  ],
};
const language =
  (navigator.languages || [navigator.language])
    .map((x) => x.split("-")[0])
    .find((x) => Object.hasOwn(viewerLabels, x)) || "en";
const [
  loadingLabel,
  photoLabel,
  photosLabel,
  previousPhoto,
  nextPhoto,
  closeLabel,
  privateLabel,
  publicLabel,
  downloadLabel,
  nextLabel,
  unavailableLabel,
] = viewerLabels[language];
document.documentElement.lang = language;
document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
document.title = "Everfolio";
const root = document.querySelector("main");
root.textContent = loadingLabel;
function add(parent, tag, text) {
  const el = document.createElement(tag);
  if (text) el.textContent = String(text);
  parent.append(el);
  return el;
}
function safeMediaUrl(value) {
  try {
    const url = new URL(value);
    return url.origin === "https://jjtytanuvutnxboeehin.supabase.co"
      && url.pathname.startsWith("/storage/v1/object/sign/everfolio/")
      && url.searchParams.has("token");
  } catch {
    return false;
  }
}

function image(parent, photo) {
  if (typeof photo !== "string" || (!photo.startsWith("/9j/") && !safeMediaUrl(photo))) return;
  const img = add(parent, "img");
  img.alt = photoLabel;
  img.loading = "lazy";
  img.tabIndex = 0;
  img.setAttribute("role", "button");
  img.style.cursor = "zoom-in";
  img.onclick = () => openPhotos(img);
  img.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPhotos(img);
    }
  };
  img.src = safeMediaUrl(photo) ? photo : "data:image/jpeg;base64," + photo;
}
function openPhotos(start) {
  const photos = Array.from(root.querySelectorAll("article img"));
  let index = photos.indexOf(start);
  if (index < 0) return;
  const dialog = add(document.body, "dialog");
  dialog.setAttribute("aria-label", photosLabel);
  dialog.style.cssText =
    "position:fixed;inset:0;max-width:none;max-height:none;width:100%;height:100%;margin:0;padding:0;border:0;overflow:hidden;background:black;color:white;touch-action:none;overscroll-behavior:contain";
  const photo = add(dialog, "img");
  photo.draggable = false;
  photo.style.cssText =
    "width:100%;height:100%;max-height:none;object-fit:contain;margin:0;border-radius:0;user-select:none;touch-action:none";
  const controls = add(dialog, "div");
  controls.style.cssText =
    "position:absolute;bottom:max(18px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:14px;background:#101823ba;padding:4px;border-radius:30px;white-space:nowrap";
  function button(parent, text, label, click) {
    const el = add(parent, "button", text);
    el.setAttribute("aria-label", label);
    el.style.cssText =
      "width:44px;height:44px;border:0;border-radius:50%;background:#19232fcc;color:white;font-size:26px;cursor:pointer";
    el.onclick = click;
    return el;
  }
  const back = button(controls, "‹", previousPhoto, () => go(index - 1));
  const count = add(controls, "span");
  const next = button(controls, "›", nextPhoto, () => go(index + 1));
  const close = button(dialog, "×", closeLabel, () => dialog.close());
  Object.assign(close.style, {
    position: "absolute",
    right: "15px",
    top: "max(15px,env(safe-area-inset-top))",
  });
  let scale = 1,
    x = 0,
    y = 0,
    swipe = null,
    tap = null;
  let tapTimer;
  const points = new Map();
  function draw() {
    const fit = Math.min(
      dialog.clientWidth / photo.naturalWidth,
      dialog.clientHeight / photo.naturalHeight,
    );
    const limit = (v, size) =>
      Math.sign(v) * Math.min(Math.abs(v), Math.max(0, size / 2));
    x = limit(x, photo.naturalWidth * fit * scale - dialog.clientWidth);
    y = limit(y, photo.naturalHeight * fit * scale - dialog.clientHeight);
    photo.style.transform =
      "translate(" + x + "px," + y + "px) scale(" + scale + ")";
  }
  function go(n) {
    if (!photos[n]) return;
    points.clear();
    tap = null;
    swipe = null;
    scale = 1;
    x = y = 0;
    index = n;
    photo.style.transform = "none";
    photo.src = photos[n].src;
    photo.alt = photos[n].alt;
    count.textContent = n + 1 + " / " + photos.length;
    back.disabled = n === 0;
    next.disabled = n === photos.length - 1;
    controls.hidden = photos.length === 1;
    if (controls.hidden) controls.style.display = "none";
  }
  function center() {
    const [a, b = a] = points.values();
    return {
      x: (a.clientX + b.clientX - dialog.clientWidth) / 2,
      y: (a.clientY + b.clientY - dialog.clientHeight) / 2,
      d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    };
  }
  photo.onpointerdown = (e) => {
    photo.setPointerCapture(e.pointerId);
    points.set(e.pointerId, e);
    swipe =
      points.size === 1
        ? {
            x: e.clientX,
            y: e.clientY,
            time: e.timeStamp,
            zoomed: scale > 1,
            moved: false,
          }
        : null;
    if (!swipe) tap = null;
  };
  photo.onpointermove = (e) => {
    if (!points.has(e.pointerId) || !photo.naturalWidth) return;
    if (swipe && Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) > 10)
      swipe.moved = true;
    const prev = center();
    points.set(e.pointerId, e);
    const now = center(),
      zoom = prev.d
        ? Math.min(6, Math.max(1, (scale * now.d) / prev.d))
        : scale;
    x = now.x + ((x - prev.x) * zoom) / scale;
    y = now.y + ((y - prev.y) * zoom) / scale;
    scale = zoom;
    draw();
  };
  photo.onpointerup = (e) => {
    points.delete(e.pointerId);
    const g = swipe;
    swipe = null;
    if (!g) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    clearTimeout(tapTimer);
    const first = tap;
    tap = null;
    if (!g.moved && Math.hypot(dx, dy) <= 10 && e.timeStamp - g.time < 300) {
      if (
        first &&
        e.timeStamp - first.time < 330 &&
        Math.hypot(g.x - first.x, g.y - first.y) < 36
      ) {
        scale = g.zoomed ? 1 : 2;
        x = (dialog.clientWidth / 2 - g.x) * (scale - 1);
        y = (dialog.clientHeight / 2 - g.y) * (scale - 1);
        draw();
      } else {
        tap = { x: g.x, y: g.y, time: e.timeStamp };
        tapTimer = setTimeout(() => {
          if (!tap || points.size) return;
          tap = null;
          close.hidden = !close.hidden;
          controls.style.display =
            close.hidden || photos.length === 1 ? "none" : "flex";
        }, 330);
      }
    } else if (!g.zoomed) {
      if (dy > Math.min(dialog.clientHeight * 0.13, 96) && dy > Math.abs(dx))
        dialog.close();
      else if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy))
        go(index + (dx < 0 ? 1 : -1));
    }
  };
  photo.onpointercancel = (e) => {
    points.delete(e.pointerId);
    swipe = null;
    tap = null;
  };
  dialog.onkeydown = (e) => {
    if (e.key === "ArrowRight") go(index + 1);
    if (e.key === "ArrowLeft") go(index - 1);
  };
  dialog.onclose = () => {
    clearTimeout(tapTimer);
    dialog.remove();
  };
  go(index);
  dialog.showModal();
}
function decodeShareToken(token) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{22}$/.test(token)) return token;
  const bytes = atob(token.replace(/-/g, "+").replace(/_/g, "/") + "==");
  if (bytes.length !== 16) throw Error("Invalid token");
  const hex = Array.from(bytes, b => b.charCodeAt(0).toString(16).padStart(2, "0")).join("");
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
}
async function show() {
  const [mode, token] = location.hash.slice(1).split("/");
  const id = decodeShareToken(token);
  if (!/^[a-f0-9-]{36}$/i.test(id) || !["p", "s"].includes(mode)) throw Error();
  const shared = mode === "s";
  const response = await fetch(
    config.url +
      "/rest/v1/" +
      (shared
        ? "rpc/read_presentation"
        : "published_portfolios?id=eq." + id + "&select=*"),
    {
      method: shared ? "POST" : "GET",
      cache: "no-store",
      credentials: "omit",
      headers: { apikey: config.key, "Content-Type": "application/json" },
      body: shared ? JSON.stringify({ token: id }) : undefined,
    },
  );
  if (!response.ok) throw Error();
  const json = await response.json(),
    initialBook = shared ? json : json[0];
  let book = initialBook;

  if (shared && book?.version === 2) {
    const mediaResponse = await fetch(
      config.url + "/functions/v1/share-media",
      {
        method: "POST",
        cache: "no-store",
        credentials: "omit",
        headers: {
          apikey: config.key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ token: id })
      }
    );

    if (!mediaResponse.ok) throw Error();
    book = await mediaResponse.json();
  }
  if (!book?.title) throw Error();
  root.replaceChildren();
  const hero = add(root, "article");
  const covers = [
    "#F5F6F8",
    "#E8F4ED",
    "#FFE4D3",
    "#DBEDFF",
    "#FAE5F4",
    "#FFE1EB",
    "#CFF5F5",
    "#FFE6B2",
    "#EEE6FA",
    "#E2F7CE",
    "#FFE0D9",
  ];
  const theme =
    Number.isInteger(book.theme) &&
    book.theme >= 0 &&
    book.theme < covers.length
      ? book.theme
      : 0;
  hero.style.background = covers[theme];
  if (book.theme_music === true) {
    const track = add(hero, "audio");
    track.src = "./music/" + theme + ".mp3";
    track.controls = true;
    track.loop = true;
    track.preload = "none";
    track.volume = 0.45;
    track.style.maxWidth = "100%";
  }
  add(hero, "small", shared ? privateLabel : publicLabel);
  add(hero, "h1", book.title);
  const student =
    !shared && /^(?:Öğrenci|Student): ([^\r\n]+)\n\n/.exec(book.description);
  if (student) add(hero, "p", student[1]);
  const sections = shared
    ? book.sections
    : [
        {
          text: student
            ? book.description.slice(student[0].length)
            : book.description,
          photos: book.gallery,
        },
      ];
  sections.forEach((part, i) => {
    const page = add(root, "article");
    page.id = "slide" + i;
    add(
      page,
      "small",
      [i + 1 + " / " + sections.length, part.date].filter(Boolean).join(" · "),
    );
    if (part.title) add(page, "h2", part.title);
    for (const photo of part.photos || []) image(page, photo);
    for (const uri of part.videos || []) {
      if (
        typeof uri !== "string" ||
        (!/^data:video\/(mp4|quicktime|webm);base64,/i.test(uri) && !safeMediaUrl(uri))
      )
        continue;
      const video = add(page, "video");
      video.preload = "metadata";
      video.controls = true;
      video.playsInline = true;
      video.style.width = "100%";
      video.style.maxHeight = "70vh";
      video.src = uri;
    }
    for (const file of part.files || []) {
      const ext = {
        "application/pdf": "pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
          "docx",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation":
          "pptx",
        "audio/mpeg": "mp3",
        "audio/wav": "wav",
        "audio/x-wav": "wav",
        "audio/mp4": "m4a",
        "audio/x-m4a": "m4a",
        "audio/ogg": "ogg",
        "audio/flac": "flac",
        "audio/webm": "webm",
      };
      if (!Object.hasOwn(ext, file.type) || (typeof file.data !== "string" && !safeMediaUrl(file.url)))
        continue;
      const uri = safeMediaUrl(file.url) ? file.url : "data:" + file.type + ";base64," + file.data;
      if (file.type.startsWith("audio/")) {
        const audio = add(page, "audio");
        audio.src = uri;
        audio.controls = true;
        audio.preload = "none";
        audio.style.width = "100%";
      }
      const a = add(
        page,
        "a",
        ext[file.type].toUpperCase() + " · " + downloadLabel,
      );
      a.href = uri;
      a.download = "Everfolio-" + (i + 1) + "." + ext[file.type];
    }
    add(page, "p", part.text);
    if (i + 1 < sections.length) {
      const next = add(
        page,
        "a",
        nextLabel + (language === "ar" ? " ←" : " →"),
      );
      next.href = "#slide" + (i + 1);
      next.onclick = (e) => {
        e.preventDefault();
        document.getElementById("slide" + (i + 1)).scrollIntoView();
      };
    }
  });
}
function load() {
  show().catch(() => {
    root.textContent = unavailableLabel;
  });
}
load();
window.addEventListener("hashchange", () => location.reload());
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
