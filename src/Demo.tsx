import Printer from "lucide-react-native/icons/printer";
import * as Print from "expo-print";
import { Platform, View, Text } from "react-native";
import { useState } from "react";
import { Button, headingFont, useDesign } from "./design";
import { displayDate, type Entry } from "./timeline";
const memories = [
  [
    "0",
    "project",
    "2026-12-05",
    "Güneş sistemi modeli",
    "Solar system model",
    "Dünya’yı bir boncuk kadar küçültsem Jüpiter ne kadar büyük olurdu? Gezegenleri aynı ölçekte çizdim.",
    "If Earth were a bead, how big would Jupiter be? I drew the planets to scale.",
    "Astronomi",
    require("./demo-photos/1.jpg"),
  ],
  [
    "0",
    "certificate",
    "2026-11-18",
    "Robotik atölyesi",
    "Robotics workshop",
    "Robot ilk denemede duvara çarptı. Mesafe sensörünün durma eşiğini değiştirince tam çizgide durdu.",
    "Our robot hit the wall on its first run. After I adjusted the sensor threshold it stopped on the line.",
    "STEM",
    require("./demo-photos/17.jpg"),
  ],
  [
    "0",
    "activity",
    "2026-10-23",
    "Sonbahar sergisi",
    "Autumn exhibition",
    "Bahçeden topladığım üç yaprağı suluboyayla çizdim. Sergide en çok küçük sarı yaprağı sevdim.",
    "I painted three leaves from our garden. The little yellow one was my favourite at the exhibition.",
    "Sanat",
    require("./demo-photos/3.jpg"),
  ],
  [
    "0",
    "memory",
    "2025-12-19",
    "İlk sahne deneyimim",
    "My first time on stage",
    "Perde açılmadan önce repliğimi kuliste son kez fısıldadım. Sonunda hep birlikte selam verdik.",
    "I whispered my line backstage before the curtain went up. At the end we all took a bow.",
    "Tiyatro",
    require("./demo-photos/4.jpg"),
  ],
  [
    "1",
    "activity",
    "2026-11-27",
    "Sınıf konseri",
    "Class concert",
    "Piyanoda iki parça çaldım. İkinci parçaya bütün sınıf eşlik etti.",
    "I played two pieces on the piano. Everyone sang along to the second one.",
    "Müzik",
    require("./demo-photos/5.jpg"),
  ],
  [
    "1",
    "project",
    "2026-09-24",
    "Tohum günlüğü",
    "Seed journal",
    "Fasulyeyi pencerenin önüne koydum. Her sabah kahvaltıdan önce boyunu ölçüp defterime yazdım.",
    "I put my bean near the window and measured it before breakfast each morning.",
    "Fen",
    require("./demo-photos/6.jpg"),
  ],
  [
    "0",
    "memory",
    "2026-06-12",
    "Takımla son antrenman",
    "Last practice of the season",
    "Yaz tatilinden önceki son antrenmanda potanın iki yanından da turnike çalıştık.",
    "Before summer break we practised layups from both sides of the hoop.",
    "Basketbol",
    require("./demo-photos/10.jpg"),
  ],
  [
    "0",
    "certificate",
    "2026-04-22",
    "Dünya Günü doğa yürüyüşü",
    "Earth Day nature walk",
    "Dere boyunca yürüdük. Dönüşte grubumuzla gördüğümüz ağaçların yapraklarını karşılaştırdık.",
    "We walked along the stream and compared leaves from the trees we spotted.",
    "Doğa",
    require("./demo-photos/12.jpg"),
  ],
  [
    "0",
    "project",
    "2025-10-16",
    "İlk ışık devrem",
    "My first light circuit",
    "Bir pil, bir anahtar ve küçük bir ampulle kapalı devre kurdum. Anahtarı açtığım anda ampul söndü.",
    "I wired a battery, switch and bulb. Opening the switch turned off the light.",
    "STEM",
    require("./demo-photos/2.jpg"),
  ],
  [
    "0",
    "activity",
    "2025-05-08",
    "Kütüphanede kitap takası",
    "Library book swap",
    "En sevdiğim macera kitabının arasına yeni okuru için bir not bıraktım.",
    "I left a note for the next reader inside my favourite adventure book.",
    "Okuma",
    require("./demo-photos/16.jpg"),
  ],
  [
    "0",
    "memory",
    "2024-11-04",
    "Gitarla ilk şarkım",
    "My first guitar song",
    "İki akor arasında durmadan geçebildim. Akşam evdekilere küçük bir konser verdim.",
    "I finally switched between two chords without pausing and played for my family that evening.",
    "Müzik",
    require("./demo-photos/13.jpg"),
  ],
  [
    "0",
    "memory",
    "2024-06-09",
    "Göl kıyısında eskizler",
    "Lakeside sketches",
    "Dağların sudaki yansımasını çizerken rüzgâr çıktı. Aynı manzarayı iki kez çizdim.",
    "The wind picked up as I sketched the reflection of the mountains. I drew the view twice.",
    "Sanat",
    require("./demo-photos/9.jpg"),
  ],
  [
    "0",
    "memory",
    "2023-09-11",
    "Üçüncü sınıfın ilk günü",
    "First day of third grade",
    "Yeni defterimin ilk sayfasına bu yıl öğrenmek istediğim beş şeyi yazdım.",
    "I wrote five things I wanted to learn on the first page of my new notebook.",
    "Okul",
    require("./demo-photos/11.jpg"),
  ],
  [
    "1",
    "certificate",
    "2026-05-13",
    "Yaratıcı yazarlık atölyesi",
    "Creative writing workshop",
    "Bir kalemin ağzından yazdığım kısa öyküyü arkadaşlarıma okudum.",
    "I read my classmates a story told by a pencil.",
    "Yazı",
    require("./demo-photos/14.jpg"),
  ],
  [
    "1",
    "memory",
    "2025-08-14",
    "Dalgaların sesi",
    "Sound of the waves",
    "Kıyıda dalgaların ritmini tuttum. Eve dönünce aynı ritmi piyanoda denedim.",
    "I tapped along with the waves and tried the rhythm on the piano at home.",
    "Müzik",
    require("./demo-photos/8.jpg"),
  ],
  [
    "1",
    "activity",
    "2024-10-12",
    "Ormanda iz peşinde",
    "Looking for tracks",
    "Doğa gezisinde çamura basılmış izleri rehberin kitabındaki çizimlerle karşılaştırdık.",
    "We compared tracks in the mud with the drawings in our guidebook.",
    "Doğa",
    require("./demo-photos/15.jpg"),
  ],
] as const;
export const demoCovers: Record<string, number> = Object.fromEntries(
  memories.map((row, i) => ["sample" + i, row[8]]),
);
export function examples(tr: boolean): Entry[] {
  return memories
    .map(
      (
        [student_id, category, event_date, title, en, description, story, tag],
        i,
      ) => {
        const year =
          Number(event_date.slice(0, 4)) -
          (Number(event_date.slice(5, 7)) < 9 ? 1 : 0);
        return {
          id: "sample" + i,
          student_id,
          category,
          event_date,
          title: tr ? title : en,
          description: tr ? description : story,
          tags: [tag],
          grade: String((student_id === "0" ? 6 : 4) + year - 2026),
          school_year: year + "–" + String(year + 1).slice(2),
          link: null,
          status: "published",
          created_by: "demo",
        };
      },
    )
    .sort((a, b) => b.event_date.localeCompare(a.event_date));
}
export function DemoEvidence({ id, tr }: { id: string; tr: boolean }) {
  const { s, c } = useDesign();
  const [step, set] = useState(0);
  const row = examples(tr).find((x) => x.id === id);
  if (!row) return null;
  const l = (t: string, e: string) => (tr ? t : e);
  const frame = {
    padding: 16,
    gap: 12,
    borderRadius: 14,
    backgroundColor: "#F9F6EF",
    borderWidth: 1,
    borderColor: "#D6B47C",
  };
  const ink = { color: "#26344D", textAlign: "center" as const };
  if (row.category === "certificate")
    return (
      <View style={frame}>
        <Text style={[ink, { letterSpacing: 3, fontSize: 12 }]}>
          EVERFOLIO ✦ {row.school_year}
        </Text>
        <Text style={[ink, { fontFamily: headingFont, fontSize: 23 }]}>
          {l("Katılım Belgesi", "Certificate of Participation")}
        </Text>
        <Text style={[ink, { fontFamily: headingFont, fontSize: 31 }]}>
          {row.student_id === "0" ? "Deniz" : "Ege"}
        </Text>
        <Text style={[ink, { fontSize: 16, lineHeight: 24 }]}>
          {row.title}
          {"\n"}
          {displayDate(row.event_date, tr)}
        </Text>
        <Text style={[ink, { fontSize: 12, fontWeight: "600" }]}>
          {l(
            "ÖRNEK · Resmî geçerliliği yoktur",
            "SAMPLE · Not an official document",
          )}
        </Text>
        <Button
          icon={Printer}
          iconAbove
          text={l("Belgeyi yazdır", "Print certificate")}
          press={async () => {
            // Only immutable local examples supply this document.
            const html = `<!doctype html><meta charset="utf-8"><style>body{text-align:center;color:#26344d;border:6px double #b49258;padding:70px 16px;margin:5%;font:20px Georgia,serif}h1{font-weight:normal;margin:56px auto}h2{font-size:42px}footer{margin-top:70px;font:14px sans-serif}</style><body>EVERFOLIO ✦ ${row.school_year}<h1>${l("Katılım Belgesi", "Certificate of Participation")}</h1><h2>${row.student_id === "0" ? "Deniz" : "Ege"}</h2><p>${row.title}</p>${displayDate(row.event_date, tr)}<footer>${l("ÖRNEK · Resmî geçerliliği yoktur", "SAMPLE · Not an official document")}</footer></body>`;
            try {
              set(0);
              if (Platform.OS === "web") {
                const w = window.open("", "_blank");
                if (!w) throw Error();
                w.opener = null;
                w.document.write(html);
                w.document.close();
                w.print();
              } else await Print.printAsync({ html });
            } catch {
              set(1);
            }
          }}
        />
        {!!step && (
          <Text style={ink}>
            {l("Yazdırma tamamlanmadı.", "Printing did not finish.")}
          </Text>
        )}
      </View>
    );
  if (row.category !== "project") return null;
  const planets = [
    [l("Mars", "Mars"), 0.53],
    [l("Venüs", "Venus"), 0.95],
    [l("Jüpiter", "Jupiter"), 11.21],
  ] as const;
  const [name, ratio] = planets[step];
  const heights = [0, 0, 0.5, 1.4, 2.8, 4.2, 6.1];
  return (
    <View style={{ gap: 12 }}>
      <Text style={s.label}>{l("Projeyi dene", "Explore the project")}</Text>
      {id === "sample0" && (
        <>
          <View style={[frame, { alignItems: "center" }]}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 20,
                height: 140,
              }}
            >
              {[1, ratio].map((v, i) => (
                <View
                  key={i}
                  style={{
                    width: 12 * v,
                    height: 12 * v,
                    borderRadius: 80,
                    backgroundColor: i
                      ? ["#AD4934", "#B58C43", "#B67342"][step]
                      : "#3271A1",
                  }}
                />
              ))}
            </View>
            <Text style={ink}>
              {l("Dünya çapı = 1", "Earth diameter = 1")} · {name} ≈{" "}
              {ratio.toLocaleString(tr ? "tr" : "en")}
            </Text>
          </View>
          <Button
            text={l("Sonraki gezegen", "Next planet")}
            press={() => set((step + 1) % 3)}
          />
        </>
      )}
      {id === "sample5" && (
        <>
          <Text style={s.meta}>
            {l("Örnek ölçümler · İlk hafta", "Sample measurements · Week one")}
          </Text>
          {heights.map((h, i) => (
            <View key={i} style={{ gap: 6 }}>
              <Text style={s.body}>
                {i + 1}. {l("gün", "day")} ·{" "}
                {h.toLocaleString(tr ? "tr" : "en")} cm
              </Text>
              <View
                style={{
                  width: `${(h / 6.1) * 100}%`,
                  height: 6,
                  backgroundColor: c.ink,
                  borderRadius: 4,
                }}
              />
            </View>
          ))}
        </>
      )}
      {id === "sample8" && (
        <>
          <View style={[frame, { alignItems: "center" }]}>
            <View
              style={{
                width: 58,
                height: 58,
                borderRadius: 30,
                backgroundColor: step ? "#FFD150" : "#A8B4C5",
                borderWidth: 2,
                borderColor: "#26344D",
              }}
            />
            <Text style={ink}>
              {step
                ? l("Devre kapalı · Ampul yanıyor", "Closed circuit · Light on")
                : l("Devre açık · Ampul sönük", "Open circuit · Light off")}
            </Text>
          </View>
          <Button
            text={l("Anahtarı çevir", "Toggle switch")}
            press={() => set(1 - step)}
          />
        </>
      )}
    </View>
  );
}
