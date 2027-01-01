import { localize as l } from "./languages";
import { shortShareToken } from "./shareToken";
import More from "lucide-react-native/icons/ellipsis";
import Copy from "lucide-react-native/icons/copy";
import Trash from "lucide-react-native/icons/trash-2";
import Lock from "lucide-react-native/icons/lock";
import X from "lucide-react-native/icons/x";
import Link from "lucide-react-native/icons/link";
import ShareIcon from "lucide-react-native/icons/share";
import Flag from "lucide-react-native/icons/flag";
import { EntryAction, EntryActions } from "./EntryActions";
import { videoCopies } from "./videoExport";
import { useEffect, useState } from "react";
import { Pressable, View, Text, Share, Platform } from "react-native";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Moment, SavedPortfolio } from "./auth";
import { Button, Field, Sheet, useDesign, tones, Loading } from "./design";
import { loadPdfPhotoSources, pdfPhotos } from "./pdfPhotos";
type DB = SupabaseClient<Database>;
const base = "https://cinarengin06.github.io/everfolio/#";
type ShareDetails = { title?: string; student?: string; sender?: string; memory?: boolean };
function shareUrl(mode: "p" | "s", id: string) {
  return base + mode + "/" + shortShareToken(id);
}
async function profileName(db: DB | null): Promise<string> {
  if (!db) return "";
  try {
    const { data } = await db.auth.getSession();
    const metadata = data.session?.user.user_metadata;
    const name = metadata?.full_name ?? metadata?.name ?? metadata?.display_name;
    return typeof name === "string" && !name.includes("@") ? name.trim().slice(0, 100) : "";
  } catch { return ""; }
}
function shareText(details: ShareDetails) {
  return [
    details.student ? l(details.student + (details.memory ? " · Bir anı" : " · Portfolyo"), details.student + (details.memory ? " · A memory" : " · Portfolio")) : l(details.memory ? "Everfolio · Anı" : "Everfolio · Portfolyo", details.memory ? "Everfolio · Memory" : "Everfolio · Portfolio"),
    details.title ? "✨ " + details.title : "",
    details.sender ? l("Paylaşan: ", "Shared by: ") + details.sender : "",
    l("Everfolio'da görüntüle:", "View on Everfolio:"),
  ].filter(Boolean).join("\n");
}
async function send(url: string, details: ShareDetails = {}, db: DB | null = null) {
  const sender = details.sender?.trim() || await profileName(db);
  const message = shareText({ ...details, sender });
  if (Platform.OS === "web") {
    if (navigator.share) await navigator.share({ title: details.title || "Everfolio", text: message, url });
    else await navigator.clipboard.writeText(message + "\n" + url);
  } else await Share.share({ message: message + "\n" + url });
}
export function sharePublished(id: string, details: ShareDetails = {}, db: DB | null = null) {
  return send(shareUrl("p", id), details, db);
}
export function PublicActions({
  compact = false,
  title,
  student,
  children,
  db,
  id,
  tr,
  uid,
}: {
  compact?: boolean;
  title?: string;
  student?: string;
  children: React.ReactNode;
  db: DB;
  id: string;
  tr: boolean;
  uid: string;
}) {
  const [open, show] = useState(false),
    [reason, change] = useState(""),
    [message, tell] = useState("");
  const { s, c } = useDesign();
  return (
    <>
      <View
        style={[
          s.row,
          {
            flexWrap: compact ? "nowrap" : "wrap",
            borderTopWidth: 1,
            borderTopColor: c.line,
            paddingTop: compact ? 0 : 6,
            gap: compact ? 0 : 4,
          },
        ]}
      >
        {children}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={l("Bağlantıyı paylaş", "Share link")}
          accessibilityHint={
            uid
              ? l(
                  "İçeriği bildirmek için basılı tut",
                  "Hold to report this portfolio",
                )
              : undefined
          }
          accessibilityActions={
            uid
              ? [
                  {
                    name: "report",
                    label: l("İçeriği bildir", "Report portfolio"),
                  },
                ]
              : undefined
          }
          onAccessibilityAction={({ nativeEvent }) => {
            if (uid && nativeEvent.actionName === "report") show(true);
          }}
          onLongPress={uid ? () => show(true) : undefined}
          onPress={() => {
            tell("");
            void sharePublished(id, { title, student }, db).catch(() => tell(shareUrl("p", id)));
          }}
          style={({ pressed }) => [
            s.row,
            {
              marginLeft: "auto",
              paddingHorizontal: compact ? 0 : 8,
              width: compact ? 36 : undefined,
              justifyContent: "center",
              minHeight: compact ? 44 : 46,
              opacity: pressed ? 0.6 : 1,
            },
          ]}
        >
          <ShareIcon
            size={21}
            color={compact ? c.ink : tones[5][2]}
            strokeWidth={2.1}
          />
          {!compact && <Text style={s.label}>{l("Paylaş", "Share")}</Text>}
        </Pressable>
      </View>
      {message && (
        <Text selectable style={s.meta}>
          {message}
        </Text>
      )}
      <Sheet open={open} close={() => show(false)}>
        <Field
          label={l("Bildirme nedeni", "Reason for reporting")}
          value={reason}
          onChangeText={change}
          maxLength={500}
          multiline
        />
        <Button
          icon={Flag}
          text={l("Bildirimi gönder", "Send report")}
          disabled={!reason.trim()}
          press={async () => {
            const { error } = await db
              .from("portfolio_reports")
              .insert({ portfolio_id: id, reason: reason.trim() });
            tell(
              error && error.code !== "23505"
                ? l("Gönderilemedi", "Could not submit")
                : l("İnceleme için bildirildi.", "Reported for review."),
            );
            show(false);
          }}
        />
        <Button
          icon={X}
          text={l("İptal", "Cancel")}
          press={() => show(false)}
        />
      </Sheet>
    </>
  );
}
type MenuProps = {
  inline?: boolean;
  manageOnly?: boolean;
  studentName?: string;
  senderName?: string;
  linkOnly?: boolean;
  linkButton?: boolean;
  videos: Record<string, string[]>;
  tr: boolean;
} & (
  | {
      db: DB | null;
      book: SavedPortfolio;
      moments: Moment[];
      copy: () => Promise<void>;
      remove: () => Promise<void>;
      memory?: never;
    }
  | {
      db: DB;
      memory: Moment;
      shareFiles: () => Promise<void>;
      sharing: boolean;
    }
);

export function BookMenu(props: MenuProps) {
  const { db } = props;
  const memory = props.memory;
  const book = props.memory ? undefined : props.book;
  const moments = props.memory ? [props.memory] : props.moments;
  const title = props.memory ? props.memory.title : props.book.title;
  const { s, c } = useDesign();
  const [open, show] = useState(false),
    [busy, wait] = useState(false),
    [deleting, ask] = useState(false),
    [sender, setSender] = useState(props.senderName ?? ""),
    [clips, includeClips] = useState(true),
    [photos, include] = useState(true),
    [files, includeFiles] = useState(true),
    [reason, setReason] = useState(""),
    [error, fail] = useState(false);
  const [links, set] = useState<{ id: string }[]>([]);
  const details = { title, student: props.studentName, sender: props.senderName || sender, memory: !!memory };
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    fail(false);
    setReason("");
    try {
      await fn();
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        fail(true);
        setReason(error instanceof Error ? error.message : "");
      }
    } finally {
      wait(false);
    }
  }
  // Reuse the private viewer and its deletion cascade, without publishing a card.
  async function containers(createIfMissing: boolean) {
    const memory = props.memory;
    if (!memory) return [props.book.id];
    if (!db) return [];
    const { data } = await db
      .from("portfolios")
      .select("id")
      .eq("student_id", memory.student_id)
      .eq("settings->>memoryShare", memory.id)
      .contains("settings", { ids: [memory.id] })
      .throwOnError();
    if (data.length || !createIfMissing) return data.map((row) => row.id);
    const settings = {
      memoryShare: memory.id,
      ids: [memory.id],
      theme: 0,
      layout: "story" as const,
      photos: true,
      edits: {},
    };
    const result = await db
      .from("portfolios")
      .insert({
        student_id: memory.student_id,
        title: "Everfolio",
        settings,
      })
      .select("id")
      .single()
      .throwOnError();
    return [result.data.id];
  }
  async function reload() {
    if (!db) return;
    const owners = await containers(false);
    if (!owners.length) {
      set([]);
      return;
    }
    const { data } = await db
      .from("portfolio_links")
      .select("id")
      .in("portfolio_id", owners)
      .gt("expires_at", new Date().toISOString())
      .order("id")
      .throwOnError();
    set(data);
  }
  const entries = book
    ? book.settings.ids.flatMap((id) =>
        moments
          .filter((m) => m.id === id && m.status === "published")
          .map((m) => ({ ...m, ...book.settings.edits[id] })),
      )
    : moments;
  async function create() {
    if (!db || !entries.length) return;
    const ids = entries.map((r) => r.id);
    const { data: assets } = await db
      .from("assets")
      .select("moment_id,mime,storage_key,status,bytes")
      .in("moment_id", ids)
      .in("status", ["ready", "reserved", "quarantine"])
      .order("storage_key")
      .throwOnError();
    const keys: Record<string, string[]> = {};
    const attachments = new Map<string, { type: string; data: string }[]>();
    let budget = 8_000_000;
    for (const asset of assets) {
      if (asset.mime.startsWith("image/")) continue;
      const movie = asset.mime.startsWith("video/");
      if (movie ? !clips : !files) continue;
      if (asset.status !== "ready") throw Error("pending photos");
      budget -= asset.bytes;
      if (budget < 0) throw Error("video size");
      if (movie) {
        (keys[asset.moment_id] ??= []).push(asset.storage_key);
        continue;
      }
      const { data, error } = await db.storage
        .from("everfolio")
        .createSignedUrl(asset.storage_key, 240);
      if (error || !data) throw Error("file");
      const response = await fetch(data.signedUrl);
      if (!response.ok) throw Error("file");
      const blob = await response.blob();
      const encoded = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(Error("file"));
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.readAsDataURL(blob);
      });
      if (!encoded) throw Error("file");
      attachments.set(asset.moment_id, [
        ...(attachments.get(asset.moment_id) ?? []),
        { type: asset.mime, data: encoded },
      ]);
    }
    const images = photos
      ? await pdfPhotos(
          ids,
          {},
          await loadPdfPhotoSources(db, ids),
          Infinity,
          960,
        )
      : new Map<string, string[]>();
    const copies = clips
      ? await videoCopies(db, ids, keys, 8_000_000)
      : undefined;
    const snapshot = {
      title,
      theme: book?.settings.theme ?? 0,
      theme_music: book?.settings.music === "theme",
      sections: entries.map((r) => ({
        title: memory ? "" : r.title,
        date: r.event_date,
        text: [r.description, r.tags.map((t) => "#" + t).join(" ")]
          .filter(Boolean)
          .join("\n"),
        photos: images.get(r.id) ?? [],
        videos: copies?.get(r.id) ?? [],
        files: attachments.get(r.id) ?? [],
      })),
    };
    if (JSON.stringify(snapshot).length > 15_800_000) throw Error("video size");
    const [portfolio_id] = await containers(true);
    if (memory) {
      await db
        .from("moments")
        .select("id")
        .eq("id", memory.id)
        .eq("student_id", memory.student_id)
        .eq("status", "published")
        .single()
        .throwOnError();
    }
    const { data } = await db
      .from("portfolio_links")
      .insert({
        portfolio_id,
        expires_at: "infinity",
        snapshot,
      })
      .select("id")
      .single()
      .throwOnError();
    if (memory) {
      // A concurrent deletion may have cleared the parent during upload.
      const parent = await db
        .from("portfolios")
        .select("id")
        .eq("id", portfolio_id)
        .contains("settings", { ids: [memory.id] })
        .maybeSingle();
      if (!parent.data) {
        await db.from("portfolio_links").delete().eq("id", data.id);
        throw Error("Memory unavailable");
      }
    }
    set((old) => [data, ...old]);
    await send(shareUrl("s", data.id), details, db);
  }
  const close = () => {
    if (!busy) {
      show(false);
      ask(false);
      include(true);
      includeClips(true);
      includeFiles(true);
    }
  };
  useEffect(() => {
    const timer = props.inline && !props.manageOnly ? setTimeout(() => void run(reload), 0) : undefined;
    return () => { if (timer !== undefined) clearTimeout(timer); };
    // The inline panel mounts once for this saved item.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.inline]);
  const content = <>
        <Text style={s.heading}>{title}</Text>
        {busy && <Loading label={l("İşlem yapılıyor…", "Working…")} />}
        {props.memory && !props.inline && (
          <Button
            icon={ShareIcon}
            disabled={busy || props.sharing}
            text={l("Orijinal dosyalarla paylaş", "Share with original files")}
            press={() => {
              close();
              setTimeout(() => void props.shareFiles(), 350);
            }}
          />
        )}
        {db && !props.manageOnly && (
          <>
            <Text style={s.label}>{l("Özel bağlantı", "Private link")}</Text>
            <Text style={s.body}>
              {memory
                ? l(
                    "Bağlantıyı alan herkes uygulama yüklemeden anının başlığını, tarihini, açıklamasını, etiketlerini ve seçtiğin medyayı görebilir. Sonraki düzenlemeler bu kopyayı değiştirmez.",
                    "Anyone with the link can view the title, date, description, tags and selected media without the app. Later edits will not change this copy.",
                  )
                : l(
                    "Bağlantıyı alan herkes seçilen anıların yayınlanmış metinlerini görebilir. Kopya keşfette görünmez. Sonraki düzenlemeler bu kopyayı değiştirmez.",
                    "Anyone with the link can see the selected published entries. This snapshot is unlisted and will not reflect later edits.",
                  )}
            </Text>
            {!memory && (
              <Text style={s.meta}>
                {entries.map((x) => x.title).join(" · ")}
              </Text>
            )}
            {props.senderName === undefined && <Field
              label={l("Paylaşan kişi (isteğe bağlı)", "Shared by (optional)")}
              value={sender} onChangeText={setSender} maxLength={100}
            />}
            <Text style={s.meta}>{l("Bağlantı, erişimi kapatana kadar açık kalır.", "The link stays active until you revoke access.")}</Text>

            {
              <Button
                disabled={busy}
                text={
                  (clips ? "☑ " : "☐ ") +
                  l(
                    "Orijinal videoları ekle · 8 MB",
                    "Include original videos · 8 MB",
                  )
                }
                press={() => includeClips(!clips)}
              />
            }
            {
              <Button
                disabled={busy}
                text={
                  (photos ? "☑ " : "☐ ") +
                  (memory
                    ? l("Fotoğrafları ekle", "Include photos")
                    : l(
                        "Seçili anıların tüm fotoğraflarını da ekle",
                        "Include all photos of selected entries",
                      ))
                }
                press={() => include(!photos)}
              />
            }
            <Button
              disabled={busy}
              text={
                (files ? "☑ " : "☐ ") +
                l("Ses ve belgeleri ekle", "Include audio and documents")
              }
              press={() => includeFiles(!files)}
            />
            <Text style={s.meta}>
              {l(
                "Bağlantıyı alan herkes seçili ekleri açabilir. Video, ses ve belgeler toplam 8 MB ile sınırlı.",
                "Anyone with the link can open selected attachments. Audio, video and documents share an 8 MB limit.",
              )}
            </Text>
            <Button
              primary
              disabled={busy || !entries.length}
              icon={Link}
              text={l("Bağlantı oluştur ve paylaş", "Create and share link")}
              press={() => void run(create)}
            />
            {links.map((link) => (
              <View key={link.id} style={s.card}>
                <Text selectable style={s.meta}>
                  {shareUrl("s", link.id)}
                </Text>
                <EntryActions>
                  <EntryAction
                    icon={ShareIcon}
                    tone={5}
                    disabled={busy}
                    label={l("Paylaş", "Share")}
                    run={() => void run(() => send(shareUrl("s", link.id), details, db))}
                  />
                  <EntryAction
                    icon={Lock}
                    tone={2}
                    disabled={busy}
                    label={l("Erişimi kapat", "Revoke")}
                    run={() =>
                      void run(async () => {
                        await db
                          .from("portfolio_links")
                          .delete()
                          .eq("id", link.id)
                          .throwOnError();
                        await reload();
                      })
                    }
                  />
                </EntryActions>
              </View>
            ))}
          </>
        )}
        {!props.memory && !props.linkOnly && (
          <EntryActions>
            <EntryAction
              icon={Copy}
              tone={4}

              disabled={busy}
              label={l("Kopyala", "Duplicate")}
              run={() =>
                void run(async () => {
                  await props.copy();
                  show(false);
                })
              }
            />
            <EntryAction
              icon={Trash}
              danger

              disabled={busy}
              label={
                deleting
                  ? l("Kalıcı olarak sil", "Permanently delete")
                  : l("Portfolyoyu sil", "Delete portfolio")
              }
              run={() => (deleting ? void run(props.remove) : ask(true))}
            />
          </EntryActions>
        )}
        {deleting && (
          <Text style={{ color: c.danger }}>
            {l(
              "Portfolyo, yayını, oyları ve bağlantıları silinir. Anıların ve dosyaların Eklediklerim’de kalır.",
              "This deletes the portfolio, publication, votes and links. Memories are kept.",
            )}
          </Text>
        )}
        {error && (
          <Text style={{ color: c.danger }}>
            {reason === "video size" || reason === "PDF image budget"
              ? l(
                  "Ekler bağlantı için fazla büyük. Daha az içerik seç.",
                  "Attachments are too large. Select fewer items.",
                )
              : reason === "pending photos"
                ? l(
                    "Ekler henüz hazır değil. Yükleme tamamlanınca yeniden dene.",
                    "Wait for all uploads to finish.",
                  )
                : l(
                    "İşlem tamamlanamadı. Video veya fotoğraf eklemeden tekrar deneyin.",
                    "Operation failed. Try without videos or photos.",
                  )}
          </Text>
        )}
        {!props.inline && <Button icon={X} disabled={busy} text={l("Kapat", "Close")} press={close} />}
  </>;
  if (props.inline) return content;
  return (
    <>
      {props.linkButton ? (
        <Button
          icon={Link}
          text={l("Link olarak", "As a link")}
          disabled={busy}
          press={() => {
            show(true);
            if (!props.manageOnly) void run(reload);
          }}
        />
      ) : (
        <EntryAction
          icon={memory ? ShareIcon : props.linkOnly ? Link : More}
          tone={memory ? 5 : 2}
          disabled={busy || (!!props.memory && props.sharing)}
          label={
            memory
              ? l("Paylaş", "Share")
              : props.linkOnly
                ? "Link"
                : l("Diğer", "More")
          }
          hint={
            memory
              ? l("Anıyı paylaş", "Share memory")
              : props.manageOnly ? l("Portfolyoyu yönet", "Manage portfolio") : l("Yönet ve paylaş", "Manage and share")
          }
          run={() => {
            show(true);
            if (!props.manageOnly) void run(reload);
          }}
        />
      )}
      <Sheet open={open} close={close}>{content}</Sheet>
    </>
  );
}
