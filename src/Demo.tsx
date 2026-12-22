import { useEffect, useMemo, useState } from "react";
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Book from "lucide-react-native/icons/book-open";
import Check from "lucide-react-native/icons/check";
import Plus from "lucide-react-native/icons/plus";
import Award from "lucide-react-native/icons/award";
import FileDown from "lucide-react-native/icons/file-down";
import { Asset } from "expo-asset";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { File } from "expo-file-system";
import { demoStories, type DemoStory } from "./demoStories";
import { StoryPhoto } from "./Media";
import { PortfolioCard } from "./PortfolioLibrary";
import { useEdgeBack } from "./edgeBack";
import { displayDate } from "./timeline";
import { displayGrade } from "./grade";
import { Brand, Button, useDesign, tokens } from "./design";
import { pdfPhotos } from "./pdfPhotos";
import { exportHtml } from "./exportHtml";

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
          {tr ? "Örnek Kullanım Senaryoları" : "Explore sample stories"}
        </Text>
        <Text style={s.meta}>
          {tr ? "E-posta girmeden dene" : "Try without an email"}
        </Text>
      </View>
      <ChevronRight size={20} color={c.accent} />
    </Pressable>
  );
}

function Evidence({ entry, tr }: { entry: DemoStory; tr: boolean }) {
  const { s, c } = useDesign();
  const l = (a: string, b: string) => (tr ? a : b);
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
                {i === 2 ? "Tie-break" : l(i + 1 + ". set", "Set " + (i + 1))}
              </Text>
              <Text style={s.heading}>{score}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  return null;
}

async function samplePDF(entries: DemoStory[], title: string, tr: boolean) {
  const web = Platform.OS === "web";
  const tab = web ? window.open("", "_blank") : null;
  if (web && !tab) throw Error("popup");
  if (tab) tab.opener = null;
  try {
    const covers: Record<string, string> = {};
    for (const entry of entries) {
      const asset = Asset.fromModule(entry.photo);
      if (!web) await asset.downloadAsync();
      covers[entry.id] = asset.localUri ?? asset.uri;
    }
    const photos = await pdfPhotos(
      entries.map((row) => row.id),
      covers,
      undefined,
      entries.length,
      1000,
    );
    const sample = tr ? "ÖRNEK" : "SAMPLE";
    const html = exportHtml(
      title,
      "Deniz Kaya · " + sample,
      0,
      entries.map((r) => ({
        ...r,
        title: sample + " · " + r.title,
        description: r.description + "\n\n“" + r.quote + "”",
      })),
      tr,
      photos,
    );
    if (tab) {
      tab.document.write(html);
      tab.document.close();
      await Promise.all(Array.from(tab.document.images, (img) => img.decode()));
      tab.print();
    } else if (await Sharing.isAvailableAsync()) {
      const result = await Print.printToFileAsync({ html });
      try {
        await Sharing.shareAsync(result.uri, {
          mimeType: "application/pdf",
          UTI: "com.adobe.pdf",
        });
      } finally {
        const file = new File(result.uri);
        if (Platform.OS === "ios" && file.exists) file.delete();
      }
    } else await Print.printAsync({ html });
  } catch (error) {
    tab?.close();
    throw error;
  }
}

export function Demo({
  tr,
  back,
  start,
}: {
  tr: boolean;
  back: () => void;
  start: () => void;
}) {
  const { c, s } = useDesign();
  const l = (a: string, b: string) => (tr ? a : b);
  const stories = useMemo(() => demoStories(tr), [tr]);
  const [detail, show] = useState<DemoStory>();
  const [album, preview] = useState(false);
  const [picked, select] = useState(["robot", "exam", "tennis"]);
  const [busy, wait] = useState(false);
  const [failed, fail] = useState(false);
  const selected = stories.filter((row) => picked.includes(row.id));
  const title =
    selected.length === stories.length
      ? l("Çocukluk albümüm", "My childhood album")
      : picked.includes("robot") && picked.includes("exam")
        ? l("Okul başvurusu", "School application")
        : l("Seçtiğim anılar", "My collection");
  const images = stories.map((row) => row.photo);
  function previous() {
    if (album) preview(false);
    else if (detail) show(undefined);
    else back();
    fail(false);
  }
  const edge = useEdgeBack(!busy, previous);
  useEffect(() => {
    if (Platform.OS === "web") return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!busy) previous();
      return true;
    });
    return () => listener.remove();
  }, [album, detail, busy, back]);
  function toggle(row: DemoStory) {
    select((old) =>
      old.includes(row.id)
        ? old.filter((id) => id !== row.id)
        : [...old, row.id],
    );
    fail(false);
  }
  function flag(row: DemoStory) {
    const active = picked.includes(row.id);
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: active }}
        accessibilityLabel={
          row.title + " · " + l("Portfolyoya ekle", "Include in portfolio")
        }
        onPress={() => toggle(row)}
        style={{
          width: 44,
          height: 46,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: active ? c.action : c.soft,
          }}
        >
          {active ? (
            <Check color={c.onAction} size={18} />
          ) : (
            <Plus size={18} color={c.ink} />
          )}
        </View>
      </Pressable>
    );
  }
  function meta(row: DemoStory) {
    return [displayDate(row.event_date, tr), displayGrade(row.grade, tr)].join(
      " · ",
    );
  }
  function story(row: DemoStory) {
    return (
      <View key={row.id} style={{ gap: 12 }}>
        <StoryPhoto
          uri={row.photo}
          photos={album ? selected.map((x) => x.photo) : images}
          label={row.title}
        />
        <Text style={[s.label, { color: c.accent }]}>
          {row.topic}　·　{meta(row)}
        </Text>
        <Text style={s.title}>{row.title}</Text>
        <Text style={s.body}>{row.description}</Text>
        <View
          style={{
            borderLeftWidth: 3,
            borderColor: c.action,
            paddingLeft: 15,
            marginVertical: 6,
          }}
        >
          <Text style={[s.heading, { fontSize: 20, lineHeight: 27 }]}>
            “{row.quote}”
          </Text>
          <Text style={s.meta}>Deniz</Text>
        </View>
        <Evidence entry={row} tr={tr} />
        <View style={s.wrap}>
          {row.tags.map((t) => (
            <Text key={t} style={s.meta}>
              #{t}
            </Text>
          ))}
        </View>
      </View>
    );
  }
  function openBook() {
    if (selected.length) preview(true);
  }
  const hero = stories.find((x) => x.id === "tennis")!;
  return (
    <SafeAreaView {...edge} style={{ flex: 1, backgroundColor: c.bg }}>
      <View
        style={{ flex: 1, width: "100%", alignSelf: "center", maxWidth: 580 }}
      >
        <View
          style={[s.between, { paddingHorizontal: 12, paddingVertical: 4 }]}
        >
          <Pressable
            accessibilityLabel={l("Geri", "Back")}
            accessibilityRole="button"
            onPress={previous}
            disabled={busy}
            style={{ padding: 11 }}
          >
            <ArrowLeft size={22} color={c.ink} />
          </Pressable>
          <Brand />
          <Text
            style={[
              s.meta,
              {
                padding: 7,
                borderRadius: 10,
                overflow: "hidden",
                backgroundColor: c.soft,
              },
            ]}
          >
            Demo
          </Text>
        </View>
        <ScrollView
          key={album ? "book" : (detail?.id ?? "home")}
          contentContainerStyle={{
            padding: 18,
            paddingTop: 8,
            gap: 16,
            paddingBottom: 30,
          }}
        >
          {album ? (
            <>
              <Text style={s.meta}>
                {l("ÖRNEK PORTFOLYO", "SAMPLE PORTFOLIO")}
              </Text>
              <Text style={s.title}>{title}</Text>
              <Text style={s.body}>
                Deniz Kaya · {selected.length} {l("anı", "memories")}
              </Text>
              <Button
                icon={FileDown}
                text={
                  busy
                    ? l("Hazırlanıyor…", "Preparing…")
                    : l("Örnek PDF oluştur", "Create sample PDF")
                }
                disabled={busy}
                press={async () => {
                  wait(true);
                  fail(false);
                  try {
                    await samplePDF(selected, title, tr);
                  } catch {
                    fail(true);
                  } finally {
                    wait(false);
                  }
                }}
              />
              {failed && (
                <Text accessibilityRole="alert" style={{ color: c.danger }}>
                  {l(
                    "PDF hazırlanamadı. Tekrar dene.",
                    "Could not create the PDF. Try again.",
                  )}
                </Text>
              )}
              {selected.map((row) => (
                <View
                  key={row.id}
                  style={{
                    borderTopWidth: 1,
                    borderColor: c.line,
                    paddingTop: 18,
                  }}
                >
                  {story(row)}
                </View>
              ))}
              <Button
                icon={ArrowLeft}
                text={l("Seçime dön", "Back to selection")}
                disabled={busy}
                press={() => {
                  preview(false);
                  show(undefined);
                  fail(false);
                }}
              />
            </>
          ) : detail ? (
            <>
              {story(detail)}
              <View style={s.card}>
                <Text style={s.label}>
                  {l("Sen nasıl kullanabilirsin?", "Try this with your child")}
                </Text>
                <Text style={s.body}>{detail.note}</Text>
              </View>
              <Button
                icon={picked.includes(detail.id) ? Check : Plus}
                primary={!picked.includes(detail.id)}
                text={
                  picked.includes(detail.id)
                    ? l("Portfolyodan çıkar", "Remove from portfolio")
                    : l("Portfolyoya ekle", "Add to portfolio")
                }
                press={() => toggle(detail)}
              />
              <Button
                icon={Book}
                disabled={!selected.length}
                text={
                  l("Portfolyoyu gör", "View portfolio") +
                  " · " +
                  selected.length
                }
                press={openBook}
              />
              <Button
                icon={ArrowRight}
                text={l("Sonraki hikâye", "Next story")}
                press={() =>
                  show(stories[(stories.indexOf(detail) + 1) % stories.length])
                }
              />
            </>
          ) : (
            <>
              <Text accessibilityRole="header" style={s.title}>
                {l("Örnek Kullanım Senaryoları", "Explore sample stories")}
              </Text>
              <Text style={s.body}>
                {l(
                  "Deniz’in ilk bisiklet turundan robotik turnuvasına uzanan hikâyesini keşfet.",
                  "Follow Deniz from his first bike ride to a robotics competition.",
                )}
              </Text>
              {selected.length > 0 && (
                <Button
                  icon={Book}
                  text={
                    title + " · " + selected.length + l(" anı", " memories")
                  }
                  press={openBook}
                />
              )}
              <Pressable
                accessibilityRole="button"
                onPress={() => show(hero)}
                style={{ gap: 10 }}
              >
                <View>
                  <Image
                    source={hero.photo}
                    style={{
                      width: "100%",
                      aspectRatio: 1.56,
                      borderRadius: 18,
                    }}
                  />
                  <Text
                    style={[
                      s.label,
                      {
                        position: "absolute",
                        top: 12,
                        left: 12,
                        backgroundColor: "#102237CA",
                        color: "white",
                        padding: 9,
                        borderRadius: 12,
                        overflow: "hidden",
                      },
                    ]}
                  >
                    {l("Spor · 12 yaş", "Sport · Age 12")}
                  </Text>
                </View>
                <View style={s.between}>
                  <Text style={[s.heading, { flex: 1 }]}>{hero.title}</Text>
                  <ArrowRight size={23} color={c.accent} />
                </View>
                <Text style={s.meta}>
                  {l(
                    "İlk seti kaybetti. Sonra defterindeki tek cümleyi hatırladı.",
                    "He lost the first set. Then he remembered one line from his notebook.",
                  )}
                </Text>
              </Pressable>
              <View
                style={[
                  s.between,
                  { borderTopColor: c.line, borderTopWidth: 1, paddingTop: 16 },
                ]}
              >
                <Text style={[s.heading, { flex: 1 }]}>
                  {l("Deniz’in hikâyesi", "Deniz’s story")}
                </Text>
                <Text style={s.meta}>2017 – 2026</Text>
              </View>
              <Text style={s.meta}>
                {l(
                  "Hikâyeleri aç veya + ile portfolyoya ekle.",
                  "Open a story or tap + to add it.",
                )}
              </Text>
              {stories.map((row) => (
                <View
                  key={row.id}
                  style={[
                    s.row,
                    {
                      borderBottomWidth: 1,
                      borderBottomColor: c.line,
                      paddingBottom: 10,
                    },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    style={[s.row, { flex: 1, gap: 12 }]}
                    onPress={() => show(row)}
                  >
                    <Image
                      source={row.photo}
                      style={{ width: 81, height: 81, borderRadius: 13 }}
                    />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={s.meta}>
                        {row.school_year} · {row.topic}
                      </Text>
                      <Text style={[s.label, { fontSize: 16 }]}>
                        {row.title}
                      </Text>
                    </View>
                  </Pressable>
                  {flag(row)}
                </View>
              ))}
              <View style={s.wrap}>
                <Button
                  text={l("Okul başvurusu", "School application")}
                  press={() => select(["robot", "exam", "tennis"])}
                />
                <Button
                  text={l("Aile albümü", "Family album")}
                  press={() => select(stories.map((x) => x.id))}
                />
              </View>
              {selected.length ? (
                <>
                  <PortfolioCard
                    title={title}
                    image={selected[0].photo}
                    meta={
                      "Deniz Kaya · " + selected.length + l(" anı", " memories")
                    }
                    description=""
                    onOpen={openBook}
                  />
                  <Button
                    icon={Book}
                    text={l("Portfolyoyu incele", "Explore portfolio")}
                    press={openBook}
                  />
                </>
              ) : (
                <Text style={s.body}>
                  {l(
                    "Portfolyo için en az bir anı seç.",
                    "Pick a memory to build your portfolio.",
                  )}
                </Text>
              )}
              <Text style={s.meta}>
                {l(
                  "Bu aile ve belgeler kurgusaldır. Seçimlerin demodan çıkınca silinir.",
                  "This family and the documents are fictional. Your selections reset when you leave.",
                )}
              </Text>
            </>
          )}
        </ScrollView>
        <View
          style={{
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderTopWidth: 1,
            borderColor: c.line,
            backgroundColor: c.bg,
          }}
        >
          <Button
            primary
            icon={ArrowRight}
            disabled={busy}
            text={l(
              "Sen de Hemen Çocuğunun Anılarını Ekle",
              "Start adding your child’s memories",
            )}
            press={start}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
