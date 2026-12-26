import Heart from "lucide-react-native/icons/heart";
import {
  readPortfolioFavorites,
  writePortfolioFavorites,
} from "./favoriteStore";
import { ThumbnailImage } from "./ThumbnailImage";
import { useRef, type ReactNode } from "react";
import {
  Animated,
  Image,
  Text,
  View,
  Pressable,
  Modal,
  ScrollView,
} from "react-native";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Trash2 from "lucide-react-native/icons/trash-2";
import { sharePublished, BookMenu, PublicActions } from "./Distribution";
import { MusicPicker } from "./MusicPicker";
import { themeIcons } from "./ThemePicker";
import { dateLocale, localize as l } from "./languages";
import Plus from "lucide-react-native/icons/plus";

import Share from "lucide-react-native/icons/share";
import { EntryAction, EntryActions } from "./EntryActions";
import Eye from "lucide-react-native/icons/eye";
import Globe from "lucide-react-native/icons/globe";
import Images from "lucide-react-native/icons/images";
import Refresh from "lucide-react-native/icons/refresh-cw";
import X from "lucide-react-native/icons/x";
import Search from "lucide-react-native/icons/search";

import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowRight from "lucide-react-native/icons/arrow-right";

import { useEdgeBack } from "./edgeBack";

import { randomUUID } from "expo-crypto";
import { pdfPhotos } from "./pdfPhotos";
import ThumbsUp from "lucide-react-native/icons/thumbs-up";
import ThumbsDown from "lucide-react-native/icons/thumbs-down";
import Pencil from "lucide-react-native/icons/pencil";
import EyeOff from "lucide-react-native/icons/eye-off";
import Medal from "lucide-react-native/icons/medal";
import Orbit from "lucide-react-native/icons/orbit";
import Album from "lucide-react-native/icons/book-open";
import { tones, Button, Field, useDesign, Loading, Sheet } from "./design";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlbumArt } from "./AlbumArt";
import { Cover, StoryPhoto } from "./Media";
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
export function PortfolioCard({
  title,
  description,
  meta,
  theme = 0,
  image,
  onHold,
  onOpen,
  onPhoto,
  favorite,
}: {
  title: string;
  description: string;
  meta: string;
  theme?: number;
  image?: string | number;
  onHold?: () => void;
  onOpen: () => void;
  onPhoto?: () => void;
  favorite?: ReactNode;
}) {
  const { s, c } = useDesign();
  const { byline, text } = publicText(description);
  const topic = title.toLocaleLowerCase("tr");
  const tile = /stem|robot|bilim|kodlama|science|teknoloji/.test(topic)
    ? 1
    : /spor|başarı|madalya|ödül|yarış|sport|award|swim/.test(topic)
      ? 2
      : theme === 1
        ? 1
        : 3;
  const warm = tile === 2 || (tile === 3 && theme === 2);
  const custom = theme > 2 ? portfolioPalettes[theme] : undefined;
  const Motif = custom
    ? themeIcons[theme]
    : tile === 1
      ? Orbit
      : tile === 2
        ? Medal
        : Album;
  return (
    <View style={{ position: "relative" }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, byline, meta].filter(Boolean).join(", ")}
        onLongPress={onHold}
        onPress={onOpen}
        style={({ pressed }) => ({ gap: 9, opacity: pressed ? 0.76 : 1 })}
      >
        <View
          style={{
            borderRadius: 8,
            boxShadow: c.isLight
              ? "0 3px 7px rgba(15,28,48,0.15)"
              : "0 5px 9px rgba(15,28,48,0.21)",
          }}
        >
          <View
            style={{
              overflow: "hidden",
              borderRadius: 8,
              minHeight: 164,
              backgroundColor: custom
                ? custom.ink
                : warm
                  ? "#A14931"
                  : "#102A48",
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingLeft: 30,
              paddingRight: 16,
              paddingVertical: 18,
            }}
          >
            <Image
              accessible={false}
              source={require("../assets/brand/linen.png")}
              resizeMode="stretch"
              style={{
                position: "absolute",
                opacity: custom?.ink ? 0.13 : 1,
                top: warm ? "-100%" : 0,
                left: 0,
                width: "100%",
                height: "200%",
              }}
            />
            <View style={{ flex: 1, gap: 8 }}>
              <Text
                numberOfLines={3}
                adjustsFontSizeToFit
                minimumFontScale={0.74}
                style={[s.heading, { color: "#FFF2D7", fontSize: 24 }]}
              >
                {title}
              </Text>
              <Text style={[s.meta, { color: "#FFF8E9", fontSize: 13 }]}>
                {meta}
              </Text>
              <Motif
                size={27}
                color={custom?.cover ?? "#FFDC97"}
                strokeWidth={1.3}
              />
            </View>
            {image != null && (
              <Pressable
                accessibilityRole="imagebutton"
                accessibilityLabel={title}
                onLongPress={onHold}
                onPress={onPhoto ?? onOpen}
                style={{ width: "41%", aspectRatio: 1.09 }}
              >
                <ThumbnailImage
                  accessibilityLabel={title}
                  source={typeof image === "string" ? { uri: image } : image}
                  resizeMode="cover"
                  style={{
                    width: "100%",
                    height: "100%",
                    borderWidth: 1,
                    borderColor: "#F6D9A4AA",
                    borderRadius: 3,
                  }}
                />
              </Pressable>
            )}
          </View>
        </View>
        {!!byline && (
          <Text style={[s.label, { paddingHorizontal: 6 }]}>{byline}</Text>
        )}
        {!!text.trim() && (
          <Text
            style={[
              s.body,
              {
                fontSize: 14,
                lineHeight: 20,
                color: c.sub,
                paddingHorizontal: 6,
              },
            ]}
            numberOfLines={2}
          >
            {text.trim()}
          </Text>
        )}
      </Pressable>
      {favorite && (
        <View style={{ position: "absolute", top: 10, end: 10 }}>
          {favorite}
        </View>
      )}
    </View>
  );
}

function ActionDrawer({
  children,
  expanded,
  toggle,
  title,
}: {
  children: ReactNode;
  expanded: boolean;
  toggle: () => void;
  title: string;
}) {
  const { c, s } = useDesign();
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: expanded ? 1 : 0,
      duration: 185,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [expanded, progress]);
  return (
    <View style={[s.row, { gap: 4 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={title + " · " + l("Diğer", "More")}
        onPress={toggle}
        style={{
          height: 44,
          width: 38,
          borderRadius: 15,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: expanded ? c.action : c.soft,
        }}
      >
        <Animated.View
          style={{
            transform: [
              {
                rotate: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", "180deg"],
                }),
              },
            ],
          }}
        >
          <ChevronRight color={expanded ? c.onAction : c.accent} size={21} />
        </Animated.View>
      </Pressable>
      <View
        style={{ flex: 1, overflow: "hidden", height: expanded ? 68 : 44 }}
        pointerEvents={expanded ? "auto" : "none"}
        accessibilityElementsHidden={!expanded}
        importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}
      >
        <Animated.View
          style={{
            width: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", "100%"],
            }),
            overflow: "hidden",
            opacity: progress,
          }}
        >
          <ScrollView
            horizontal
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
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
  open: (portfolio: SavedPortfolio, action?: "edit" | "export") => void;
  moments: Moment[];
}) {
  const { s, c } = useDesign();
  const [reading, read] = useState<PublishedPortfolio>();
  const close = () => read(undefined);
  const slides = reading?.gallery?.map(jpeg) ?? [];
  const edgeBack = useEdgeBack(!!reading, close);
  const section = publicOnly ? "shared" : selectedSection;
  const feed = section === "shared";
  const viewingFavorites = section === "favorites";
  const [favoriteIds, setFavoriteIds] = useState<string[]>();
  const [togglingFavorite, setTogglingFavorite] = useState(false);
  const [mine, setMine] = useState<SavedPortfolio[]>([]);
  const [pages, setPages] = useState<PublishedPortfolio[]>([]);
  const [drawer, expand] = useState("");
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
      expand("");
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
  function reactions(p: PublishedPortfolio) {
    if (!db) return null;
    return ([1, -1] as const).map((value) => {
      const Icon = value === 1 ? ThumbsUp : ThumbsDown;
      const active = votes[p.id] === value;
      const color = tones[value === 1 ? 5 : 1][2];
      const count = scores[p.id]?.[value === 1 ? "likes" : "dislikes"] ?? 0;
      const label =
        value === 1 ? l("Beğen", "Like") : l("Beğenmedim", "Dislike");
      return (
        <Pressable
          key={value}
          accessibilityRole="button"
          accessibilityLabel={label + ", " + count}
          accessibilityState={{ selected: active }}
          disabled={saving || !uid}
          style={({ pressed }) => [
            s.row,
            {
              minHeight: 44,
              paddingHorizontal: 12,
              borderRadius: 22,
              backgroundColor: active || pressed ? color + "20" : "transparent",
            },
          ]}
          onPress={() => void vote(p.id, value)}
        >
          <Icon size={19} color={color} fill={active ? color : "none"} />
          <Text style={s.label}>{count}</Text>
        </Pressable>
      );
    });
  }
  const tabs =
    !publicOnly && db ? (
      <PortfolioTabs
        tr={tr}
        section={section}
        selectSection={(next) => {
          choose(undefined);
          notify("");
          expand("");
          setDraft(undefined);
          setRemoving(undefined);
          selectSection(next);
        }}
      />
    ) : null;
  const listedMine = viewingFavorites
    ? mine.filter((p) => favoriteIds?.includes(p.id))
    : mine;
  const listedPublic = viewingFavorites
    ? pages.filter(
        (p) =>
          favoriteIds?.includes(p.id) && !mine.some((book) => book.id === p.id),
      )
    : pages;
  function favoriteAction(id: string) {
    if (!uid || !favoriteIds) return null;
    const selected = favoriteIds.includes(id);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected, disabled: togglingFavorite }}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: c.card,
          opacity: pressed ? 0.75 : 1,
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
        <Heart size={21} color={c.accent} fill={selected ? c.accent : "none"} />
      </Pressable>
    );
  }
  return (
    <View style={s.stack}>
      {tabs}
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
              </EntryActions>
            )}
          </>
        )}
      </Sheet>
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
      {feed ? (
        <View style={s.stack}>
          <Field
            label={l(
              "Herkese açık portfolyoları keşfet",
              "Discover portfolios",
            )}
            value={discovery}
            onChangeText={search}
            placeholder={l("Başlığa göre ara", "Search by title")}
          />
          <View style={s.wrap}>
            <Button
              icon={Search}
              text={l("Ara", "Search")}
              press={() => {
                apply(discovery.trim());
                paginate(0);
              }}
            />
            {!!filter && (
              <Button
                text={l("Tümü", "All")}
                press={() => {
                  search("");
                  apply("");
                  paginate(0);
                }}
              />
            )}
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
        </View>
      ) : create && !viewingFavorites ? (
        <Button
          primary
          icon={Plus}
          text={l("Portfolyo Oluştur", "Create portfolio")}
          press={create}
        />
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
      {!loading &&
        !feed &&
        listedMine.map((p) => {
          const page = pages.find((x) => x.id === p.id);
          const excerpts = p.settings.ids
            .flatMap((id) => {
              const m = moments.find(
                (x) => x.id === id && x.status === "published",
              );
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
          const actions = (
            <EntryActions>
              <EntryAction
                icon={Eye}
                tone={0}
                label={l("Görüntüle", "View")}
                run={() => open(p)}
              />
              {!!uid && db && !page && (
                <EntryAction
                  icon={Globe}
                  tone={3}
                  label={l("Yayınla", "Publish")}
                  disabled={saving}
                  hint={l("Herkese açık yap", "Make public")}
                  run={() => {
                    choose(undefined);
                    notify("");
                    setPublishError("");
                    setPublishedId("");
                    writeByline(profileLine);
                    setDraft({
                      id: p.id,
                      title: p.title,
                      description: excerpts.slice(0, 4000),
                      gallery: [],
                    });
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
                    run={() => setRemoving(p.id)}
                  />
                </>
              )}
              <EntryAction
                icon={Share}
                tone={5}
                label={l("Dışa aktar", "Export")}
                run={() => open(p, "export")}
              />
              <EntryAction
                icon={Pencil}
                tone={4}
                label={l("Düzenle", "Edit")}
                run={() => open(p, "edit")}
              />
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
            </EntryActions>
          );
          return (
            <View
              style={{
                gap: 6,
                borderBottomColor: c.line,
                borderBottomWidth: 1,
                paddingBottom: 8,
              }}
              key={p.id}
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
                description={page?.description || excerpts}
                theme={p.settings.theme}
                image={
                  p.settings.photos
                    ? p.settings.ids.map((id) => covers[id]).find(Boolean)
                    : undefined
                }
                meta={[
                  p.settings.ids.length + " " + l("anı", "entries"),
                  ...(p.settings.ids.some((id) => videos[id]?.length)
                    ? ["▶ Video"]
                    : []),
                  page ? l("Herkese açık", "Public") : l("Özel", "Private"),
                ].join(" · ")}
                favorite={favoriteAction(p.id)}
                onOpen={() => open(p)}
              />
              {mine.length === 1 ? (
                actions
              ) : (
                <ActionDrawer
                  title={p.title}
                  expanded={drawer === p.id}
                  toggle={() => expand(drawer === p.id ? "" : p.id)}
                >
                  {actions}
                </ActionDrawer>
              )}
              {!!uid && db && page && (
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
                    disabled={saving || loadingChoices || choices?.id === p.id}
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
                                    ? draft.gallery?.filter((x) => x !== photo)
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
                  {!!photoMessage && <Text style={s.meta}>{photoMessage}</Text>}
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
                        text={l("Tüm fotoğrafları kaldır", "Remove all photos")}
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
                    <Text accessibilityRole="alert" style={{ color: c.danger }}>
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
                    <Text accessibilityRole="alert" style={{ color: c.danger }}>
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
                                  300,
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
            </View>
          );
        })}
      {!loading &&
        (feed || viewingFavorites) &&
        db &&
        listedPublic.map((p) => (
          <View
            style={{
              gap: 6,
              borderBottomColor: c.line,
              borderBottomWidth: 1,
              paddingBottom: 8,
            }}
            key={p.id}
          >
            <PortfolioCard
              title={p.title}
              description={p.description}
              theme={p.theme ?? 0}
              image={p.thumbnail ? jpeg(p.thumbnail) : undefined}
              meta={[
                mine.some((book) => book.id === p.id)
                  ? l("Portfolyom", "My portfolio")
                  : l("Herkese açık", "Public"),
                new Date(p.published_at).toLocaleDateString(
                  dateLocale("en-US"),
                ),
              ].join(" · ")}

              onHold={() => hold({ id: p.id, title: p.title, published: true })}
              favorite={favoriteAction(p.id)}
              onOpen={() => void viewPublication(p)}
            />
            <PublicActions db={db} uid={uid} id={p.id} tr={tr}>
              {reactions(p)}
            </PublicActions>
          </View>
        ))}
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
              contentContainerStyle={{
                width: "100%",
                maxWidth: 600,
                alignSelf: "center",
                padding: 16,
                paddingBottom: 48,
                gap: 16,
              }}
            >
              <View
                style={[
                  s.card,
                  { backgroundColor: palette.cover, padding: 24 },
                ]}
              >
                {!!reading.gallery?.length && (
                  <StoryPhoto
                    label={reading.title}
                    uri={slides[0]}
                    photos={slides}
                  >
                    <Cover category="memory" height={186} uri={slides[0]} />
                  </StoryPhoto>
                )}
                <Text style={[s.meta, { color: palette.accent }]}>
                  EVERFOLIO ·{" "}
                  {new Date(reading.published_at).toLocaleDateString(
                    dateLocale("en-US"),
                  )}
                </Text>
                <Text style={[s.title, { color: palette.ink }]}>
                  {reading.title}
                </Text>
                {!!publicText(reading.description).byline && (
                  <Text style={[s.label, { color: palette.ink }]}>
                    {publicText(reading.description).byline}
                  </Text>
                )}
              </View>
              {reading.theme_music && (
                <MusicPicker theme={reading.theme ?? 0} choice="theme" />
              )}
              {!!reading.gallery?.length && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={292}
                  decelerationRate="fast"
                  contentContainerStyle={{ gap: 12 }}
                >
                  {slides.map((photo, index) => (
                    <View key={index} style={{ width: 280, gap: 6 }}>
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
                        {index + 1} / {reading.gallery?.length}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              )}
              {publicText(reading.description)
                .text.split(/\n\s*\n/)
                .filter((part) => part.trim())
                .map((part, index) => {
                  const [heading, ...body] = part.trim().split("\n");
                  return (
                    <View key={index} style={s.card}>
                      {body.length > 0 && (
                        <Text style={s.heading}>{heading}</Text>
                      )}
                      <Text selectable style={s.body}>
                        {body.length ? body.join("\n") : heading}
                      </Text>
                    </View>
                  );
                })}
              {db && (
                <>
                  <PublicActions db={db} uid={uid} id={reading.id} tr={tr}>
                    {reactions(reading)}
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
              {viewingFavorites
                ? l(
                    "Henüz favori portfolyo yok.",
                    "No favorite portfolios yet.",
                  )
                : l("Henüz portfolyo yok.", "No portfolios yet.")}
            </Text>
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
        backgroundColor: c.bg,
        borderBottomWidth: 1,
        borderColor: c.line,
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
              borderBottomWidth: 3,
              borderBottomColor: active ? c.action : "transparent",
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
                  fontSize: 15,
                  color: active ? c.accent : c.body,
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
