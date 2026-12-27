import { ThumbnailImage } from "./ThumbnailImage";
import { dateLocale, localize as l } from "./languages";
import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { useDesign } from "./design";
import type { Entry } from "./timeline";
import { Cover } from "./Media";
import Play from "lucide-react-native/icons/play";
export function EntryGroup({
  label,
  items,
  children,
}: {
  label: string;
  items: Entry[];
  children: (visible: Entry[]) => React.ReactNode;
}) {
  const [expanded, toggle] = useState(false);
  const { s, c } = useDesign();
  return (
    <View style={{ gap: 8 }}>
      {(!!label || items.length > 3) && (
        <View style={s.between}>
          <Text style={[s.heading, { flex: 1 }]}>{label}</Text>
          {items.length > 3 && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => toggle(!expanded)}
              style={{
                minHeight: 44,
                justifyContent: "center",
                paddingHorizontal: 10,
              }}
            >
              <Text style={[s.label, { color: c.accent }]}>
                {expanded
                  ? l("Daralt", "Collapse")
                  : l("Tümü", "All") + " (" + items.length + ")"}
              </Text>
            </Pressable>
          )}
        </View>
      )}
      {children(expanded ? items : items.slice(0, 3))}
    </View>
  );
}
export function Mosaic({
  onHold,
  onPhoto,
  mode,
  rows,
  covers,
  videos,
  tr,
  view,
}: {
  mode: string;
  rows: Entry[];
  covers: Record<string, string | number>;
  videos: Record<string, string[]>;
  tr: boolean;
  onHold?: (x: Entry) => void;
  onPhoto: (x: Entry) => void;
  view: (x: Entry) => void;
}) {
  const { s } = useDesign();

  const groups = new Map<string, Entry[]>();
  for (const row of rows) {
    const date = row.event_date ?? "";
    const key =
      mode === "all"
        ? ""
        : date.slice(0, mode === "year" ? 4 : 7) ||
          row.school_year ||
          l("Tarihsiz", "Undated");
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const cols = mode === "all" ? 3 : 2;
  return (
    <View style={s.stack}>
      {Array.from(groups)
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([key, items]) => {
          const month = /^\d{4}-\d{2}$/.test(key)
            ? new Date(key + "-01T12:00:00").toLocaleDateString(
                dateLocale("en-US"),
                { year: "numeric", month: "long" },
              )
            : key;
          return (
            <EntryGroup key={mode + key} label={month} items={items}>
              {(visible) => (
                <View style={[s.wrap, { gap: 0 }]}>
                  {visible.map((x) => {
                    const uri = covers[x.id];
                    return (
                      <Pressable
                        key={x.id}
                        accessibilityRole="button"
                        accessibilityLabel={x.title}
                        onLongPress={onHold ? () => onHold(x) : undefined}
                        onPress={() => onPhoto(x)}
                        style={{
                          width:
                            visible.length === 3
                              ? "33.333%"
                              : cols === 3
                                ? "33.333%"
                                : "50%",
                          padding: 2,
                        }}
                      >
                        <View
                          style={{
                            aspectRatio: 1,
                            borderRadius: 9,
                            overflow: "hidden",
                            backgroundColor: "#FCE9E5",
                          }}
                        >
                          {uri ? (
                            <ThumbnailImage
                              source={typeof uri === "string" ? { uri } : uri}
                              style={{ width: "100%", height: "100%" }}
                            />
                          ) : (
                            <Cover
                              category={x.category}
                              height={110}
                              video={!!videos[x.id]?.length}
                            />
                          )}
                          {!!videos[x.id]?.length && (
                            <View
                              style={{
                                position: "absolute",
                                right: 6,
                                top: 6,
                                backgroundColor: "#0F2B4CBA",
                                borderRadius: 18,
                                padding: 6,
                              }}
                            >
                              <Play size={16} color="white" />
                            </View>
                          )}
                          {(!uri || cols === 2) && (
                            <Text
                              numberOfLines={1}
                              style={{
                                position: "absolute",
                                bottom: 0,
                                width: "100%",
                                padding: 8,
                                color: "white",
                                backgroundColor: "#0F2B4CA6",
                                fontFamily: "InterSemi",
                                fontSize: 13,
                              }}
                            >
                              {x.title}
                            </Text>
                          )}
                        </View>
                        {uri && (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={
                              l("Anıyı aç: ", "Open memory: ") + x.title
                            }
                            onLongPress={onHold ? () => onHold(x) : undefined}
                            onPress={() => view(x)}
                            style={{
                              position: "absolute",
                              left: 2,
                              bottom: 2,
                              right: 2,
                              height: 44,
                              alignItems: "flex-end",
                              justifyContent: "flex-end",
                            }}
                          >
                            {cols === 3 && (
                              <Text
                                style={{
                                  color: "white",
                                  backgroundColor: "#0F2033B0",
                                  paddingHorizontal: 9,
                                  paddingVertical: 4,
                                  borderRadius: 7,
                                }}
                              >
                                •••
                              </Text>
                            )}
                          </Pressable>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </EntryGroup>
          );
        })}
    </View>
  );
}
