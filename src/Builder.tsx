import { loadPdfPhotoSources, pdfPhotos } from "./pdfPhotos";
import { useState } from "react";
import { View, Text, Platform, ScrollView, Pressable } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useTranslation } from "react-i18next";
import { Button, Field, Sheet, useDesign, serif } from "./design";
import type { Moment, SavedPortfolio } from "./auth";
import { File, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import { displayDate } from "./timeline";
import { Cover } from "./Media";
import { exportHtml, portfolioPalettes, type PdfLayout } from "./exportHtml";
export function Builder({
  rows,
  name,
  covers,
  db,
  studentId,
  saved,
  onSaved,
}: {
  rows: Moment[];
  name: string;
  covers: Record<string, string | number>;
  db: Parameters<typeof loadPdfPhotoSources>[0] | null;
  studentId: string;
  saved?: SavedPortfolio;
  onSaved: (portfolio: SavedPortfolio) => void;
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
      ];
  const [title, setTitle] = useState(saved?.title ?? purposes[0]),
    [theme, style] = useState(saved?.settings.theme ?? 0),
    [ids, select] = useState<string[]>(saved?.settings.ids ?? []),
    [preview, show] = useState(false),
    [patch, change] = useState<SavedPortfolio["settings"]["edits"]>(
      saved?.settings.edits ?? {},
    ),
    [confirm, ask] = useState(false),
    [error, fail] = useState("");
  const selected = ids.flatMap((id) =>
    rows.filter((r) => r.id === id).map((r) => ({ ...r, ...patch[id] })),
  );
  const cover = selected[0];
  const [photos, include] = useState(saved?.settings.photos ?? true);
  const [busy, setBusy] = useState(false);
  const [layout, setLayout] = useState<PdfLayout>(
    saved?.settings.layout ?? "story",
  );
  const layouts = ["story", "album", "compact"] as const;
  const templates = tr
    ? ["Hikâye", "Fotoğraf albümü", "Kompakt"]
    : ["Story", "Photo album", "Compact"];
  const themes = tr
    ? ["Mercan", "Adaçayı", "Şeftali"]
    : ["Coral", "Sage", "Peach"];
  const palette = portfolioPalettes[theme] ?? portfolioPalettes[0];
  async function savePortfolio() {
    if (!db || busy || !title.trim() || !selected.length) return;
    setBusy(true);
    fail("");
    try {
      const values = {
        title: title.trim(),
        settings: {
          ids: selected.map((r) => r.id),
          theme,
          layout,
          photos,
          edits: patch,
        },
      };
      const table = db.from("portfolios");
      const { data } = await (
        saved
          ? table.update(values).eq("id", saved.id)
          : table.insert({ ...values, student_id: studentId })
      )
        .select("*")
        .single()
        .throwOnError();
      onSaved(data);
    } catch {
      fail(tr ? "Portfolyo kaydedilemedi." : "Could not save portfolio.");
    } finally {
      setBusy(false);
    }
  }
  async function outputReel() {
    if (busy) return;
    setBusy(true);
    fail("");
    try {
      const selectedIds = selected.map((r) => r.id);
      const sources = db
        ? await loadPdfPhotoSources(db, selectedIds)
        : undefined;
      const images = await pdfPhotos(selectedIds, covers, sources, 10);
      const { createReel } = await import("./reel");
      const bytes = await createReel(
        [...images.values()].flat(),
        palette.cover,
      );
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
    } catch {
      fail(
        tr
          ? "GIF hazırlanamadı. Hazır fotoğraf içeren bir anı seç."
          : "Could not create GIF. Choose an entry with a ready photo.",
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
  async function output(share: boolean) {
    ask(false);
    fail("");
    setBusy(true);
    const w = Platform.OS === "web" ? window.open("", "_blank") : null;
    try {
      if (Platform.OS === "web" && !w) throw Error();
      if (w) w.opener = null;
      const selectedIds = selected.map((r) => r.id);
      const images = photos
        ? await pdfPhotos(
            selectedIds,
            covers,
            db ? await loadPdfPhotoSources(db, selectedIds) : undefined,
          )
        : undefined;
      const html = exportHtml(title, name, theme, selected, tr, images, layout);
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
        cause instanceof Error && cause.message === "pending photos"
          ? tr
            ? "Seçili anılardan birinin fotoğrafı hâlâ yükleniyor veya tarama bekliyor. Fotoğraf hazır olduğunda tekrar dene."
            : "A selected photo is still uploading or awaiting scanning. Try again once it is ready."
          : tr
            ? "PDF hazırlanamadı veya paylaşılamadı. Tekrar dene."
            : "The PDF could not be created or shared. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={s.stack}>
      <View
        style={{
          backgroundColor: palette.cover,
          padding: 22,
          gap: 10,
          borderRadius: 21,
        }}
      >
        {cover && (!preview || photos) && covers[cover.id] && (
          <Cover uri={covers[cover.id]} category={cover.category} height={97} />
        )}
        <Text style={{ color: palette.accent, fontWeight: "700" }}>
          {name} / {selected.length}
        </Text>
        <Text style={{ fontFamily: serif, fontSize: 28, color: palette.ink }}>
          {title}
        </Text>
      </View>
      {!preview ? (
        <>
          {chips(purposes, title, (i) => setTitle(purposes[i]))}
          <Field
            label={tr ? "Kapak başlığı" : "Cover title"}
            value={title}
            onChangeText={setTitle}
            maxLength={120}
          />
          <Text style={s.label}>{tr ? "PDF yerleşimi" : "PDF layout"}</Text>
          {chips(templates, templates[layouts.indexOf(layout)], (i) =>
            setLayout(layouts[i]),
          )}
          <Text style={s.label}>{tr ? "Renk teması" : "Color theme"}</Text>
          {chips(themes, themes[theme], style)}
          <Button
            primary={photos}
            text={
              (tr ? "Fotoğrafları ekle" : "Include photos") +
              " · " +
              (photos ? (tr ? "Açık" : "On") : tr ? "Kapalı" : "Off")
            }
            press={() => include(!photos)}
          />
          <Text style={s.heading}>
            {tr ? "Kayıtları seç" : "Select entries"}
          </Text>
          <Text style={s.meta}>
            {tr
              ? "İlk kayıt kapak olur. Metin değişiklikleri yalnızca bu çıktıyı etkiler."
              : "First entry is the cover. Edits apply to this export only."}
          </Text>
          {rows.map((x) => (
            <Pressable
              key={x.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: ids.includes(x.id) }}
              onPress={() =>
                select(
                  ids.includes(x.id)
                    ? ids.filter((id) => id !== x.id)
                    : [...ids, x.id],
                )
              }
              style={[s.card, s.row]}
            >
              <Text style={{ color: c.accent, fontSize: 20 }}>
                {ids.includes(x.id) ? ids.indexOf(x.id) + 1 : "○"}
              </Text>
              <Text style={[s.label, { flex: 1 }]}>{x.title}</Text>
            </Pressable>
          ))}
          {!rows.length && (
            <Text style={s.body}>
              {tr ? "Önce bir kayıt ekleyin." : "Add an entry first."}
            </Text>
          )}
        </>
      ) : null}
      {selected.map((r, i) => (
        <View key={r.id} style={s.card}>
          {preview ? (
            <>
              <Text style={s.heading}>{r.title}</Text>
              {photos && covers[r.id] && (
                <Cover uri={covers[r.id]} category={r.category} height={166} />
              )}
              <Text style={s.body}>{r.description}</Text>
              <Text style={s.meta}>{displayDate(r.event_date, tr)}</Text>
            </>
          ) : (
            <>
              <View style={s.wrap}>
                <Text style={s.label}>{i + 1}</Text>
                {i > 0 && (
                  <Button
                    text={tr ? "Yukarı" : "Up"}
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
                    text={tr ? "Kapak yap" : "Use as cover"}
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
                      ? tr
                        ? "Başlık"
                        : "Title"
                      : tr
                        ? "Açıklama"
                        : "Description"
                  }
                  multiline
                  value={r[k]}
                  onChangeText={(v) =>
                    change({ ...patch, [r.id]: { ...patch[r.id], [k]: v } })
                  }
                />
              ))}
            </>
          )}
        </View>
      ))}
      {preview && (
        <>
          <Text style={s.meta}>
            {photos
              ? tr
                ? "A4 · Renkli, fotoğraflı PDF"
                : "A4 · Color PDF with photos"
              : tr
                ? "A4 · Fotoğrafsız PDF"
                : "A4 · PDF without photos"}
          </Text>
          <Button
            primary
            text={tr ? "PDF oluştur / Yazdır" : "Create PDF / Print"}
            disabled={busy}
            press={() => output(false)}
          />
          {Platform.OS !== "web" && (
            <Button
              text={tr ? "PDF paylaş" : "Share PDF"}
              disabled={busy}
              press={() => ask(true)}
            />
          )}
        </>
      )}
      <Button
        primary={!preview}
        disabled={busy || !selected.length || !title.trim()}
        text={preview ? (tr ? "Düzenle" : "Edit") : tr ? "Önizleme" : "Preview"}
        press={() => show(!preview)}
      />
      <View style={s.wrap}>
        {!!db && (
          <Button
            disabled={busy || !selected.length || !title.trim()}
            text={tr ? "Portfolyolarıma kaydet" : "Save to my portfolios"}
            press={() => void savePortfolio()}
          />
        )}
        <Button
          disabled={busy || !selected.length}
          text={
            tr ? "Dikey GIF oluştur ve paylaş" : "Create and share portrait GIF"
          }
          press={() => void outputReel()}
        />
      </View>
      {error && <Text style={s.body}>{error}</Text>}
      <Sheet open={confirm} close={() => ask(false)}>
        <Text style={s.body}>
          {tr
            ? "Öğrenci adı ve seçilen kayıtlar PDF olarak cihaz dışına paylaşılabilir. Onaylıyor musunuz?"
            : "Share the student name and selected entries outside this device?"}
        </Text>
        <Button text={tr ? "Onayla" : "Confirm"} press={() => output(true)} />
        <Button text={tr ? "İptal" : "Cancel"} press={() => ask(false)} />
      </Sheet>
    </View>
  );
}
