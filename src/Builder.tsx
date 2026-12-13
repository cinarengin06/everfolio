import { useState } from "react";
import { View, Text, Platform, ScrollView, Pressable } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useTranslation } from "react-i18next";
import { Button, Field, Sheet, tokens, useDesign, serif } from "./design";
import type { Moment } from "./auth";
import { displayDate } from "./timeline";
import { Cover } from "./Media";
import { exportHtml } from "./exportHtml";
export function Builder({
  rows,
  name,
  covers,
}: {
  rows: Moment[];
  name: string;
  covers: Record<string, string | number>;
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
  const [title, setTitle] = useState(purposes[0]),
    [theme, style] = useState(0),
    [ids, select] = useState<string[]>([]),
    [preview, show] = useState(false),
    [patch, change] = useState<Record<string, Partial<Moment>>>({}),
    [confirm, ask] = useState(false),
    [error, fail] = useState(false);
  const selected = ids.flatMap((id) =>
    rows.filter((r) => r.id === id).map((r) => ({ ...r, ...patch[id] })),
  );
  const cover = selected[0];
  const templates = tr
    ? ["Editoryal", "Minimal", "Klasik"]
    : ["Editorial", "Minimal", "Classic"];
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
    fail(false);
    try {
      const html = exportHtml(title, name, theme, selected, tr);
      if (Platform.OS === "web") {
        const w = window.open("", "_blank");
        if (!w) throw Error();
        w.opener = null;
        w.document.write(html);
        w.document.close();
        w.focus();
        w.print();
      } else if (share) {
        const { uri } = await Print.printToFileAsync({ html });
        try {
          await Sharing.shareAsync(uri, { mimeType: "application/pdf" });
        } finally {
          const { File } = await import("expo-file-system");
          new File(uri).delete();
        }
      } else await Print.printAsync({ html });
    } catch {
      fail(true);
    }
  }
  return (
    <View style={s.stack}>
      <View
        style={{
          backgroundColor: [tokens.navy, "#475661", "#604B35"][theme],
          padding: 22,
          gap: 10,
          borderRadius: 21,
        }}
      >
        {cover && (
          <Cover uri={covers[cover.id]} category={cover.category} height={97} />
        )}
        <Text style={{ color: tokens.gold, fontWeight: "700" }}>
          {name} / {selected.length}
        </Text>
        <Text style={{ fontFamily: serif, fontSize: 28, color: "white" }}>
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
          />
          <Text style={s.label}>{tr ? "Tasarım şablonu" : "Template"}</Text>
          {chips(templates, templates[theme], style)}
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
            {tr
              ? "PDF yalnızca metin içerir. Fotoğraflar ve özel bağlantılar eklenmez."
              : "Text-only PDF. No photos or private links."}
          </Text>
          <Button
            primary
            text={tr ? "PDF oluştur / Yazdır" : "Create PDF / Print"}
            press={() => output(false)}
          />
          {Platform.OS !== "web" && (
            <Button
              text={tr ? "PDF paylaş" : "Share PDF"}
              press={() => ask(true)}
            />
          )}
        </>
      )}
      <Button
        primary={!preview}
        disabled={!selected.length || !title.trim()}
        text={preview ? (tr ? "Düzenle" : "Edit") : tr ? "Önizleme" : "Preview"}
        press={() => show(!preview)}
      />
      {error && (
        <Text style={s.body}>
          {tr
            ? "Çıktı açılamadı. Açılır pencere iznini kontrol edin."
            : "Export failed. Check pop-up permissions."}
        </Text>
      )}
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
