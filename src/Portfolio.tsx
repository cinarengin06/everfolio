import { responsiveLayout } from "./responsive";
import { claimThemePrompt } from "./favoriteStore";
import { ThemePicker } from "./ThemePicker";
import { localize as l } from "./languages";
import { LanguagePicker } from "./LanguagePicker";
import { useIncomingFiles } from "./incomingFiles";
import { DemoBooks, DemoReading, Evidence, type DemoBook } from "./Demo";
import { demoStories } from "./demoStories";
import { PortfolioTabs, PortfolioLibrary } from "./PortfolioLibrary";

import { PhotoViewer } from "./PhotoViewer";
import Users from "lucide-react-native/icons/users";
import { ProfileGroup, ProfileRow, ProfileSection } from "./ProfileMenu";
import { LegalLinks } from "./Account";
import LogOut from "lucide-react-native/icons/log-out";

import Play from "lucide-react-native/icons/circle-play";
import Sun from "lucide-react-native/icons/sun";
import Moon from "lucide-react-native/icons/moon";
import Monitor from "lucide-react-native/icons/monitor";
import UserPlus from "lucide-react-native/icons/user-plus";
import { useVideoPosters } from "./useVideoPosters";
import { AttachmentGallery } from "./AttachmentGallery";
import { PrintMemory } from "./PrintMemory";
import Pencil from "lucide-react-native/icons/pencil";
import Trash2 from "lucide-react-native/icons/trash-2";
import { EntryAction, EntryActions } from "./EntryActions";
import { displayGrade, normalizeGrade } from "./grade";
import { useEdgeBack } from "./edgeBack";
import { Welcome } from "./Welcome";
import { Mosaic, EntryGroup } from "./Mosaic";
import {
  StoryPhoto,
  Preview,
  Cover,
  useCovers,
  useExtraPhotos,
} from "./Media";
import { ArchiveProvider, ArchiveButton, Collections } from "./Collections";
import { useLaunchReady } from "./launch";
import { modes, useTheme } from "./theme";
import { ShareMemory } from "./ShareMemory";
import Trophy from "lucide-react-native/icons/trophy";
import FlaskConical from "lucide-react-native/icons/flask-conical";
import Volleyball from "lucide-react-native/icons/volleyball";
import {
  useWindowDimensions,
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Linking,
  Modal,
  AppState,
  Alert,
  BackHandler,
  Platform,
  Image,
  Keyboard,
} from "react-native";
import { withProfile, type ProfileFields } from "./profiles";
import { StudentForm } from "./StudentForm";

import {
  useEffectEvent,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import House from "lucide-react-native/icons/house";
import CircleUserRound from "lucide-react-native/icons/circle-user-round";
import Plus from "lucide-react-native/icons/plus";
import Layers from "lucide-react-native/icons/layers";
import Medal from "lucide-react-native/icons/medal";
import Orbit from "lucide-react-native/icons/orbit";
import Palette from "lucide-react-native/icons/palette";
import BookOpen from "lucide-react-native/icons/book-open";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import X from "lucide-react-native/icons/x";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import Search from "lucide-react-native/icons/search";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import { Builder } from "./Builder";
import { client } from "./client";
import {
  Button,
  Sheet,
  Fade,
  Brand,
  headingFont,
  Loading,
  tones,
  yearColors,
  Tile,
  lift,
  useDesign,
} from "./design";
import { extra } from "./intelligence";
import { useTranslation } from "react-i18next";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Student, Database, Moment, SavedPortfolio } from "./auth";
import { Capture } from "./Capture";
import { displayDate, entryYear, filterRows, type Entry } from "./timeline";
import { Attachments } from "./Attachments";
const kinds = {
  project: ["Proje", "Project", Orbit, "#D9EAE6", "#16695C"],
  achievement: ["Başarı", "Achievement", Trophy, "#FCE9C7", "#955718"],
  certificate: ["Sertifika", "Certificate", Medal, "#FCE9C7", "#955718"],
  activity: ["Etkinlik", "Activity", Palette, "#F8DDD3", "#A54432"],
  memory: ["Anı", "Memory", BookOpen, "#E2EDF4", "#385F83"],
} as const;
function possessive(name: string) {
  const lower = name.toLocaleLowerCase("tr");
  const v = lower.match(/[aeıioöuü]/g)?.pop();
  if (!v) return name + " ·";
  const suffix = "aı".includes(v)
    ? "ın"
    : "ei".includes(v)
      ? "in"
      : "ou".includes(v)
        ? "un"
        : "ün";
  return name + "’" + (/[aeıioöuü]$/.test(lower) ? "n" : "") + suffix;
}
type Props = {
  db: SupabaseClient<Database> | null;
  students: Student[];
  saveProfile?: (values: ProfileFields, student?: Student) => Promise<Student>;
  deleteProfile?: (student: Student) => Promise<void>;
  demoStart?: () => void;
  writable: boolean;
  uid: string;
  exit: () => void;
  account?: ReactNode;
  children?: ReactNode;
  authError?: string;
  owner?: boolean;
  openPortfolioId?: string;
  starterStudentId?: string;
  finishStarter?: () => void;
};
export function Portfolio({
  db,
  students: supplied,
  saveProfile,
  deleteProfile,
  demoStart,
  writable: allowWrite,
  uid,
  exit,
  children,
  account,
  authError,
  owner,
  openPortfolioId,
  starterStudentId,
  finishStarter,
}: Props) {
  const { i18n, t } = useTranslation(),
    tr = i18n.language === "tr";
  const demo = !!demoStart;
  const writable = allowWrite && !demo;
  const samples = demo ? demoStories(tr).reverse() : [];
  const [book, readBook] = useState<DemoBook>();
  function closeBook() {
    readBook(undefined);
    top();
  }
  const [local, setLocal] = useState(supplied);
  const students = db ? supplied : local;
  const theme = useTheme();
  const [tour, showTour] = useState(false);
  const [profile, setProfile] = useState<Student | "new" | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Student | null>(null);
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false);
  const [notice, setNotice] = useState("");
  const [progressLabel, progress] = useState("");
  const [page, setPage] = useState(0),
    [selected, choose] = useState(""),
    [data, setData] = useState<Entry[]>([]);
  const [storyTab, setStoryTab] = useState<"view" | "type" | "period">("view");
  const optionBar = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [layout, changeLayout] = useState("list");
  const [query, search] = useState(""),
    [category, filter] = useState(""),
    [year, byYear] = useState(""),
    [grade, byGrade] = useState("");
  const [focus, open] = useState(""),
    [edit, editing] = useState<Entry>(),
    [resultFor, resolveStudent] = useState<string>(),
    [loadError, markError] = useState(false),
    [refresh, reload] = useState(0);
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const current = students.find((x) => x.id === selected) ?? students[0],
    id = current?.id;
  const tab = !id ? 4 : page;
  const showStarter = !!id && writable && id === starterStudentId && !openPortfolioId;

  const [removed, hide] = useState<string[]>([]);
  const [heldId, holdId] = useState("");
  const [sheet, present] = useState("");
  const [localFiles, setLocalFiles] = useState<
    Record<string, { uri: string; name: string; mime: string }[]>
  >({});
  const [localBooks, setLocalBooks] = useState<SavedPortfolio[]>([]);
  const [builder, build] = useState(false);
  const [portfolioSection, setPortfolioSection] = useState<
    "mine" | "shared"
  >("mine");
  useEffect(() => {
    if (!openPortfolioId) return;
    const timer = setTimeout(() => { setPage(3); setPortfolioSection("shared"); }, 0);
    return () => clearTimeout(timer);
  }, [openPortfolioId]);
  const [portfolioPreview, setPortfolioPreview] = useState(false);
  const { s, c } = useDesign();
  const builderRef = useRef(builder);
  useEffect(() => {
    builderRef.current = builder;
  }, [builder]);
  const [bookAction, setBookAction] = useState<"edit" | "export">();
  const [savedPortfolio, setSavedPortfolio] = useState<SavedPortfolio>();
  const [savedPublished, setSavedPublished] = useState(false);
  const [portfolioRevision, setPortfolioRevision] = useState(0);
  const [publishTarget, setPublishTarget] = useState<SavedPortfolio>();
  const [refreshPublic, setRefreshPublic] = useState(false);
  const [sessionYear, scope] = useState("");
  const [deleting, block] = useState(false);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [problem, issue] = useState(false);
  const [shareProblem, setShareProblem] = useState(false);
  const [printProblem, setPrintProblem] = useState(false);
  const [captureActive, retain] = useState(false);
  const [firstChoice, setFirstChoice] = useState("");
  const labels = tr
    ? ["Sayfam", "Eklediklerim", "Ekle", "Portfolyom", "Ayarlar"]
    : ["My Page", "My Entries", "Add", "My Portfolio", "Settings"].map((label) =>
        l(label, label),
      );
  const { width: screenWidth, fontScale } = useWindowDimensions();
  const density = responsiveLayout(screenWidth, fontScale);
  const compactAndroidTabs = Platform.OS === "android" && density.compact;
  const tabLabels = compactAndroidTabs
    ? [labels[0], l("Kayıtlar", "Entries"), labels[2], labels[3], labels[4]]
    : labels;
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const icons = [House, BookOpen, Plus, Layers, CircleUserRound];
  const all = demo ? samples : data;
  const complete = all.filter(
    (x) => x.student_id === id && !removed.includes(x.id),
  );
  const list = complete.filter(
    (x) => !sessionYear || sessionYear === x.school_year,
  );
  const state =
    db && id ? (resultFor !== id ? "loading" : loadError ? "error" : "") : "";
  const {
    extraKeys,
    covers: remoteCovers,
    videos: remoteVideos,
    ready: coversReady,
  } = useCovers(db, complete.map((x) => x.id).join(","), refresh);
  const photos: Record<string, string | number> = db
    ? remoteCovers
    : demo
      ? Object.fromEntries(samples.map((row) => [row.id, row.photo]))
      : {
          ...Object.fromEntries(
            Object.entries(localFiles).flatMap(([id, items]) => {
              const pic = items.find((f) => f.mime.startsWith("image/"));
              return pic ? [[id, pic.uri] as const] : [];
            }),
          ),
        };
  const videos: Record<string, string[]> = db
    ? remoteVideos
    : Object.fromEntries(
        Object.entries(localFiles).map(([id, files]) => [
          id,
          files.filter((f) => f.mime.startsWith("video/")).map((f) => f.uri),
        ]),
      );
  const posters = useVideoPosters(db, videos, photos);
  const covers = { ...posters, ...photos };
  const firstName = current?.display_name.trim().split(/\s+/)[0];
  useLaunchReady(showStarter || state === "error" || (!state && coversReady));
  const homeEntries = list.filter((x) => x.status === "published");
  const homeRecent = [...homeEntries].sort((a, b) =>
    (("created_at" in b ? b.created_at : undefined) ?? b.event_date ?? "").localeCompare(
      ("created_at" in a ? a.created_at : undefined) ?? a.event_date ?? "",
    ),
  );
  const homeStats = [
    {
      label: l("Anı", "Memories"),
      value: homeEntries.filter((x) => x.category === "memory").length,
      tint: "#DDEBE7",
    },
    {
      label: l("Başarı", "Achievements"),
      value: homeEntries.filter(
        (x) => x.category === "achievement" || x.category === "certificate",
      ).length,
      tint: "#F7E9D2",
    },
    {
      label: l("Proje", "Projects"),
      value: homeEntries.filter((x) => x.category === "project").length,
      tint: "#E4EAF1",
    },
    {
      label: l("Etkinlik", "Activities"),
      value: homeEntries.filter((x) => x.category === "activity").length,
      tint: "#F4E2DC",
    },
  ];
  const localImages = Object.fromEntries(
    Object.entries(localFiles).map(([key, files]) => [
      key,
      files
        .filter((file) => file.mime.startsWith("image/"))
        .map((file) => file.uri),
    ]),
  );
  const [lightbox, setLightbox] = useState<{
    student: string;
    label: string;
    images: (string | number)[];
    keys: string[];
  }>();
  const additions = useExtraPhotos(db, lightbox?.keys);
  function openPhotos(ids: string[], label: string) {
    const images = ids.flatMap((key) =>
      !db && localImages[key]?.length
        ? localImages[key]
        : photos[key] != null
          ? [photos[key]]
          : [],
    );
    if (!id || !images.length) return;
    setLightbox({
      student: id,
      label,
      images,
      keys: db ? ids.flatMap((key) => extraKeys[key] ?? []) : [],
    });
  }

  const held = complete.find((x) => x.id === heldId);
  function hold(x: Entry) {
    if (demo) return;
    setShareProblem(false);
    holdId(x.id);
    present("actions");
  }
  const item = list.find((x) => x.id === focus);
  const rows = filterRows(list, query, category, year, grade);

  const kind = (x: Entry) =>
    kinds[x.category as keyof typeof kinds] ?? kinds.memory;
  function collection(placement: "bell" | "profile") {
    return (
      <Collections
        placement={placement}
        key={id + placement}
        rows={complete}
        tr={tr}
        db={db}
        view={(row) => {
          scope("");
          go(1);
          view(row);
        }}
      />
    );
  }
  const [scrollRevision, scrollToTop] = useState(0);
  useEffect(() => {
    if (scrollRevision) ref.current?.scrollTo({ y: 0, animated: false });
  }, [scrollRevision]);
  function top() {
    scrollToTop((n) => n + 1);
  }
  function clear() {
    setStoryTab("view");
    search("");
    filter("");
    byYear("");
    byGrade("");
  }
  function go(n: number) {
    if (demo && n === 2) return;
    Keyboard.dismiss();
    setFirstChoice("");
    setNotice("");
    progress("");
    readBook(undefined);
    setProfile(null);
    open("");
    if (n === 2) retain(true);
    if (edit) retain(false);
    editing(undefined);
    build(false);
    issue(false);
    setShareProblem(false);
    setPrintProblem(false);
    setPage(n);
    if (n === 0) scope("");
    clear();
    top();
  }
  const incoming = useIncomingFiles(!!writable && !!id);
  const shared = incoming.resolvedSharedPayloads;
  const openSharedCapture = useEffectEvent(() => go(2));
  useEffect(() => {
    if (!writable || !id || !shared.length || edit || tab === 2) return;
    openSharedCapture();
  }, [shared, id, writable, edit, tab]);
  function done(
    row: Moment,
    files?: { uri: string; name: string; mime: string; replaces?: string }[],
  ) {
    const previous = all.filter(
      (entry) =>
        entry.student_id === row.student_id &&
        entry.status === "published" &&
        !removed.includes(entry.id),
    );
    if (
      uid &&
      row.status === "published" &&
      previous.length === 1 &&
      !previous.some((entry) => entry.id === row.id)
    ) {
      void claimThemePrompt(uid)
        .then((show) => {
          if (show) present("theme-choice");
        })
        .catch(() => {});
    }
    if (files?.length)
      setLocalFiles((old) => ({
        ...old,
        [row.id]: [
          ...(old[row.id] ?? []).map(
            (photo) =>
              files.find((file) => file.replaces === photo.uri) ?? photo,
          ),
          ...files.filter((file) => !file.replaces),
        ],
      }));
    retain(false);
    scope("");
    choose(row.student_id);
    setData((old) => [
      { created_by: edit?.created_by ?? uid, ...row },
      ...old.filter((x) => x.id !== row.id),
    ]);
    go(firstChoice ? 0 : 1);
    if (!firstChoice) open(row.id);
    reload((x) => x + 1);
  }
  useEffect(() => {
    if (!db || !id) return;
    let live = true;
    async function load() {
      const result: Entry[] = [];
      try {
        for (let start = 0; ; start += 200) {
          const { data } = await db!
            .from("moments")
            .select("*")
            .eq("student_id", id)
            .order("created_at", { ascending: false })
            .order("id")
            .range(start, start + 199)
            .throwOnError();
          result.push(
            ...data.map((row) =>
              row.category === "certificate" &&
              ["Başarı", "Achievement"].includes(row.tags[0])
                ? { ...row, category: "achievement" }
                : row,
            ),
          );
          if (data.length < 200) break;
        }
        if (live) {
          setData(result);
          markError(false);
          resolveStudent(id);
        }
      } catch {
        if (live && !builderRef.current) {
          setData([]);
          markError(true);
          resolveStudent(id);
        }
      }
    }
    void load();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") reload((v) => v + 1);
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [id, db, refresh]);

  async function remove() {
    if (!item) return;
    block(true);
    issue(false);
    try {
      if (db) {
        const { data } = await db
          .from("portfolios")
          .select("title,settings")
          .contains("settings", { ids: [item.id] })
          .throwOnError();
        const titles = data
          .filter((x) => !("memoryShare" in x.settings))
          .map((x) => x.title);
        if (titles.length) {
          setBlocked(titles);
          return;
        }
        await db.rpc("remove_entry", { mid: item.id }).throwOnError();
      }
      hide((prev) => [...prev, item.id]);
      setData((prev) => prev.filter((x) => x.id !== item.id));
      go(1);
    } catch (e) {
      if (e instanceof Error && e.message.includes("portfolio_in_use"))
        setBlocked([
          l("Aile üyesinin portfolyosu", "Family member’s portfolio"),
        ]);
      else issue(true);
    } finally {
      block(false);
      present("");
    }
  }
  function view(x: Entry) {
    setBlocked([]);
    setShareProblem(false);
    setPrintProblem(false);
    open(x.id);
    top();
  }
  function cover(x: Entry, height: number, zoom = false, fit: "cover" | "contain" = "cover") {
    const content = (
      <Cover
        video={!!videos[x.id]?.length}
        fit={fit}
        uri={covers[x.id]}
        height={height}
        category={x.category}
      />
    );
    return zoom && photos[x.id] != null ? (
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={x.title}
        onLongPress={demo ? undefined : () => hold(x)}
        onPress={() => view(x)}
      >
        {content}
      </Pressable>
    ) : (
      content
    );
  }
  function line(x: Entry) {
    return (
      <Pressable
        key={x.id}
        accessibilityRole="button"
        onLongPress={demo ? undefined : () => hold(x)}
        onPress={() => view(x)}
        style={({ pressed }) => [
          s.card,
          s.row,
          { padding: 8, gap: 12, opacity: pressed ? 0.75 : 1 },
        ]}
      >
        <View style={{ width: "42%" }}>{cover(x, 96, true)}</View>
        <View style={{ flex: 1, gap: 4, paddingVertical: 4 }}>
          <Text
            style={[
              s.label,
              { fontFamily: headingFont, fontWeight: "bold", fontSize: 16 },
            ]}
          >
            {x.title}
          </Text>
          <Text style={[s.meta, { fontSize: 12, color: c.sub }]}>
            {x.status === "draft" ? l("Taslak · ", "Draft · ") : ""}
            {displayDate(x.event_date, tr)}
          </Text>
          <Text style={s.meta} numberOfLines={2}>
            {x.description || typeName(x.category)}
          </Text>
        </View>
      </Pressable>
    );
  }
  function heading(label: string, n: number) {
    return (
      <View style={s.between}>
        <Text style={[s.heading, { flex: 1 }]}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          style={[s.row, { minHeight: 48 }]}
          onPress={() => go(n)}
        >
          <Text style={s.meta}>{l("Tümünü gör", "See all")}</Text>
          <ChevronRight size={15} color={c.sub} />
        </Pressable>
      </View>
    );
  }
  const years = [
    ...new Set(complete.map((x) => x.school_year).filter(Boolean)),
  ];
  const chapter = (x: Entry) =>
    [
      x.school_year || x.event_date?.slice(0, 4) || l("Tarihsiz", "Undated"),
      x.grade && displayGrade(x.grade, tr),
    ]
      .filter(Boolean)
      .join(" · ");
  const groups = new Map<string, Entry[]>();
  for (const x of rows) {
    const key = entryYear(x) || x.school_year || l("Tarihsiz", "Undated");
    groups.set(key, [...(groups.get(key) ?? []), x]);
  }
  const homeYears = new Map<string, Entry[]>();
  if (tab === 0) {
    for (const entry of list) {
      if (entry.status !== "published") continue;
      const year = entryYear(entry);
      if (year) homeYears.set(year, [...(homeYears.get(year) ?? []), entry]);
    }
  }
  const typeName = (value: string) =>
    kinds[value as keyof typeof kinds]
      ? l(
          kinds[value as keyof typeof kinds][0],
          kinds[value as keyof typeof kinds][1],
        )
      : value;
  const storyFilters = [
    { key: "view", label: l("Görünüm", "View"), value: "" },
    {
      key: "type",
      label: l("Hikâye Türü", "Story type"),
      value: typeName(category),
    },
    {
      key: "period",
      label: l("Sınıf / Yıl", "Grade / Year"),
      value: [displayGrade(grade, tr), year, sessionYear]
        .filter(Boolean)
        .join(" · "),
    },
  ] as const;
  function storyOptions() {
    const all = { key: "", label: l("Tümü", "All") };
    switch (storyTab) {
      case "view":
        return [
          { key: "year", label: l("Yıllar", "Years") },
          { key: "month", label: l("Aylar", "Months") },
          { key: "list", label: l("Liste", "List") },
          { key: "all", label: all.label },
        ];
      case "type":
        return [
          all,
          ...Object.keys(kinds).map((key) => ({ key, label: typeName(key) })),
        ];
      case "period":
        return [
          all,
          ...[
            ...new Set(
              complete.map((r) => normalizeGrade(r.grade)).filter(Boolean),
            ),
          ]
            .sort((a, b) => b.localeCompare(a, "tr", { numeric: true }))
            .map((key) => ({
              key: "grade:" + key,
              label: displayGrade(key, tr),
            })),
          ...[...new Set(complete.map(entryYear).filter(Boolean))]
            .sort()
            .reverse()
            .map((key) => ({ key, label: key })),
          ...[...years]
            .sort()
            .reverse()
            .map((value) => ({
              key: "school:" + value,
              label: l("Eğitim yılı", "School year") + " · " + value,
            })),
        ];
    }
  }
  const dateChoice = sessionYear ? "school:" + sessionYear : year;
  const activeChoice =
    storyTab === "view"
      ? layout
      : storyTab === "type"
        ? category
        : grade
          ? "grade:" + grade
          : dateChoice;
  function chooseOption(key: string) {
    Keyboard.dismiss();
    switch (storyTab) {
      case "view":
        changeLayout(key);
        break;
      case "type":
        filter(key);
        break;
      case "period": {
        if (!key) {
          byGrade("");
          byYear("");
          scope("");
        } else if (key.startsWith("grade:")) {
          const next = key.slice(6);
          byGrade(next === grade ? "" : next);
        } else {
          const next = key === dateChoice ? "" : key;
          const school = next.startsWith("school:");
          byYear(school ? "" : next);
          scope(school ? next.slice(7) : "");
        }
        break;
      }
    }
  }
  const shortcuts = (
    <View
      style={{
        flexDirection: "row",
        flexWrap: density.homeColumns < 4 ? "wrap" : "nowrap",
        gap: 7,
        alignItems: "stretch",
      }}
    >
      {(
        [
          [BookOpen, l("Anı", "Memories"), "memory"],
          [Trophy, l("Başarı", "Achievements"), "achievement"],
          [FlaskConical, l("Proje", "Projects"), "project"],
          [Volleyball, l("Etkinlik", "Activities"), "activity"],
        ] as const
      ).map(([Icon, label, key], i) => (
        <Tile
          key={key}
          index={i}
          label={label}
          count={
            key === "memory"
              ? homeStats[0].value
              : key === "achievement"
                ? homeStats[1].value
                : key === "project"
                  ? homeStats[2].value
                  : homeStats[3].value
          }
          compact={density.homeColumns === 4}
          columns={density.homeColumns}
          icon={<Icon size={18} strokeWidth={2.1} color={tones[i][2]} />}
          press={() => {
            go(1);
            filter(key);
          }}
        />
      ))}
    </View>
  );
  const selectStudent = (x: Student) => {
    open("");
    if (x.id !== id) retain(false);
    choose(x.id);
    scope("");
    clear();
    present("");
    top();
  };
  const memoryDetail = !!item && tab !== 2 && tab !== 4;
  const edgeBack = useEdgeBack(
    !sheet &&
      (!!book || memoryDetail || (tab === 3 && builder && portfolioPreview)),
    () => (book ? closeBook() : memoryDetail ? open("") : build(false)),
  );
  useEffect(() => {
    if (!demo || Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (book) closeBook();
      else if (memoryDetail) open("");
      else if (tab !== 0) go(0);
      else exit();
      return true;
    });
    return () => sub.remove();
  });
  if (showStarter) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: density.compact ? "flex-start" : "center", padding: density.compact ? 16 : 24, gap: 18, maxWidth: 520, width: "100%", alignSelf: "center" }}>
          <Brand home />
          <Text accessibilityRole="header" style={s.title}>
            {l("İlk anını birlikte ekleyelim", "Let’s add your first memory")}
          </Text>
          <Text style={s.body}>
            {l("Ne yüklemek istersin? Bir belge, fotoğraf veya çocuğunun gurur duyduğu bir anla başlayabilirsin.", "What would you like to upload? Start with a document, photo or a moment your child is proud of.")}
          </Text>
          {([
            ["certificate", l("Sertifika yükle", "Upload a certificate"), l("Diploma, katılım belgesi veya ödül", "Diploma, participation certificate or award")],
            ["achievement", l("Yarışma ekle", "Add a competition"), l("Turnuva, derece veya madalya", "Tournament, placement or medal")],
            ["project", l("Proje yükle", "Upload a project"), l("Okul projesi, sunum veya çalışmalar", "School project, presentation or coursework")],
            ["memory", l("Anı yükle", "Upload a memory"), l("Fotoğraf, video ya da güzel bir gün", "Photo, video or a special day")],
          ] as const).map(([kind, title, detail]) => {
            const [, , Icon, tint, color] = kinds[kind];
            return (
              <Pressable key={kind} accessibilityRole="button" accessibilityLabel={title}
                onPress={() => { finishStarter?.(); go(2); setFirstChoice(kind); }}
                style={({ pressed }) => [s.card, { flexDirection: "row", alignItems: "center", gap: 14, opacity: pressed ? 0.75 : 1 }]}>
                <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: tint, alignItems: "center", justifyContent: "center" }}>
                  <Icon size={26} color={color} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <Text style={s.label}>{title}</Text>
                  <Text style={s.meta}>{detail}</Text>
                </View>
                <ChevronRight color={c.sub} size={20} />
              </Pressable>
            );
          })}
          <Button text={l("Şimdilik atla · Ana sayfaya git", "Skip for now · Go to home")} press={() => { finishStarter?.(); go(0); }} />
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView {...edgeBack} style={{ flex: 1, backgroundColor: c.bg }}>
      <ArchiveProvider>
        {tab === 2 && !!progressLabel && <Loading label={progressLabel} />}
        {tab === 2 && !!notice && (
          <Pressable
            accessibilityRole="alert"
            onPress={() => setNotice("")}
            style={{
              backgroundColor: "#952F2B",
              padding: 14,
              marginHorizontal: 12,
              borderRadius: 12,
            }}
          >
            <Text style={[s.label, { color: "white" }]}>{notice} ×</Text>
          </Pressable>
        )}
        {tab === 3 && builder && !book && !item && (
          <Builder
            close={() => {
              build(false);
              top();
            }}
            published={savedPublished}
            writable={writable}
            onUnpublish={async () => {
              if (!savedPortfolio || !db) return;
              try {
                await db
                  .from("published_portfolios")
                  .delete()
                  .eq("id", savedPortfolio.id)
                  .throwOnError();
                setSavedPublished(false);
                setPortfolioRevision((value) => value + 1);
              } catch {
                issue(true);
              }
            }}
            onPublish={() => {
              if (savedPortfolio && db) {
                setRefreshPublic(false);
                setPublishTarget(savedPortfolio);
                build(false);
                top();
              }
            }}
            onRemoved={() => {
              setSavedPortfolio(undefined);
              build(false);
              top();
            }}
            openPhotos={openPhotos}
            localImages={db ? undefined : localImages}
            initialAction={bookAction}
            onPreviewChange={setPortfolioPreview}
            key={
              current.id +
              "-" +
              (savedPortfolio?.id ?? "new") +
              "-" +
              (bookAction ?? "preview")
            }
            rows={filterRows(complete, "", "", "", "")}
            name={current.display_name}
            videos={videos}
            covers={covers}
            db={db}
            studentId={current.id}
            saved={
              savedPortfolio?.student_id === current.id
                ? savedPortfolio
                : undefined
            }
            onSaved={(book, refreshPublic) => {
              if (refreshPublic && db) {
                setRefreshPublic(true);
                setPublishTarget(book);
                setPortfolioRevision((value) => value + 1);
              }
              if (!db)
                setLocalBooks((old) => [
                  book,
                  ...old.filter((b) => b.id !== book.id),
                ]);
              if (!savedPortfolio) {
                setSavedPortfolio(book);
                setBookAction(undefined);
              } else {
                setSavedPortfolio(book);
                build(false);
              }
              top();
            }}
          />
        )}
        <ScrollView
          style={
            tab === 3 && builder && !book && !item
              ? { display: "none" }
              : undefined
          }
          ref={ref}
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap: 10,
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 12,
            maxWidth: 600,
            width: "100%",
            alignSelf: "center",
          }}
        >
          {tab === 0 && !item && (
            <View style={[s.between, { justifyContent: "flex-end", gap: 8 }]}>
              <View style={[s.row, { flex: 1 }]}>
                <Brand home />
              </View>
              <View style={s.row}>
                {db && id && collection("bell")}
                {!db && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={exit}
                    style={{ paddingVertical: 14 }}
                  >
                    <Text style={s.meta}>{l("Demo · Çık", "Exit demo")}</Text>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={labels[4]}
                  style={{
                    minWidth: 48,
                    minHeight: 48,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  onPress={() => go(4)}
                >
                  {demo ? (
                    <Image
                      source={require("../assets/demo/exam.png")}
                      style={{ width: 36, height: 36, borderRadius: 18 }}
                    />
                  ) : current?.photo_jpeg ? (
                    <Image
                      source={{
                        uri: "data:image/jpeg;base64," + current.photo_jpeg,
                      }}
                      style={{ width: 36, height: 36, borderRadius: 18 }}
                    />
                  ) : (
                    <CircleUserRound
                      color={c.ink}
                      strokeWidth={1.5}
                      size={26}
                    />
                  )}
                </Pressable>
              </View>
            </View>
          )}
          <Fade page={[tab, builder, !!profile].join("-")}>
            {(captureActive || tab === 2) && writable && id && (
              <View style={{ display: tab === 2 ? "flex" : "none" }}>
                <Capture
                  defaultCategory={firstChoice || category}
                  activeTab={tab === 2}
                  incoming={incoming}
                  onNotice={setNotice}
                  onProgress={progress}
                  key={edit?.id ?? id + ":" + firstChoice}
                  db={db}
                  students={[current, ...students.filter((x) => x.id !== id)]}
                  first={!!db && !edit && !state && !complete.length && !firstChoice}
                  initial={edit}
                  localPhotos={!db && edit ? localFiles[edit.id] : undefined}
                  records={
                    db ? complete : all.filter((x) => !removed.includes(x.id))
                  }
                  done={done}
                  cancel={() => {
                    retain(false);
                    go(0);
                  }}
                />
              </View>
            )}
            {tab === 4 && writable && profile ? (
              <StudentForm
                tr={tr}
                student={profile === "new" ? undefined : profile}
                cancel={() => setProfile(null)}
                save={async (values) => {
                  const existing = profile === "new" ? undefined : profile;
                  let row: Student;
                  if (db) {
                    if (!saveProfile) throw Error();
                    row = await saveProfile(values, existing);
                  } else {
                    row = {
                      ...values,
                      id: existing?.id ?? "demo-" + students.length,
                      family_id: "demo",
                      archived_at: null,
                    };
                    setLocal((old) => withProfile(old, row));
                  }
                  selectStudent(row);
                  go(0);
                }}
              />
            ) : tab === 4 ? (
              <>
                {id && (
                  <View style={s.between}>
                    <Text style={s.title}>{labels[4]}</Text>
                    {db && collection("bell")}
                  </View>
                )}
                {!db && (
                  <Text style={s.body}>
                    {l(
                      "Örnek profil · Bu hesabı yalnızca görüntüleyebilirsin.",
                      "Sample profile · Read only.",
                    )}
                  </Text>
                )}
                {(!!students.length || writable) && (
                  <ProfileGroup>
                    {[...students]
                      .sort((a, b) => Number(b.id === id) - Number(a.id === id))
                      .map((x) => {
                        const active = x.id === id;
                        return (
                          <View
                            key={x.id}
                            style={[
                              s.row,
                              {
                                padding: 10,
                                borderRadius: 16,
                                marginHorizontal: 3,
                                backgroundColor: active
                                  ? c.soft
                                  : "transparent",
                              },
                            ]}
                          >
                            <Pressable
                              accessibilityRole="button"
                              accessibilityState={{ selected: active }}
                              accessibilityLabel={
                                x.display_name +
                                ", " +
                                l("Hikâyeyi aç", "Open story")
                              }
                              style={[s.row, { flex: 1 }]}
                              onPress={() => {
                                selectStudent(x);
                                go(0);
                              }}
                            >
                              {demo ? (
                                <Image
                                  source={require("../assets/demo/exam.png")}
                                  style={{
                                    width: 54,
                                    height: 54,
                                    borderRadius: 27,
                                  }}
                                />
                              ) : x.photo_jpeg ? (
                                <Image
                                  source={{
                                    uri:
                                      "data:image/jpeg;base64," + x.photo_jpeg,
                                  }}
                                  style={{
                                    width: 54,
                                    height: 54,
                                    borderRadius: 27,
                                  }}
                                />
                              ) : (
                                <View
                                  style={{
                                    width: 54,
                                    height: 54,
                                    borderRadius: 27,
                                    backgroundColor: active ? c.card : c.soft,
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  <Text
                                    style={[s.heading, { color: c.accent }]}
                                  >
                                    {x.display_name.slice(0, 1)}
                                  </Text>
                                </View>
                              )}
                              <View style={{ flex: 1, gap: 2 }}>
                                <Text
                                  style={
                                    active
                                      ? [s.heading, { fontSize: 19 }]
                                      : s.label
                                  }
                                >
                                  {x.display_name}
                                </Text>
                                {!!(x.grade || x.school) && (
                                  <Text style={s.meta}>
                                    {[
                                      x.grade && displayGrade(x.grade, tr),
                                      x.school,
                                    ]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </Text>
                                )}
                                <View style={[s.row, { gap: 4 }]}>
                                  <BookOpen size={14} color={tones[0][2]} />
                                  <Text
                                    style={[
                                      s.meta,
                                      { color: c.accent, flexShrink: 1 },
                                    ]}
                                  >
                                    {l("Hikâyeyi aç", "Open story")}
                                  </Text>
                                </View>
                              </View>
                            </Pressable>
                            {writable && (
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={
                                  x.display_name +
                                  ", " +
                                  l("Profili düzenle", "Edit profile")
                                }
                                onPress={() => {
                                  setProfile(x);
                                  top();
                                }}
                                style={{
                                  width: 44,
                                  height: 44,
                                  justifyContent: "center",
                                  alignItems: "center",
                                  borderRadius: 22,
                                  backgroundColor: active ? c.card : c.soft,
                                }}
                              >
                                <Pencil size={18} color={tones[4][2]} />
                              </Pressable>
                            )}
                            {writable && deleteProfile && !demo && (
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={
                                  x.display_name + ", " + l("Sil", "Delete")
                                }
                                onPress={() => {
                                  setDeleteAcknowledged(false);
                                  setPendingDelete(x);
                                }}
                                style={{
                                  minWidth: 44,
                                  height: 44,
                                  paddingHorizontal: 10,
                                  justifyContent: "center",
                                  alignItems: "center",
                                  borderRadius: 22,
                                  backgroundColor: "#FCE8E5",
                                }}
                              >
                                <Text
                                  style={{
                                    color: "#A54432",
                                    fontWeight: "600",
                                  }}
                                >
                                  {l("Sil", "Delete")}
                                </Text>
                              </Pressable>
                            )}
                          </View>
                        );
                      })}
                  </ProfileGroup>
                )}
                <ProfileGroup>
                  <ProfileSection
                    icon={Users}
                    tone={2}
                    label={l("Aile Yönetimi", "Family Management")}
                  >
                    {children}
                    {writable && (
                      <>
                        <ProfileRow
                          tone={1}
                          icon={UserPlus}
                          label={l("Çocuk ekle", "Add child")}
                          press={() => {
                            setProfile("new");
                            top();
                          }}
                        />
                      </>
                    )}
                  </ProfileSection>
                </ProfileGroup>
                {current && (
                  <ProfileGroup>{collection("profile")}</ProfileGroup>
                )}

                <Modal
                  visible={!!pendingDelete}
                  transparent
                  animationType="fade"
                  onRequestClose={() => {
                    setPendingDelete(null);
                    setDeleteAcknowledged(false);
                  }}
                >
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: "rgba(20, 28, 40, 0.56)",
                      justifyContent: "center",
                      padding: 24,
                    }}
                  >
                    <View
                      style={{
                        backgroundColor: "#F9F6EF",
                        borderRadius: 24,
                        padding: 24,
                        gap: 16,
                      }}
                    >
                      <View style={{ gap: 8 }}>
                        <Text
                          style={{
                            color: "#A54432",
                            fontSize: 12,
                            fontWeight: "700",
                            letterSpacing: 1,
                          }}
                        >
                          {l("GERİ ALINAMAZ İŞLEM", "IRREVERSIBLE ACTION")}
                        </Text>
                        <Text
                          style={{
                            color: "#26344D",
                            fontSize: 22,
                            fontWeight: "700",
                          }}
                        >
                          {l(
                            "Çocuğu ve tüm içeriklerini sil",
                            "Delete child and all content",
                          )}
                        </Text>
                        <Text
                          style={{
                            color: "#4D5665",
                            fontSize: 15,
                            lineHeight: 22,
                          }}
                        >
                          {l(
                            (pendingDelete?.display_name ? pendingDelete.display_name + " profiline ait " : "Bu profile ait ") + "eklenen tüm anılar, fotoğraflar, videolar, belgeler ve portfolyolar kalıcı olarak silinecektir. Bu işlem geri alınamaz.",
                            "All memories, photos, videos, documents and portfolios added to this child's profile will be permanently deleted. This cannot be undone.",
                          )}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: deleteAcknowledged }}
                        onPress={() => setDeleteAcknowledged((value) => !value)}
                        style={{
                          flexDirection: "row",
                          alignItems: "flex-start",
                          gap: 12,
                          paddingVertical: 8,
                        }}
                      >
                        <View
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 6,
                            borderWidth: 1.5,
                            borderColor: deleteAcknowledged
                              ? "#26344D"
                              : "#9AA1AA",
                            backgroundColor: deleteAcknowledged
                              ? "#26344D"
                              : "transparent",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {deleteAcknowledged && (
                            <Text
                              style={{ color: "#FFFFFF", fontWeight: "700" }}
                            >
                              ✓
                            </Text>
                          )}
                        </View>
                        <Text
                          style={{
                            flex: 1,
                            color: "#26344D",
                            fontSize: 14,
                            lineHeight: 21,
                          }}
                        >
                          {l(
                            "Bu çocuğa ait tüm içeriklerin geri alınamayacak şekilde silineceğini okudum ve kabul ediyorum.",
                            "I understand and accept that all content belonging to this child will be permanently deleted and cannot be recovered.",
                          )}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        disabled={!deleteAcknowledged || !pendingDelete}
                        onPress={() => {
                          const target = pendingDelete;
                          if (!target || !deleteProfile) return;
                          setPendingDelete(null);
                          setDeleteAcknowledged(false);
                          void deleteProfile(target).catch(() =>
                            Alert.alert(
                              l("Silinemedi", "Could not delete"),
                              l("Lütfen tekrar deneyin.", "Please try again."),
                            ),
                          );
                        }}
                        style={{
                          minHeight: 50,
                          borderRadius: 14,
                          alignItems: "center",
                          justifyContent: "center",
                          paddingHorizontal: 16,
                          backgroundColor: deleteAcknowledged
                            ? "#A54432"
                            : "#D8D5CF",
                          opacity: deleteAcknowledged ? 1 : 0.65,
                        }}
                      >
                        <Text
                          style={{
                            color: "#FFFFFF",
                            fontSize: 14,
                            fontWeight: "700",
                            textAlign: "center",
                          }}
                        >
                          {l(
                            "Tüm içerikleri kalıcı olarak sil",
                            "Permanently delete all content",
                          )}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          setPendingDelete(null);
                          setDeleteAcknowledged(false);
                        }}
                        style={{
                          minHeight: 44,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text style={{ color: "#26344D", fontWeight: "600" }}>
                          {l("Vazgeç", "Cancel")}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </Modal>

                {tour && (
                  <Modal
                    visible
                    animationType="slide"
                    onRequestClose={() => showTour(false)}
                  >
                    <Welcome finish={() => showTour(false)} />
                  </Modal>
                )}

                {!demo && current && (
                  <>
                    <ProfileGroup>
                      <View
                        style={{
                          paddingHorizontal: 12,
                          paddingTop: 10,
                          gap: 10,
                        }}
                      >
                        <Text style={s.label}>
                          {l("Görünüm", "Appearance")}
                        </Text>
                        <View accessibilityRole="radiogroup" style={s.wrap}>
                          {modes.map((mode, i) => {
                            const active = theme.mode === mode;
                            const Icon = [Sun, Moon, Monitor][i];
                            const label = (
                              tr
                                ? ["Açık", "Koyu", "Sistem"]
                                : ["Light", "Dark", "System"].map((x) =>
                                    l(x, x),
                                  )
                            )[i];
                            return (
                              <Pressable
                                key={mode}
                                accessibilityRole="radio"
                                accessibilityLabel={label}
                                accessibilityState={{ checked: active }}
                                disabled={theme.saving || !theme.ready}
                                onPress={() => theme.choose(mode)}
                                style={{
                                  flexGrow: 1,
                                  minHeight: 46,
                                  justifyContent: "center",
                                  alignItems: "center",
                                  paddingHorizontal: 10,
                                  borderRadius: 16,
                                  backgroundColor: active ? c.action : c.soft,
                                  flexDirection: "row",
                                  gap: 5,
                                }}
                              >
                                <Icon
                                  size={16}
                                  color={
                                    active ? c.onAction : tones[[2, 4, 5][i]][2]
                                  }
                                />
                                <Text
                                  style={[
                                    s.label,
                                    { color: active ? c.onAction : c.ink },
                                  ]}
                                >
                                  {label}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                        <ThemePicker
                          active={theme.palette}
                          select={theme.setPalette}
                          disabled={theme.saving || !theme.ready}
                          app
                        />
                        {db && current && !!complete.length && !state && (
                          <ArchiveButton
                            key={current.id}
                            db={db}
                            rows={complete}
                            tr={tr}
                            name={current.display_name}
                          />
                        )}
                        {theme.failed && (
                          <Text
                            accessibilityRole="alert"
                            style={{ color: c.danger }}
                          >
                            {l(
                              "Tema tercihine erişilemedi. Tekrar seçin.",
                              "Unable to access your theme preference. Select it again.",
                            )}
                          </Text>
                        )}
                      </View>
                      <LanguagePicker profile />
                      <ProfileRow
                        tone={3}
                        icon={Play}
                        label={l("Tanıtımı tekrar izle", "Replay introduction")}
                        press={() => showTour(true)}
                      />
                    </ProfileGroup>
                  </>
                )}
                {!!authError && <Text style={s.body}>{t(authError)}</Text>}
                <ProfileGroup>
                  {account}
                  <ProfileRow
                    danger
                    icon={LogOut}
                    label={db ? t("exit") : l("Girişe dön", "Sign in")}
                    press={exit}
                  />
                  <LegalLinks />
                </ProfileGroup>
              </>
            ) : tab === 2 ? null : state === "error" ? (
              <>
                <Text style={s.body}>{t("error")}</Text>
                <Button
                  text={l("Tekrar dene", "Retry")}
                  press={() => {
                    resolveStudent(undefined);
                    reload((x) => x + 1);
                  }}
                />
              </>
            ) : state === "loading" ? (
              <Loading label={l("Yükleniyor…", "Loading…")} />
            ) : item ? (
              <>
                <View style={s.between}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => open("")}
                    style={[s.row, { minHeight: 48 }]}
                  >
                    <ArrowLeft size={19} color={c.ink} />
                    <Text style={s.label}>
                      {labels[tab]}
                    </Text>
                  </Pressable>
                </View>
                {db ? (
                  <Attachments
                    key={item.id}
                    db={db}
                    students={[current]}
                    moment={item}
                    fallback={
                      covers[item.id] ? (
                        <StoryPhoto uri={covers[item.id]} label={item.title} />
                      ) : videos[item.id]?.length ? null : (
                        cover(item, 270)
                      )
                    }
                  />
                ) : localFiles[item.id]?.length ? (
                  <AttachmentGallery key={item.id}>
                    {localFiles[item.id].map((f) =>
                      f.mime.startsWith("image/") ? (
                        <StoryPhoto
                          photos={localFiles[item.id]
                            .filter((file) => file.mime.startsWith("image/"))
                            .map((file) => file.uri)}
                          key={f.uri}
                          uri={f.uri}
                          label={item.title}
                        />
                      ) : (
                        <Preview key={f.uri} {...f} />
                      ),
                    )}
                  </AttachmentGallery>
                ) : (
                  <View
                    style={{ ...lift, borderRadius: 22, overflow: "hidden" }}
                  >
                    {covers[item.id] ? (
                      <StoryPhoto uri={covers[item.id]} label={item.title} />
                    ) : (
                      cover(item, 270)
                    )}
                  </View>
                )}
                <Text style={s.title}>{item.title}</Text>
                <View style={s.wrap}>
                  <Text
                    style={[
                      s.label,
                      {
                        backgroundColor: kind(item)[3],
                        color: kind(item)[4],
                        borderRadius: 12,
                        overflow: "hidden",
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                      },
                    ]}
                  >
                    {typeName(item.category)}
                  </Text>
                </View>
                <Text style={s.meta}>
                  {displayDate(item.event_date, tr)} · {chapter(item)}
                </Text>
                <Text style={s.body}>{item.description}</Text>

                {!!item.tags.length && (
                  <View style={s.wrap}>
                    {item.tags.map((x, i) => (
                      <Text
                        key={i}
                        style={[
                          s.meta,
                          {
                            paddingVertical: 6,
                            paddingHorizontal: 12,
                            borderRadius: 14,
                            overflow: "hidden",
                            backgroundColor: c.isLight
                              ? c.soft
                              : tones[i % 6][0],
                            color: c.isLight ? c.body : tones[i % 6][1],
                          },
                        ]}
                      >
                        {x}
                      </Text>
                    ))}
                  </View>
                )}
                {Object.entries(item.intelligence?.facts ?? {}).map(
                  ([k, v]) => (
                    <View key={k}>
                      <Text style={s.label}>
                        {k === "skills"
                          ? l("Önerilen beceriler", "Suggested skills")
                          : extra[k]
                            ? l(extra[k][0], extra[k][1])
                            : k}
                      </Text>
                      <Text style={s.body}>{v}</Text>
                    </View>
                  ),
                )}
                {item.link?.startsWith("https://") && (
                  <Pressable
                    accessibilityRole="link"
                    style={s.row}
                    onPress={() => Linking.openURL(item.link!)}
                  >
                    <ArrowUpRight color={c.ink} />
                    <Text style={[s.meta, { flex: 1 }]}>{item.link}</Text>
                  </Pressable>
                )}
                {demo ? (
                  samples
                    .filter((x) => x.id === item.id)
                    .map((row) => (
                      <View key={row.id} style={s.stack}>
                        <Text style={s.heading}>“{row.quote}”</Text>
                        <Evidence entry={row} tr={tr} />
                      </View>
                    ))
                ) : (
                  <EntryActions>
                    {writable && (
                      <EntryAction
                        icon={Pencil}
                        tone={4}
                        label={l("Düzenle", "Edit")}
                        run={() => {
                          editing(item);
                          setPage(2);
                          top();
                        }}
                      />
                    )}
                    <PrintMemory
                      key={"print-" + item.id}
                      item={item}
                      name={current.display_name}
                      db={db}
                      cover={photos[item.id]}
                      tr={tr}
                      localPhotos={localFiles[item.id]
                        ?.filter((file) => file.mime.startsWith("image/"))
                        .map((file) => file.uri)}
                      reportError={setPrintProblem}
                    />
                    <ShareMemory
                      videos={videos}
                      key={"share-" + item.id}
                      db={db}
                      item={item}
                      tr={tr}
                      local={localFiles[item.id]}
                      cover={photos[item.id]}
                      reportError={setShareProblem}
                    />
                    {writable && (
                        <EntryAction
                          icon={Trash2}
                          danger
                          label={l("Sil", "Delete")}
                          hint={l("Anıyı sil", "Delete memory")}
                          run={() => present("remove")}
                        />
                      )}
                  </EntryActions>
                )}
                {printProblem && (
                  <Text accessibilityRole="alert" style={{ color: c.danger }}>
                    {l(
                      "Anı yazdırılamadı. Fotoğraflar hazır olduğunda tekrar dene.",
                      "Could not print. Try again when the photos are ready.",
                    )}
                  </Text>
                )}
                {shareProblem && (
                  <Text accessibilityRole="alert" style={{ color: c.danger }}>
                    {l(
                      "Anı paylaşılamadı. Ekleri kontrol edip tekrar dene.",
                      "Could not share. Check the attachments and try again.",
                    )}
                  </Text>
                )}
                {!!blocked.length && (
                  <View style={s.card}>
                    <Text style={s.body}>
                      {l(
                        "Önce anıyı şu portfolyolardan çıkarıp kaydet, sonra Eklediklerim’den sil: ",
                        "Remove this memory from these portfolios first: ",
                      )}
                      {blocked.join(", ")}
                    </Text>
                    <Button
                      text={labels[3]}
                      press={() => {
                        setPortfolioSection("mine");
                        go(3);
                      }}
                    />
                  </View>
                )}
                {problem && (
                  <Text style={{ color: c.danger }}>{t("error")}</Text>
                )}
              </>
            ) : tab === 0 ? (
              <>
                {tab === 0 && !!firstName && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={l(
                      "Öğrenciyi değiştir",
                      "Switch student",
                    )}
                    disabled={demo}
                    onPress={() => present("student")}
                    style={[s.row, { minHeight: 40 }]}
                  >
                    <Text
                      numberOfLines={2}
                      adjustsFontSizeToFit
                      minimumFontScale={0.72}
                      style={[s.title, { flexShrink: 1, fontSize: Platform.OS === "web" ? 25 : 32 }]}
                    >
                      {tr
                        ? possessive(firstName) + " Yolculuğuna Hoş Geldin!"
                        : i18n.language === "en"
                          ? "Welcome to " + firstName + "’s Journey!"
                          : l("Hoş geldin, ", "Welcome, ") +
                            firstName +
                            "’s story"}
                    </Text>
                    {students.length > 1 && (
                      <ChevronDown size={17} color={c.sub} />
                    )}
                  </Pressable>
                )}
                {homeRecent.length > 0 ? (
                  <>
                    {heading(
                      l("Eklenen Son Anılar", "Recently Added Memories"),
                      1,
                    )}
                    {homeRecent.length > 3 ? (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ gap: 10, paddingEnd: 2 }}
                      >
                        {homeRecent.map((entry) => (
                          <Pressable
                            key={entry.id}
                            accessibilityRole="button"
                            onLongPress={demo ? undefined : () => hold(entry)}
                            onPress={() => view(entry)}
                            style={{
                              width: 164,
                              borderRadius: 16,
                              overflow: "hidden",
                              backgroundColor: c.card,
                              borderWidth: 1,
                              borderColor: c.line,
                            }}
                          >
                            {cover(entry, 150, false, "contain")}
                            <View style={{ padding: 9, gap: 4 }}>
                              <Text
                                numberOfLines={2}
                                style={[s.label, { color: c.ink }]}
                              >
                                {entry.title}
                              </Text>
                              <Text numberOfLines={1} style={s.meta}>
                                {displayDate(entry.event_date, tr)}
                              </Text>
                            </View>
                          </Pressable>
                        ))}
                      </ScrollView>
                    ) : (
                      <View style={{ flexDirection: "row", gap: 10 }}>
                        {homeRecent.map((entry) => (
                          <Pressable
                            key={entry.id}
                            accessibilityRole="button"
                            onLongPress={demo ? undefined : () => hold(entry)}
                            onPress={() => view(entry)}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              borderRadius: 16,
                              overflow: "hidden",
                              backgroundColor: c.card,
                              borderWidth: 1,
                              borderColor: c.line,
                            }}
                          >
                            {cover(entry, 150, false, "contain")}
                            <View style={{ padding: 9, gap: 4 }}>
                              <Text
                                numberOfLines={2}
                                style={[s.label, { color: c.ink }]}
                              >
                                {entry.title}
                              </Text>
                              <Text numberOfLines={1} style={s.meta}>
                                {displayDate(entry.event_date, tr)}
                              </Text>
                            </View>
                          </Pressable>
                        ))}
                      </View>
                    )}
                    {!!homeYears.size &&
                      heading(
                        l(
                          "Yıllara göre hikâyen",
                          "Your story through the years",
                        ),
                        1,
                      )}
                    {!!homeYears.size && (
                      <View
                        style={{
                          flexDirection: "row",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          rowGap: 8,
                        }}
                      >
                        {Array.from(homeYears.keys())
                          .sort()
                          .reverse()
                          .map((year) => {
                            const entries = homeYears.get(year)!;
                            const feature =
                              entries.find((x) => covers[x.id]) ?? entries[0];
                            return (
                              <Pressable
                                key={year}
                                accessibilityRole="button"
                                onPress={() => {
                                  go(1);
                                  scope("");
                                  byYear(year);
                                }}
                                style={{
                                  width: "48.5%",
                                  overflow: "hidden",
                                  borderRadius: 16,
                                }}
                              >
                                {cover(feature, 150, false, "contain")}
                                <View
                                  style={{
                                    paddingVertical: 6,
                                    backgroundColor: "#09213B",
                                  }}
                                >
                                  <Text
                                    style={[
                                      s.label,
                                      {
                                        textAlign: "center",
                                        color: "white",
                                        fontSize: 18,
                                      },
                                    ]}
                                  >
                                    {year}
                                  </Text>
                                </View>
                              </Pressable>
                            );
                          })}
                      </View>
                    )}
                  </>
                ) : (
                  writable ? (
                    <View style={[s.card, { gap: 12 }]}>
                      <Text style={s.heading}>
                        {firstName
                          ? l(
                              possessive(firstName) + " hikâyesi burada başlıyor",
                              firstName + "’s story starts here",
                            )
                          : l("Hikâyen burada başlıyor", "Your story starts here")}
                      </Text>
                      <Text style={s.body}>
                        {l(
                          "Bir gün dönüp gülümseyeceğiniz ilk anı hangisi? Bir fotoğraf, bir ödül ya da birkaç kelimeyle başlayın.",
                          "What’s the first moment you’ll smile about together someday? Start with a photo, an award or a few words.",
                        )}
                      </Text>
                      {([
                        ["memory", l("Anı ekle", "Add a memory")],
                        ["certificate", l("Sertifika ekle", "Add a certificate")],
                        ["achievement", l("Yarışma ekle", "Add a competition")],
                        ["project", l("Proje ekle", "Add a project")],
                      ] as const).map(([kind, title], index) => {
                        const Icon = kinds[kind][2];
                        return (
                          <Button
                            key={kind}
                            primary={index === 0}
                            icon={Icon}
                            text={title}
                            press={() => {
                              go(2);
                              setFirstChoice(kind);
                            }}
                          />
                        );
                      })}
                    </View>
                  ) : (
                    <Text style={s.meta}>{l("Henüz anı yok.", "No memories yet.")}</Text>
                  )
                )}
                {shortcuts}
                {!db && (
                  <Text style={s.meta}>
                    {l(
                      "Demo · Tüm hikâyeler kurgusaldır.",
                      "Demo · All stories are fictional.",
                    )}
                  </Text>
                )}
              </>
            ) : demo && book ? (
              <DemoReading top={top} book={book} tr={tr} close={closeBook} />
            ) : builder ? null : (
              <>
                {tab === 3 && demo && (
                  <View style={s.between}>
                    <Text style={s.title}>
                      {l("Portfolyom", "My Portfolio")}
                    </Text>
                  </View>
                )}
                {tab === 3 && demo && (
                  <View style={s.stack}>
                    <PortfolioTabs
                      tr={tr}
                      section={portfolioSection}
                      selectSection={setPortfolioSection}
                    />
                    <DemoBooks
                      stories={samples}
                      tr={tr}
                      shared={portfolioSection === "shared"}
                      open={(x) => {
                        readBook(x);
                        top();
                      }}
                    />
                  </View>
                )}
                {tab === 3 && !demo && (
                  <PortfolioLibrary
                    create={
                      writable
                        ? () => {
                            setBookAction(undefined);
                            setSavedPortfolio(undefined);
                            setSavedPublished(false);
                            build(true);
                            top();
                          }
                        : undefined
                    }

                    openPublishedId={openPortfolioId}
                    studentName={current.display_name}
                    studentGrade={
                      current.grade ? displayGrade(current.grade, tr) : ""
                    }
                    videos={videos}
                    section={portfolioSection}
                    selectSection={setPortfolioSection}
                    key={current.id + "-" + portfolioRevision}
                    db={db ?? client}
                    localBooks={localBooks}
                    localChange={(book, remove) =>
                      setLocalBooks((old) =>
                        remove
                          ? old.filter((b) => b.id !== book.id)
                          : [book, ...old],
                      )
                    }
                    covers={covers}
                    studentId={current.id}
                    uid={db ? uid : ""}
                    tr={tr}
                    moments={complete}
                    publishTarget={publishTarget}
                    refreshPublic={refreshPublic}
                    onPublishTargetHandled={() => {setPublishTarget(undefined); setRefreshPublic(false);}}
                    open={(p, action, published) => {
                      setBookAction(action);
                      setSavedPortfolio(p);
                      setSavedPublished(!!published);
                      build(true);
                      top();
                    }}
                  />
                )}
                {tab !== 3 && (
                  <>
                    <View style={{ gap: 6 }}>
                      <View style={s.row}>
                        <View
                          style={[
                            s.row,
                            {
                              flex: 1,
                              minWidth: 0,
                              backgroundColor: c.isLight ? c.soft : c.card,
                              borderRadius: 14,
                              paddingLeft: 12,
                            },
                          ]}
                        >
                          <Search color={c.sub} size={18} />
                          <TextInput
                            accessibilityLabel={l(
                              "Hikâyelerde ara",
                              "Search stories",
                            )}
                            style={{
                              flex: 1,
                              fontFamily: "InterRegular",
                              minHeight: 44,
                              color: c.ink,
                              fontSize: 15,
                            }}
                            placeholderTextColor={c.sub}
                            placeholder={l("Ara", "Search")}
                            returnKeyType="search"
                            value={query}
                            onChangeText={search}
                          />
                          {!!query && (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={l(
                                "Aramayı temizle",
                                "Clear search",
                              )}
                              onPress={() => search("")}
                              style={{ padding: 12 }}
                            >
                              <X size={18} color={c.sub} />
                            </Pressable>
                          )}
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          style={[
                            s.row,
                            {
                              maxWidth: "38%",
                              flexShrink: 1,
                              minWidth: 0,
                              borderRadius: 28,
                              minHeight: 44,
                              paddingHorizontal: 2,
                              gap: 4,
                            },
                          ]}
                          onPress={() => {
                            Keyboard.dismiss();
                            present("student");
                          }}
                        >
                          {demo ? (
                            <Image
                              source={require("../assets/demo/exam.png")}
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 17,
                              }}
                            />
                          ) : current.photo_jpeg ? (
                            <Image
                              source={{
                                uri:
                                  "data:image/jpeg;base64," +
                                  current.photo_jpeg,
                              }}
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 17,
                              }}
                            />
                          ) : (
                            <Text
                              style={{
                                padding: 7,
                                fontFamily: "InterSemi",
                                backgroundColor: c.soft,
                                color: c.ink,
                                borderRadius: 20,
                              }}
                            >
                              {current.display_name.slice(0, 1)}
                            </Text>
                          )}
                          <Text
                            numberOfLines={1}
                            style={[s.label, { flexShrink: 1 }]}
                          >
                            {current.display_name.trim().split(/\s+/)[0]}
                          </Text>
                          <ChevronDown color={c.sub} size={17} />
                        </Pressable>
                      </View>
                      <View
                        accessibilityRole="tablist"
                        style={[
                          s.row,
                          { gap: 0, borderBottomWidth: 1, borderColor: c.line },
                        ]}
                      >
                        {storyFilters.map(({ key, label, value }) => {
                          const active = storyTab === key;
                          return (
                            <Pressable
                              key={key}
                              accessibilityRole="tab"
                              accessibilityState={{ selected: active }}
                              accessibilityLabel={
                                value ? label + ", " + value : label
                              }
                              onPress={() => {
                                Keyboard.dismiss();
                                if (key !== storyTab) {
                                  search("");
                                  filter("");
                                  byYear("");
                                  byGrade("");
                                  scope("");
                                  changeLayout("list");
                                  optionBar.current?.scrollTo({
                                    x: 0,
                                    animated: false,
                                  });
                                  setStoryTab(key);
                                }
                              }}
                              style={[
                                s.row,
                                {
                                  flex: key === "type" ? 1.2 : 1,
                                  justifyContent: "center",
                                  gap: 4,
                                  minHeight: 40,
                                  borderBottomWidth: 3,
                                  borderBottomColor: active
                                    ? c.action
                                    : "transparent",
                                },
                              ]}
                            >
                              <Text
                                numberOfLines={2}
                                adjustsFontSizeToFit={false}
                                minimumFontScale={0.8}
                                style={[
                                  s.label,
                                  {
                                    flexShrink: 1,
                                    minWidth: 0,
                                    textAlign: "center",
                                    fontSize: 14,
                                    color: active ? c.accent : c.sub,
                                  },
                                ]}
                              >
                                {label}
                              </Text>
                              {!!value && (
                                <View
                                  style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: 3,
                                    backgroundColor: c.action,
                                  }}
                                />
                              )}
                            </Pressable>
                          );
                        })}
                      </View>
                      <View style={[s.row, { gap: 4 }]}>
                        <ScrollView
                          horizontal
                          key={storyTab}
                          ref={optionBar}
                          keyboardShouldPersistTaps="handled"
                          showsHorizontalScrollIndicator={false}
                          style={{ flex: 1 }}
                          contentContainerStyle={{ flexGrow: 1, gap: 6 }}
                        >
                          {storyOptions().map(({ key, label }) => {
                            const selected =
                              key === activeChoice ||
                              (storyTab === "period" &&
                                !!dateChoice &&
                                key === dateChoice);
                            return (
                              <Pressable
                                key={key}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                                onPress={() => chooseOption(key)}
                                onLayout={
                                  key === activeChoice
                                    ? (e) =>
                                        optionBar.current?.scrollTo({
                                          x: Math.max(
                                            0,
                                            e.nativeEvent.layout.x - 50,
                                          ),
                                          animated: false,
                                        })
                                    : undefined
                                }
                                style={({ pressed }) => ({
                                  minHeight: 38,
                                  flexGrow: 1,
                                  alignItems: "center",
                                  justifyContent: "center",
                                  paddingHorizontal: 12,
                                  borderRadius: 12,
                                  backgroundColor: selected ? c.action : c.soft,
                                  opacity: pressed ? 0.7 : 1,
                                })}
                              >
                                <Text
                                  numberOfLines={1}
                                  style={[
                                    s.label,
                                    {
                                      fontSize: 13,
                                      color: selected ? c.onAction : c.ink,
                                    },
                                  ]}
                                >
                                  {label}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                        {!!(category || grade || year || sessionYear) && (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={l(
                              "Filtreleri temizle",
                              "Clear filters",
                            )}
                            onPress={() => {
                              clear();
                              scope("");
                            }}
                            style={{
                              width: 38,
                              minHeight: 42,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <RotateCcw size={18} color={c.accent} />
                          </Pressable>
                        )}
                      </View>
                    </View>
                    {!rows.length && (
                      <View style={s.card}>
                        <Text style={s.body}>
                          {category || !complete.length
                            ? l("Henüz hiç kayıt eklemedin.", "No entries yet.")
                            : l("Eşleşen kayıt yok.", "No matching entries.")}
                        </Text>
                        {writable && (
                          <Button
                            primary
                            text={l(
                              "Biriktirmek için Hemen Ekle",
                              "Add your first entry",
                            )}
                            press={() => go(2)}
                          />
                        )}
                      </View>
                    )}
                    {layout !== "list" ? (
                      <Mosaic
                        onHold={demo ? undefined : hold}
                        onPhoto={view}
                        key={JSON.stringify([
                          id,
                          category,
                          query,
                          year,
                          grade,
                          sessionYear,
                        ])}
                        rows={rows}
                        mode={layout}
                        covers={covers}
                        videos={videos}
                        tr={tr}
                        view={view}
                      />
                    ) : (
                      Array.from(groups, ([key, entries], index) => (
                        <EntryGroup
                          key={JSON.stringify([
                            id,
                            category,
                            query,
                            year,
                            grade,
                            sessionYear,
                            key,
                          ])}
                          label={key}
                          items={entries}
                        >
                          {(visible) =>
                            category === "certificate" ? (
                              <View style={s.stack}>
                                {visible.map((x) => (
                                  <Pressable
                                    key={x.id}
                                    accessibilityRole="button"
                                    style={[s.card, s.row]}
                                    onLongPress={
                                      demo ? undefined : () => hold(x)
                                    }
                                    onPress={() => view(x)}
                                  >
                                    {covers[x.id] ? (
                                      <View style={{ width: 64 }}>
                                        {cover(x, 62, true)}
                                      </View>
                                    ) : (
                                      <Trophy size={34} color="#F39A14" />
                                    )}
                                    <View style={{ flex: 1, gap: 4 }}>
                                      <Text style={s.label}>{x.title}</Text>
                                      <Text style={s.meta}>
                                        {x.status === "draft"
                                          ? l("Taslak · ", "Draft · ")
                                          : ""}
                                        {displayDate(x.event_date, tr)}
                                      </Text>
                                    </View>
                                    <ChevronRight color={c.ink} size={18} />
                                  </Pressable>
                                ))}
                              </View>
                            ) : category === "memory" ? (
                              <View
                                style={[
                                  s.wrap,
                                  {
                                    alignItems: "flex-start",
                                    justifyContent: "space-between",
                                    rowGap: 16,
                                  },
                                ]}
                              >
                                {visible.map((x) => (
                                  <Pressable
                                    key={x.id}
                                    accessibilityRole="button"
                                    onLongPress={
                                      demo ? undefined : () => hold(x)
                                    }
                                    onPress={() => view(x)}
                                    style={({ pressed }) => ({
                                      width: "48%",
                                      gap: 6,
                                      opacity: pressed ? 0.8 : 1,
                                    })}
                                  >
                                    {cover(x, 152, true)}
                                    <Text style={s.label} numberOfLines={2}>
                                      {x.title}
                                    </Text>
                                    <Text style={s.meta}>
                                      {x.status === "draft"
                                        ? l("Taslak · ", "Draft · ")
                                        : ""}
                                      {displayDate(x.event_date, tr)}
                                    </Text>
                                  </Pressable>
                                ))}
                              </View>
                            ) : (
                              <View style={{ gap: 12 }}>
                                <View
                                  style={{
                                    position: "absolute",
                                    left: 10,
                                    top: 24,
                                    bottom: 0,
                                    width: 2,
                                    backgroundColor: yearColors[index % 4],
                                  }}
                                />
                                {visible.map((x) => (
                                  <View key={x.id} style={{ paddingLeft: 27 }}>
                                    <View
                                      style={{
                                        position: "absolute",
                                        left: 5,
                                        top: 36,
                                        width: 12,
                                        height: 12,
                                        borderRadius: 6,
                                        backgroundColor: yearColors[index % 4],
                                        borderWidth: 2,
                                        borderColor: c.bg,
                                      }}
                                    />
                                    {line(x)}
                                  </View>
                                ))}
                              </View>
                            )
                          }
                        </EntryGroup>
                      ))
                    )}
                  </>
                )}
              </>
            )}
          </Fade>
        </ScrollView>
        {demoStart && (
          <View
            style={{
              paddingHorizontal: 16,
              paddingVertical: 5,
              width: "100%",
              maxWidth: 600,
              alignSelf: "center",
            }}
          >
            <Button
              primary
              text={l(
                "Sen de Hemen Çocuğunun Anılarını Ekle",
                "Start adding your child’s memories",
              )}
              press={demoStart}
            />
          </View>
        )}
        {!!id && !keyboardVisible && (
          <View
            style={{
              ...(c.isLight ? {} : lift),
              backgroundColor: c.isLight ? c.card : c.bg,
              paddingHorizontal: compactAndroidTabs ? 3 : 6,
              flexDirection: "row",
              maxWidth: 600,
              width: "100%",
              alignSelf: "center",
              borderTopWidth: 1,
              borderColor: c.line,
              paddingTop: 10,
              paddingBottom: 4,
            }}
          >
            {icons.map((Icon, i) => (
              <Pressable
                key={i}
                accessibilityRole="tab"
                accessibilityLabel={labels[i]}
                accessibilityState={{
                  selected: i === tab,
                  disabled: i === 2 && !writable,
                }}
                disabled={i === 2 && !writable}
                onPress={() => {
                  if (i === tab) {
                    readBook(undefined);
                    if (item) open("");
                    build(false);
                    top();
                  } else go(i);
                }}
                style={{
                  flex: 1,
                  minWidth: 0,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 2,
                  borderRadius: 16,
                  minHeight: 58,
                  marginHorizontal: compactAndroidTabs ? 1 : 2,
                  paddingHorizontal: 2,
                  paddingVertical: 3,
                  backgroundColor:
                    i === tab ? (i === 2 ? c.action : c.soft) : "transparent",
                  opacity: i === 2 && !writable ? 0.35 : 1,
                }}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor:
                      i === 2 ? c.action : i === tab ? c.accent : "transparent",
                  }}
                >
                  <Icon
                    color={
                      i === 2
                        ? c.onAction
                        : i === tab
                          ? c.isLight
                            ? "#FFFFFF"
                            : c.onAction
                          : c.ink
                    }
                    size={23}
                    strokeWidth={i === tab ? 2.5 : 1.6}
                  />
                </View>
                {
                  <Text
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                    style={{
                      includeFontPadding: true,
                      width: "100%",
                      color:
                        i === tab ? (i === 2 ? c.onAction : c.accent) : c.ink,
                      textAlign: "center",
                      fontSize: 11,
                      fontFamily: "InterSemi",
                    }}
                  >
                    {tabLabels[i]}
                  </Text>
                }
              </Pressable>
            ))}
          </View>
        )}
        {lightbox && lightbox.student === id && (
          <PhotoViewer
            label={lightbox.label}
            uri={lightbox.images[0]}
            photos={[...lightbox.images, ...additions]}
            close={() => setLightbox(undefined)}
          />
        )}
        <Sheet open={!!sheet} close={() => present("")}>
          {sheet === "actions" && held && (
            <>
              <Text style={s.heading}>{held.title}</Text>
              <EntryActions>
                {writable && (
                    <EntryAction
                      icon={Trash2}
                      danger
                      label={l("Sil", "Delete")}
                      run={() => {
                        scope("");
                        view(held);
                        present("remove");
                      }}
                    />
                  )}
                <ShareMemory
                  direct
                  key={held.id}
                  videos={videos}
                  db={db}
                  item={held}
                  tr={tr}
                  local={localFiles[held.id]}
                  cover={photos[held.id]}
                  reportError={setShareProblem}
                />
                {writable && (
                  <EntryAction
                    icon={Pencil}
                    tone={4}
                    label={l("Düzenle", "Edit")}
                    run={() => {
                      present("");
                      editing(held);
                      setPage(2);
                      top();
                    }}
                  />
                )}
              </EntryActions>
              {shareProblem && (
                <Text accessibilityRole="alert" style={{ color: c.danger }}>
                  {l("Anı paylaşılamadı.", "Could not share memory.")}
                </Text>
              )}
            </>
          )}
          {sheet === "theme-choice" && (
            <>
              <Text style={s.heading}>
                {l("Everfolio’yu kişiselleştir", "Make Everfolio yours")}
              </Text>
              <ThemePicker
                app
                active={theme.palette}
                select={theme.setPalette}
                disabled={theme.saving || !theme.ready}
              />
            </>
          )}
          {sheet === "student" &&
            students.map((x) => (
              <Button
                key={x.id}
                text={x.display_name}
                primary={x.id === id}
                press={() => selectStudent(x)}
              />
            ))}
          {sheet === "year" &&
            ["", ...years].map((x) => (
              <Button
                key={x}
                text={x || l("Tüm yıllar", "All years")}
                primary={sessionYear === x}
                press={() => {
                  scope(x);
                  present("");
                  clear();
                }}
              />
            ))}
          {sheet === "remove" && (
            <>
              <Text style={s.body}>
                {l(
                  "Kayıt ve analiz bilgileri silinir. Dosyalar kalıcı silme sırasına alınır. Bu işlem geri alınamaz.",
                  "Entry and analysis will be deleted and files queued for permanent removal. This cannot be undone.",
                )}
              </Text>
              <Button
                disabled={deleting}
                primary
                text={
                  deleting
                    ? l("İşlem yapılıyor…", "Working…")
                    : l("Sil", "Delete")
                }
                press={remove}
              />
            </>
          )}
          <Button text={l("Kapat", "Close")} press={() => present("")} />
        </Sheet>
      </ArchiveProvider>
    </SafeAreaView>
  );
}
