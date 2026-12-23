import { dateLocale } from "./languages";
import { localize as l } from "./languages";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button, Sheet, useDesign } from "./design";

export function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function MemoryDate({
  value,
  change,
  tr,
}: {
  value: string;
  change: (value: string) => void;
  tr: boolean;
}) {
  const { s, c } = useDesign();
  const [visible, show] = useState(false);
  const [month, setMonth] = useState(new Date());
  const [mode, setMode] = useState<"day" | "month" | "year">("day");
  const [start, setStart] = useState(0);
  const locale = dateLocale("en-GB");
  const exact = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const year = month.getFullYear();
  const index = month.getMonth();
  const offset = (new Date(year, index, 1).getDay() + 6) % 7;
  const days = new Date(year, index + 1, 0).getDate();
  const format = (date: Date) =>
    date.toLocaleDateString(locale, { dateStyle: "long" });
  const select = (date: Date) => {
    change(localDate(date));
    show(false);
  };
  const monthName = (i: number) =>
    new Date(year, i, 1).toLocaleDateString(locale, { month: "long" });
  function navigate(delta: number) {
    if (mode === "year") setStart((old) => old + delta * 12);
    else if (mode === "month") setMonth(new Date(year + delta, index, 1));
    else setMonth(new Date(year, index + delta, 1));
  }
  const arrows =
    mode === "year"
      ? tr
        ? ["Önceki yıllar", "Sonraki yıllar"]
        : ["Previous years", "Next years"].map((x) => l(x, x))
      : mode === "month"
        ? tr
          ? ["Önceki yıl", "Sonraki yıl"]
          : ["Previous year", "Next year"].map((x) => l(x, x))
        : tr
          ? ["Önceki ay", "Sonraki ay"]
          : ["Previous month", "Next month"].map((x) => l(x, x));
  function heading(part: "month" | "year", label: string) {
    const expanded = mode === part;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={
          label +
          ", " +
          (part === "month"
            ? l("Ay seç", "Choose month")
            : l("Yıl seç", "Choose year"))
        }
        onPress={() => {
          if (part === "year") setStart(year - 8);
          setMode(expanded ? "day" : part);
        }}
        style={[
          s.row,
          { minHeight: 44, gap: 3, paddingHorizontal: 5, flexShrink: 1 },
        ]}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            s.heading,
            { fontSize: 19, flexShrink: 1, color: expanded ? c.accent : c.ink },
          ]}
        >
          {label}
        </Text>
        <ChevronDown
          size={15}
          color={c.accent}
          style={{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] }}
        />
      </Pressable>
    );
  }
  return (
    <>
      <Button
        detail
        icon={CalendarDays}
        text={
          exact
            ? format(new Date(value + "T12:00:00"))
            : l("Takvimden seç", "Choose from calendar")
        }
        press={() => {
          const seed =
            value.length === 4
              ? value + "-01-01"
              : value.length === 7
                ? value + "-01"
                : value;
          const date = new Date(seed + "T12:00:00");
          setMonth(Number.isFinite(date.valueOf()) ? date : new Date());
          setMode("day");
          show(true);
        }}
      />
      <Sheet open={visible} close={() => show(false)}>
        <View style={[s.between, { gap: 0 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={arrows[0]}
            style={{ padding: 12, minWidth: 44 }}
            onPress={() => navigate(-1)}
          >
            <Text style={s.heading}>‹</Text>
          </Pressable>
          <View style={[s.row, { flex: 1, justifyContent: "center", gap: 0 }]}>
            {heading("month", monthName(index))}
            {heading("year", String(year))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={arrows[1]}
            style={{ padding: 12, minWidth: 44, alignItems: "flex-end" }}
            onPress={() => navigate(1)}
          >
            <Text style={s.heading}>›</Text>
          </Pressable>
        </View>
        {mode !== "day" ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {Array.from({ length: 12 }, (_, i) => {
              const isYear = mode === "year";
              const selected = isYear ? start + i === year : i === index;
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setMonth(
                      isYear
                        ? new Date(start + i, index, 1)
                        : new Date(year, i, 1),
                    );
                    setMode("day");
                  }}
                  style={{
                    width: "33.333%",
                    minHeight: 54,
                    paddingHorizontal: 3,
                    borderRadius: 14,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: selected ? c.action : undefined,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[s.label, selected && { color: c.onAction }]}
                  >
                    {isYear ? start + i : monthName(i)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {(tr
              ? ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pa"]
              : Array.from({ length: 7 }, (_, i) =>
                  new Date(2024, 0, i + 1).toLocaleDateString(locale, {
                    weekday: "short",
                  }),
                )
            ).map((day) => (
              <Text
                key={day}
                style={[
                  s.meta,
                  { width: "14.285%", textAlign: "center", marginBottom: 6 },
                ]}
              >
                {day}
              </Text>
            ))}
            {Array.from({ length: offset + days }, (_, i) => {
              const day = i + 1 - offset;
              const date = new Date(year, index, day);
              const selected = localDate(date) === value;
              return day < 1 ? (
                <View key={i} style={{ width: "14.285%" }} />
              ) : (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={format(date)}
                  accessibilityState={{ selected }}
                  onPress={() => select(date)}
                  style={{
                    width: "14.285%",
                    minHeight: 44,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: selected ? c.action : undefined,
                    borderRadius: 12,
                  }}
                >
                  <Text style={[s.label, selected && { color: c.onAction }]}>
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
        <Button text={l("Bugün", "Today")} press={() => select(new Date())} />
      </Sheet>
    </>
  );
}
