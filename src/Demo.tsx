import { Cinema, cinemaGrid, cinemaCell } from "./Cinema";
import { currentLanguage, localize as l } from "./languages";
import ThumbsUp from "lucide-react-native/icons/thumbs-up";
import { useState } from "react";
import { Image, Pressable, Text, View, TextInput } from "react-native";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Award from "lucide-react-native/icons/award";
import type { DemoStory } from "./demoStories";
import { StoryPhoto } from "./Media";
import Heart from "lucide-react-native/icons/heart";
import Share from "lucide-react-native/icons/share";
import { PublicCard, PortfolioCard } from "./PortfolioLibrary";
import { displayDate } from "./timeline";
import { Button, useDesign, tokens } from "./design";
export function DemoEntry({
  tr,
  open,
  disabled = false,
}: {
  tr: boolean;
  open: () => void;
  disabled?: boolean;
}) {
  const { s, c } = useDesign();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={open}
      style={({ pressed }) => [
        s.row,
        {
          backgroundColor: c.card,
          borderColor: c.line,
          borderWidth: 1,
          borderRadius: 16,
          padding: 8,
          gap: 12,
          opacity: pressed || disabled ? 0.65 : 1,
        },
      ]}
    >
      <Image
        source={require("../assets/demo/tennis.png")}
        style={{ width: 52, height: 52, borderRadius: 11 }}
      />
      <View style={{ flex: 1 }}>
        <Text style={s.label}>
          {l("Örnek Kullanım Senaryoları", "Explore sample stories")}
        </Text>
        <Text style={s.meta}>
          {l("E-posta girmeden dene", "Try without an email")}
        </Text>
      </View>
      <ChevronRight size={20} color={c.accent} />
    </Pressable>
  );
}

export function Evidence({ entry, tr }: { entry: DemoStory; tr: boolean }) {
  const { s, c } = useDesign();
  if (entry.id === "robot")
    return (
      <View
        style={{ backgroundColor: "#FFF9EE", padding: 8, borderRadius: 14 }}
      >
        <View
          style={{
            borderWidth: 1,
            borderColor: "#B98942",
            padding: 19,
            alignItems: "center",
            gap: 9,
          }}
        >
          <Award size={39} color="#996C2D" />
          <Text style={[s.meta, { letterSpacing: 2, color: "#7D5422" }]}>
            BEŞTEPE · FTC
          </Text>
          <Text
            style={[s.heading, { color: tokens.navy, textAlign: "center" }]}
          >
            {l("Katılım Sertifikası", "Certificate of Participation")}
          </Text>
          <Text style={[s.title, { color: tokens.navy }]}>Deniz Kaya</Text>
          <Text style={[s.meta, { textAlign: "center", color: tokens.navy }]}>
            FIRST Tech Challenge{"\n"}
            {displayDate(entry.event_date, tr)}
          </Text>
          <Text style={[s.meta, { color: "#824632", textAlign: "center" }]}>
            {l(
              "ÖRNEK · Resmî geçerliliği yoktur",
              "SAMPLE · Not an official document",
            )}
          </Text>
        </View>
      </View>
    );
  if (entry.id === "exam")
    return (
      <View style={s.card}>
        <Text style={s.label}>
          {l(
            "Matematik · 6 haftada 6 doğru daha",
            "Maths · Six more correct answers in six weeks",
          )}
        </Text>
        {[13, 16, 19].map((n, i) => (
          <View key={n} style={s.row}>
            <Text style={[s.meta, { width: 62 }]}>
              {["1", "3", "7"][i]}
              {l(". hafta", " wk")}
            </Text>
            <View style={{ flex: 1, borderRadius: 6, backgroundColor: c.soft }}>
              <View
                style={{
                  height: 11,
                  borderRadius: 6,
                  backgroundColor: i === 2 ? "#39947F" : c.action,
                  width: `${n * 5}%`,
                }}
              />
            </View>
            <Text style={s.label}>{n}/20</Text>
          </View>
        ))}
        <Text style={s.meta}>
          {l("Örnek deneme sonuçları", "Sample practice results")}
        </Text>
      </View>
    );
  if (entry.id === "tennis")
    return (
      <View style={s.card}>
        <Text style={s.label}>
          {l("12 yaş finali · Ankara", "Under-12 final · Ankara")}
        </Text>
        <View style={s.row}>
          {["4–6", "6–3", "10–8"].map((score, i) => (
            <View
              key={score}
              style={{
                flex: 1,
                alignItems: "center",
                backgroundColor: c.soft,
                borderRadius: 12,
                paddingVertical: 10,
              }}
            >
              <Text style={s.meta}>
                {i === 2
                  ? l("Tie-break", "Tie-break")
                  : tr
                    ? i + 1 + ". set"
                    : l("Set", "Set") + " " + (i + 1)}
              </Text>
              <Text style={s.heading}>{score}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  return null;
}

type Page = Pick<
  DemoStory,
  "id" | "photo" | "title" | "description" | "event_date"
>;
export type DemoBook = {
  title: string;
  author: string;
  description: string;
  rows: Page[];
};
export function DemoBooks({
  tr,
  stories,
  shared,
  open,
}: {
  tr: boolean;
  stories: DemoStory[];
  shared: boolean;
  open: (book: DemoBook) => void;
}) {
  const { s, c } = useDesign();
  const [query, setQuery] = useState("");
  const own = (title: string, description: string, ids: string[]) => ({
    title,
    description,
    author: l("Deniz Kaya · 8. sınıf", "Deniz Kaya · Grade 8"),
    rows: ids.flatMap((id) => stories.filter((x) => x.id === id)),
  });
  const books: DemoBook[] = shared
    ? [
        {
          author: l("Ada Demir · 7. sınıf", "Ada Demir · Grade 7"),
          title: l("Bilim günlüğüm", "My science journal"),
          description: l(
            "Bir devre tahtasından ilk robotuma.",
            "From a circuit board to my first robot.",
          ),
          rows: [
            {
              id: "circuit",
              photo: require("./demo-photos/2.jpg"),
              event_date: "2025-11-02",
              title: l("İlk devrem", "My first circuit"),
              description: l(
                "LED yanmayınca pilin bittiğini sandım. Meğer iki kabloyu ters bağlamışım.",
                "I thought the battery was flat. I had switched the wires.",
              ),
            },
            {
              id: "bot",
              photo: require("./demo-photos/17.jpg"),
              event_date: "2026-04-12",
              title: l("Robotik sergisi", "Robotics exhibition"),
              description: l(
                "Okul sergisinde sensörlerin nasıl çalıştığını küçük sınıflara anlattım.",
                "I showed younger students how sensors work at our school exhibition.",
              ),
            },
          ],
        },
        {
          author: l("Ege Yılmaz · 5. sınıf", "Ege Yılmaz · Grade 5"),
          title: l("Ormanın renkleri", "Colours of the forest"),
          description: l(
            "Doğa kulübüyle tuttuğum resimli günlük.",
            "An illustrated diary from our nature club.",
          ),
          rows: [
            {
              id: "forest",
              photo: require("./demo-photos/12.jpg"),
              event_date: "2026-05-16",
              title: l("Yeşilin kaç tonu var?", "How many shades of green?"),
              description: l(
                "Aynı patikada yedi farklı yeşil buldum.",
                "I spotted seven shades of green on one trail.",
              ),
            },
            {
              id: "art",
              photo: require("./demo-photos/3.jpg"),
              event_date: "2026-05-17",
              title: l("Kendi paletim", "My own palette"),
              description: l(
                "Sarıyla maviyi farklı oranlarda karıştırıp dünkü renkleri bulmaya çalıştım.",
                "I mixed yellow and blue to recreate yesterday’s colours.",
              ),
            },
          ],
        },
        own(
          l("Korttan sahneye", "From court to stage"),
          l(
            "Heyecanımı yönetmeyi öğrendiğim iki gün.",
            "Two days that taught me to handle nerves.",
          ),
          ["tennis", "music"],
        ),
      ]
    : [
        own(
          l("Okul başvurum", "My school application"),
          l(
            "Robotik takımındaki görevim, matematikte ilerleyişim ve tenis turnuvam.",
            "Robotics, progress in maths and my tennis tournament.",
          ),
          ["robot", "exam", "tennis"],
        ),
        own(
          l("Çocukluk albümüm", "My childhood album"),
          l(
            "İlk bisiklet turundan bugüne ailece sakladığımız anılar.",
            "Family memories since my first bike ride.",
          ),
          stories.map((x) => x.id).reverse(),
        ),
        own(
          l("STEM projelerim", "My STEM projects"),
          l(
            "Bahçede başlayan merakım robotik atölyesine taşındı.",
            "From the garden to the robotics workshop.",
          ),
          ["nature", "garden", "robot"],
        ),
      ];
  const matches = (shared ? [books[2], ...books.slice(0, 2)] : books).filter(
    (x) =>
      !shared ||
      (x.title + " " + x.author)
        .toLocaleLowerCase(currentLanguage())
        .includes(query.trim().toLocaleLowerCase(currentLanguage())),
  );
  return (
    <View style={s.stack}>
      {shared && (
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={l("Başlık veya isim ara", "Search title or name")}
          placeholderTextColor={c.sub}
          style={[
            s.body,
            { backgroundColor: c.card, borderRadius: 14, padding: 12 },
          ]}
        />
      )}
      {!matches.length && (
        <Text style={s.body}>{l("Sonuç bulunamadı.", "No results.")}</Text>
      )}
      <View style={cinemaGrid}>
        {matches.map((book) => {
          const card = (
            <PortfolioCard
              owned={shared && book === books[2]}
              title={book.title}
              theme={books.indexOf(book) % 3}
              meta={shared ? l("Herkese açık", "Public") : book.rows.length + l(" anı", " memories")}
              description={
                (shared
                  ? (tr ? "Öğrenci: " : "Student: ") + book.author + "\n\n"
                  : "") + book.description
              }
              images={book.rows.slice(0, 3).map((row) => row.photo)}
              years={book.rows.map((row) => row.event_date)}
              onOpen={() => open(book)}
            />
          );
          if (!shared)
            return (
              <View key={book.title} style={cinemaCell}>
                {card}
              </View>
            );
          return (
            <PublicCard
              key={book.title}
              actions={
                <View
                  style={[
                    s.row,
                    {
                      gap: 0,
                      minHeight: 44,
                      borderTopWidth: 1,
                      borderColor: c.line,
                    },
                  ]}
                >
                  <ThumbsUp size={16} color={c.accent} />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[
                      s.label,
                      { flex: 1, fontSize: 12, color: c.accent, marginLeft: 3 },
                    ]}
                  >
                    {l("Aferin", "Well done")}{" "}
                    {[32, 18, 24][books.indexOf(book)]}
                  </Text>
                  <Heart
                    size={20}
                    color={c.ink}
                    style={{ marginHorizontal: 8 }}
                  />
                  <Share
                    size={20}
                    color={c.ink}
                    style={{ marginHorizontal: 8 }}
                  />
                </View>
              }
            >
              {card}
            </PublicCard>
          );
        })}
      </View>
    </View>
  );
}
export function DemoReading({
  top,
  book,
  tr,
  close,
}: {
  top: () => void;
  book: DemoBook;
  tr: boolean;
  close: () => void;
}) {
  const { s, c } = useDesign();
  return (
    <View style={s.stack}>
      <Button
        icon={ArrowLeft}
        text={l("Portfolyom", "My Portfolio")}
        press={close}
      />
      <Cinema
        title={book.title}
        summary={book.description}
        photos={book.rows.map((x) => x.photo)}
        top={top}
        meta={book.author + " · " + book.rows.length + l(" anı", " memories")}
      >
        {book.rows.map((row) => (
          <View key={row.id} style={s.stack}>
            <StoryPhoto
              uri={row.photo}
              photos={book.rows.map((x) => x.photo)}
              label={row.title}
            />
            <Text style={[s.meta, { color: c.accent }]}>
              {displayDate(row.event_date, tr)}
            </Text>
            <Text style={s.title}>{row.title}</Text>
            <Text style={s.body}>{row.description}</Text>
          </View>
        ))}
      </Cinema>{" "}
    </View>
  );
}
