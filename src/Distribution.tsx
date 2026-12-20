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
import { useState } from "react";
import { View, Text, Share, Platform } from "react-native";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Moment, SavedPortfolio } from "./auth";
import { Button, Field, Sheet, useDesign } from "./design";
import { loadPdfPhotoSources, pdfPhotos } from "./pdfPhotos";
type DB = SupabaseClient<Database>;
const base = "https://cinarengin06.github.io/everfolio/#";
async function send(url: string) {
  if (Platform.OS === "web") {
    if (navigator.share) await navigator.share({ url });
    else await navigator.clipboard.writeText(url);
  } else await Share.share(Platform.OS === "ios" ? { url } : { message: url });
}
export function PublicActions({
  db,
  id,
  tr,
  uid,
}: {
  db: DB;
  id: string;
  tr: boolean;
  uid: string;
}) {
  const [open, show] = useState(false),
    [reason, change] = useState(""),
    [message, tell] = useState("");
  const { s } = useDesign();
  const l = (a: string, b: string) => (tr ? a : b);
  return (
    <>
      <EntryActions>
        <EntryAction
          icon={ShareIcon}
          label={l("Paylaş", "Share")}
          hint={l("Bağlantıyı paylaş", "Share link")}
          run={() =>
            void send(base + "p/" + id).catch(() => tell(base + "p/" + id))
          }
        />
        {!!uid && (
          <EntryAction
            icon={Flag}
            label={l("Bildir", "Report")}
            run={() => show(true)}
          />
        )}
      </EntryActions>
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
export function BookMenu({
  videos,
  db,
  book,
  moments,
  tr,
  copy,
  remove,
}: {
  db: DB | null;
  videos: Record<string, string[]>;
  book: SavedPortfolio;
  moments: Moment[];
  tr: boolean;
  copy: () => Promise<void>;
  remove: () => Promise<void>;
}) {
  const l = (a: string, b: string) => (tr ? a : b);
  const { s, c } = useDesign();
  const [open, show] = useState(false),
    [busy, wait] = useState(false),
    [deleting, ask] = useState(false),
    [days, choose] = useState(7),
    [clips, includeClips] = useState(false),
    [photos, include] = useState(false),
    [error, fail] = useState(false);
  const [links, set] = useState<{ id: string; expires_at: string }[]>([]);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    fail(false);
    try {
      await fn();
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  async function reload() {
    if (!db) return;
    await db
      .from("portfolio_links")
      .delete()
      .eq("portfolio_id", book.id)
      .lte("expires_at", new Date().toISOString())
      .throwOnError();
    const { data } = await db
      .from("portfolio_links")
      .select("id,expires_at")
      .eq("portfolio_id", book.id)
      .gt("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: false })
      .throwOnError();
    set(data);
  }
  const entries = book.settings.ids.flatMap((id) =>
    moments
      .filter((m) => m.id === id && m.status === "published")
      .map((m) => ({ ...m, ...book.settings.edits[id] })),
  );
  async function create() {
    if (!db || !entries.length) return;
    const ids = entries.map((r) => r.id);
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
      ? await videoCopies(db, ids, videos, 8_000_000)
      : undefined;
    const snapshot = {
      title: book.title,
      theme: book.settings.theme,
      sections: entries.map((r) => ({
        title: r.title,
        date: r.event_date,
        text: [r.description, r.tags.map((t) => "#" + t).join(" ")]
          .filter(Boolean)
          .join("\n"),
        photos: images.get(r.id) ?? [],
        videos: copies?.get(r.id) ?? [],
      })),
    };
    const { data } = await db
      .from("portfolio_links")
      .insert({
        portfolio_id: book.id,
        expires_at: new Date(Date.now() + days * 86400000).toISOString(),
        snapshot,
      })
      .select("id,expires_at")
      .single()
      .throwOnError();
    set((old) => [data, ...old]);
    await send(base + "s/" + data.id);
  }
  const close = () => {
    if (!busy) {
      show(false);
      ask(false);
      include(false);
      includeClips(false);
    }
  };
  return (
    <>
      <EntryAction
        icon={More}
        label={l("Diğer", "More")}
        hint={l("Yönet ve paylaş", "Manage and share")}
        run={() => {
          show(true);
          void run(reload);
        }}
      />
      <Sheet open={open} close={close}>
        <Text style={s.heading}>{book.title}</Text>
        {db && (
          <>
            <Text style={s.label}>{l("Özel bağlantı", "Private link")}</Text>
            <Text style={s.body}>
              {l(
                "Bağlantıyı alan herkes seçilen anıların yayınlanmış metinlerini görebilir. Kopya keşfette görünmez. Sonraki düzenlemeler bu kopyayı değiştirmez.",
                "Anyone with the link can see the selected published entries. This snapshot is unlisted and will not reflect later edits.",
              )}
            </Text>
            <Text style={s.meta}>
              {entries.map((x) => x.title).join(" · ")}
            </Text>
            <View style={s.wrap}>
              {[1, 7, 30].map((n) => (
                <Button
                  key={n}
                  disabled={busy}
                  primary={n === days}
                  text={n + l(" gün", " days")}
                  press={() => choose(n)}
                />
              ))}
            </View>
            {entries.some((r) => videos[r.id]?.length) && (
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
            )}
            {book.settings.photos && (
              <Button
                disabled={busy}
                text={
                  (photos ? "☑ " : "☐ ") +
                  l(
                    "Seçili anıların tüm fotoğraflarını da ekle",
                    "Include all photos of selected entries",
                  )
                }
                press={() => include(!photos)}
              />
            )}
            <Button
              primary
              disabled={busy || !entries.length}
              icon={Link}
              text={l("Bağlantı oluştur ve paylaş", "Create and share link")}
              press={() => void run(create)}
            />
            {links.map((link) => (
              <View key={link.id} style={s.card}>
                <Text style={s.meta}>
                  {l("Son erişim ", "Expires ") +
                    new Date(link.expires_at).toLocaleString(
                      tr ? "tr-TR" : "en-US",
                    )}
                </Text>
                <Text selectable style={s.meta}>
                  {base + "s/" + link.id}
                </Text>
                <EntryActions>
                  <EntryAction
                    icon={ShareIcon}
                    disabled={busy}
                    label={l("Paylaş", "Share")}
                    run={() => void run(() => send(base + "s/" + link.id))}
                  />
                  <EntryAction
                    icon={Lock}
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
        <EntryActions>
          <EntryAction
            icon={Copy}

            disabled={busy}
            label={l("Kopyala", "Duplicate")}
            run={() =>
              void run(async () => {
                await copy();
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
            run={() => (deleting ? void run(remove) : ask(true))}
          />
        </EntryActions>
        {deleting && (
          <Text style={{ color: c.danger }}>
            {l(
              "Portfolyo, yayını, oyları ve bağlantıları silinir. Anıların korunur.",
              "This deletes the portfolio, publication, votes and links. Memories are kept.",
            )}
          </Text>
        )}
        {error && (
          <Text style={{ color: c.danger }}>
            {l(
              "İşlem tamamlanamadı. Video veya fotoğraf eklemeden tekrar deneyin.",
              "Operation failed. Try without videos or photos.",
            )}
          </Text>
        )}
        <Button
          icon={X}
          disabled={busy}
          text={l("Kapat", "Close")}
          press={close}
        />
      </Sheet>
    </>
  );
}
