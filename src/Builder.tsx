import { KeyboardScrollView } from "./KeyboardForm";
import Share from "lucide-react-native/icons/share";
import { Cinema, CinemaImage } from "./Cinema";
import MonitorUp from "lucide-react-native/icons/monitor-up";
import { ornaments } from "./palettes";
import { ThemePicker, themeIcons, themeLabels } from "./ThemePicker";
import { MusicPicker } from "./MusicPicker";
import { songChoice, soundtrack } from "./music";
import { localize as l } from "./languages";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import X from "lucide-react-native/icons/x";
import { ProfileGroup, ProfileSection } from "./ProfileMenu";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Music from "lucide-react-native/icons/music";
import Palette from "lucide-react-native/icons/palette";
import Check from "lucide-react-native/icons/check";
import Eye from "lucide-react-native/icons/eye";
import Globe from "lucide-react-native/icons/globe";
import EyeOff from "lucide-react-native/icons/eye-off";
import Film from "lucide-react-native/icons/film";
import Images from "lucide-react-native/icons/images";
import { EntryAction, EntryActions } from "./EntryActions";
import { displayGrade, normalizeGrade } from "./grade";
import { videoCopies } from "./videoExport";
import { media } from "./smart";
import Trash from "lucide-react-native/icons/trash-2";
import { ShareOptions } from "./ShareOptions";
import { BookMenu, sharePublished } from "./Distribution";
import { Loading, Button, Field, Sheet, useDesign } from "./design";
import FileUp from "lucide-react-native/icons/file-up";
import Pencil from "lucide-react-native/icons/pencil";
import { loadPdfPhotoSources, pdfPhotos } from "./pdfPhotos";
import { useEffect, useState, useRef } from "react";
import {
  BackHandler,
  View,
  Text,
  Platform,
  ScrollView,
  Pressable,
} from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useTranslation } from "react-i18next";
import type { Moment, SavedPortfolio } from "./auth";
import { File, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import { displayDate, entryYear } from "./timeline";
import { Cover, Clip, StoryPhoto, Preview } from "./Media";
import { exportHtml, portfolioPalettes, type PdfLayout } from "./exportHtml";
export function Builder({
  close,
  rows,
  initialId,
  name,
  covers,
  videos,
  db,
  studentId,
  saved,
  onSaved,
  openPhotos,
  localImages,
  initialAction,
  onPreviewChange,
  onRemoved,
  onPublish,
  onUnpublish,
  published = false,
  writable = true,
}: {
  close: () => void;
  rows: Moment[];
  initialId?: string;
  name: string;
  covers: Record<string, string | number>;
  videos: Record<string, string[]>;
  db: Parameters<typeof loadPdfPhotoSources>[0] | null;
  studentId: string;
  openPhotos: (ids: string[], label: string) => void;
  localImages?: Record<string, string[]>;
  initialAction?: "edit" | "export";
  saved?: SavedPortfolio;
  onSaved: (portfolio: SavedPortfolio, refreshPublic?: boolean) => void;
  onRemoved: () => void;
  onPreviewChange: (visible: boolean) => void;
  onPublish?: () => void;
  onUnpublish?: () => void | Promise<void>;
  published?: boolean;
  writable?: boolean;
}) {
  const { i18n } = useTranslation(),
    tr = i18n.language === "tr",
    { s, c } = useDesign();
  const purposes = tr
    ? [
        "Akademik portfolyo",
        "STEM",
        "Spor",
        "Sanat",
        "Liderlik",
        "Yıllık albüm",
        "Okul başvurusu",
      ]
    : [
        "Academic portfolio",
        "STEM",
        "Sport",
        "Art",
        "Leadership",
        "Yearbook",
        "School application",
      ].map((x) => l(x, x));
  const [title, setTitle] = useState(saved?.title ?? purposes[0]),
    [theme, style] = useState(saved?.settings.theme ?? 0),
    [ids, select] = useState<string[]>(
      saved?.settings.ids ?? (initialId ? [initialId] : []),
    ),
    [preview, show] = useState(!!saved && initialAction !== "edit"),
    [patch, change] = useState<SavedPortfolio["settings"]["edits"]>(
      saved?.settings.edits ?? {},
    ),
    [confirm, ask] = useState<false | "digital" | "pdf" | "choose" | "link" | "video" | "publish" | "save-public">(
      saved && initialAction === "export" ? "choose" : false,
    ),
    [error, fail] = useState("");
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const [details, step] = useState(false);
  const [panel, panelSet] = useState("");
  const [senderName, setSenderName] = useState("");
  const [kind, chooseKind] = useState("");
  const types: Record<string, string> = {
    memory: l("Anı", "Memory"),
    project: l("Proje", "Project"),
    activity: l("Etkinlik", "Activity"),
    certificate: l("Sertifika", "Certificate"),
    achievement: l("Başarı", "Achievement"),
  };
  const [entryFilter, setEntryFilter] = useState("");
  const entryFilters = [
    { key: "", label: l("Tümü", "All") },
    ...Array.from(
      new Set(rows.map((r) => normalizeGrade(r.grade)).filter(Boolean)),
    ).map((g) => ({ key: "grade:" + g, label: displayGrade(g, tr) })),
    ...Array.from(new Set(rows.map(entryYear).filter(Boolean)))
      .sort()
      .reverse()
      .map((year) => ({ key: "year:" + year, label: year })),
  ];
  const visibleRows = rows.filter(
    (row) =>
      (!kind || row.category === kind) &&
      (!entryFilter ||
        entryFilter === "year:" + entryYear(row) ||
        entryFilter === "grade:" + normalizeGrade(row.grade)),
  );
  const selected = ids.flatMap((id) =>
    rows.filter((r) => r.id === id).map((r) => ({ ...r, ...patch[id] })),
  );
  const [withVideo, shareVideos] = useState(false);

  const photos = saved?.settings.photos ?? true;
  const [gallery, setGallery] = useState<Map<string, string[]>>(new Map());
  const [documents, showDocuments] = useState<
    Record<string, { uri: string; mime: string }[]>
  >({});
  const imageIds = selected.map((r) => r.id).join(",");
  useEffect(() => {
    if (!db || !preview || !imageIds) return;
    let live = true;
    async function loadFiles(client: NonNullable<typeof db>) {
      const { data } = await client
        .from("assets")
        .select("moment_id,storage_key,mime")
        .eq("status", "ready")
        .in("moment_id", imageIds.split(","))
        .throwOnError();
      const result: Record<string, { uri: string; mime: string }[]> = {};
      for (const asset of data) {
        if (/^(image|video)\//.test(asset.mime)) continue;
        const file = await client.storage
          .from("everfolio")
          .createSignedUrl(asset.storage_key, 3600);
        if (file.data)
          (result[asset.moment_id] ??= []).push({
            uri: file.data.signedUrl,
            mime: asset.mime,
          });
      }
      if (live) showDocuments(result);
    }
    void loadFiles(db).catch(() => {
      if (live) fail(l("Ekler açılamadı.", "Unable to open attachments."));
    });
    return () => {
      live = false;
    };
  }, [db, preview, imageIds, tr]);
  useEffect(() => {
    if (!preview || !photos || !db || !imageIds) return;
    let active = true;
    const load = () =>
      loadPdfPhotoSources(db, imageIds.split(","))
        .then((result) => {
          if (active) setGallery(result);
        })
        .catch(() => {
          if (active) setGallery(new Map());
        });
    void load();
    const timer = setInterval(load, 150000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [db, imageIds, preview, photos]);
  const [deleting, remove] = useState(false);
  const [busy, setBusy] = useState(false);
  const canSwipeBack =
    !!saved && !details && preview && !busy && !confirm && !deleting;
  useEffect(() => {
    onPreviewChange(canSwipeBack);
    return () => onPreviewChange(false);
  }, [canSwipeBack, onPreviewChange]);
  const [layout, setLayout] = useState<PdfLayout>(
    saved?.settings.layout ?? "story",
  );
  const layouts = ["story", "album", "compact"] as const;
  const templates = tr
    ? ["Hikâye", "Fotoğraf albümü", "Kompakt"]
    : ["Story", "Photo album", "Compact"].map((x) => l(x, x));
  const [musicPreference, setMusic] = useState<string | undefined>(
    saved?.settings.music,
  );
  const music =
    musicPreference === undefined
      ? !saved || theme !== saved.settings.theme
        ? "theme"
        : "off"
      : songChoice(musicPreference);
  const Motif = themeIcons[theme] ?? themeIcons[0];
  const palette = portfolioPalettes[theme] ?? portfolioPalettes[0];
  async function savePortfolio(confirmed = false) {
    if (!writable) return;
    if (published && !confirmed) { ask("save-public"); return; }
    if (busy || !title.trim() || (!saved && !selected.length)) return;
    setBusy(true);
    fail("");
    try {
      const values = {
        title: title.trim(),
        settings: {
          ids: selected.map((r) => r.id),
          theme,
          music,
          layout,
          photos,
          edits: Object.fromEntries(
            Object.entries(patch).filter(([id]) => ids.includes(id)),
          ),
        },
      };
      if (!db) {
        onSaved({
          ...values,
          id: saved?.id ?? randomUUID(),
          created_at: saved?.created_at ?? new Date().toISOString(),
          student_id: studentId,
        });
        return;
      }
      const table = db.from("portfolios");
      const { data } = await (
        saved
          ? table.update(values).eq("id", saved.id)
          : table.insert({ ...values, student_id: studentId })
      )
        .select("*")
        .single()
        .throwOnError();
      onSaved(data, published);
    } catch {
      fail(l("Portfolyo kaydedilemedi.", "Could not save portfolio."));
    } finally {
      setBusy(false);
    }
  }
  async function outputReel(mp4 = false) {
    if (busy) return;
    setBusy(true);
    fail("");
    try {
      const selectedIds = selected.map((r) => r.id);
      const sources =
        db && photos ? await loadPdfPhotoSources(db, selectedIds) : undefined;
      const images = photos
        ? await pdfPhotos(
            selectedIds,
            covers,
            sources,
            mp4 ? Infinity : 10,
            mp4 ? 1920 : 1440,
            mp4 ? 0.93 : 0.8,
          )
        : new Map<string, string[]>();
      if (mp4) {
        if (!media?.renderReel || (music !== "off" && !media.addSoundtrack))
          throw Error("native");
        const song = await soundtrack(theme, music);
        const mixed = new File(
          Paths.cache,
          "Everfolio-" + randomUUID() + ".mp4",
        );
        const output = new File(
          Paths.cache,
          "Everfolio-" + randomUUID() + ".mp4",
        );
        try {
          const pages = selected.flatMap((r) =>
            (images.get(r.id)?.length ? images.get(r.id)! : [""]).map(
              (photo) => ({
                ...palette,
                album: (ornaments[theme] ?? "") + "   " + title,
                photo,
                title: r.title,
                date: displayDate(r.event_date, tr),
                body: r.description,
                tags: r.tags.map((t) => "#" + t).join("  "),
              }),
            ),
          );
          await media.renderReel(pages, output.uri);
          if (song)
            await media.addSoundtrack!(output.uri, song, mixed.uri).catch(
              () => {
                throw Error("music");
              },
            );
          await Sharing.shareAsync(song ? mixed.uri : output.uri, {
            mimeType: "video/mp4",
            UTI: "public.mpeg-4",
          });
        } finally {
          if (output.exists) output.delete();
          if (mixed.exists) mixed.delete();
        }
        return;
      }
      const { createReel } = await import("./reel");
      const bytes = await createReel(selected, images, title, palette, tr);
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(
          new Blob([new Uint8Array(bytes)], { type: "image/gif" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "Everfolio.gif";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      } else {
        const file = new File(
          Paths.cache,
          "Everfolio-" + randomUUID() + ".gif",
        );
        file.create();
        try {
          await file.write(bytes);
          await Sharing.shareAsync(file.uri, {
            mimeType: "image/gif",
            UTI: "com.compuserve.gif",
          });
        } finally {
          file.delete();
        }
      }
    } catch (e) {
      fail(
        e instanceof Error && e.message === "music"
          ? l("Şarkı açılamadı.", "Cannot open song.")
          : e instanceof Error && e.message === "native"
            ? l(
                "HD video için uygulamayı güncelle.",
                "Update the app for HD video.",
              )
            : l(
                "PortVideo hazırlanamadı. Fotoğraflar yüklenince tekrar deneyin.",
                "PortVideo failed. Try again after photos finish uploading.",
              ),
      );
    } finally {
      setBusy(false);
    }
  }
  function chips(values: string[], active: string, pick: (n: number) => void) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {values.map((x, n) => (
          <Button
            key={x}
            text={x}
            primary={x === active}
            press={() => pick(n)}
          />
        ))}
      </ScrollView>
    );
  }
  async function output(share: boolean | "digital") {
    const digital = share === "digital";
    ask(false);
    shareVideos(false);
    fail("");
    setBusy(true);
    const w =
      Platform.OS === "web" && !digital ? window.open("", "_blank") : null;
    try {
      if (Platform.OS === "web" && !digital && !w) throw Error();
      if (w) w.opener = null;
      const selectedIds = selected.map((r) => r.id);
      const images = photos
        ? await pdfPhotos(
            selectedIds,
            covers,
            db ? await loadPdfPhotoSources(db, selectedIds) : undefined,
          )
        : undefined;
      const html = exportHtml(
        title,
        name,
        theme,
        selected,
        tr,
        images,
        layout,
        digital,
        digital && withVideo
          ? await videoCopies(db, selectedIds, videos)
          : undefined,
        digital ? await soundtrack(theme, music, true) : "",
      );
      if (digital) {
        if (Platform.OS === "web") {
          const url = URL.createObjectURL(
            new Blob([html], { type: "text/html;charset=utf-8" }),
          );
          const a = document.createElement("a");
          a.href = url;
          a.download = "Everfolio.html";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        } else {
          const file = new File(
            Paths.cache,
            "Everfolio-" + randomUUID() + ".html",
          );
          file.create();
          try {
            file.write(html);
            await Sharing.shareAsync(file.uri, {
              mimeType: "text/html",
              UTI: "public.html",
            });
          } finally {
            setTimeout(() => {
              if (file.exists) file.delete();
            }, 300000);
          }
        }
        return;
      }
      const options = { html, width: 595, height: 842 };
      if (Platform.OS === "web") {
        if (!w) throw Error();
        w.document.write(html);
        w.document.close();
        await Promise.all(Array.from(w.document.images, (img) => img.decode()));
        w.focus();
        w.print();
      } else if (share) {
        const { uri } = await Print.printToFileAsync(options);
        try {
          await Sharing.shareAsync(uri, {
            mimeType: "application/pdf",
            UTI: "com.adobe.pdf",
          });
        } finally {
          const { File } = await import("expo-file-system");
          new File(uri).delete();
        }
      } else await Print.printAsync(options);
    } catch (cause) {
      w?.close();
      fail(
        cause instanceof Error && cause.message === "video size"
          ? l(
              "Videolar 24 MB sınırını aşıyor. Daha az video seç veya videoları kapat.",
              "Videos exceed 24 MB. Select fewer clips or turn videos off.",
            )
          : cause instanceof Error && cause.message === "pending photos"
            ? l(
                "Seçili anılardan birinin fotoğrafı hâlâ yükleniyor. Fotoğraf hazır olduğunda tekrar dene.",
                "A selected photo is still uploading. Try again once it is ready.",
              )
            : l(
                "Portfolyo hazırlanamadı veya paylaşılamadı. Tekrar dene.",
                "The portfolio could not be created or shared. Try again.",
              ),
      );
    } finally {
      setBusy(false);
    }
  }
  const canSave = writable && !busy && !!title.trim() && (!!saved || !!selected.length);
  const saveLabel = saved ? l("Kaydet", "Save") : l("Portfolyo oluştur", "Create portfolio");
  const imagesFor = (id: string): (string | number)[] =>
    gallery.get(id)?.length ? gallery.get(id)! : localImages?.[id]?.length ? localImages[id] : (covers[id] ? [covers[id]] : []);
  const slides = selected.flatMap((r) => imagesFor(r.id));
  const hasChanges =
    !saved ||
    saved.title !== title.trim() ||
    saved.settings.theme !== theme ||
    songChoice(saved.settings.music) !== music ||
    saved.settings.layout !== layout ||
    saved.settings.photos !== photos ||
    saved.settings.ids.join(",") !== imageIds ||
    JSON.stringify(saved.settings.edits) !== JSON.stringify(patch);
  const inPreview = preview && details;
  function back() {
    if (inPreview) show(false);
    else if (!preview && details) step(false);
    else close();
    top();
  }
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!busy) back();
      return true;
    });
    return () => listener.remove();
  });
  const filters =
    panel === "type"
      ? [
          { key: "", label: l("Tümü", "All") },
          ...Object.entries(types).map(([key, label]) => ({ key, label })),
        ]
      : entryFilters;
  return (
    <View
      style={{ flex: 1, width: "100%", alignSelf: "center", maxWidth: 600 }}
    >
      <View style={[s.row, { paddingHorizontal: 16, minHeight: 52 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={l("Geri", "Back")}
          disabled={busy}
          onPress={back}
          style={{ width: 44, height: 44, justifyContent: "center" }}
        >
          {details ? <ArrowLeft color={c.ink} /> : <X color={c.ink} />}
        </Pressable>
        <Text
          style={[s.heading, { flex: 1, minWidth: 0, textAlign: "center", marginRight: 44, paddingVertical: 8 }]}
        >
          {preview
            ? l("Önizle", "Preview")
            : saved
              ? l("Portfolyoyu düzenle", "Edit portfolio")
              : l("Portfolyo oluştur", "Create portfolio")}
        </Text>
      </View>
      <KeyboardScrollView
        ref={scroll}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 24,
          gap: 12,
        }}
      >
        {!preview && (
          <>
            <View style={s.row}>
              {[true, details].map((on, i) => (
                <View
                  key={i}
                  style={{
                    height: 4,
                    borderRadius: 3,
                    flex: 1,
                    backgroundColor: on ? c.action : c.line,
                  }}
                />
              ))}
            </View>
            <Text style={s.title}>
              {details
                ? l("Son dokunuşlar", "Final touches")
                : l("Anılarını seç", "Select entries")}
            </Text>
          </>
        )}
        {!preview && details && (
          <>
            <Field
              label={l("Portfolyo adı", "Portfolio name")}
              value={title}
              onChangeText={setTitle}
              maxLength={120}
            />
            <View
              style={{
                backgroundColor: palette.ink,
                borderRadius: 18,
                overflow: "hidden",
                minHeight: 182,
                justifyContent: "flex-end",
                padding: 18,
                gap: 6,
              }}
            >
              <CinemaImage image={photos ? slides[0] : undefined} />
              {!slides.length && <Motif size={32} color={palette.cover} />}
              <Text style={{ color: "#fff", fontWeight: "600" }}>
                {name} · {selected.length} {l("anı", "entries")}
              </Text>
              <Text style={[s.title, { color: "#fff" }]}>{title}</Text>
            </View>
            {selected.length > 1 && (
              <View style={s.row}>
                <Text style={[s.label, { maxWidth: "35%" }]}>
                  {l("Kapak seç", "Choose cover")}
                </Text>
                <ScrollView
                  horizontal
                  contentContainerStyle={{ gap: 8 }}
                  showsHorizontalScrollIndicator={false}
                >
                  {selected.map((r, i) => (
                    <Pressable
                      key={r.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: i === 0 }}
                      accessibilityLabel={r.title}
                      onPress={() =>
                        select([r.id, ...ids.filter((id) => id !== r.id)])
                      }
                      style={{
                        width: 58,
                        borderRadius: 18,
                        padding: 2,
                        borderWidth: 2,
                        borderColor: i === 0 ? c.action : "transparent",
                      }}
                    >
                      <Cover
                        category={r.category}
                        uri={covers[r.id]}
                        height={50}
                      />
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}
            <ProfileGroup>
              <ProfileSection
                icon={Palette}
                tone={5}
                label={l("Tema", "Theme")}
                value={themeLabels()[theme]}
              >
                <ThemePicker active={theme} disabled={busy} select={style} />
              </ProfileSection>
              <ProfileSection
                icon={Music}
                tone={3}
                label={l("Fon müziği", "Background music")}
                value={
                  music === "off"
                    ? l("Kapalı", "Off")
                    : music === "theme"
                      ? l("Tema müziği", "Theme music")
                      : l("Kendi şarkım", "My song")
                }
              >
                <MusicPicker theme={theme} choice={music} change={setMusic} />
              </ProfileSection>
              <ProfileSection
                icon={FileUp}
                tone={4}
                label={l("PDF düzeni", "PDF layout")}
                value={templates[layouts.indexOf(layout)]}
              >
                <Text style={s.label}>{l("PDF yerleşimi", "PDF layout")}</Text>
                <View style={[s.row, { alignItems: "flex-start", gap: 8 }]}>
                  {layouts.map((kind, i) => (
                    <Pressable
                      key={kind}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: layout === kind }}
                      onPress={() => setLayout(kind)}
                      style={{ flex: 1, gap: 6 }}
                    >
                      <View
                        style={{
                          borderWidth: 2,
                          borderColor:
                            layout === kind ? palette.accent : c.line,
                          borderRadius: 12,
                          padding: 8,
                          gap: 5,
                          backgroundColor: "#fff",
                          height: 123,
                        }}
                      >
                        <View
                          style={{
                            backgroundColor: palette.cover,
                            padding: 6,
                            alignItems: i === 1 ? "center" : "flex-start",
                          }}
                        >
                          <View
                            style={{
                              width: "64%",
                              height: 5,
                              backgroundColor: palette.ink,
                            }}
                          />
                        </View>
                        {Array.from({ length: i === 2 ? 3 : 1 }, (_, j) => (
                          <View key={j} style={{ gap: 4 }}>
                            <View style={{ flexDirection: "row", gap: 3 }}>
                              {Array.from({ length: i + 1 }, (_, n) => (
                                <View
                                  key={n}
                                  style={{
                                    flex: 1,
                                    height: [49, 36, 11][i],
                                    backgroundColor:
                                      n % 2 ? palette.ink : palette.accent,
                                    opacity: 0.7,
                                    borderRadius: 2,
                                  }}
                                />
                              ))}
                            </View>
                            <View
                              style={{
                                height: 3,
                                width: "84%",
                                backgroundColor: palette.ink,
                                opacity: 0.55,
                              }}
                            />
                            {i !== 2 && (
                              <View
                                style={{
                                  height: 3,
                                  width: "62%",
                                  backgroundColor: palette.ink,
                                  opacity: 0.35,
                                }}
                              />
                            )}
                          </View>
                        ))}
                      </View>
                      <Text
                        style={[
                          s.meta,
                          {
                            textAlign: "center",
                            color: layout === kind ? c.accent : c.sub,
                          },
                        ]}
                      >
                        {layout === kind ? "✓ " : ""}
                        {templates[i]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ProfileSection>
              <ProfileSection
                icon={Pencil}
                label={l("Başlık önerileri", "Title suggestions")}
              >
                {chips(purposes, title, (i) => setTitle(purposes[i]))}
              </ProfileSection>
            </ProfileGroup>
          </>
        )}
        {!preview && !details ? (
          <>
            <Text style={s.meta}>
              {l(
                "İlk seçtiğin fotoğraf kapakta yer alır.",
                "Your first selected photo becomes the cover.",
              )}
            </Text>
            <View style={s.wrap}>
              <Button
                primary={!kind && !entryFilter}
                text={l("Tümü", "All")}
                press={() => {
                  setEntryFilter("");
                  chooseKind("");
                  panelSet("");
                }}
              />
              <Button
                primary={!!kind}
                text={(types[kind] || l("Hikâye türü", "Story type")) + " ⌄"}
                press={() => panelSet("type")}
              />
              <Button
                primary={!!entryFilter}
                text={
                  (entryFilter
                    ? entryFilters.find((f) => f.key === entryFilter)?.label
                    : l("Sınıf / Yıl", "Grade / Year")) + " ⌄"
                }
                press={() => panelSet("period")}
              />
            </View>
            <Sheet open={!!panel} close={() => panelSet("")}>
              {filters.map((f) => (
                <Button
                  key={f.key}
                  text={f.label}
                  primary={f.key === (panel === "type" ? kind : entryFilter)}
                  press={() => {
                    if (panel === "type") chooseKind(f.key);
                    else setEntryFilter(f.key);
                    panelSet("");
                  }}
                />
              ))}
            </Sheet>
            {visibleRows.map((x) => (
              <Pressable
                key={x.id}
                onLongPress={
                  covers[x.id] ? () => openPhotos([x.id], x.title) : undefined
                }
                accessibilityRole="checkbox"
                accessibilityState={{ checked: ids.includes(x.id) }}
                onPress={() =>
                  select(
                    ids.includes(x.id)
                      ? ids.filter((id) => id !== x.id)
                      : [...ids, x.id],
                  )
                }
                style={[
                  s.row,
                  {
                    paddingVertical: 7,
                    borderBottomWidth: 1,
                    borderColor: c.line,
                  },
                ]}
              >
                <View style={{ width: 56 }}>
                  <Cover uri={covers[x.id]} category={x.category} height={54} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text style={s.label}>
                    {x.title}
                    {videos[x.id]?.length ? "  ▶ " + videos[x.id].length : ""}
                  </Text>
                  <Text style={s.meta}>
                    {[displayDate(x.event_date, tr), displayGrade(x.grade, tr)]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: ids.includes(x.id) ? c.action : c.line,
                    backgroundColor: ids.includes(x.id) ? c.action : c.card,
                  }}
                >
                  <Text style={[s.label, { color: c.onAction }]}>
                    {ids.includes(x.id) ? ids.indexOf(x.id) + 1 : ""}
                  </Text>
                </View>
              </Pressable>
            ))}
            {!visibleRows.length && (
              <Text style={s.body}>
                {rows.length
                  ? l(
                      "Bu filtreye uyan kayıt yok.",
                      "No entries match this filter.",
                    )
                  : l("Önce bir kayıt ekleyin.", "Add an entry first.")}
              </Text>
            )}
          </>
        ) : null}
        {preview ? (
          <>
            <Cinema
              title={title}
              meta={name + " · " + selected.length + " " + l("anı", "entries")}
              summary={selected[0]?.description}
              photos={photos ? slides : []}
              background={palette.ink}
              top={top}
            >
              {selected.map((r) => (
                <View key={r.id} style={s.stack}>
                  {photos &&
                    imagesFor(r.id).map((uri, index) => (
                      <StoryPhoto
                        photos={slides}
                        key={index}
                        uri={uri}
                        label={r.title}
                      />
                    ))}
                  {videos[r.id]?.map((source) => (
                    <Clip key={source} db={db} source={source} />
                  ))}
                  {documents[r.id]?.map((f) => (
                    <Preview key={f.uri} {...f} name={r.title} />
                  ))}
                  <Text
                    style={[s.meta, { color: c.accent, letterSpacing: 1.2 }]}
                  >
                    {displayDate(r.event_date, tr)}
                  </Text>
                  <Text style={s.title}>{r.title}</Text>
                  <Text style={s.body}>{r.description}</Text>
                  <View style={s.wrap}>
                    {r.tags.map((tag, i) => (
                      <Text
                        key={i}
                        style={[
                          s.label,
                          {
                            backgroundColor: c.soft,
                            color: c.accent,
                            paddingHorizontal: 14,
                            paddingVertical: 8,
                            borderRadius: 20,
                          },
                        ]}
                      >
                        {tag}
                      </Text>
                    ))}
                  </View>
                </View>
              ))}
            </Cinema>
          </>
        ) : (
          details && (
            <ProfileGroup>
              <ProfileSection
                icon={Pencil}
                label={l("Sıralama ve metinler", "Order and text")}
                value={String(selected.length)}
              >
                <Text style={s.meta}>
                  {l(
                    "İlk kayıt kapak olur. Metin değişiklikleri yalnızca bu çıktıyı etkiler.",
                    "First entry is the cover. Edits apply to this export only.",
                  )}
                </Text>
                {selected.map((r, i) => (
                  <View key={r.id} style={s.card}>
                    <View style={s.wrap}>
                      <Text style={s.label}>{i + 1}</Text>
                      {i > 0 && (
                        <Button
                          icon={ArrowUp}
                          iconAbove
                          text={l("Yukarı", "Up")}
                          press={() => {
                            const next = [...ids];
                            next.splice(i, 1);
                            next.splice(i - 1, 0, r.id);
                            select(next);
                          }}
                        />
                      )}
                      {i > 0 && (
                        <Button
                          icon={Images}
                          iconAbove
                          text={l("Kapak yap", "Use as cover")}
                          press={() =>
                            select([r.id, ...ids.filter((k) => k !== r.id)])
                          }
                        />
                      )}
                    </View>
                    {(["title", "description"] as const).map((k) => (
                      <Field
                        key={k}
                        label={
                          k === "title"
                            ? l("Başlık", "Title")
                            : l("Açıklama", "Description")
                        }
                        multiline
                        value={r[k]}
                        onChangeText={(v) =>
                          change({
                            ...patch,
                            [r.id]: { ...patch[r.id], [k]: v },
                          })
                        }
                      />
                    ))}
                  </View>
                ))}
              </ProfileSection>
            </ProfileGroup>
          )
        )}

        {preview && (
          <Text style={s.meta}>
            {photos
              ? l("A4 · Renkli, fotoğraflı PDF", "A4 · Color PDF with photos")
              : l("A4 · Fotoğrafsız PDF", "A4 · PDF without photos")}
          </Text>
        )}
        {saved?.settings.ids.some((id) => !ids.includes(id)) && (
          <Text style={s.meta}>
            {l(
              "Anı çıkarınca eski paylaşım bağlantıları kapanır. Herkese açık portfolyo kaydedilirken yayın güncellenir.",
              "Removing an entry closes old share links. If public, you can update the publication when saving.",
            )}
          </Text>
        )}
        {preview && (
          <EntryActions>
            <>
              {writable && saved && db && onPublish && (
                <EntryAction
                  icon={Globe}
                  tone={3}
                  label={
                    published
                      ? l("Yayını düzenle", "Edit publication")
                      : l("Herkese Yayınla", "Publish publicly")
                  }
                  hint={
                    published
                      ? l(
                          "Herkese açık yayını yönet",
                          "Manage public publication",
                        )
                      : l("Herkese açık yap", "Make this portfolio public")
                  }
                  disabled={busy || hasChanges}
                  run={() => ask("publish")}
                />
              )}
              {saved && !hasChanges && (
                <EntryAction
                  icon={Share}
                  tone={5}
                  label={l("Paylaş", "Share")}
                  disabled={busy || !selected.length}
                  run={() => ask("choose")}
                />
              )}
              <MusicPicker theme={theme} choice={music} autoPlay compact />
              {writable && <EntryAction
                icon={Pencil}
                tone={4}
                label={l("Düzenle", "Edit")}
                disabled={busy}
                run={() => {
                  show(false);
                  top();
                }}
              />}
              {writable && db && saved && (
                <EntryAction
                  icon={Trash}
                  danger
                  label={l("Sil", "Delete")}
                  disabled={busy}
                  run={() => remove(true)}
                />
              )}
            </>
            {hasChanges && (
              <EntryAction
                icon={Check}
                tone={5}
                label={saveLabel}
                disabled={!canSave}
                run={() => void savePortfolio()}
              />
            )}
          </EntryActions>
        )}
        {!preview && !selected.length && (
          <Text style={s.meta}>
            {l(
              "Kaydetmek için en az bir anı seçin.",
              "Select at least one entry to save.",
            )}
          </Text>
        )}
        {!preview && !db && (
          <Text style={s.meta}>
            {l(
              "Demo · Bu oturum için kaydedilir.",
              "Demo · Saved for this session.",
            )}
          </Text>
        )}
        {!!error && (
          <Text accessibilityRole="alert" style={{ color: c.danger }}>
            {error}
          </Text>
        )}
        {busy && <Loading large label={l("Portfolyo hazırlanıyor…", "Preparing portfolio…")} />}
      </KeyboardScrollView>
      {!preview && (
        <View
          style={[
            s.row,
            {
              padding: 12,
              borderTopWidth: 1,
              borderColor: c.line,
              backgroundColor: c.card,
            },
          ]}
        >
          {details ? (
            <>
              <View style={{ flex: 1 }}>
                <Button
                  icon={Eye}
                  disabled={!canSave || !selected.length}
                  text={l("Önizle", "Preview")}
                  press={() => {
                    show(true);
                    top();
                  }}
                />
              </View>
              <View style={{ flex: 1.35 }}>
                <Button
                  primary
                  disabled={!canSave}
                  text={saved ? l("Değişiklikleri kaydet", "Save changes") : l("Portfolyo oluştur", "Create portfolio")}
                  press={() => void savePortfolio()}
                />
              </View>
            </>
          ) : (
            <View style={{ flex: 1 }}>
              <Button
                primary
                icon={ArrowRight}
                disabled={!selected.length && !saved}
                text={
                  !selected.length
                    ? l("Devam et", "Continue")
                    : tr
                      ? selected.length + " anıyla devam et"
                      : l("Devam et", "Continue") + " (" + selected.length + ")"
                }
                press={() => {
                  step(true);
                  top();
                }}
              />
            </View>
          )}
        </View>
      )}
      <Sheet
        open={deleting}
        close={() => {
          if (!busy) remove(false);
        }}
      >
        <Text style={s.heading}>
          {l("Portfolyo silinsin mi?", "Delete portfolio?")}
        </Text>
        <Text style={s.body}>
          {l(
            "Portfolyo, yayını ve paylaşım bağlantıları silinir. Anıların ve dosyaların Eklediklerim’de kalır.",
            "The portfolio and its shares will be deleted. All memories and files remain in My Entries.",
          )}
        </Text>
        {busy ? (
          <Loading large label={l("Portfolyo hazırlanıyor…", "Preparing portfolio…")} />
        ) : (
          <>
            <Button
              primary
              text={l("Portfolyoyu sil", "Delete portfolio")}
              press={async () => {
                if (!db || !saved || busy) return;
                setBusy(true);
                try {
                  await db
                    .from("portfolios")
                    .delete()
                    .eq("id", saved.id)
                    .select("id")
                    .single()
                    .throwOnError();
                  onRemoved();
                } catch {
                  fail(
                    l("Portfolyo silinemedi.", "Could not delete portfolio."),
                  );
                } finally {
                  remove(false);
                  setBusy(false);
                }
              }}
            />
            <Button text={l("Vazgeç", "Cancel")} press={() => remove(false)} />
          </>
        )}
      </Sheet>
      <Sheet open={!!confirm} close={() => ask(false)}>
        {confirm === "save-public" ? (
          <>
            <Text style={s.heading}>{l("Herkese açık yayını güncelle", "Update public portfolio")}</Text>
            <Text style={s.body}>{l("Yeni seçtiğin anılar, başlık, açıklamalar ve kapak görselleri herkes tarafından görülebilecek. Kişisel bilgileri kontrol et. Eski paylaşım bağlantıları, anı çıkarıldıysa kapanır.", "The selected memories, title, descriptions and cover images will be visible to everyone. Review personal information. Old share links close if entries were removed.")}</Text>
            <Button primary text={l("Kaydet ve yayını güncelle", "Save and update publication")} press={() => {ask(false); void savePortfolio(true);}} />
            <Button text={l("Vazgeç", "Cancel")} press={() => ask(false)} />
          </>
        ) : confirm === "publish" ? (
          <>
            {!published && <><Text style={s.heading}>{l("Herkese açık yayın", "Public publication")}</Text><Text style={s.body}>{l("Başlık, anı açıklamaları ve seçilen anılardan görseller herkes tarafından görülebilir. Yayınlamadan önce kişisel bilgileri kontrol et.", "Anyone can see the title, descriptions and images from the selected memories. Review personal information before publishing.")}</Text></>}
            <Button
              icon={Globe}
              text={published ? l("Yayını düzenle", "Edit publication") : l("Onayla ve yayınla", "Confirm and publish")}
              press={() => {
                ask(false);
                onPublish?.();
              }}
            />
            {published && onUnpublish && (
              <Button
                icon={EyeOff}
                text={l("Yayından kaldır", "Unpublish")}
                press={() => {
                  ask(false);
                  void onUnpublish();
                }}
              />
            )}
          </>
        ) : confirm === "choose" ? (
          <>
            <Text style={s.heading}>{l("Paylaş", "Share")}</Text>
            <ShareOptions
              disabled={busy || !selected.length}
              onLink={() => ask("link")}
              onVideo={() => ask("video")}
              onPdf={() => ask("pdf")}
              onPrint={() => { ask(false); void output(false); }}
            />
          </>
        ) : confirm === "link" ? (
          <>
            <Text style={s.heading}>{l("Link olarak", "As a link")}</Text>
            <Field label={l("Paylaşan kişi (isteğe bağlı)", "Shared by (optional)")} value={senderName} onChangeText={setSenderName} maxLength={100} />
            {saved && published && !hasChanges && (
              <Button icon={Globe} disabled={busy}
                text={l("Herkese açık bağlantıyı paylaş", "Share public link")}
                press={() => {
                  ask(false);
                  void sharePublished(saved.id, { title, student: name, sender: senderName }, db).catch(() =>
                    fail(l("Bağlantı paylaşılamadı.", "Could not share the link.")),
                  );
                }}
              />
            )}
            {saved && !hasChanges && (
              <Button icon={MonitorUp} disabled={busy || !selected.length}
                text={l("Çevrimdışı dijital sunum (HTML)", "Offline digital presentation (HTML)")}
                press={() => ask("digital")}
              />
            )}
            {writable && saved && db && !hasChanges && (
              <BookMenu
                inline
                linkOnly
                studentName={name}
                senderName={senderName}
                db={db}
                tr={tr}
                book={saved}
                moments={rows}
                videos={videos}
                copy={async () => {}}
                remove={async () => {}}
              />
            )}
            <Button icon={ArrowLeft} text={l("Geri", "Back")} press={() => ask("choose")} />
          </>
        ) : confirm === "video" ? (
          <>
            <Text style={s.heading}>{l("Video olarak", "As a video")}</Text>
            <Button icon={Film} disabled={busy || !selected.length || !media?.renderReel}
              text={l("MP4 video oluştur", "Create MP4 video")}
              press={() => { ask(false); void outputReel(true); }}
            />
            {!media?.renderReel && <Text style={s.meta}>{l("MP4 için mobil uygulamayı kullanın.", "Use the mobile app for MP4.")}</Text>}
            <Button icon={Images} disabled={busy || !selected.length}
              text={l("Hareketli GIF oluştur", "Create animated GIF")}
              press={() => { ask(false); void outputReel(); }}
            />
            <Button icon={ArrowLeft} text={l("Geri", "Back")} press={() => ask("choose")} />
          </>
        ) : (
          <>
            <Text style={s.body}>
              {confirm === "digital"
                ? l(
                    "Öğrenci adı, anı metinleri, etiketler ve portfolyodaki fotoğraflar çevrimdışı açılan bir HTML dosyasına eklenir. Devam edilsin mi?",
                    "Export the student name, stories, tags and portfolio photos as offline HTML?",
                  )
                : l(
                    "Öğrenci adı ve seçilen kayıtlar PDF olarak cihaz dışına paylaşılabilir. Onaylıyor musunuz?",
                    "Share the student name and selected entries outside this device?",
                  )}
            </Text>
            {confirm === "digital" &&
              selected.some((r) => videos[r.id]?.length) && (
                <Button
                  text={
                    (withVideo ? "☑ " : "☐ ") +
                    l(
                      "Orijinal videoları da ekle · 24 MB",
                      "Include original videos · 24 MB",
                    )
                  }
                  press={() => shareVideos(!withVideo)}
                />
              )}
            <Button
              icon={Check}
              text={l("Onayla", "Confirm")}
              press={() => output(confirm === "digital" ? "digital" : true)}
            />
          </>
        )}
        <Button icon={X} text={l("İptal", "Cancel")} press={() => ask(false)} />
      </Sheet>
    </View>
  );
}
