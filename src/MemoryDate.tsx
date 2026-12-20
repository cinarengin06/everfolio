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
  const locale = tr ? "tr-TR" : "en-GB";
  const exact = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const year = month.getFullYear();
  const index = month.getMonth();
  const offset = (new Date(year, index, 1).getDay() + 6) % 7;
  const days = new Date(year, index + 1, 0).getDate();
  const format = (date: Date) =>
    date.toLocaleDateString(locale, { dateStyle: "medium" });
  const select = (date: Date) => {
    change(localDate(date));
    show(false);
  };
  return (
    <>
      <Button
        icon={CalendarDays}
        text={
          (tr ? "Tarih · " : "Date · ") +
          (exact
            ? format(new Date(value + "T12:00:00"))
            : tr
              ? "Takvimden seç"
              : "Choose from calendar")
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
          show(true);
        }}
      />
      <Sheet open={visible} close={() => show(false)}>
        <View style={s.between}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr ? "Önceki ay" : "Previous month"}
            style={{ padding: 12 }}
            onPress={() => setMonth(new Date(year, index - 1, 1))}
          >
            <Text style={s.label}>‹</Text>
          </Pressable>
          <Text style={s.heading}>
            {month.toLocaleDateString(locale, {
              month: "long",
              year: "numeric",
            })}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr ? "Sonraki ay" : "Next month"}
            style={{ padding: 12 }}
            onPress={() => setMonth(new Date(year, index + 1, 1))}
          >
            <Text style={s.label}>›</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {(tr
            ? ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pa"]
            : ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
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
                  backgroundColor: selected ? c.accent : undefined,
                  borderRadius: 12,
                }}
              >
                <Text style={[s.label, selected && { color: "#FFFFFF" }]}>
                  {day}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Button
          text={tr ? "Bugün" : "Today"}
          press={() => select(new Date())}
        />
      </Sheet>
    </>
  );
}
