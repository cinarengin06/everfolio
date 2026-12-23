import { localize as l } from "./languages";
// Multi-label nearest-prototype classifier. Character n-grams allow inflected
// Turkish words to match the examples without sending children's text off device.
const examples = [
  [
    "Robotik",
    "Robotics",
    "robotik robot robots robotics arduino lego mindstorms mekatronik ftc sensör motor",
  ],
  [
    "Sunum",
    "Presenting",
    "sunum sunumunu sundu sahne konuşma münazara presentation presenting speech stage",
  ],
  [
    "Yarışma",
    "Competition",
    "yarışma yarış turnuva olimpiyat şampiyon madalya kupa medal tournament competition contest championship",
  ],
  [
    "Kodlama",
    "Coding",
    "kodlama yazılım algoritma programlama python scratch javascript coding programming software",
  ],
  [
    "Spor",
    "Sports",
    "spor tenis futbol yüzme basketbol voleybol atletizm jimnastik kayak bisiklet sports tennis swim soccer football basketball volleyball gymnastics cycling",
  ],
  [
    "Müzik",
    "Music",
    "müzik piyano keman gitar resital konser koro music musical piano violin guitar recital concert",
  ],
  [
    "Matematik",
    "Maths",
    "matematik geometri cebir maths math geometry algebra mathematics",
  ],
  [
    "Takım çalışması",
    "Teamwork",
    "ekibimiz ekip takım takımı işbirliği team teamwork collaboration",
  ],
  [
    "Görsel sanatlar",
    "Visual arts",
    "resim sergi çizim seramik heykel boyama painting drawing artwork sculpture ceramics",
  ],
];
function words(input: string) {
  return (
    input
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replaceAll("ı", "i")
      .match(/[a-z]{3,}/g) ?? []
  );
}
function features(w: string) {
  const s = "^" + w;
  return new Set(
    Array.from({ length: s.length - 2 }, (_, i) => s.slice(i, i + 3)),
  );
}
const model = examples.map(([tr, en, samples]) => ({
  tr,
  en,
  prototypes: words(samples).map(features),
}));
export function inferSkills(input: string, tr: boolean) {
  const terms = Array.from(new Set(words(input)))
    .slice(0, 180)
    .map(features);
  return model
    .filter(({ prototypes }) =>
      terms.some((term) =>
        prototypes.some((p) => {
          if (Math.min(term.size, p.size) < 3)
            return (
              term.size === p.size && Array.from(p).every((x) => term.has(x))
            );
          const norm = Math.sqrt(term.size * p.size);
          if (Math.min(term.size, p.size) < 0.78 * norm) return false;
          let common = 0;
          for (const f of p) if (term.has(f)) common++;
          return common / norm >= 0.78;
        }),
      ),
    )
    .map((x) => l(x.tr, x.en));
}
