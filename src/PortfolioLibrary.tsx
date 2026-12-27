import { Cinema, cinemaCell, cinemaGrid } from "./Cinema";
import Heart from "lucide-react-native/icons/heart";
import {
  readPortfolioFavorites,
  writePortfolioFavorites,
} from "./favoriteStore";
import Svg, { Path } from "react-native-svg";
import { tint } from "./palettes";
import { ThumbnailImage } from "./ThumbnailImage";
import { useRef, type ReactNode } from "react";
import {
  Image,
  Text,
  View,
  Pressable,
  Modal,
  ScrollView,
  TextInput,
} from "react-native";
import Trash2 from "lucide-react-native/icons/trash-2";
import { sharePublished, BookMenu, PublicActions } from "./Distribution";
import { MusicPicker } from "./MusicPicker";
import { themeIcons } from "./ThemePicker";
import { dateLocale, localize as l } from "./languages";
import Plus from "lucide-react-native/icons/plus";

import Share from "lucide-react-native/icons/share";
import { EntryAction, EntryActions } from "./EntryActions";
import Globe from "lucide-react-native/icons/globe";
import Images from "lucide-react-native/icons/images";
import Refresh from "lucide-react-native/icons/refresh-cw";
import X from "lucide-react-native/icons/x";

import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowRight from "lucide-react-native/icons/arrow-right";

import { useEdgeBack } from "./edgeBack";

import { randomUUID } from "expo-crypto";
import { pdfPhotos } from "./pdfPhotos";
import ThumbsUp from "lucide-react-native/icons/thumbs-up";
import Pencil from "lucide-react-native/icons/pencil";
import EyeOff from "lucide-react-native/icons/eye-off";
import Medal from "lucide-react-native/icons/medal";
import Orbit from "lucide-react-native/icons/orbit";
import Album from "lucide-react-native/icons/book-open";
import { Button, Field, useDesign, Loading, Sheet } from "./design";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlbumArt } from "./AlbumArt";
import { StoryPhoto } from "./Media";
import { portfolioPalettes } from "./exportHtml";
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  Moment,
  PublishedPortfolio,
  SavedPortfolio,
} from "./auth";

const jpeg = (data: string) => "data:image/jpeg;base64," + data;
// Keep the public snapshot readable by older clients without granting profile access.
function publicText(description: string) {
  const match = /^(?:Öğrenci|Student): ([^\r\n]+)\n\n/.exec(description);
  return {
    byline: match?.[1] ?? "",
    text: match ? description.slice(match[0].length) : description,
  };
}
export function PublicCard({
  children,
  actions,
  plain = false,
}: {
  plain?: boolean;
  children: ReactNode;
  actions: ReactNode;
}) {
  const { c } = useDesign();
  if (plain) return <View style={cinemaCell}>{children}</View>;
  return (
    <View
      style={[
        cinemaCell,
        {
          backgroundColor: c.card,
          borderRadius: 19,
          borderWidth: 1,
          borderColor: c.line,
          paddingHorizontal: 8,
          paddingTop: 8,
          paddingBottom: 2,
          gap: 9,
        },
      ]}
    >
      <View style={{ flexGrow: 1 }}>{children}</View>
      {actions}
    </View>
  );
}
export function PortfolioCard({
  title,
  description,
  meta,
  theme = 0,
  images,
  years,
  onHold,
  onOpen,
  favorite,
  owned,
}: {
  title: string;
  description: string;
  meta: string;
  theme?: number;
  images: (string | number)[];
  years?: string[];
  onHold?: () => void;
  onOpen: () => void;
  favorite?: ReactNode;
  owned?: boolean;
}) {
  const { c } = useDesign();
  const { byline, text } = publicText(description);
  const palette = portfolioPalettes[theme] ?? portfolioPalettes[0];
  const folder = tint(palette.cover, palette.accent, 0.26);
  const dates = [
    ...new Set(
      years?.map((d) => d.slice(0, 4)).filter((y) => /^\d{4}$/.test(y)),
    ),
  ].sort();
  const period =
    dates.length > 1 ? dates[0] + " – " + dates[dates.length - 1] : dates[0];
  const [badge, ...details] = meta.split(" · ");
  const Motif =
    themeIcons[theme] ??
    (/robot|stem/i.test(title)
      ? Orbit
      : /spor|sport/i.test(title)
        ? Medal
        : Album);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, byline, meta, text]
          .filter(Boolean)
          .join(", ")}
        onLongPress={onHold}
        onPress={onOpen}
        style={({ pressed }) => ({
          opacity: pressed ? 0.76 : 1,
          width: "100%",
          gap: 5,
        })}
      >
        <View style={{ width: "100%", aspectRatio: 0.82, marginBottom: 5 }}>
          {[2, 1, 0].map((i) => {
            const photo = images[i];
            return (
              <View
                key={i}
                style={{
                  position: "absolute",
                  width: i === 0 ? "88%" : "78%",
                  height: "71%",
                  left: i === 2 ? "6%" : i === 1 ? "16%" : "6%",
                  top: i === 2 ? "6%" : i === 1 ? "15%" : "23%",
                  transform: [{ rotate: ["-2deg", "10deg", "-10deg"][i] }],
                  backgroundColor: tint(
                    palette.ink,
                    folder,
                    [0.18, 0.39, 0.58][i],
                  ),
                  borderWidth: 1.5,
                  borderColor: "#FFFFFF55",
                  borderRadius: 12,
                  overflow: "hidden",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 9px #00000044",
                }}
              >
                {photo != null ? (
                  <ThumbnailImage
                    source={typeof photo === "string" ? { uri: photo } : photo}
                    resizeMode="cover"
                    style={{ width: "100%", height: "100%" }}
                  />
                ) : i === 0 ? (
                  <Motif size={38} color={palette.cover} />
                ) : null}
              </View>
            );
          })}
          <View
            style={{
              position: "absolute",
              bottom: 0,
              width: "100%",
              height: "29%",
              justifyContent: "center",
            }}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 177 61"
              preserveAspectRatio="none"
              style={{ position: "absolute" }}
            >
              <Path
                fill={folder}
                d="M0 12Q0 0 12 0H58Q63 0 67 4L76 12Q79 15 85 15H165Q177 15 177 27V48Q177 61 164 61H13Q0 61 0 48Z"
              />
            </Svg>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 11,
                paddingTop: 11,
                gap: 6,
              }}
            >
              <Images size={16} color={palette.ink} />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  flex: 1,
                  fontWeight: "700",
                  fontSize: 13,
                  color: palette.ink,
                }}
              >
                {badge}
              </Text>
            </View>
          </View>
        </View>
        <Text
          numberOfLines={3}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={{
            fontSize: 18,
            fontWeight: "800",
            letterSpacing: -0.4,
            color: c.ink,
          }}
        >
          {title}
        </Text>
        {!!byline && (
          <Text
            numberOfLines={2}
            style={{ fontSize: 12, color: c.accent, fontWeight: "600" }}
          >
            {byline}
          </Text>
        )}
        <Text numberOfLines={2} style={{ fontSize: 11, color: c.sub }}>
          {[period, ...details].filter(Boolean).join(" · ")}
        </Text>
      </Pressable>
      {owned && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 9,
            start: 2,
            backgroundColor: c.action,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.card,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: c.onAction }}>
            {l("Benim", "Mine")}
          </Text>
        </View>
      )}
      {favorite && (
        <View style={{ position: "absolute", top: "12%", end: 3 }}>
          {favorite}
        </View>
      )}
    </View>
  );
}

function usePortfolioRequests() {
  const pending = useRef(new Set<string>());
  const sequence = useRef(0);
  return {
    beginVote(id: string) {
      if (pending.current.has(id)) return false;
      pending.current.add(id);
      return true;
    },
    endVote(id: string) {
      pending.current.delete(id);
    },
    nextPhotoRequest() {
      return ++sequence.current;
    },
    isCurrentPhotoRequest(request: number) {
      return request === sequence.current;
    },
  };
}
export function PortfolioLibrary({
  create,

  studentName = "",
  studentGrade = "",
  videos,
  section: selectedSection,
  selectSection,
  db,
  publicOnly = false,
  covers = {},
  localBooks,
  localChange,
  studentId,
  uid,
  tr,
  open,
  moments,
  publishTarget,
  onPublishTargetHandled,
  openPublishedId,
}: {
  create?: () => void;

  studentName?: string;
  studentGrade?: string;
  db: SupabaseClient<Database> | null;
  videos: Record<string, string[]>;
  section: "mine" | "shared" | "favorites";
  selectSection: (section: "mine" | "shared" | "favorites") => void;
  localBooks: SavedPortfolio[];
  localChange: (book: SavedPortfolio, remove: boolean) => void;
  publicOnly?: boolean;
  covers?: Record<string, string | number>;
  studentId: string;
  uid: string;
  tr: boolean;
  open: (
    portfolio: SavedPortfolio,
    action?: "edit" | "export",
    published?: boolean,
  ) => void;
  moments: Moment[];
  publishTarget?: SavedPortfolio;
  onPublishTargetHandled?: () => void;
  openPublishedId?: string;
}) {
  const { s, c } = useDesign();
  const [reading, read] = useState<PublishedPortfolio>();
  const close = () => read(undefined);
  const reader = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const slides = reading?.gallery?.map(jpeg) ?? [];
  const edgeBack = useEdgeBack(!!reading, close);
  const section = publicOnly ? "shared" : selectedSection;
  const feed = section === "shared";
  const viewingFavorites = section === "favorites";
  const [favoriteIds, setFavoriteIds] = useState<string[]>();
  const [togglingFavorite, setTogglingFavorite] = useState(false);
  const [mine, setMine] = useState<SavedPortfolio[]>([]);
  const [pages, setPages] = useState<PublishedPortfolio[]>([]);
  const [held, hold] = useState<{
    id: string;
    title: string;
    published: boolean;
  }>();
  const [confirmDelete, confirm] = useState(false);
  const target = mine.find((x) => x.id === held?.id);
  const dismiss = () => {
    hold(undefined);
    confirm(false);
  };
  const requests = usePortfolioRequests();
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [scores, setScores] = useState<
    Record<string, { likes: number; dislikes: number }>
  >({});
  const profileLine = [studentName.trim(), studentGrade.trim()]
    .filter(Boolean)
    .join(" · ");
  const [byline, writeByline] = useState("");
  const line = byline.replace(/[\r\n]+/g, " ").trim();
  const prefix = line ? (tr ? "Öğrenci: " : "Student: ") + line + "\n\n" : "";
  const [draft, setDraft] =
    useState<Omit<PublishedPortfolio, "published_at">>();
  const publicDescription = prefix + (draft?.description.trim() ?? "");
  const excess = Math.max(0, Array.from(publicDescription).length - 4000);
  const [loading, wait] = useState(true);
  const [removing, setRemoving] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, fail] = useState(false);
  const [revision, refresh] = useState(0);

  const [discovery, search] = useState(""),
    [filter, apply] = useState(""),
    [offset, paginate] = useState(0);

  useEffect(() => {
    if (!feed) return;
    const timer = setTimeout(() => {
      apply(discovery.trim());
      paginate(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [discovery, feed]);
  async function createBook(
    title: string,
    settings: SavedPortfolio["settings"],
  ) {
    const payload = {
      title: title.slice(0, 120),
      student_id: studentId,
      settings,
    };
    const created =
      db && uid
        ? (
            await db
              .from("portfolios")
              .insert(payload)
              .select("*")
              .single()
              .throwOnError()
          ).data
        : {
            ...payload,
            id: randomUUID(),
            created_at: new Date().toISOString(),
          };
    if (!db || !uid) localChange(created, false);
  }
  useEffect(() => {
    let active = true;
    async function load() {
      await Promise.resolve();
      if (!active) return;
      wait(true);
      setPages([]);
      setMine([]);
      fail(false);
      const favorites = uid ? await readPortfolioFavorites(uid) : [];
      if (!active) return;
      setFavoriteIds(favorites);
      if (!uid && !feed) {
        setMine(localBooks.filter((p) => p.student_id === studentId));
        setPages([]);
        return;
      }
      if (!db) throw Error();
      const saved =
        !uid || publicOnly
          ? []
          : (
              await db
                .from("portfolios")
                .select("*")
                .eq("student_id", studentId)
                .is("settings->>memoryShare", null)
                .order("created_at", { ascending: false })
                .throwOnError()
            ).data;
      const query = db
        .from("published_portfolios")
        .select("id,title,description,published_at,thumbnail,theme")
        .order("published_at", { ascending: false });
      if (feed && filter) query.ilike("title", "%" + filter + "%");
      const published = feed
        ? (await query.range(offset, offset + 49).throwOnError()).data
        : saved.length || (viewingFavorites && favorites.length)
          ? (
              await query
                .in("id", [
                  ...new Set([
                    ...saved.map((p) => p.id),
                    ...(viewingFavorites ? favorites : []),
                  ]),
                ])
                .throwOnError()
            ).data
          : [];
      // Older publications may have a gallery but no generated thumbnail.
      // Fetch only those missing covers so discovery cards can still show their first photo.
      const withoutThumbnail = published.filter((page) => !page.thumbnail);
      if (withoutThumbnail.length) {
        const { data: fullPages } = await db
          .from("published_portfolios")
          .select("id,gallery")
          .in(
            "id",
            withoutThumbnail.map((page) => page.id),
          )
          .throwOnError();
        const covers: Record<string, string | undefined> = Object.fromEntries(
          (fullPages ?? []).map((page) => [
            page.id,
            Array.isArray(page.gallery) && typeof page.gallery[0] === "string"
              ? page.gallery[0]
              : undefined,
          ]),
        );
        for (const page of published) {
          if (!page.thumbnail) {
            const cover = covers[page.id];
            if (cover) page.thumbnail = cover;
          }
        }
      }
      if (feed && !filter && !offset && saved.length) {
        const missing = saved.filter(
          (book) => !published.some((page) => page.id === book.id),
        );
        if (missing.length) {
          const { data } = await db
            .from("published_portfolios")
            .select("id,title,description,published_at,thumbnail,theme")
            .in(
              "id",
              missing.map((book) => book.id),
            )
            .throwOnError();
          published.push(...data);
        }
        const ids = new Set(saved.map((book) => book.id));
        published.sort((a, b) => Number(ids.has(b.id)) - Number(ids.has(a.id)));
      }
      if (!active) return;
      setMine(saved);
      setPages(published);
      const own =
        uid && published.length
          ? (
              await db
                .from("portfolio_votes")
                .select("portfolio_id,value")
                .in(
                  "portfolio_id",
                  published.map((p) => p.id),
                )
                .throwOnError()
            ).data
          : [];
      const totals = published.length
        ? await Promise.all(
            published.map(async (p) => {
              const { data } = await db
                .rpc("portfolio_score", { pid: p.id })
                .throwOnError();
              return [p.id, data[0]] as const;
            }),
          )
        : [];
      if (!active) return;
      setVotes(Object.fromEntries(own.map((v) => [v.portfolio_id, v.value])));
      setScores(Object.fromEntries(totals));
    }
    void load()
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [
    db,
    studentId,
    feed,
    viewingFavorites,
    publicOnly,
    uid,
    revision,
    localBooks,
    filter,
    offset,
  ]);

  async function viewPublication(page: PublishedPortfolio, editing = false) {
    if (!db || saving) return;
    setSaving(true);
    fail(false);
    try {
      const { data } = await db
        .from("published_portfolios")
        .select("*")
        .eq("id", page.id)
        .single()
        .throwOnError();
      if (editing) {
        const parsed = publicText(data.description);
        writeByline(parsed.byline);
        setDraft({ ...data, description: parsed.text });
      } else read(data);
    } catch {
      fail(true);
    } finally {
      setSaving(false);
    }
  }
  useEffect(() => {
    if (!db || !openPublishedId) return;
    let active = true;
    void db
      .from("published_portfolios")
      .select("*")
      .eq("id", openPublishedId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) {
          fail(true);
          return;
        }
        read(data);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [db, openPublishedId]);

  const palette =
    portfolioPalettes[reading?.theme ?? 0] ?? portfolioPalettes[0];
  const [choices, choose] = useState<{
    id: string;
    urls: Record<string, string>;
  }>();
  const [loadingChoices, setLoadingChoices] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [publishedId, setPublishedId] = useState("");
  const previewPhoto = (photo: string) =>
    photo.startsWith(":") ? (choices?.urls[photo] ?? "") : jpeg(photo);
  const draftSlides = draft?.gallery?.map(previewPhoto) ?? [];
  const exceedsLimit =
    (draft?.gallery ?? []).reduce((sum, photo) => sum + photo.length, 0) >
    12000000;
  function closePublication() {
    if (saving) return;
    requests.nextPhotoRequest();
    setLoadingChoices(false);
    choose(undefined);
    notify("");
    setPublishError("");
    setDraft(undefined);
  }
  const [photoMessage, notify] = useState("");
  async function preparePhotos(book: SavedPortfolio) {
    if (!db || saving || loadingChoices || choices?.id === book.id) return;
    const request = requests.nextPhotoRequest();
    setLoadingChoices(true);
    notify("");
    try {
      const ids = book.settings.ids;
      if (!ids.length) {
        notify(l("Bu portfolyoda hazır fotoğraf yok.", "No photos available."));
        return;
      }
      const { data } = await db
        .from("assets")
        .select("moment_id,storage_key")
        .in("moment_id", ids)
        .eq("status", "ready")
        .like("mime", "image/%")
        .order("storage_key")
        .throwOnError();
      if (!requests.isCurrentPhotoRequest(request)) return;
      const order = new Map(ids.map((id, index) => [id, index]));
      const keys = [
        ...new Set(
          data
            .sort(
              (a, b) =>
                (order.get(a.moment_id) ?? 0) - (order.get(b.moment_id) ?? 0),
            )
            .map((asset) => asset.storage_key),
        ),
      ].slice(0, 24);
      if (!keys.length) {
        notify(l("Bu portfolyoda hazır fotoğraf yok.", "No photos available."));
        return;
      }
      const { data: signed, error } = await db.storage
        .from("everfolio")
        .createSignedUrls(keys, 3600);
      if (!requests.isCurrentPhotoRequest(request)) return;
      if (error) throw error;
      const urls = Object.fromEntries(
        signed.flatMap((result, index) =>
          result.signedUrl ? [[":" + keys[index], result.signedUrl]] : [],
        ),
      );
      if (!Object.keys(urls).length) throw Error("no signed photos");
      choose({ id: book.id, urls });
    } catch {
      if (requests.isCurrentPhotoRequest(request))
        notify(
          l(
            "Fotoğraflar hazırlanamadı. Tekrar dene.",
            "Unable to prepare photos. Try again.",
          ),
        );
    } finally {
      if (requests.isCurrentPhotoRequest(request)) setLoadingChoices(false);
    }
  }
  async function update(
    action: () => Promise<unknown>,
    publicationId?: string,
  ) {
    if (saving) return;
    setSaving(true);
    fail(false);
    try {
      setPublishError("");
      await action();
      if (publicationId) setPublishedId(publicationId);
      requests.nextPhotoRequest();
      setLoadingChoices(false);
      choose(undefined);
      notify("");
      setDraft(undefined);
      refresh((n) => n + 1);
    } catch (e) {
      if (!publicationId) fail(true);
      else {
        const code = String((e as { code?: string })?.code ?? "");
        setPublishError(
          code === "42501"
            ? l(
                "Bu portfolyoyu yayınlama yetkin yok.",
                "You don't have permission to publish this portfolio.",
              )
            : code === "23505"
              ? l(
                  "Bu portfolyo zaten yayında. Listeyi yenile.",
                  "Already published. Refresh the list.",
                )
              : code === "23514"
                ? l(
                    "Metni kısalt veya daha az fotoğraf seç.",
                    "Shorten the text or select fewer photos.",
                  )
                : l(
                    "Yayın tamamlanamadı. Bağlantını kontrol edip tekrar dene.",
                    "Unable to publish. Check your connection and retry.",
                  ) + (code ? " (" + code + ")" : ""),
        );
      }
    } finally {
      setSaving(false);
    }
  }
  const footer = [
    s.row,
    { borderTopWidth: 1, borderTopColor: c.line, paddingTop: 6, gap: 4 },
  ];
  async function vote(id: string, value: number) {
    if (!db || !uid || !requests.beginVote(id)) return;
    const previous = votes[id] ?? 0,
      next = previous === value ? 0 : value;
    const before = scores[id] ?? { likes: 0, dislikes: 0 };
    const delta = (n: number) => Number(next === n) - Number(previous === n);
    fail(false);
    setVotes((old) => ({ ...old, [id]: next }));
    setScores((old) => ({
      ...old,
      [id]: {
        likes: Math.max(0, Number(before.likes) + delta(1)),
        dislikes: Math.max(0, Number(before.dislikes) + delta(-1)),
      },
    }));
    try {
      const table = db.from("portfolio_votes");
      if (!next)
        await table
          .delete()
          .eq("portfolio_id", id)
          .eq("voter_id", uid)
          .throwOnError();
      else if (previous)
        await table
          .update({ value: next })
          .eq("portfolio_id", id)
          .eq("voter_id", uid)
          .throwOnError();
      else await table.insert({ portfolio_id: id, value: next }).throwOnError();
    } catch {
      setVotes((old) => ({ ...old, [id]: previous }));
      setScores((old) => ({ ...old, [id]: before }));
      fail(true);
      return;
    } finally {
      requests.endVote(id);
    }
  }
  function reactions(p: PublishedPortfolio, inline = false) {
    if (!db) return null;
    const active = votes[p.id] === 1;
    const count = scores[p.id]?.likes ?? 0;
    const label = l("Aferin", "Well done");
    const color = active && !inline ? c.onAction : c.accent;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: active, disabled: saving || !uid }}
        accessibilityLabel={label + ", " + count}
        disabled={saving || !uid}
        onPress={() => void vote(p.id, 1)}
        style={({ pressed }) => [
          s.row,
          {
            minHeight: 44,
            paddingHorizontal: inline ? 0 : 7,
            flex: inline ? 1 : undefined,
            minWidth: 0,
            gap: 3,
            borderRadius: 22,
            backgroundColor: inline
              ? "transparent"
              : active
                ? c.action
                : c.soft,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <ThumbsUp size={16} color={color} fill={active ? color : "none"} />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[s.label, { fontSize: 12, color, flexShrink: 1 }]}
        >
          {label} {count}
        </Text>
      </Pressable>
    );
  }
  const tabs =
    !publicOnly && db ? (
      <PortfolioTabs
        tr={tr}
        section={section}
        selectSection={(next) => {
          choose(undefined);
          notify("");
          setDraft(undefined);
          setRemoving(undefined);
          setFavoriteQuery("");
          selectSection(next);
        }}
      />
    ) : null;
  const [favoriteQuery, setFavoriteQuery] = useState("");
  const matchesFavorite = (title: string, author: string) =>
    [title, author]
      .join(" ")
      .toLocaleLowerCase()
      .includes(favoriteQuery.trim().toLocaleLowerCase());
  const listedMine = viewingFavorites
    ? mine.filter(
        (p) =>
          favoriteIds?.includes(p.id) && matchesFavorite(p.title, studentName),
      )
    : mine;
  const listedPublic = viewingFavorites
    ? pages.filter(
        (p) =>
          favoriteIds?.includes(p.id) &&
          matchesFavorite(p.title, publicText(p.description).byline) &&
          !mine.some((book) => book.id === p.id),
      )
    : pages;
  function favoriteAction(id: string, inline = false) {
    if (!uid || !favoriteIds) return null;
    const selected = favoriteIds.includes(id);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected, disabled: togglingFavorite }}
        style={({ pressed }) => ({
          backgroundColor: inline ? "transparent" : "#111A17DE",
          width: inline ? 36 : 44,
          minHeight: 44,
          paddingHorizontal: inline ? 0 : 8,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.6 : 1,
        })}
        disabled={togglingFavorite}
        accessibilityLabel={
          selected
            ? l("Favoriden çıkar", "Remove from favorites")
            : l("Favoriye ekle", "Add to favorites")
        }
        onPress={() => {
          const next = selected
            ? favoriteIds.filter((value) => value !== id)
            : [...favoriteIds, id];
          setTogglingFavorite(true);
          void writePortfolioFavorites(uid, next)
            .then(
              () => setFavoriteIds(next),
              () => fail(true),
            )
            .finally(() => setTogglingFavorite(false));
        }}
      >
        <Heart
          size={21}
          color={selected ? "#F05A69" : inline ? c.ink : "#FFFFFF"}
          fill={selected ? "#FF7979" : "none"}
        />
      </Pressable>
    );
  }
  function excerptFor(p: SavedPortfolio) {
    return p.settings.ids
      .flatMap((id) => {
        const m = moments.find((x) => x.id === id && x.status === "published");
        if (!m) return [];
        const edit = p.settings.edits[id];
        return [
          [
            edit?.title ?? m.title,
            m.event_date,
            edit?.description ?? m.description,
            m.tags.map((t) => "#" + t).join(" "),
          ]
            .filter(Boolean)
            .join("\n"),
        ];
      })
      .join("\n\n");
  }
  async function publishBookDirect(book: SavedPortfolio) {
    if (!db || !uid || saving) return;
    await update(async () => {
      const ids = book.settings.ids;
      const { data: assets } = await db
        .from("assets")
        .select("moment_id,storage_key")
        .in("moment_id", ids)
        .eq("status", "ready")
        .like("mime", "image/%")
        .order("storage_key")
        .throwOnError();
      const order = new Map(ids.map((id, index) => [id, index]));
      const keys = [
        ...new Set(
          assets
            .sort(
              (a, b) =>
                (order.get(a.moment_id) ?? 0) - (order.get(b.moment_id) ?? 0),
            )
            .map((asset) => asset.storage_key),
        ),
      ].slice(0, 24);
      const sources = new Map<string, string[]>();
      if (keys.length) {
        const { data: signed, error } = await db.storage
          .from("everfolio")
          .createSignedUrls(keys, 3600);
        if (error) throw error;
        for (const [index, key] of keys.entries()) {
          const uri = signed[index]?.signedUrl;
          if (!uri) throw Error("missing photo");
          sources.set(":" + key, [uri]);
        }
      }
      const encoded = await pdfPhotos(
        keys.map((key) => ":" + key),
        {},
        sources,
        24,
        960,
      );
      const gallery = keys.flatMap((key) => {
        const photo = encoded.get(":" + key)?.[0];
        return photo ? [photo] : [];
      });
      if (gallery.reduce((sum, photo) => sum + photo.length, 0) > 12_000_000)
        throw Object.assign(new Error("gallery size"), { code: "23514" });
      let thumbnail: string | null = null;
      if (gallery[0]) {
        if (gallery[0].length <= 200000) thumbnail = gallery[0];
        else {
          try {
            const thumb = (
              await pdfPhotos(
                ["cover"],
                { cover: jpeg(gallery[0]) },
                undefined,
                1,
                160,
                0.35,
              )
            ).get("cover")?.[0];
            if (thumb && thumb.length <= 200000) thumbnail = thumb;
          } catch {
            thumbnail = null;
          }
        }
      }
      const line = profileLine.trim();
      const description =
        (line ? (tr ? "Öğrenci: " : "Student: ") + line + "\n\n" : "") +
        excerptFor(book).slice(0, 4000);
      const values = {
        gallery,
        thumbnail,
        theme: book.settings.theme,
        title: book.title.trim(),
        description,
      };
      const table = db.from("published_portfolios");
      const publish = (fields: typeof values & { theme_music?: boolean }) =>
        table
          .insert({ id: book.id, ...fields })
          .select("id")
          .single();
      const result = await publish({
        ...values,
        theme_music: book.settings.music === "theme",
      });
      if (result.error) {
        if (
          result.error.code !== "PGRST204" ||
          !result.error.message.includes("theme_music")
        )
          throw result.error;
        const legacy = await publish({
          ...values,
          theme: values.theme > 2 ? 0 : values.theme,
        });
        if (legacy.error) throw legacy.error;
      }
    }, book.id);
  }
  const handledPublishTarget = useRef("");
  useEffect(() => {
    if (!publishTarget) {
      handledPublishTarget.current = "";
      return;
    }
    if (loading || handledPublishTarget.current === publishTarget.id) return;
    const target = publishTarget;
    handledPublishTarget.current = target.id;
    if (!db || !uid) {
      onPublishTargetHandled?.();
      return;
    }
    choose(undefined);
    notify("");
    setPublishError("");
    setPublishedId("");
    const publishedPage = pages.find((page) => page.id === target.id);
    if (publishedPage) {
      void viewPublication(publishedPage, true).finally(() =>
        onPublishTargetHandled?.(),
      );
    } else {
      void publishBookDirect(target).finally(() => onPublishTargetHandled?.());
    }
  }, [
    publishTarget,
    loading,
    db,
    uid,
    pages,
    profileLine,
    onPublishTargetHandled,
  ]);

  function extraActions(p: SavedPortfolio) {
    const page = pages.find((x) => x.id === p.id);
    return (
      <>
        {!!uid && db && !page && (
          <EntryAction
            icon={Globe}
            tone={3}
            label={l("Yayınla", "Publish")}
            disabled={saving}
            hint={l("Herkese açık yap", "Make public")}
            run={() => {
              dismiss();
              void publishBookDirect(p);
            }}
          />
        )}
        {!!uid && db && page && (
          <>
            <EntryAction
              icon={Globe}
              tone={3}
              label={l("Yayın", "Public")}
              hint={l("Yayını düzenle", "Edit publication")}
              disabled={saving}
              run={() => {
                dismiss();
                choose(undefined);
                notify("");
                setPublishError("");
                setPublishedId("");
                void viewPublication(page, true);
              }}
            />
            <EntryAction
              icon={EyeOff}
              tone={1}
              label={l("Gizle", "Hide")}
              hint={l("Yayını kaldır", "Unpublish")}
              disabled={saving}
              run={() => {
                dismiss();
                setRemoving(p.id);
              }}
            />
          </>
        )}
        <BookMenu
          videos={videos}
          db={uid ? db : null}
          book={p}
          moments={moments}
          tr={tr}
          copy={async () => {
            await createBook(
              p.title.slice(0, 108) + l(" · Kopya", " · Copy"),
              p.settings,
            );
            refresh((n) => n + 1);
          }}
          remove={async () => {
            if (db && uid)
              await db
                .from("portfolios")
                .delete()
                .eq("id", p.id)
                .select("id")
                .single()
                .throwOnError();
            else localChange(p, true);
            refresh((n) => n + 1);
          }}
        />
      </>
    );
  }
  const heldMenu = (
    <Sheet open={!!held} close={dismiss}>
      {held && (
        <>
          <Text style={s.heading}>{held.title}</Text>
          {confirmDelete && target && create ? (
            <>
              <Text style={s.label}>
                {l("Portfolyo silinsin mi?", "Delete portfolio?")}
              </Text>
              <Text style={s.body}>
                {l(
                  "Portfolyo, yayını ve paylaşım bağlantıları silinir. Anıların ve dosyaların Eklediklerim’de kalır.",
                  "The portfolio and its shares will be deleted. All memories and files remain in My Entries.",
                )}
              </Text>
              <Button
                disabled={saving}
                text={l("Portfolyoyu sil", "Delete portfolio")}
                press={() => {
                  dismiss();
                  void update(async () => {
                    if (db && uid)
                      await db
                        .from("portfolios")
                        .delete()
                        .eq("id", target.id)
                        .select("id")
                        .single()
                        .throwOnError();
                    else localChange(target, true);
                  });
                }}
              />
              <Button text={l("Vazgeç", "Cancel")} press={dismiss} />
            </>
          ) : (
            <EntryActions>
              {!!target && !!create && (
                <EntryAction
                  danger
                  icon={Trash2}
                  label={l("Sil", "Delete")}
                  run={() => confirm(true)}
                />
              )}
              <EntryAction
                icon={Share}
                tone={5}
                label={l("Paylaş", "Share")}
                run={() => {
                  if (held.published) {
                    void sharePublished(held.id)
                      .then(dismiss)
                      .catch(() => {
                        dismiss();
                        fail(true);
                      });
                  } else if (target) {
                    dismiss();
                    open(target, "export");
                  }
                }}
              />
              {!!target && !!create && (
                <EntryAction
                  icon={Pencil}
                  tone={4}
                  label={l("Düzenle", "Edit")}
                  run={() => {
                    dismiss();
                    open(target, "edit");
                  }}
                />
              )}
              {!feed && target && extraActions(target)}
            </EntryActions>
          )}
        </>
      )}
    </Sheet>
  );
  return (
    <View style={s.stack}>
      {!publicOnly && (
        <View style={s.between}>
          <Text style={[s.title, { flex: 1 }]}>
            {l("Portfolyolarım", "Portfolios")}
          </Text>
          {create && !feed && !viewingFavorites && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={l("Portfolyo Oluştur", "Create portfolio")}
              onPress={create}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: c.soft,
              }}
            >
              <Plus size={23} color={c.accent} />
            </Pressable>
          )}
        </View>
      )}
      {tabs}
      {heldMenu}
      {publicOnly && (
        <Text style={s.meta}>
          {l("Oy vermek için giriş yapın.", "Sign in to vote.")}
        </Text>
      )}
      {!publicOnly && !uid && (
        <Text style={s.meta}>
          {l(
            "Demo · Kaydedilenler bu oturumda kalır. Yayınlamak ve oy vermek için giriş yapın.",
            "Demo · Saved for this session. Sign in to publish or vote.",
          )}
        </Text>
      )}
      {error && (
        <View style={s.stack}>
          <Text accessibilityRole="alert" style={s.body}>
            {l(
              "Portfolyo işlemi tamamlanamadı.",
              "Portfolio operation failed.",
            )}
          </Text>
          <Button
            icon={Refresh}
            text={l("Yenile", "Refresh")}
            press={() => refresh((n) => n + 1)}
          />
        </View>
      )}
      {viewingFavorites && !!favoriteIds?.length && (
        <TextInput
          accessibilityLabel={l("Başlık veya isim ara", "Search title or name")}
          placeholder={l("Başlık veya isim ara", "Search title or name")}
          placeholderTextColor={c.sub}
          value={favoriteQuery}
          onChangeText={setFavoriteQuery}
          style={s.input}
        />
      )}
      {feed ? (
        <View style={s.stack}>
          <TextInput
            accessibilityLabel={l(
              "Herkese açık portfolyoları keşfet",
              "Discover public portfolios",
            )}
            value={discovery}
            onChangeText={search}
            placeholder={l(
              "Herkese açık portfolyoları keşfet",
              "Discover public portfolios",
            )}
            placeholderTextColor={c.sub}
            returnKeyType="search"
            onSubmitEditing={() => {
              apply(discovery.trim());
              paginate(0);
            }}
            style={s.input}
          />
          {(offset > 0 || pages.length >= 50) && (
            <View style={s.wrap}>
              {offset > 0 && (
                <Button
                  icon={ArrowLeft}
                  text={l("Önceki", "Previous")}
                  press={() => paginate((n) => Math.max(0, n - 50))}
                />
              )}
              {pages.length >= 50 && (
                <Button
                  icon={ArrowRight}
                  text={l("Sonraki", "Next")}
                  press={() => paginate((n) => n + 50)}
                />
              )}
            </View>
          )}
        </View>
      ) : null}
      {(loading || saving) && (
        <Loading
          label={
            saving
              ? l("İşlem yapılıyor…", "Working…")
              : l("Yükleniyor…", "Loading…")
          }
        />
      )}
      <View style={cinemaGrid}>
        {!loading &&
          !feed &&
          listedMine.map((p) => {
            const page = pages.find((x) => x.id === p.id);
            const excerpts = excerptFor(p);
            return (
              <PublicCard
                key={p.id}
                actions={
                  <View
                    style={[
                      s.row,
                      {
                        borderTopWidth: 1,
                        borderTopColor: c.line,
                        justifyContent: "flex-end",
                        gap: 2,
                      },
                    ]}
                  >
                    {favoriteAction(p.id, true)}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={l("Paylaş", "Share")}
                      onPress={() => {
                        if (page) {
                          void sharePublished(p.id).catch(() => fail(true));
                        } else {
                          open(p, "export");
                        }
                      }}
                      style={{
                        width: 36,
                        height: 44,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Share size={21} color={c.ink} />
                    </Pressable>
                  </View>
                }
              >
                {page && publishedId === p.id && (
                  <Text
                    accessibilityRole="alert"
                    style={[s.label, { color: c.accent, padding: 8 }]}
                  >
                    {l(
                      "Yayınlandı · Herkese Açık sekmesinde görebilirsin.",
                      "Published · View it under Public.",
                    )}
                  </Text>
                )}
                <PortfolioCard
                  onHold={() =>
                    hold({ id: p.id, title: p.title, published: !!page })
                  }
                  title={p.title}
                  description={
                    viewingFavorites &&
                    !publicText(page?.description || "").byline &&
                    profileLine
                      ? "Student: " +
                        profileLine +
                        "\n\n" +
                        (page?.description || excerpts)
                      : page?.description || excerpts
                  }
                  theme={p.settings.theme}
                  owned={viewingFavorites}
                  years={moments
                    .filter((m) => p.settings.ids.includes(m.id))
                    .map((m) => m.event_date || "")}
                  images={
                    p.settings.photos
                      ? p.settings.ids
                          .map((id) => covers[id])
                          .filter(Boolean)
                          .slice(0, 3)
                      : []
                  }
                  meta={
                    viewingFavorites
                      ? page
                        ? l("Herkese açık", "Public")
                        : l("Özel", "Private")
                      : [
                          p.settings.ids.length + " " + l("anı", "entries"),
                          ...(p.settings.ids.some((id) => videos[id]?.length)
                            ? ["▶ Video"]
                            : []),
                          page
                            ? l("Herkese açık", "Public")
                            : l("Özel", "Private"),
                        ].join(" · ")
                  }
                  onOpen={() => open(p, undefined, !!page)}
                />
                {!viewingFavorites && !!uid && page && (
                  <View style={footer}>{reactions(page)}</View>
                )}
                {db && page && removing === p.id && (
                  <View style={s.stack}>
                    <Text style={s.body}>
                      {l(
                        "Yayın ve aldığı oylar kaldırılsın mı? Portfolyon sende kalacak.",
                        "Remove the publication and its votes? Your portfolio will remain private.",
                      )}
                    </Text>
                    <View style={s.wrap}>
                      <Button
                        disabled={saving}
                        icon={X}
                        text={l("İptal", "Cancel")}
                        press={() => setRemoving(undefined)}
                      />
                      <Button
                        disabled={saving}
                        icon={EyeOff}
                        text={l("Yayını kaldır", "Unpublish")}
                        press={() =>
                          void update(async () => {
                            await db
                              .from("published_portfolios")
                              .delete()
                              .eq("id", p.id)
                              .throwOnError();
                            setRemoving(undefined);
                          })
                        }
                      />
                    </View>
                  </View>
                )}
                {db && draft?.id === p.id && (
                  <Sheet open close={closePublication}>
                    <Text style={s.heading}>
                      {page
                        ? l("Yayını düzenle", "Edit publication")
                        : l("Portfolyoyu yayınla", "Publish portfolio")}
                    </Text>

                    <Text style={s.body}>
                      {l(
                        "Aşağıdaki metin ve seçtiğin fotoğraflar herkese açık olacak. Yayınlamadan önce kişisel bilgileri kontrol et.",
                        "The text and selected photos below will be public. Review personal information before publishing.",
                      )}
                    </Text>
                    <Field
                      label={l(
                        "Herkese açık ad soyad · sınıf",
                        "Public full name · grade",
                      )}
                      maxLength={150}
                      value={byline}
                      onChangeText={writeByline}
                      placeholder={l(
                        "Ad Soyad · 6. sınıf",
                        "Full name · Grade 6",
                      )}
                    />
                    <Text style={s.meta}>
                      {l(
                        "Bu satırı herkes görebilir. Gizlemek için boş bırak.",
                        "Anyone can see this line. Leave it blank to hide it.",
                      )}
                    </Text>
                    {profileLine !== byline && !!profileLine && (
                      <Button
                        text={l("Profilden doldur", "Use profile details")}
                        press={() => writeByline(profileLine)}
                      />
                    )}
                    <Field
                      label={l("Herkese açık başlık", "Public title")}
                      value={draft.title}
                      maxLength={120}
                      onChangeText={(title) => setDraft({ ...draft, title })}
                    />
                    <Field
                      label={l("Herkese açık tanıtım", "Public introduction")}
                      value={draft.description}
                      multiline
                      maxLength={4000}
                      onChangeText={(description) =>
                        setDraft({ ...draft, description })
                      }
                    />
                    <Text style={s.label}>
                      {l("Herkese açık fotoğraflar", "Public photos")} ·{" "}
                      {draft.gallery?.length ?? 0}
                    </Text>
                    <Button
                      disabled={
                        saving || loadingChoices || choices?.id === p.id
                      }
                      icon={Images}
                      text={
                        loadingChoices
                          ? l("Hazırlanıyor…", "Preparing…")
                          : l(
                              "Anılardan fotoğraf seç",
                              "Choose photos from memories",
                            )
                      }
                      press={() => void preparePhotos(p)}
                    />
                    {choices?.id === p.id && (
                      <>
                        <Text style={s.meta}>
                          {l(
                            "Yayınlamak istediğin fotoğraflara dokun. İlk 24 fotoğraf gösteriliyor.",
                            "Tap photos to include. Showing the first 24 photos.",
                          )}
                        </Text>
                        <ScrollView
                          horizontal
                          contentContainerStyle={{ gap: 10 }}
                        >
                          {Object.keys(choices.urls).map((photo, index) => {
                            const selected =
                              draft.gallery?.includes(photo) ?? false;
                            return (
                              <Pressable
                                key={index}
                                accessibilityRole="checkbox"
                                accessibilityState={{ checked: selected }}
                                accessibilityLabel={
                                  l("Fotoğraf ", "Photo ") + (index + 1)
                                }
                                disabled={
                                  saving ||
                                  (!selected &&
                                    (draft.gallery?.length ?? 0) >= 24)
                                }
                                onPress={() =>
                                  setDraft({
                                    ...draft,
                                    gallery: selected
                                      ? draft.gallery?.filter(
                                          (x) => x !== photo,
                                        )
                                      : [...(draft.gallery ?? []), photo],
                                  })
                                }
                                style={{ gap: 5 }}
                              >
                                <ThumbnailImage
                                  source={{ uri: previewPhoto(photo) }}
                                  style={{
                                    width: 116,
                                    height: 116,
                                    borderRadius: 14,
                                  }}
                                  resizeMode="contain"
                                />
                                <Text style={[s.label, { color: c.accent }]}>
                                  {selected
                                    ? l("✓ Seçildi", "✓ Selected")
                                    : l("+ Ekle", "+ Add")}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                      </>
                    )}
                    {!!photoMessage && (
                      <Text style={s.meta}>{photoMessage}</Text>
                    )}
                    {!!draft.gallery?.length && (
                      <>
                        <Text style={s.meta}>
                          {l(
                            "İlk fotoğraf kapaktır. Paylaşmak istemediklerini kaldır. En fazla 24 fotoğraf.",
                            "The first photo is the cover. Remove any photos you want to keep private. Up to 24 photos.",
                          )}
                        </Text>
                        <ScrollView
                          horizontal
                          contentContainerStyle={{ gap: 10 }}
                        >
                          {draft.gallery.map((photo, i) => (
                            <View key={i} style={{ width: 128, gap: 4 }}>
                              <StoryPhoto
                                uri={previewPhoto(photo)}
                                label={draft.title}
                                photos={draftSlides}
                              >
                                <ThumbnailImage
                                  source={{ uri: previewPhoto(photo) }}
                                  style={{ height: 128, borderRadius: 14 }}
                                  resizeMode="contain"
                                />
                              </StoryPhoto>
                              <Button
                                disabled={saving}
                                icon={X}
                                text={l("Kaldır", "Remove")}
                                press={() =>
                                  setDraft({
                                    ...draft,
                                    gallery: draft.gallery?.filter(
                                      (_, index) => i !== index,
                                    ),
                                  })
                                }
                              />
                            </View>
                          ))}
                        </ScrollView>
                        <Button
                          disabled={saving}
                          icon={X}
                          text={l(
                            "Tüm fotoğrafları kaldır",
                            "Remove all photos",
                          )}
                          press={() => setDraft({ ...draft, gallery: [] })}
                        />
                      </>
                    )}
                    {excerpts.length > 4000 && (
                      <Text style={s.meta}>
                        {l(
                          "Metin 4000 karakterle sınırlı. Sonunu kontrol edin.",
                          "Text limited to 4000 characters. Check the ending.",
                        )}
                      </Text>
                    )}
                    <View style={s.wrap}>
                      <Button
                        disabled={saving}
                        icon={Refresh}
                        text={l("Anılardan doldur", "Refill from entries")}
                        press={() =>
                          setDraft({
                            ...draft,
                            description: excerpts.slice(0, 4000),
                          })
                        }
                      />
                      <Button
                        disabled={saving}
                        icon={X}
                        text={l("Vazgeç", "Cancel")}
                        press={closePublication}
                      />
                    </View>
                    {(!draft.title.trim() || !draft.description.trim()) && (
                      <Text style={{ color: c.danger }}>
                        {l(
                          "Başlık ve tanıtım metni gerekli.",
                          "Enter a title and introduction.",
                        )}
                      </Text>
                    )}
                    {excess > 0 && (
                      <Text
                        accessibilityRole="alert"
                        style={{ color: c.danger }}
                      >
                        {l(
                          "Tanıtım metnini {n} karakter kısalt.",
                          "Shorten the introduction by {n} characters.",
                        ).replace("{n}", String(excess))}
                      </Text>
                    )}
                    {exceedsLimit && (
                      <Text style={{ color: c.danger }}>
                        {l(
                          "Fotoğraflar yayın sınırını aşıyor. Birkaçını kaldır.",
                          "Photos exceed the publication limit. Remove some photos.",
                        )}
                      </Text>
                    )}
                    {!!publishError && (
                      <Text
                        accessibilityRole="alert"
                        style={{ color: c.danger }}
                      >
                        {publishError}
                      </Text>
                    )}
                    <Button
                      primary
                      icon={Globe}
                      text={
                        saving
                          ? l("Hazırlanıyor…", "Preparing…")
                          : page
                            ? l("Yayını güncelle", "Update publication")
                            : l("Herkese açık yayınla", "Publish publicly")
                      }
                      disabled={
                        saving ||
                        excess > 0 ||
                        exceedsLimit ||
                        !draft.title.trim() ||
                        !draft.description.trim()
                      }
                      press={() =>
                        void update(async () => {
                          const table = db.from("published_portfolios");
                          const selectedPhotos = draft.gallery ?? [];
                          const newPhotos = selectedPhotos.filter((photo) =>
                            photo.startsWith(":"),
                          );
                          const sources = new Map<string, string[]>();
                          if (newPhotos.length) {
                            const { data, error } = await db.storage
                              .from("everfolio")
                              .createSignedUrls(
                                newPhotos.map((photo) => photo.slice(1)),
                                600,
                              );
                            if (error) throw error;
                            for (const [index, photo] of newPhotos.entries()) {
                              const uri = data[index]?.signedUrl;
                              if (!uri) throw Error("missing photo");
                              sources.set(photo, [uri]);
                            }
                          }
                          const encoded = await pdfPhotos(
                            newPhotos,
                            {},
                            sources,
                            24,
                            960,
                          );
                          const gallery = selectedPhotos.map((photo) => {
                            if (!photo.startsWith(":")) return photo;
                            const result = encoded.get(photo)?.[0];
                            if (!result) throw Error("missing photo");
                            return result;
                          });
                          if (
                            gallery.reduce(
                              (sum, photo) => sum + photo.length,
                              0,
                            ) > 12_000_000
                          )
                            throw Object.assign(new Error("gallery size"), {
                              code: "23514",
                            });
                          // A cover is optional. Keep the selected gallery even if the device cannot resize a data URI.
                          let thumbnail: string | null = null;
                          if (gallery.length) {
                            if (gallery[0].length <= 200000)
                              thumbnail = gallery[0];
                            else
                              try {
                                const thumb = (
                                  await pdfPhotos(
                                    ["cover"],
                                    { cover: jpeg(gallery[0]) },
                                    undefined,
                                    1,
                                    160,
                                    0.35,
                                  )
                                ).get("cover")?.[0];
                                if (thumb && thumb.length <= 200000)
                                  thumbnail = thumb;
                              } catch {
                                thumbnail = null;
                              }
                          }
                          const values = {
                            gallery,
                            thumbnail: thumbnail ?? null,
                            theme: p.settings.theme,
                            title: draft.title.trim(),
                            description: publicDescription,
                          };
                          const publish = (
                            fields: typeof values & { theme_music?: boolean },
                          ) =>
                            (page
                              ? table.update(fields).eq("id", p.id)
                              : table.insert({ id: p.id, ...fields })
                            )
                              .select("id")
                              .single();
                          const result = await publish({
                            ...values,
                            theme_music: p.settings.music === "theme",
                          });
                          if (result.error) {
                            // Older servers only know the three original cover colours.
                            if (
                              result.error.code !== "PGRST204" ||
                              !result.error.message.includes("theme_music")
                            )
                              throw result.error;
                            const legacy = await publish({
                              ...values,
                              theme: values.theme > 2 ? 0 : values.theme,
                            });
                            if (legacy.error) throw legacy.error;
                          }
                        }, p.id)
                      }
                    />
                  </Sheet>
                )}
              </PublicCard>
            );
          })}
        {!loading &&
          (feed || viewingFavorites) &&
          db &&
          listedPublic.map((p) => (
            <PublicCard
              key={p.id}
              actions={
                <PublicActions compact db={db} uid={uid} id={p.id} tr={tr}>
                  {reactions(p, true)}
                  {favoriteAction(p.id, true)}
                </PublicActions>
              }
            >
              <PortfolioCard
                title={p.title}
                description={p.description}
                theme={p.theme ?? 0}
                owned={mine.some((book) => book.id === p.id)}
                images={p.thumbnail ? [jpeg(p.thumbnail)] : []}
                meta={[
                  l("Herkese açık", "Public"),
                  new Date(p.published_at).toLocaleDateString(
                    dateLocale("en-US"),
                  ),
                ].join(" · ")}

                onHold={() =>
                  hold({ id: p.id, title: p.title, published: true })
                }
                onOpen={() => {
                  const owned = mine.find((book) => book.id === p.id);
                  if (owned) open(owned, undefined, true);
                  else void viewPublication(p);
                }}
              />
            </PublicCard>
          ))}
      </View>
      {reading && (
        <Modal visible animationType="slide" onRequestClose={close}>
          <SafeAreaView
            {...edgeBack}
            style={{ flex: 1, backgroundColor: c.bg }}
          >
            <View
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                alignItems: "flex-start",
              }}
            >
              <Button
                icon={ArrowLeft}
                text={l("Herkese Açık", "Public")}
                press={close}
              />
            </View>
            <ScrollView
              ref={reader}
              contentContainerStyle={{
                width: "100%",
                maxWidth: 600,
                alignSelf: "center",
                padding: 16,
                paddingBottom: 48,
                gap: 16,
              }}
            >
              <Cinema
                title={reading.title}
                firstPageGallery={slides.length > 1}
                background={palette.ink}
                photos={slides}
                top={() => reader.current?.scrollTo({ y: 0, animated: false })}
                meta={[
                  publicText(reading.description).byline,
                  new Date(reading.published_at).toLocaleDateString(
                    dateLocale("en-US"),
                  ),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              >
                {publicText(reading.description)
                  .text.split(/\n\s*\n/)
                  .filter((part) => part.trim())
                  .map((part, index) => {
                    const [heading, date, ...body] = part.trim().split("\n");
                    return (
                      <View key={index} style={s.stack}>
                        {index === 0 && !!slides.length && (
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            snapToInterval={292}
                            decelerationRate="fast"
                            contentContainerStyle={{ gap: 12 }}
                          >
                            {slides.map((photo, photoIndex) => (
                              <View
                                key={photoIndex}
                                style={{ width: 280, gap: 6 }}
                              >
                                <StoryPhoto
                                  uri={photo}
                                  label={reading.title}
                                  photos={slides}
                                >
                                  <Image
                                    source={{ uri: photo }}
                                    resizeMode="contain"
                                    style={{
                                      width: 280,
                                      height: 300,
                                      borderRadius: 18,
                                      backgroundColor: c.card,
                                    }}
                                  />
                                </StoryPhoto>
                                <Text style={s.meta}>
                                  {photoIndex + 1} / {slides.length}
                                </Text>
                              </View>
                            ))}
                          </ScrollView>
                        )}
                        {!!date && (
                          <Text
                            style={[
                              s.meta,
                              { color: c.accent, letterSpacing: 1.2 },
                            ]}
                          >
                            {date}
                          </Text>
                        )}
                        <Text style={s.title}>{heading}</Text>
                        {!!body.length && (
                          <Text selectable style={s.body}>
                            {body.join("\n")}
                          </Text>
                        )}
                      </View>
                    );
                  })}
              </Cinema>
              {db && (
                <>
                  <PublicActions db={db} uid={uid} id={reading.id} tr={tr}>
                    {reactions(reading)}
                    <EntryActions compact>
                      {reading.theme_music && (
                        <MusicPicker
                          theme={reading.theme ?? 0}
                          choice="theme"
                          autoPlay
                          compact
                        />
                      )}
                    </EntryActions>
                  </PublicActions>
                </>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
      {!loading &&
        !error &&
        (viewingFavorites
          ? !listedMine.length && !listedPublic.length
          : feed
            ? !pages.length
            : !mine.length) && (
          <View style={s.card}>
            <AlbumArt />
            <Text style={[s.meta, { textAlign: "center" }]}>
              {viewingFavorites && favoriteQuery.trim()
                ? l("Sonuç bulunamadı.", "No results.")
                : viewingFavorites
                  ? l(
                      "Henüz favori portfolyo yok.",
                      "No favorite portfolios yet.",
                    )
                  : l("Henüz portfolyo yok.", "No portfolios yet.")}
            </Text>
            {create && section === "mine" && (
              <View style={{ alignSelf: "center", marginVertical: 10 }}>
                <Button
                  primary
                  icon={Plus}
                  text={l(
                    "İlk portfolyonu oluştur",
                    "Create your first portfolio",
                  )}
                  press={create}
                />
              </View>
            )}
          </View>
        )}
    </View>
  );
}

type Section = "mine" | "shared" | "favorites";
export function PortfolioTabs({
  tr,
  section,
  selectSection,
}: {
  tr: boolean;
  section: Section;
  selectSection: (next: Section) => void;
}) {
  const { s, c } = useDesign();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        gap: 6,
        paddingVertical: 5,
      }}
    >
      {(["mine", "shared", "favorites"] as const).map((next) => {
        const active = section === next;
        return (
          <Pressable
            key={next}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                selectSection(next);
              }
            }}
            style={({ pressed }) => ({
              flex: next === "mine" ? 0.75 : next === "shared" ? 1.2 : 1.05,
              minHeight: 44,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 24,
              backgroundColor: active ? c.action : c.soft,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[
                s.label,
                {
                  textAlign: "center",
                  fontSize: 13,
                  color: active ? c.onAction : c.body,
                },
              ]}
            >
              {next === "shared"
                ? l("Herkese Açık", "Public")
                : next === "favorites"
                  ? l("Favorilerim", "My Favorites")
                  : l("Özel", "Private")}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
