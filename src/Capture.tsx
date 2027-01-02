import { KeyboardTextInput } from "./KeyboardForm";
import { responsiveLayout } from "./responsive";
import { useEffectEvent, useState, useEffect, useRef } from "react";
import { currentLanguage, localize as l } from "./languages";
import type { IncomingFiles } from "./incomingFiles";
import { createVideoPlayer } from "expo-video";
import Plus from "lucide-react-native/icons/plus";
import Pencil from "lucide-react-native/icons/pencil";
import TypeIcon from "lucide-react-native/icons/type";
import Note from "lucide-react-native/icons/file-text";
import Paperclip from "lucide-react-native/icons/paperclip";
import {
  Image,
  ScrollView,
  TextInput,
  Pressable,
  Text,
  View,
  Platform,
  useWindowDimensions,
} from "react-native";
import { AttachmentGallery } from "./AttachmentGallery";
import { GradePicker } from "./GradePicker";

import X from "lucide-react-native/icons/x";

import { normalizeGrade } from "./grade";
import { CropPhoto } from "./CropPhoto";
import { localDate, MemoryDate } from "./MemoryDate";
import { media, suggest, visualDraft } from "./smart";

import Images from "lucide-react-native/icons/images";

import FolderOpen from "lucide-react-native/icons/folder-open";

import Camera from "lucide-react-native/icons/camera";
import { studentRecords } from "./profiles";
import { resume, type Checkpoint } from "./resume";
import * as secure from "expo-secure-store";

import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";
import * as Picker from "expo-image-picker";
import { useDesign, Field, Button, Sheet, Loading } from "./design";
import { Preview } from "./Media";
import { makeAssetPreview } from "./assetPreview";
import {
  matchingStudents,
  normalize,
  type Analysis,
  extra,
  duplicate,
  resultSchema,
} from "./intelligence";
import { useTranslation } from "react-i18next";
import { randomUUID as nativeUUID } from "expo-crypto";
import { File, FileMode, Paths } from "expo-file-system";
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
  replaces?: string;
  hash?: string;
  preview?: string;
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
  const preview = makeAssetPreview(item.preview ?? file.uri, kind);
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
  // The original upload should not wait indefinitely on an optional decoder.
  let cancelPreviewTimer = () => {};
  const jpeg = await Promise.race([
    preview,
    new Promise<undefined>((resolve) => {
      const timer = setTimeout(resolve, 5000);
      cancelPreviewTimer = () => clearTimeout(timer);
    }),
  ]);
  cancelPreviewTimer();
  if (jpeg) {
    // Optional until the preview migration is deployed; keep existing uploads compatible.
    try {
      await db.from("asset_previews").insert({ asset_id: aid, jpeg });
    } catch {
      // The original is already saved.
    }
  }
  if (item.replaces) {
    await db
      .rpc("replace_memory_photo", {
        mid,
        original: item.replaces,
        replacement: aid,
      })
      .throwOnError();
  }
  if (native) await secure.deleteItemAsync(slot);
}
async function videoSeconds(file: DocumentPickerAsset) {
  if (!native) {
    const el = document.createElement("video");
    const src = URL.createObjectURL(file.file!);
    try {
      return await new Promise<number>((resolve, reject) => {
        el.onloadedmetadata = () => resolve(el.duration);
        el.onerror = () => reject(Error("duration"));
        el.src = src;
      });
    } finally {
      URL.revokeObjectURL(src);
    }
  }
  const player = createVideoPlayer(file.uri);
  try {
    for (let i = 0; i < 80; i++) {
      if (player.duration > 0) return player.duration;
      if (player.status === "error") break;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw Error("duration");
  } finally {
    player.release();
  }
}
const types = [
  ["memory", "Anı", "Memory"],
  ["achievement", "Başarı", "Achievement"],
  ["project", "Proje", "Project"],
  ["activity", "Etkinlik", "Activity"],
  ["certificate", "Sertifika", "Certificate"],
];
export function Capture({
  incoming,
  activeTab,
  onNotice,
  onProgress,
  defaultCategory,
  db,
  students,
  initial,
  done,
  cancel,
  first = false,
  records = [],
  localPhotos = [],
}: {
  incoming?: IncomingFiles;
  activeTab?: boolean;
  onNotice?: (value: string) => void;
  onProgress?: (value: string) => void;
  defaultCategory?: string;
  students: Student[];
  db: DB | null;
  initial?: Moment;
  done: (
    row: Moment,
    files?: { uri: string; name: string; mime: string; replaces?: string }[],
  ) => void;
  cancel: () => void;
  first?: boolean;
  records?: Moment[];
  localPhotos?: { uri: string; name: string; mime: string }[];
}) {
  const { i18n } = useTranslation();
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
      tell(l("Ek yüklendi.", "Attachment uploaded."));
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
  const [sid, choose] = useState(initial?.student_id ?? students[0].id);
  const [values, set] = useState<Record<string, string>>(
    initial
      ? {
          ...initial.intelligence?.facts,
          title: initial.title,
          description: initial.description,
          date: initial.event_date ?? "",
          year: initial.school_year,
          grade: initial.grade,
          tags: initial.tags.join(", "),
          link: initial.link ?? "",
        }
      : { date: localDate() },
  );
  const [options, toggleOptions] = useState(false);
  const [files, attach] = useState<Item[]>([]);
  const [photos, setPhotos] = useState<
    { id: string; storage_key: string; mime: string; url?: string }[]
  >([]);
  const [removeAssets, setRemoveAssets] = useState<string[]>([]);
  const [crop, setCrop] = useState<{
    uri: string;
    item?: Item;
    original?: string;
  }>();
  const initialId = initial?.id;
  useEffect(() => {
    if (!initialId || !db) return;
    let active = true;
    void db
      .from("assets")
      .select("id,storage_key,mime")
      .eq("moment_id", initialId)
      .eq("status", "ready")
      .order("storage_key")
      .then(async ({ data, error }) => {
        if (error) {
          if (active)
            fail(l("Fotoğraflar yüklenemedi.", "Could not load photos."));
          return;
        }
        const items = await Promise.all(
          (data ?? []).map(async (photo) => ({
            ...photo,
            url: (
              await db.storage
                .from("everfolio")
                .createSignedUrl(photo.storage_key, 600)
            ).data?.signedUrl,
          })),
        );
        if (active) setPhotos(items);
      });
    return () => {
      active = false;
    };
  }, [db, initialId]);
  const [saved, lock] = useState<Moment>();
  const [formStarted, startForm] = useState(false);
  const [focusTitle, requestTitleFocus] = useState(false);
  const titleInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const pendingInsert = useRef<string | undefined>(undefined);
  const saving = useRef(false);
  const [busy, wait] = useState("");
  const [notice, tell] = useState("");
  const [category, select] = useState<string>(
    initial?.category ?? (defaultCategory || "memory"),
  );

  const [analysis, report] = useState<Analysis | undefined>(
    initial?.intelligence?.analysis,
  );
  const [consent, ask] = useState(false);
  const [merge, match] = useState("");
  const [confirmStudent, confirm] = useState(false);
  const [memory, remember] = useState<{ id: string; rows: Moment[] }>();
  const { s, c } = useDesign();
  const { width, fontScale } = useWindowDimensions();
  const density = responsiveLayout(width, fontScale);
  const tr = i18n.language === "tr";
  const job = useRef("");
  const [analyzing, indicate] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const configured = process.env.EXPO_PUBLIC_INTELLIGENCE_URL;
  // Never send a session token or a child's media over a plain LAN connection.
  const endpoint = configured?.startsWith("https://")
    ? configured
    : !native &&
        typeof window !== "undefined" &&
        window.location.protocol === "https:"
      ? "/intelligence"
      : "";
  useEffect(() => {
    if (!db || !sid) return;
    let active = true;
    db.from("moments")
      .select("*")
      .eq("student_id", sid)
      .then(({ data }) => {
        if (active && data) remember({ id: sid, rows: data });
      });
    return () => {
      active = false;
    };
  }, [db, sid]);
  useEffect(() => () => controller.current?.abort(), []);
  const profileGrade = normalizeGrade(
    students.find((student) => student.id === sid)?.grade,
  );
  const v = (k: string) =>
    k === "grade" ? (values.grade ?? profileGrade) : (values[k]?.trim() ?? "");

  function selectStudent(id: string) {
    if (id !== sid && !initial) {
      set((old) => {
        const next = { ...old };
        delete next.grade;
        return next;
      });
    }
    choose(id);
  }
  const hashes = files.map((x) => x.hash!);
  const loaded = memory?.id === sid ? memory.rows : undefined;
  const existing = studentRecords(loaded ?? records, sid);
  const duplicateRow = !initial
    ? duplicate(existing, v("title"), v("date"), hashes, v("event"))
    : undefined;
  const target =
    duplicateRow && duplicateRow.id === merge ? duplicateRow : undefined;
  const chunks = (k: string) =>
    v(k)
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  function field(k: string, label: string) {
    const meta = analysis?.fields[k];
    return (
      <View key={k} style={{ gap: 4 }}>
        {k === "title" || k === "description" ? (
          <View
            style={[
              s.row,
              {
                paddingHorizontal: 8,
                gap: 14,
                borderBottomWidth: 1,
                borderColor: c.line,
                paddingBottom: 9,
              },
            ]}
          >
            {k === "title" ? (
              <TypeIcon color={c.ink} size={21} />
            ) : (
              <Note color={c.ink} size={21} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={s.meta}>{label}</Text>
              <KeyboardTextInput
                ref={k === "title" ? titleInput : undefined}
                autoFocus={k === "title" && focusTitle}
                onFocus={k === "title" ? () => requestTitleFocus(false) : undefined}
                accessibilityLabel={label}
                editable={!busy}
                placeholder={
                  k === "title"
                    ? ""
                    : l("Anını yaz…", "Write your memory…")
                }
                placeholderTextColor={c.sub}
                maxLength={k === "title" ? 160 : 4000}
                multiline={k === "description"}
                style={[s.body, { padding: 0, minHeight: 36, color: c.ink }]}
                value={values[k] ?? ""}
                onChangeText={(text) => set((old) => ({ ...old, [k]: text }))}
              />
            </View>
          </View>
        ) : (
          <Field
            label={label}
            placeholder={
              k === "tags"
                ? l("Virgül ile ayırın", "Separate with commas")
                : undefined
            }
            value={k === "grade" ? v(k) : (values[k] ?? "")}
            editable={!busy}
            maxLength={k === "transcript" ? 10000 : 4000}
            multiline={["description", "summary", "transcript"].includes(k)}
            onChangeText={(x) => set((old) => ({ ...old, [k]: x }))}
          />
        )}
        {meta && (
          <Text style={s.meta}>
            {meta.value !== v(k)
              ? l("Düzenlendi", "Edited")
              : meta.origin === "extracted"
                ? l("İçerikten", "Extracted")
                : meta.origin === "inferred"
                  ? l("Çıkarım", "Inferred")
                  : l("Öneri", "Suggested")}
            {meta.value === v(k) && meta.sourceReference
              ? l(" · Kaynak ", " · Source ") +
                meta.sourceReference.replace(/\s*·\s*/g, " / ")
              : ""}
          </Text>
        )}
      </View>
    );
  }
  async function digest(file: DocumentPickerAsset, n: number) {
    const hash = sha256.create();
    const handle = native ? new File(file.uri).open(FileMode.ReadOnly) : null;
    try {
      for (let i = 0; i < n; i += 1048576) {
        const end = Math.min(n, i + 1048576);
        hash.update(
          handle
            ? await handle.readBytes(end - i)
            : new Uint8Array(await file.file!.slice(i, end).arrayBuffer()),
        );
      }
      return bytesToHex(hash.digest());
    } finally {
      handle?.close();
    }
  }
  const taking = useRef(false);
  useEffect(() => {
    if (activeTab) onNotice?.(error);
  }, [activeTab, error, onNotice]);
  useEffect(() => {
    if (activeTab) onProgress?.(busy);
    return () => onProgress?.("");
  }, [activeTab, busy, onProgress]);
  async function pick(source = "files") {
    fail("");
    wait(l("İçerik ekleniyor…", "Adding content…"));
    try {
      let picked: DocumentPickerAsset[] = [];
      if (source === "shared" && incoming) {
        if (incoming.resolvedSharedPayloads.length + files.length > 6)
          throw Error("file");
        for (const payload of incoming.resolvedSharedPayloads) {
          if (!payload.contentUri || payload.contentType === "website")
            throw Error("file");
          if ((payload.contentSize ?? 0) > 100000000) throw Error("large");
          const original = new File(payload.contentUri);
          const sourceName = payload.originalName || original.name;
          const name = sourceName.includes(".") ? sourceName : original.name;
          const ext = name.split(".").pop()?.toLowerCase();
          if (!ext || !/^\w{1,8}$/.test(ext)) throw Error("file");
          const destination = new File(Paths.cache, randomUUID() + "." + ext);
          original.copy(destination);
          picked.push({
            name,
            uri: destination.uri,
            size: destination.size,
            lastModified: destination.modificationTime ?? 0,
            mimeType: payload.contentMimeType ?? undefined,
          });
        }
      } else if (source === "files" || source === "audio") {
        const result = await getDocumentAsync({
          type: source === "audio" ? "audio/*" : "*/*",
          multiple: true,
          copyToCacheDirectory: true,
          base64: false,
        });
        if (!result.canceled) picked = result.assets;
      } else {
        if (
          native &&
          source === "camera" &&
          !(await Picker.requestCameraPermissionsAsync()).granted
        )
          throw Error();
        const r =
          source === "camera"
            ? await Picker.launchCameraAsync({
                mediaTypes: ["images", "videos"],
              })
            : await Picker.launchImageLibraryAsync({
                mediaTypes: ["images", "videos"],
                allowsMultipleSelection: true,
              });
        if (
          r.assets?.some((x) => x.type === "video" && (x.duration ?? 0) > 30000)
        )
          throw Error("long");
        picked = (r.assets ?? []).map((x) => ({
          lastModified: Date.now(),
          name:
            x.type === "video"
              ? "video." +
                (x.mimeType === "video/quicktime"
                  ? "mov"
                  : x.mimeType === "video/mp4"
                    ? "mp4"
                    : x.mimeType === "video/webm"
                      ? "webm"
                      : x.uri.toLowerCase().endsWith(".mov")
                        ? "mov"
                        : "mp4")
              : (x.fileName ?? x.uri.split("/").pop()!),
          uri: x.uri,
          size: x.fileSize ?? x.file?.size,
          file: x.file,
          mimeType: x.mimeType,
        }));
      }
      const next = [...files];
      for (const file of picked) {
        const nbytes =
          file.size ??
          (native ? new File(file.uri).size : file.file?.size) ??
          0;
        if (nbytes > 100000000) throw Error("large");
        if (/\.(heic|png|jpg|jpeg|webp)$/i.test(file.name) && nbytes > 20000000)
          throw Error("large");
        if (/\.(pptx|pdf|docx)$/i.test(file.name) && nbytes > 30000000)
          throw Error("large");
        const kind = fileKind(file.name, nbytes);
        if (kind.startsWith("video/")) {
          const seconds = await videoSeconds(file);
          if (!Number.isFinite(seconds) || seconds <= 0)
            throw Error("duration");
          if (seconds > 30) throw Error("long");
        }
        const hash = await digest(file, nbytes);
        if (next.some((x) => x.hash === hash)) {
          tell(l("Aynı dosya bir kez eklendi.", "Duplicate file skipped."));
          continue;
        }
        next.push({
          hash,
          file,
          nbytes,
          kind,
          aid: randomUUID(),
          preview: native ? file.uri : URL.createObjectURL(file.file!),
        });
      }
      if (
        next.length > 6 ||
        next.reduce((sum, x) => sum + x.nbytes, 0) > 160000000
      )
        throw Error();
      attach(next);
      if (next.length) startForm(true);
      if (
        source === "camera" &&
        media &&
        !initial &&
        next.at(-1)?.kind.startsWith("image/")
      )
        await localDraft(next.slice(-1));
    } catch (e) {
      const reason = e instanceof Error ? e.message : "";
      fail(
        reason === "long"
          ? l(
              "Video eklenemedi. En fazla 30 saniyelik bir video seç.",
              "Video too long. Choose up to 30 seconds.",
            )
          : reason === "large"
            ? l(
                "Dosya yüklenemedi. Fotoğraf en fazla 20 MB, belge 30 MB, video ve ses 100 MB olabilir.",
                "Upload failed. Photos up to 20 MB, documents 30 MB, video and audio 100 MB.",
              )
            : reason === "duration"
              ? l(
                  "Video süresi okunamadı. MP4 veya MOV seç.",
                  "Cannot read duration. Select MP4 or MOV.",
                )
              : l(
                  "Dosya türünü ve boyutunu kontrol edin. En fazla 6 dosya, toplam 160 MB.",
                  "Check file type and size. Up to 6 files, 160 MB total.",
                ),
      );
    } finally {
      wait("");
    }
  }
  const importSharedFiles = useEffectEvent(async () => {
    if (!incoming || taking.current || !incoming.resolvedSharedPayloads.length)
      return;
    taking.current = true;
    try {
      await pick("shared");
    } finally {
      incoming.clearSharedPayloads();
      taking.current = false;
    }
  });
  const hasSharedFiles = !!incoming?.resolvedSharedPayloads.length;
  useEffect(() => {
    if (
      activeTab &&
      !initial &&
      !saved &&
      !pending &&
      !busy &&
      slot &&
      hasSharedFiles
    )
      void importSharedFiles();
  }, [activeTab, initial, saved, pending, busy, slot, hasSharedFiles]);
  async function editPhoto(id: string, storageKey: string) {
    if (!db || busy) return;
    wait(l("Fotoğraf açılıyor…", "Opening photo…"));
    fail("");
    try {
      const { data } = await db.storage
        .from("everfolio")
        .createSignedUrl(storageKey, 600);
      if (!data?.signedUrl) throw Error();
      setCrop({ uri: data.signedUrl, original: id });
    } catch {
      fail(l("Fotoğraf açılamadı.", "Could not open the photo."));
    } finally {
      wait("");
    }
  }
  async function applyCrop(uri: string) {
    if (!crop) return;
    const old = crop.item;
    const name = (old?.file.name.replace(/\.[^.]+$/, "") ?? "photo") + ".jpg";
    const webFile = native
      ? undefined
      : new globalThis.File([await (await fetch(uri)).blob()], name, {
          type: "image/jpeg",
        });
    const nbytes = webFile?.size ?? new File(uri).size ?? 0;
    const kind = fileKind(name, nbytes);
    const file: DocumentPickerAsset = {
      uri,
      name,
      size: nbytes,
      lastModified: webFile?.lastModified ?? Date.now(),
      file: webFile,
      mimeType: kind,
    };
    const hash = await digest(file, nbytes);
    const other = files.filter(
      (x) =>
        x.aid !== old?.aid && (!crop.original || x.replaces !== crop.original),
    );
    if (
      other.length >= 6 ||
      other.reduce((sum, x) => sum + x.nbytes, nbytes) > 160000000
    )
      throw Error();
    if (old && !native && old.preview) URL.revokeObjectURL(old.preview);
    attach([
      ...other,
      {
        aid: randomUUID(),
        file,
        nbytes,
        kind,
        hash,
        replaces: crop.original ?? old?.replaces,
        preview: native ? uri : URL.createObjectURL(webFile!),
      },
    ]);
    setCrop(undefined);
  }
  async function headers() {
    const token = (await db?.auth.getSession())?.data.session?.access_token;
    if (!token) throw Error();
    return { Authorization: "Bearer " + token };
  }
  async function purge() {
    const id = job.current;
    job.current = "";
    if (id)
      try {
        await fetch(endpoint + "/" + id, {
          method: "DELETE",
          headers: await headers(),
        });
      } catch {
        /* Server TTL also applies. */
      }
  }
  function finish() {
    void purge();
    if (!native)
      files.forEach((x) => x.preview && URL.revokeObjectURL(x.preview));
  }
  async function localDraft(inputs = files) {
    if (busy) return;
    wait(l("Cihazda okunuyor…", "Reading on device…"));
    fail("");
    try {
      const parts: string[] = [],
        labels: string[] = [];
      for (const item of inputs) {
        if (
          media &&
          (item.kind.startsWith("image/") || item.kind === "application/pdf")
        ) {
          if (item.kind.startsWith("image/"))
            labels.push(...(await media.labels(item.file.uri).catch(() => [])));
          try {
            parts.push(await media.recognize(item.file.uri));
          } catch {
            /* editable fallback */
          }
        }
      }
      const text = parts.join("\n").trim();
      const source =
        text ||
        [
          v("title"),
          v("description"),
          ...inputs.map((f) =>
            f.file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
          ),
        ]
          .filter(Boolean)
          .join("\n");
      const { certificate, ...fields } = suggest(source, tr);
      const visual = visualDraft(labels, tr);
      if (visual && !text) Object.assign(fields, visual);
      else if (visual)
        fields.tags = [visual.tags, fields.tags].filter(Boolean).join(", ");
      if (certificate && !initial) select("certificate");
      set((old) => ({
        ...old,
        ...Object.fromEntries(
          Object.entries(fields).filter(
            ([k, value]) =>
              k !== "grade" &&
              value &&
              (k === "date"
                ? value.length === 10 && old[k] === localDate()
                : !old[k]?.trim()),
          ),
        ),
      }));

      tell(
        text || visual
          ? l(
              "İçerik cihazda analiz edildi. Önerileri kaydetmeden önce kontrol et.",
              "Analyzed on device. Check suggestions before saving.",
            )
          : l(
              "Metinden ve dosya adından öneriler hazırlandı.",
              "Suggestions from text and filenames.",
            ),
      );
    } finally {
      wait("");
    }
  }
  async function analyze() {
    ask(false);
    fail("");
    tell("");
    const ctrl = new AbortController();
    controller.current = ctrl;
    indicate(true);
    const signal = ctrl.signal;
    try {
      wait(l("İçeriğiniz yükleniyor…", "Uploading…"));
      let result: Analysis;
      if (!db) {
        result = resultSchema.parse(require("../public/sample-analysis.json"));
      } else {
        if (!endpoint) throw Error();
        const body = new FormData();
        for (const item of files) {
          if (native)
            body.append("files", {
              uri: item.file.uri,
              name: "file." + item.file.name.split(".").pop(),
              type: item.kind,
            } as unknown as Blob);
          else body.append("files", item.file.file!, "file");
        }
        await purge();
        const req = await fetch(
          endpoint +
            "?consent=true&lang=" +
            currentLanguage() +
            "&retry=" +
            !!analysis,
          { method: "POST", headers: await headers(), body, signal },
        );
        if (!req.ok) throw Error();
        const id = (await req.json()).id;
        if (!/^[a-zA-Z0-9_-]{12,64}$/.test(id)) throw Error();
        job.current = id;
        let n = 0;
        while (true) {
          if (signal.aborted || n++ > 360) throw Error();
          const res = await fetch(endpoint + "/" + id, {
            headers: await headers(),
            signal,
          });
          if (!res.ok) throw Error();
          const state = await res.json();
          if (state.status === "failed") throw Error();
          if (state.status === "ready") {
            result = resultSchema.parse(state.result);
            break;
          }
          wait(
            (state.status === "preparing"
              ? l(
                  "Portfolyo bilgilerinizi hazırlıyoruz",
                  "Preparing your portfolio",
                )
              : l(
                  "İçeriğinizi anlamlandırıyoruz",
                  "Understanding your files",
                )) +
              " · %" +
              state.progress,
          );
          await new Promise((r) => setTimeout(r, 2500));
        }
      }
      const f = result.fields,
        matches = matchingStudents(students, f.student?.value ?? "");
      const student = matches.length === 1 ? matches[0] : undefined;
      if (student) selectStudent(student.id);
      confirm(
        (students.length > 1 || !!f.student) &&
          (!student ||
            normalize(student.display_name) !== normalize(f.student.value)),
      );
      report(result);
      select(
        [
          "certificate",
          "project",
          "activity",
          "achievement",
          "memory",
        ].includes(f.category?.value)
          ? f.category.value
          : "memory",
      );
      set((old) => ({
        ...old,
        ...Object.fromEntries(
          Object.entries(f)
            .filter(
              ([key]) => key !== "student" && key !== "date" && key !== "grade",
            )
            .map(([key, field]) => [key, field.value]),
        ),
      }));

      tell(l("Anı önerileri hazır.", "Memory suggestions are ready."));
    } catch {
      if (!signal.aborted)
        fail(
          l(
            "Analiz tamamlanamadı. Tekrar deneyin veya elle devam edin.",
            "Analysis failed. Retry or continue manually.",
          ),
        );
    } finally {
      indicate(false);
      wait("");
    }
  }
  async function save() {
    if (saving.current) return;
    const rawDate = v("date");
    const date = dateValue.safeParse(rawDate),
      link = urlValue.safeParse(v("link"));
    if (
      !target &&
      (!date.success ||
        !/^\d{4}-\d{2}-\d{2}$/.test(rawDate) ||
        !link.success ||
        !v("title") ||
        confirmStudent)
    ) {
      fail(
        l(
          "Öğrenciyi, başlığı ve tarihi kontrol edin.",
          "Check student, title and date.",
        ),
      );
      return;
    }
    saving.current = true;
    let persisted = !!saved || !!target;
    wait(l("Anınız oluşturuluyor…", "Creating your memory…"));
    fail("");
    try {
      const facts = Object.fromEntries(
        [...Object.keys(extra), "skills"]
          .filter((k) => v(k))
          .map((k) => [k, v(k)]),
      );
      let row: Moment = saved ??
        target ?? {
          id: initial?.id ?? (pendingInsert.current ??= randomUUID()),
          student_id: sid,
          title: v("title"),
          description: v("description"),
          event_date: date.data ?? null,
          link: link.data ?? null,
          category,
          status: "published",
          grade: normalizeGrade(v("grade")),
          school_year: v("year") || rawDate.slice(0, 4),
          tags: [
            ...new Set([
              l(
                types.find(([key]) => key === category)?.[1] ?? category,
                types.find(([key]) => key === category)?.[2] ?? category,
              ),
              ...chunks("tags").filter(
                (t) =>
                  !types.some(
                    ([, a, b]) => a === t || b === t || l(a, b) === t,
                  ),
              ),
            ]),
          ].slice(0, 20),
          intelligence: {
            facts,
            analysis: analysis
              ? {
                  ...analysis,
                  fields: Object.fromEntries(
                    Object.entries(analysis.fields).filter(
                      ([k, meta]) =>
                        k !== "student" &&
                        (k === "category" ? category : v(k)) === meta.value,
                    ),
                  ),
                }
              : undefined,
            hashes: initial?.intelligence?.hashes ?? [],
          },
        };
      if (!db) {
        done(
          row,
          files.map((x) => ({
            uri: x.preview!,
            name: x.file.name,
            mime: x.kind,
            replaces: x.replaces,
          })),
        );
        return;
      }
      if (!saved) {
        if (initial) {
          const { id, student_id, ...patch } = row;
          const update = (values: typeof patch) =>
            db
              .from("moments")
              .update(values)
              .eq("id", id)
              .eq("student_id", student_id)
              .select("id")
              .single();
          const result = await update(patch);
          if (result.error) {
            if (
              patch.category !== "achievement" ||
              result.error.code !== "23514"
            )
              throw result.error;
            const retry = await update({ ...patch, category: "certificate" });
            if (retry.error) throw retry.error;
          }
        } else if (!target) {
          let { error } = await db.from("moments").insert(row);
          if (error?.code === "23514" && row.category === "achievement") {
            ({ error } = await db
              .from("moments")
              .insert({ ...row, category: "certificate" }));
          }
          if (error) {
            if (error.code !== "23505") throw error;
            // A previous request may have committed before its response was lost.
            const { data: existingRow } = await db
              .from("moments")
              .select("*")
              .eq("id", row.id)
              .eq("student_id", row.student_id)
              .single()
              .throwOnError();
            if (
              existingRow.title !== row.title ||
              existingRow.description !== row.description ||
              existingRow.event_date !== row.event_date
            )
              throw error;
          }
        }
        persisted = true;
        if (files.length) lock(row);
      }
      if (files.length) {
        const known = new Set(row.intelligence?.hashes ?? []);
        for (const file of files) {
          if (!file.replaces && known.has(file.hash!)) continue;
          await upload(db, row.id, file, slot, (n) =>
            wait(l("Yükleniyor ", "Uploading ") + n + "%"),
          );
          known.add(file.hash!);
        }
        if (files.length) {
          const info = {
            ...row.intelligence,
            facts: row.intelligence?.facts ?? {},
            hashes: [...known],
          };
          await db
            .from("moments")
            .update({ intelligence: info })
            .eq("id", row.id)
            .select("id")
            .single()
            .throwOnError();
          if (!target) row = { ...row, intelligence: info };
        }
      }
      if (removeAssets.length && initial) {
        wait(l("Seçilen ekler kaldırılıyor…", "Removing selected attachments…"));
        for (const aid of removeAssets) {
          await db.rpc("remove_memory_asset", {mid: row.id, aid}).throwOnError();
          setRemoveAssets(old => old.filter(id => id !== aid));
          setPhotos(old => old.filter(asset => asset.id !== aid));
        }
      }
      finish();
      done(row);
    } catch (e) {
      const err = e as { code?: string; message?: string };
      const detail =
        err.message === "too_large"
          ? l(
              "Dosya sunucunun boyut sınırını aşıyor. Daha küçük bir dosya seç.",
              "File exceeds the server limit. Choose a smaller file.",
            )
          : err.message?.includes("quota_exceeded")
            ? l("Aile kotası doldu.", "Family quota exceeded.")
            : err.message?.includes("moments_event_date_check") ||
                err.code === "22008"
              ? l(
                  "Takvimden geçerli bir tarih seçin.",
                  "Choose a valid date from the calendar.",
                )
              : err.code === "42501"
                ? l("Bu işlem için erişim izni yok.", "Permission denied.")
                : err.code === "23505"
                  ? l(
                      "Bu anı daha önce kaydedilmiş olabilir. Eklediklerim bölümünü kontrol edin.",
                      "This memory may already be saved. Check the timeline.",
                    )
                  : l(
                      "Bağlantınızı kontrol edip tekrar deneyin.",
                      "Check your connection and retry.",
                    );
      fail(
        (persisted
          ? l(
              "Anı kaydedildi ancak dosya yüklenemedi. ",
              "Memory saved. Attachments incomplete. ",
            )
          : l("Anı kaydedilemedi. ", "Could not save memory. ")) + detail,
      );
    } finally {
      saving.current = false;
      wait("");
    }
  }
  function chips(k: string, label: string) {
    return (
      <View style={s.stack}>
        {field(k, label)}
        <View style={s.wrap}>
          {chunks(k).map((t, i) => (
            <Button
              key={i}
              text={t + " ×"}
              press={() =>
                set({
                  ...values,
                  [k]: chunks(k)
                    .filter((_, j) => j !== i)
                    .join(", "),
                })
              }
            />
          ))}
        </View>
      </View>
    );
  }
  const showForm = !!initial || formStarted || !!analysis || files.length > 0;
  const previews = [
    ...photos.flatMap((photo) =>
      photo.url && photo.mime.startsWith("image/") && !removeAssets.includes(photo.id) && !files.some((file) => file.replaces === photo.id)
        ? [photo.url]
        : [],
    ),
    ...localPhotos.flatMap((photo) =>
      photo.mime.startsWith("image/") &&
      !files.some((file) => file.replaces === photo.uri)
        ? [photo.uri]
        : [],
    ),
    ...files.flatMap((file) =>
      file.preview && file.kind.startsWith("image/") ? [file.preview] : [],
    ),
  ];
  if (db && !slot) return <Text style={s.body}>{error || "…"}</Text>;
  if (!initial && pending)
    return (
      <View style={s.stack}>
        <Text style={s.body}>
          {error || busy || l("Yarım kalan yükleme", "Pending upload")}
        </Text>
        <Button
          disabled={!!busy}
          text={l("Devam et", "Resume")}
          press={retry}
        />
        <Button
          disabled={!!busy}
          text={l("Vazgeç", "Discard")}
          press={async () => {
            await secure.deleteItemAsync(slot);
            setPending(undefined);
          }}
        />
      </View>
    );
  return (
    <View style={s.stack}>
      <View style={[s.row, { justifyContent: "center", minHeight: 48, paddingHorizontal: 48 }]}>
        {(!first || !!saved) && (!busy || (!!analyzing && !saved)) && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={l("İptal", "Cancel")}
            style={{
              position: "absolute",
              left: 0,
              height: 48,
              width: 44,
              justifyContent: "center",
            }}
            onPress={() => {
              controller.current?.abort();
              finish();
              cancel();
            }}
          >
            <X size={26} color={c.ink} />
          </Pressable>
        )}
        <Text style={[s.title, { flex: 1, minWidth: 0, textAlign: "center" }]}>
          {initial
            ? l("Kaydı düzenle", "Edit entry")
            : l("Anı ekle", "Add memory")}
        </Text>
      </View>
      {!saved && !busy && (initial || !files.length) && (
        <View style={{ gap: 12 }}>
          {!initial && (
            <View style={{ gap: 6, paddingHorizontal: 6 }}>
              <Text style={[s.heading, { textAlign: "center", fontSize: 21 }]}>
                {l("Anılarını ekleyerek portfolyonu hazırla!", "Add memories to build your portfolio!")}
              </Text>
              <Text style={[s.meta, { textAlign: "center", lineHeight: 20 }]}>
                {l("Kaydettiğin anıları Portfolyolarım’da bir araya getirebilirsin.", "Bring your saved memories together in My Portfolios.")}
              </Text>
            </View>
          )}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 9 }}>
            {([
              [Images, l("Fotoğraf veya video", "Photo or video"), "#FFE1D8", "#A43E26", "gallery"],
              [FolderOpen, l("Belge seç", "Choose document"), "#DDEBFF", "#305D96", "files"],
              [Camera, l("Kamera", "Camera"), "#D7F2E6", "#186849", "camera"],
              [Pencil, l("Elle yaz", "Write manually"), "#EEE4FF", "#7041A2", "manual"],
            ] as const).map(([Icon, label, backgroundColor, color, action]) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                onPress={() => {
                  if (action !== "manual") { void pick(action); return; }
                  if (titleInput.current) titleInput.current.focus();
                  else { requestTitleFocus(true); startForm(true); }
                }}
                style={({ pressed }) => ({
                  flexBasis: density.stackCapture ? "100%" : "46%", flexGrow: 1, minWidth: 0, flexDirection: "row",
                  alignItems: "center", gap: 8, minHeight: 62, padding: 9,
                  backgroundColor: c.card, borderRadius: 16,
                  borderColor: c.line, borderWidth: 1, opacity: pressed ? 0.65 : 1,
                })}
              >
                <View style={{ backgroundColor, width: 34, height: 34, borderRadius: 12,
                  alignItems: "center", justifyContent: "center" }}>
                  <Icon size={19} color={color} />
                </View>
                <Text style={[s.label, { flex: 1, minWidth: 0, fontSize: 15 }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
          {!db && (
            <Text style={s.meta}>
              {l(
                "Demo · Ekler yalnızca bu oturumda kalır. Kalıcı kayıt için giriş yapın.",
                "Demo · Attachments last for this session. Sign in to keep them.",
              )}
            </Text>
          )}
          {!db && !initial && !first && !files.length && (
            <Button
              text={l("Örnek belgeyi incele", "Review sample")}
              press={analyze}
            />
          )}
        </View>
      )}
      {!db && analysis && (
        <View style={s.card}>
          <Text style={s.label}>
            {l("Robotik atölyesi", "Robotics workshop")}
          </Text>
          <Text style={s.meta}>
            {l("Katılım belgesi", "Certificate of Participation")} · Deniz ·
            2026-05-15 · {l("STEM Kulübü", "STEM Club")}
          </Text>
        </View>
      )}
      {crop && (
        <CropPhoto
          uri={crop.uri}
          tr={tr}
          close={() => setCrop(undefined)}
          save={applyCrop}
        />
      )}
      <AttachmentGallery
        strip={
          !initial && files.length > 0 && !busy && !saved
            ? (index, move) => (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, paddingVertical: 6 }}
                  keyboardShouldPersistTaps="handled"
                >
                  {files.map((file, i) => (
                    <Pressable
                      key={file.aid}
                      accessibilityLabel={file.file.name}
                      accessibilityRole="button"
                      accessibilityState={{ selected: i === index }}
                      onPress={() => move(i)}
                      style={{
                        borderWidth: 2,
                        borderRadius: 10,
                        borderColor: i === index ? "#FF6F61" : c.line,
                        padding: 2,
                        width: 62,
                        height: 60,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {file.kind.startsWith("image/") ? (
                        <Image
                          source={{ uri: file.preview }}
                          style={{ width: 54, height: 52, borderRadius: 6 }}
                        />
                      ) : (
                        <Text style={s.label}>{i + 1}</Text>
                      )}
                    </Pressable>
                  ))}
                  {(
                    [
                      [Plus, "gallery", l("Ekle", "Add")],
                      [Paperclip, "files", l("Dosya", "File")],
                      [Camera, "camera", l("Kamera", "Camera")],
                    ] as const
                  ).map(([Icon, source, name]) => (
                    <Pressable
                      key={source}
                      accessibilityLabel={name}
                      accessibilityRole="button"
                      onPress={() => void pick(source)}
                      style={{
                        height: 60,
                        minWidth: 62,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: c.line,
                        borderStyle: source === "gallery" ? "dashed" : "solid",
                        justifyContent: "center",
                        alignItems: "center",
                        gap: 2,
                      }}
                    >
                      <Icon size={21} color={c.ink} />
                      {source !== "gallery" && (
                        <Text style={s.meta}>{name}</Text>
                      )}
                    </Pressable>
                  ))}
                </ScrollView>
              )
            : undefined
        }
      >
        {!saved &&
          !busy &&
          photos
            .filter(
              (photo) => !files.some((file) => file.replaces === photo.id),
            )
            .map((photo, index) => (
              <View key={photo.id} style={s.card}>
                {removeAssets.includes(photo.id) ? <>
                  <Text style={s.meta}>{l("Kaydettiğinde bu ek kaldırılacak. Bu eki içeren mevcut yayın ve paylaşım bağlantıları kapanır.", "This attachment will be removed when you save. Existing publications and links containing it will close.")}</Text>
                  <Button text={l("Geri al", "Undo")} press={() => setRemoveAssets(old => old.filter(id => id !== photo.id))} />
                </> : <>
                {!!photo.url && (
                  <Preview
                    photos={previews}
                    name={photo.mime.startsWith("image/") ? l("Fotoğraf", "Photo") : l("Ek dosya", "Attachment")}
                    uri={photo.url}
                    mime={photo.mime}
                  />
                )}
                {photo.mime.startsWith("image/") && <Button
                  icon={Pencil}
                  text={l("Düzenle", "Edit")}
                  accessibilityLabel={
                    l("Fotoğrafı düzenle", "Edit photo") + " " + (index + 1)
                  }
                  press={() => void editPhoto(photo.id, photo.storage_key)}
                />}
                <Button icon={X} text={l("Eki kaldır", "Remove attachment")} press={() => setRemoveAssets(old => [...old, photo.id])} />
                </>}
              </View>
            ))}
        {!db &&
          !saved &&
          !busy &&
          localPhotos
            .filter(
              (photo) =>
                photo.mime.startsWith("image/") &&
                !files.some((file) => file.replaces === photo.uri),
            )
            .map((photo) => (
              <View style={s.card} key={photo.uri}>
                <Preview photos={previews} {...photo} />
                <Button
                  icon={Pencil}
                  text={l("Düzenle", "Edit")}
                  press={() => setCrop({ uri: photo.uri, original: photo.uri })}
                />
              </View>
            ))}
        {files.map((x, i) => (
          <View
            key={x.aid}
            style={{
              paddingTop: x.kind.startsWith("image/") || saved || busy ? 0 : 60,
            }}
          >
            <Preview
              photos={previews}
              name={x.file.name}
              uri={x.preview!}
              mime={x.kind}
            />
            {!saved && !busy && (
              <View style={[s.row, { position: "absolute", right: 8, top: 8 }]}>
                {x.kind.startsWith("image/") && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={l("Düzenle", "Edit")}
                    style={{
                      padding: 11,
                      borderRadius: 22,
                      backgroundColor: "#091829B0",
                    }}
                    onPress={() => setCrop({ uri: x.preview!, item: x })}
                  >
                    <Pencil color="white" size={21} />
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={l("Kaldır", "Remove")}
                  style={{
                    padding: 11,
                    borderRadius: 22,
                    backgroundColor: "#091829B0",
                  }}
                  onPress={() => {
                    if (!native) URL.revokeObjectURL(x.preview!);
                    attach(files.filter((_, j) => j !== i));
                  }}
                >
                  <X color="white" size={21} />
                </Pressable>
              </View>
            )}
          </View>
        ))}
      </AttachmentGallery>
      {files.length > 1 && (
        <Text style={s.meta}>
          {l(
            "Bu dosyalar tek bir anı olarak kaydedilecek.",
            "These files will form one entry.",
          )}
        </Text>
      )}
      {!onProgress && !!busy && <Loading label={busy} />}
      {!!notice && (
        <Text
          style={[
            s.label,
            {
              backgroundColor: c.soft,
              padding: 16,
              borderRadius: 14,
              overflow: "hidden",
            },
          ]}
        >
          {notice}
        </Text>
      )}
      {!!error && !!saved && (
        <Text accessibilityRole="alert" style={{ color: c.danger }}>
          {error}
        </Text>
      )}
      {showForm && !busy && !saved && (
        <>
          {analysis?.partial && (
            <Text style={s.meta}>
              {l(
                "Örneklenmiş içerik. Eksik bölümleri kontrol edin.",
                "Sampled content. Review missing details.",
              )}
            </Text>
          )}
          {!initial && ((!first && students.length > 1) || confirmStudent) && (
            <>
              <Text style={s.label}>
                {confirmStudent
                  ? l("Öğrenciyi doğrulayın", "Confirm student")
                  : l("Çocuklarım", "My children")}
              </Text>
              <View style={s.wrap}>
                {students.map((x) => (
                  <Button
                    key={x.id}
                    primary={!confirmStudent && sid === x.id}
                    text={x.display_name}
                    press={() => {
                      selectStudent(x.id);
                      confirm(false);
                      match("");
                    }}
                  />
                ))}
              </View>
            </>
          )}
          <View style={s.wrap}>
            {types.map(([id, a, b]) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: category === id }}
                onPress={() => select(id)}
                style={{
                  borderRadius: 18,
                  paddingHorizontal: 10,
                  paddingVertical: 10,
                  minHeight: 48,
                  maxWidth: "100%",
                  flexShrink: 1,
                  justifyContent: "center",
                  backgroundColor: category === id ? "#FF9764" : c.soft,
                }}
              >
                <Text
                  style={[
                    s.label,
                    {
                      fontSize: 14,
                      color: category === id ? "#102A48" : c.ink,
                    },
                  ]}
                >
                  {l(a, b)}
                </Text>
              </Pressable>
            ))}
          </View>
          {field("title", l("Başlık", "Title"))}
          {field("description", l("Açıklama", "Description"))}
          <MemoryDate
            value={v("date")}
            tr={tr}
            change={(date) => set((old) => ({ ...old, date }))}
          />
          <GradePicker
            tr={tr}
            disabled={!!busy}
            value={v("grade")}
            change={(grade) => set((old) => ({ ...old, grade }))}
          />
          <Button
            text={
              options
                ? l("Daha az göster", "Show less")
                : l("Daha fazla bilgi gir", "Add more details")
            }
            press={() => toggleOptions(!options)}
          />
          {options && (
            <>
              {chips("tags", l("Etiketler", "Tags"))}
              {chips("skills", l("Beceriler", "Skills"))}
              {!!files.length && !initial && (
                <Button
                  text={l("Cihazda tara ve öner", "Scan on device")}
                  press={() => void localDraft()}
                />
              )}
              {db && endpoint && !!files.length && !initial && !analysis && (
                <Button
                  text={l("AI ile bilgileri doldur", "Fill in with AI")}
                  press={() => ask(true)}
                />
              )}
            </>
          )}
          {duplicateRow && (
            <View style={s.card}>
              <Text style={s.label}>
                {l("Benzer kayıt", "Possible match")} · {duplicateRow.title}
              </Text>
              {!!files.length && (
                <Button
                  primary={!!target}
                  text={l("Mevcut kayda ekle", "Attach to existing")}
                  press={() => match(duplicateRow.id)}
                />
              )}
              <Button
                primary={merge === "new"}
                text={l("Yeni kayıt oluştur", "Create separate entry")}
                press={() => match("new")}
              />
            </View>
          )}
          {!!error && (
            <Text
              accessibilityRole="alert"
              style={[s.body, { color: c.danger }]}
            >
              {error}
            </Text>
          )}
          {!first && db && !!files.length && (!!analysis || !!initial) && (
            <Button
              text={l("Yeniden analiz et", "Reanalyze")}
              press={() => (endpoint ? ask(true) : void localDraft())}
            />
          )}
        </>
      )}
      {!busy && (showForm || !!saved) && (
        <Button
          primary
          text={
            saved
              ? l("Ekleri yeniden dene", "Retry attachments")
              : initial
                ? l("Değişiklikleri kaydet", "Save changes")
                : target
                  ? l("Ekleri kaydet", "Save attachments")
                  : l("Kaydet", "Save")
          }
          disabled={!saved && !!duplicateRow && !target && merge !== "new"}
          press={() => void save()}
        />
      )}
      <Sheet open={consent} close={() => ask(false)}>
        <Text style={s.heading}>
          {l("Anı taslağını hazırla", "Prepare a memory draft")}
        </Text>
        <Text style={s.body}>
          {l(
            "Seçilen dosyalar analiz sunucusunda işlenir. Sonuçlar 30 dakika tutulabilir. Öğrenci profilleri gönderilmez. Yeni analiz formdaki değişikliklerin yerini alır.",
            "Selected files are processed on the analysis server. Results may remain for 30 minutes. Student profiles stay on device. New results replace form edits.",
          )}
        </Text>
        <Button
          primary
          text={l("Onayla ve analiz et", "Approve and analyze")}
          press={analyze}
        />
        <Button text={l("Vazgeç", "Cancel")} press={() => ask(false)} />
      </Sheet>
    </View>
  );
}

