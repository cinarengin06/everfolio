import { resume, type Checkpoint } from "./resume";
import * as secure from "expo-secure-store";
import { useState, useEffect } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  StyleSheet,
  Platform,
} from "react-native";
import { useTranslation } from "react-i18next";
import { randomUUID as nativeUUID } from "expo-crypto";
import { File, FileMode } from "expo-file-system";
import {
  getDocumentAsync,
  type DocumentPickerAsset,
} from "expo-document-picker";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Student, Moment } from "./auth";
import { dateValue, urlValue, fileKind } from "./captureRules";
function randomUUID() {
  if (Platform.OS !== "web") return nativeUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(
    bytes,
    (x, i) =>
      ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0"),
  ).join("");
}
type Item = {
  state?: Checkpoint;
  aid: string;
  file: DocumentPickerAsset;
  kind: string;
  nbytes: number;
};
type DB = SupabaseClient<Database>;
const native = Platform.OS !== "web";
type Pending = { mid: string; item: Item };
async function upload(
  db: DB,
  mid: string,
  item: Item,
  slot: string,
  progress: (n: number) => void,
) {
  const { aid, file, kind, nbytes } = item;
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session || !slot.endsWith(session.user.id)) throw Error("session");
  const { data: path } = await db
    .rpc("reserve_asset", { mid, aid, kind, nbytes })
    .throwOnError();
  if (path) {
    const state = (item.state ??= {});
    async function persist() {
      if (native)
        await secure.setItemAsync(
          slot,
          JSON.stringify({
            mid,
            item: {
              ...item,
              file: { name: "Upload", uri: file.uri, size: nbytes },
            },
          }),
        );
    }
    await persist();

    await resume({
      base: process.env.EXPO_PUBLIC_SUPABASE_URL!,
      token: session.access_token,
      key: path,
      mime: kind,
      size: nbytes,
      state,
      progress,
      persist,
      read: async (start, end) => {
        if (!native) return file.file!.slice(start, end).arrayBuffer();
        const handle = new File(file.uri).open(FileMode.ReadOnly);
        try {
          handle.offset = start;
          return (await handle.readBytes(end - start)).slice().buffer;
        } finally {
          handle.close();
        }
      },
    });
    const { data } = await db
      .rpc("finish_asset", { aid, object_key: path })
      .throwOnError();
    if (!["quarantine", "ready"].includes(data)) throw Error("upload");
  }
  if (native) await secure.deleteItemAsync(slot);
}
export function Capture({
  db,
  students,
  onDemo,
}: { students: Student[] } & (
  { db: DB; onDemo?: never } | { db: null; onDemo: (row: Moment) => void }
)) {
  const { i18n } = useTranslation();
  const l = (a: string, b: string) => (i18n.language === "tr" ? a : b);
  const [error, fail] = useState("");
  const family = students[0].family_id;
  const [slot, setSlot] = useState("");
  const [pending, setPending] = useState<Pending>();
  useEffect(() => {
    let active = true;
    async function init() {
      if (!db) return;
      const {
        data: { session },
      } = await db.auth.getSession();
      if (!session) return;
      const key = "ev.upload." + family + "." + session.user.id;
      const saved = native ? await secure.getItemAsync(key) : null;
      if (active) {
        setSlot(key);
        if (saved) setPending(JSON.parse(saved));
      }
    }
    init().catch(() => fail("Session unavailable"));
    return () => {
      active = false;
    };
  }, [family, db]);
  async function retry() {
    if (!pending || !db) return;
    wait("…");
    fail("");
    try {
      await upload(db, pending.mid, pending.item, slot, (n) => wait(n + "%"));
      setPending(undefined);
      tell(l("Ek tarama bekliyor.", "Attachment pending scan."));
    } catch {
      fail(
        l(
          "Yükleme tamamlanamadı. Dosya önbellekten silinmiş olabilir.",
          "Could not resume. The cached file may be missing.",
        ),
      );
    } finally {
      wait("");
    }
  }
  const [sid, choose] = useState("");
  const [values, set] = useState<Record<string, string>>({});
  const [files, attach] = useState<Item[]>([]);
  const [saved, lock] = useState<Moment>();
  const [busy, wait] = useState("");

  const [notice, tell] = useState("");
  const [category, select] = useState("memory");
  const v = (k: string) => values[k]?.trim() || "";
  function close() {
    if (native && saved && files[0]?.state)
      setPending({ mid: saved.id, item: files[0] });
    choose("");
    set({});
    attach([]);
    lock(undefined);
    select("memory");
    fail("");
  }
  function button(label: string, fn: () => void, active = false, key = label) {
    return (
      <Pressable
        key={key}
        accessibilityRole="button"
        disabled={!!busy}
        onPress={fn}
        style={[s.btn, active && { backgroundColor: "#226F6A" }]}
      >
        <Text
          style={{ color: active ? "white" : "#205F5A", fontWeight: "600" }}
        >
          {label}
        </Text>
      </Pressable>
    );
  }
  function input(key: string, label: string, maxLength = 160) {
    return (
      <View style={{ gap: 5 }}>
        <Text style={s.label}>{label}</Text>
        <TextInput
          style={s.input}
          editable={!busy}
          accessibilityLabel={label}
          multiline={key === "description"}
          maxLength={maxLength}
          value={values[key] ?? ""}
          onChangeText={(x) => set((prev) => ({ ...prev, [key]: x }))}
        />
      </View>
    );
  }
  async function pick() {
    wait(l("Dosya seçiliyor…", "Choosing files…"));
    fail("");
    try {
      const result = await getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
        base64: false,
      });
      if (!result.canceled)
        attach([
          ...files,
          ...result.assets.map((file) => {
            const nbytes = file.size ?? file.file?.size ?? 0;
            return {
              file,
              nbytes,
              kind: fileKind(file.name, nbytes),
              aid: randomUUID(),
            };
          }),
        ]);
    } catch {
      fail(
        l(
          "Dosya türünü ve boyutunu kontrol edin.",
          "Check the file type and size.",
        ),
      );
    } finally {
      wait("");
    }
  }
  async function save(status: string) {
    const date = dateValue.safeParse(v("date")),
      link = urlValue.safeParse(v("link"));
    if (!date.success || !link.success || !v("title")) {
      fail(
        l(
          "Başlığı, tarihi ve HTTPS bağlantısını kontrol edin.",
          "Check the title, date and HTTPS link.",
        ),
      );
      return;
    }
    wait(l("Kayıt saklanıyor…", "Saving…"));
    fail("");
    try {
      const row = saved ?? {
        id: randomUUID(),
        student_id: sid,
        title: v("title"),
        description: v("description"),
        event_date: date.data,
        link: link.data,
        category,
        status,
        grade: v("grade"),
        school_year: v("year"),
        tags: v("tags")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      };
      if (!db) {
        onDemo(row);
        close();
        return;
      }
      lock(row);
      const { error } = await db.from("moments").insert(row);
      if (error && error.code !== "23505") throw error;
      for (const [i, item] of files.entries()) {
        wait(
          l("Yükleniyor", "Uploading") + " " + (i + 1) + " / " + files.length,
        );
        await upload(db, row.id, item, slot, (n) =>
          wait(i + 1 + " / " + files.length + " · " + n + "%"),
        );
        attach((previous) => previous.filter((f) => f.aid !== item.aid));
      }
      tell(
        (row.status === "draft"
          ? l("Taslak kaydedildi.", "Draft saved.")
          : l("Aile arşivine kaydedildi.", "Saved to the family archive.")) +
          (files.length
            ? l(" Ekler tarama bekliyor.", " Attachments pending scan.")
            : ""),
      );
      close();
      setPending(undefined);
    } catch (e) {
      fail(
        (e as Error).message?.includes("quota_exceeded")
          ? l("Aile depolama kotası doldu.", "Family storage is full.")
          : l(
              "İşlem tamamlanamadı. Bağlantıyı kontrol edip tekrar deneyin.",
              "Could not finish. Check your connection and retry.",
            ),
      );
    } finally {
      wait("");
    }
  }
  if (db && !slot) return <Text>{error || "…"}</Text>;
  if (!sid && pending)
    return (
      <View>
        <Text>
          {error ||
            l("Yarım kalmış bir yüklemeniz var.", "An upload was interrupted.")}
        </Text>
        {button(busy || l("Yüklemeye devam et", "Resume upload"), retry, true)}
        {button(l("Yüklemeyi bırak", "Discard transfer"), async () => {
          await secure.deleteItemAsync(slot);
          setPending(undefined);
          fail("");
        })}
      </View>
    );
  if (!sid)
    return (
      <>
        {notice && (
          <Text accessibilityLiveRegion="polite" style={s.label}>
            {notice}
          </Text>
        )}
        {button(
          l("+ Anı ekle", "+ Add a memory"),
          () => {
            choose(students[0].id);
            tell("");
          },
          true,
        )}
      </>
    );
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ fontSize: 20, color: "#20354B", fontWeight: "700" }}>
        {l("Yeni anı", "New memory")}
      </Text>
      {!saved && (
        <>
          <View style={s.row}>
            {students.map((x) =>
              button(x.display_name, () => choose(x.id), sid === x.id, x.id),
            )}
          </View>
          {input("title", l("Başlık *", "Title *"))}
          <View style={s.row}>
            {Object.entries({
              memory: l("Anı", "Memory"),
              certificate: l("Belge", "Certificate"),
              project: l("Proje", "Project"),
              activity: l("Etkinlik", "Activity"),
            }).map(([k, label]) =>
              button(label, () => select(k), category === k),
            )}
          </View>
          {input("description", l("Hikâyesi", "Story"), 4000)}
          {input(
            "date",
            l(
              "Tarih · 2026, 2026-05 veya 2026-05-12",
              "Date · 2026, 2026-05 or 2026-05-12",
            ),
            10,
          )}
          {input("year", l("Eğitim yılı", "School year"), 20)}
          {input("grade", l("Sınıf", "Grade"), 32)}
          {input(
            "tags",
            l("Etiketler (virgülle ayırın)", "Tags (comma-separated)"),
          )}
          {input("link", l("Bağlantı (https://)", "Link (https://)"), 2048)}
          {db && (
            <>
              <Text style={s.label}>
                JPG, PNG, HEIC, WebP · 20 MB{"\n"}PDF, DOCX, PPTX · 30 MB{"\n"}
                MP4, MOV · 100 MB
              </Text>
              {button(l("+ Dosya seç", "+ Choose files"), pick)}
            </>
          )}
        </>
      )}
      {files.map((f) => (
        <View key={f.aid}>
          <Text>
            {f.file.name} · {(f.nbytes / 1e6).toFixed(2)} MB
          </Text>
          {!saved &&
            button(l("Kaldır", "Remove"), () =>
              attach(files.filter((x) => x !== f)),
            )}
        </View>
      ))}
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: "#922C29" }}>
          {error}
        </Text>
      )}
      {busy ? (
        <Text accessibilityLiveRegion="polite">{busy}</Text>
      ) : saved ? (
        button(l("Tekrar dene", "Retry"), () => save(saved.status), true)
      ) : (
        <>
          {button(
            l("Aile arşivine kaydet", "Save to family archive"),
            () => save("published"),
            true,
          )}
          {button(l("Taslak kaydet", "Save draft"), () => save("draft"))}
        </>
      )}
      {button(
        saved
          ? l("Kapat · Kaydedilenler kalır", "Close · Saved items remain")
          : l("Vazgeç", "Cancel"),
        close,
      )}
    </View>
  );
}
const s = StyleSheet.create({
  label: { color: "#20354B", fontSize: 15, lineHeight: 21 },
  btn: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "#E6F1ED",
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#72818B",
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: "#20354B",
  },
});
