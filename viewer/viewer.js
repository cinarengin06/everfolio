const root = document.querySelector("main");
function add(parent, tag, text) {
  const el = document.createElement(tag);
  if (text) el.textContent = String(text);
  parent.append(el);
  return el;
}
function image(parent, photo) {
  if (typeof photo !== "string" || !photo.startsWith("/9j/")) return;
  const img = add(parent, "img");
  img.alt = "Portfolyo fotoğrafı";
  img.loading = "lazy";
  img.src = "data:image/jpeg;base64," + photo;
}
async function show() {
  const [mode, id] = location.hash.slice(1).split("/");
  if (!/^[a-f0-9-]{36}$/i.test(id) || !["p", "s"].includes(mode)) throw Error();
  const shared = mode === "s";
  const response = await fetch(
    config.url +
      "/rest/v1/" +
      (shared
        ? "rpc/read_presentation"
        : "published_portfolios?id=eq." +
          id +
          "&select=title,description,theme,gallery"),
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
    book = shared ? json : json[0];
  if (!book?.title) throw Error();
  root.replaceChildren();
  const hero = add(root, "article");
  hero.style.background = ["#fff", "#e8f4ed", "#ffe4d3"][book.theme] || "white";
  add(hero, "small", shared ? "Özel sunum" : "Herkese açık portfolyo");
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
        !/^data:video\/(mp4|quicktime|webm);base64,/i.test(uri)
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
    add(page, "p", part.text);
    if (i + 1 < sections.length) {
      const next = add(page, "a", "Sonraki →");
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
    root.textContent =
      "Sunuma erişilemiyor. Bağlantının süresi dolmuş veya paylaşım kaldırılmış olabilir.";
  });
}
load();
window.addEventListener("hashchange", () => location.reload());
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
