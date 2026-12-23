import { useState } from "react";
import { Text, View, Pressable } from "react-native";
import Svg, { Circle } from "react-native-svg";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useTranslation } from "react-i18next";
import { useDesign } from "./design";
import type { Moment } from "./auth";
import { displayDate } from "./timeline";
import { word } from "./languages";

const colors = [
  "#F47642",
  "#249E91",
  "#5A8CE8",
  "#C86A96",
  "#E4A332",
  "#9777D4",
];
export function Growth({
  rows,
  groups,
  view,
}: {
  rows: Moment[];
  groups: Map<string, Moment[]>;
  view: (r: Moment) => void;
}) {
  const { s, c } = useDesign();
  const lang = useTranslation().i18n.language;
  const l = (tr: string, en: string) => word(lang, tr, en);
  const [filter, setFilter] = useState("");
  const [year, setYear] = useState("");
  const years = Array.from(
    new Set(
      rows.flatMap((r) => (r.event_date ? [r.event_date.slice(0, 4)] : [])),
    ),
  )
    .sort()
    .reverse();
  const selected = year || years[0];
  const categories = [
    ["memory", l("Anı", "Memory")],
    ["project", l("Proje", "Project")],
    ["activity", l("Etkinlik", "Activity")],
    ["certificate", l("Sertifika", "Certificate")],
    ["achievement", l("Başarı", "Achievement")],
  ].map(([key, name], i) => ({
    key,
    name,
    color: colors[i],
    items: rows.filter((r) => r.category === key),
  }));
  const skills = Array.from(groups)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([name, items], i) => ({
      name,
      items,
      key: "skill:" + name,
      color: colors[(i + 1) % colors.length],
    }));
  const current = [...skills, ...categories].find((x) => x.key === filter);
  const list = current?.items ?? rows;
  const months = Array.from(
    { length: 12 },
    (_, i) =>
      list.filter((r) =>
        r.event_date?.startsWith(
          selected + "-" + String(i + 1).padStart(2, "0"),
        ),
      ).length,
  );
  const peak = Math.max(1, ...months);
  const toggle = (key: string) => setFilter(filter === key ? "" : key);
  const ring = 2 * Math.PI * 48;
  let offset = 0;
  if (!rows.length)
    return (
      <Text style={s.body}>{l("Henüz kayıt yok.", "No entries yet.")}</Text>
    );
  return (
    <View style={{ gap: 18 }}>
      <View style={[s.card, { padding: 14, gap: 12 }]}>
        <Text style={s.label}>{l("İçerik dağılımı", "Entry breakdown")}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={l("Tümü", "All")}
            onPress={() => setFilter("")}
            style={{
              width: "40%",
              aspectRatio: 1,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 120 120"
              style={{ position: "absolute" }}
            >
              {categories.map(({ key, items, color }) => {
                const len = (ring * items.length) / rows.length;
                const start = offset;
                offset += len;
                return len > 0 ? (
                  <Circle
                    key={key}
                    cx={60}
                    cy={60}
                    r={48}
                    fill="none"
                    stroke={color}
                    strokeWidth={13}
                    strokeDasharray={[
                      len === ring ? len : Math.max(0.2, len - 2),
                      ring,
                    ]}
                    strokeDashoffset={-start}
                    rotation={-90}
                    origin="60,60"
                    opacity={
                      current &&
                      categories.includes(current) &&
                      current.key !== key
                        ? 0.24
                        : 1
                    }
                  />
                ) : null;
              })}
            </Svg>
            <Text style={s.title}>{rows.length}</Text>
            <Text style={s.meta}>{l("kayıt", "entries")}</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            {categories.map(({ key, name, color, items }) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                disabled={!items.length}
                onPress={() => toggle(key)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  minHeight: 32,
                  gap: 6,
                }}
              >
                <View
                  style={{
                    backgroundColor: color,
                    width: 9,
                    height: 9,
                    borderRadius: 5,
                  }}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[s.meta, { flex: 1, color: c.ink }]}
                >
                  {name}
                </Text>
                <Text style={s.label}>{items.length}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      {!!skills.length && (
        <>
          <Text style={s.heading}>
            {l("Beceriler ve ilgi alanları", "Skills and interests")}
          </Text>
          <View style={[s.wrap, { gap: 8 }]}>
            {skills.map(({ name, items, key, color }) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: key === filter }}
                onPress={() => toggle(key)}
                style={{
                  borderColor: filter === key ? color : "transparent",
                  borderWidth: 1.5,
                  flexDirection: "row",
                  alignItems: "center",
                  maxWidth: "100%",
                  gap: 7,
                  backgroundColor: color + (c.isLight ? "22" : "38"),
                  padding: 9,
                  borderRadius: 20,
                }}
              >
                <View
                  style={{
                    height: 8,
                    width: 8,
                    borderRadius: 4,
                    backgroundColor: color,
                  }}
                />
                <Text style={[s.label, { flexShrink: 1, fontSize: 14 }]}>
                  {name}
                </Text>
                <Text style={[s.label, { fontSize: 13 }]}>{items.length}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {selected && (
        <View style={[s.card, { padding: 12 }]}>
          <View style={s.between}>
            <Text style={[s.label, { flex: 1 }]}>
              {current?.name ?? l("Aylık kayıtlar", "Entries by month")}
            </Text>
            <Text style={s.meta}>
              {selected} · {months.reduce((a, b) => a + b, 0)}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 4 }}>
            {months.map((n, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 5,
                }}
              >
                <Text style={[s.meta, { fontSize: 10 }]}>{n || ""}</Text>
                <View
                  style={{
                    height: n ? Math.max(6, (77 * n) / peak) : 3,
                    width: "78%",
                    borderRadius: 6,
                    backgroundColor: n ? (current?.color ?? colors[0]) : c.line,
                  }}
                />
                <Text style={[s.meta, { fontSize: 11 }]}>
                  {new Date(2024, i, 1).toLocaleDateString(lang, {
                    month: "narrow",
                  })}
                </Text>
              </View>
            ))}
          </View>
          {years.length > 1 && (
            <View style={s.wrap}>
              {years.map((y) => (
                <Pressable
                  key={y}
                  onPress={() => setYear(y)}
                  style={{
                    paddingVertical: 6,
                    paddingHorizontal: 10,
                    borderRadius: 12,
                    backgroundColor: y === selected ? c.soft : "transparent",
                  }}
                >
                  <Text
                    style={[
                      s.label,
                      { color: y === selected ? c.accent : c.sub },
                    ]}
                  >
                    {y}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}
      <View style={s.between}>
        <Text style={[s.heading, { flex: 1 }]}>
          {current?.name ?? l("Eklediklerim", "My Entries")}
        </Text>
        {!!current && (
          <Pressable onPress={() => setFilter("")}>
            <Text style={s.label}>{l("Tümü", "All")}</Text>
          </Pressable>
        )}
      </View>
      {list
        .slice()
        .sort((a, b) => (b.event_date ?? "").localeCompare(a.event_date ?? ""))
        .map((r) => (
          <Pressable
            onPress={() => view(r)}
            key={r.id}
            style={[
              s.row,
              { borderBottomWidth: 1, borderColor: c.line, paddingBottom: 10 },
            ]}
          >
            <View
              style={{
                width: 4,
                alignSelf: "stretch",
                borderRadius: 4,
                backgroundColor: categories.find((x) => x.key === r.category)
                  ?.color,
              }}
            />
            <View style={{ flex: 1 }}>
              <Text style={s.label}>{r.title}</Text>
              <Text style={s.meta}>
                {displayDate(r.event_date, lang === "tr")}
              </Text>
            </View>
            <ChevronRight size={18} color={c.sub} />
          </Pressable>
        ))}
    </View>
  );
}
