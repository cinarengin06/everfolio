import { localize as l } from "./languages";
import { requireOptionalNativeModule } from "expo";
import type { Moment } from "./auth";
import { dateValue } from "./captureRules";
export const media = requireOptionalNativeModule<{
  labels: (uri: string) => Promise<string[]>;
  addSoundtrack?: (movie: string, song: string, dest: string) => Promise<void>;
  renderReel: (pages: Record<string, string>[], dest: string) => Promise<void>;
  recognize: (uri: string) => Promise<string>;
}>("EverfolioMedia");
const skip = new Set(
  "ve bir için ile olan the for and this that from katılım belgesi certificate participation".split(
    " ",
  ),
);
function terms(text: string) {
  return (
    text
      .toLocaleLowerCase("tr")
      .match(/[\p{L}]{3,}/gu)
      ?.filter((x) => !skip.has(x)) ?? []
  );
}
export function keywords(text: string) {
  const counts = new Map<string, number>();
  for (const term of terms(text)) counts.set(term, (counts.get(term) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([term]) => term);
}
export function suggest(raw: string, tr: boolean) {
  const lines = raw
    .split(/\n/)
    .map((x) => x.trim())
    .filter((x) => x.length > 2);
  const certificate =
    /certificate|diploma|sert[iİı]f[iİı]ka|belgesi|belgesİ/iu.test(raw);
  const d = raw.match(/\b(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})\b/);
  const candidate = d
    ? [d[3], d[2].padStart(2, "0"), d[1].padStart(2, "0")].join("-")
    : raw.match(/\b(?:19|20)\d\d(?:-\d\d-\d\d)?\b/)?.[0];
  const date = dateValue.safeParse(candidate);
  const title =
    lines.find((line) =>
      /atölye|workshop|turnuva|festival|olimpiyat|yarışma|robot|kurs|award|competition|konser/iu.test(
        line,
      ),
    ) ??
    lines[0] ??
    l("Anı", "Memory");
  return {
    title: title.slice(0, 160),
    description: lines
      .filter((x) => x !== title)
      .slice(0, 5)
      .join(" · ")
      .slice(0, 700),
    tags: keywords(raw).slice(0, 5).join(", "),
    date: date.success ? (date.data ?? "") : "",
    certificate,
  };
}
// Rank by TF-IDF cosine similarity, penalizing repetitive entries.
export function curate(rows: Moment[], topic: string) {
  const docs = rows.map((r) =>
    terms(
      [
        r.title,
        r.title,
        ...r.tags,
        r.description,
        r.intelligence?.facts.skills,
      ].join(" "),
    ),
  );
  const df = new Map<string, number>();
  docs.forEach((d) =>
    new Set(d).forEach((t) => df.set(t, (df.get(t) ?? 0) + 1)),
  );
  function vector(d: string[]) {
    const v = new Map<string, number>();
    for (const t of d) v.set(t, (v.get(t) ?? 0) + 1);
    let norm = 0;
    v.forEach((n, t) => {
      const w =
        (1 + Math.log(n)) *
        (1 + Math.log((rows.length + 1) / ((df.get(t) ?? 0) + 1)));
      v.set(t, w);
      norm += w * w;
    });
    v.forEach((n, t) => v.set(t, n / Math.sqrt(norm)));
    return v;
  }
  const query = vector(terms(topic)),
    vs = docs.map(vector);
  function dot(a: Map<string, number>, b: Map<string, number>) {
    let sum = 0;
    a.forEach((x, t) => (sum += x * (b.get(t) ?? 0)));
    return sum;
  }
  const pool = rows
    .map((r, i) => ({
      r,
      i,
      score: dot(query, vs[i]) + (r.intelligence?.analysis ? 0.04 : 0),
    }))
    .filter((x) => !query.size || dot(query, vs[x.i]) > 0);
  const result: Moment[] = [];
  while (pool.length && result.length < 12) {
    pool.sort((a, b) => b.score - a.score);
    const best = pool.shift()!;
    result.push(best.r);
    for (const item of pool)
      item.score -=
        0.18 * dot(vs[item.i], vs[best.i]) +
        (item.r.category === best.r.category ? 0.025 : 0);
  }
  return result;
}

const subjects: Record<string, string> = {
  swimming: "Yüzme",
  pool: "Havuz",
  swimming_pool: "Yüzme",
  soccer: "Futbol",
  football: "Futbol",
  basketball: "Basketbol",
  beach: "Plaj",
  volleyball: "Voleybol",
  tennis: "Tenis",
  ball: "Top",
  medal: "Madalya",
  trophy: "Kupa",
  piano: "Piyano",
  guitar: "Gitar",
  violin: "Keman",
  musical_instrument: "Müzik",
  concert: "Konser",
  music: "Müzik",
  stage: "Sahne",
  book: "Kitap",
  books: "Kitaplar",
  art: "Sanat",
  drawing: "Çizim",
  painting: "Resim",
  artwork: "Sanat",
  classroom: "Sınıf",
  school: "Okul",
  dance: "Dans",
  bicycle: "Bisiklet",
  cake: "Pasta",
  birthday: "Doğum günü",
  flower: "Çiçek",
  playground: "Oyun parkı",
  park: "Park",
  nature: "Doğa",
  mountain: "Dağ",
  snow: "Kar",
  robot: "Robotik",
  document: "Belge",
  certificate: "Sertifika",
  museum: "Müze",
  animal: "Hayvan",
  dog: "Köpek",
  cat: "Kedi",
};
export function visualDraft(labels: string[], tr: boolean) {
  const tags = Array.from(
    new Set(
      labels
        .filter((x) => Object.hasOwn(subjects, x))
        .map((x) => l(subjects[x], x.replaceAll("_", " "))),
    ),
  ).slice(0, 4);
  return tags.length
    ? {
        tags: tags.join(", "),
        title: tr ? tags[0] + " anısı" : l("Anı", "Memory") + " · " + tags[0],
        description:
          l("Fotoğrafta öne çıkanlar: ", "Photo highlights: ") +
          tags.join(", "),
      }
    : null;
}
