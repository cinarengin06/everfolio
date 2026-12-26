import { localize as l } from "./languages";
import {
  Children,
  createContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useTranslation } from "react-i18next";
import { useDesign } from "./design";

export const SlideVisible = createContext(true);

export function AttachmentGallery({
  children,
  compact = false,
  strip,
}: {
  children: ReactNode;
  compact?: boolean;
  strip?: (index: number, move: (i: number) => void) => ReactNode;
}) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const { c, s } = useDesign();
  useTranslation();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const contentWidth = useRef(0);
  const [width, resize] = useState(0);
  const [page, select] = useState(0);
  const [heights, measure] = useState<Record<string, number>>({});
  const index = Math.max(0, Math.min(page, count - 1));
  const [scrollRequest, requestScroll] = useState<{ x: number }>();
  useEffect(() => {
    if (scrollRequest)
      scroll.current?.scrollTo({ x: scrollRequest.x, animated: false });
  }, [scrollRequest]);
  function move(position: number) {
    const next = Math.max(0, Math.min(count - 1, position));
    select(next);
    requestScroll({ x: next * width });
  }
  if (count < 2)
    return (
      <>
        {slides}
        {strip?.(0, () => {})}
      </>
    );
  const key = (i: number) => String((slides[i] as { key?: string }).key ?? i);
  return (
    <View onLayout={(e) => resize(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <ScrollView
          ref={scroll}
          horizontal
          pagingEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          style={{ height: heights[key(index)], flexGrow: 0 }}
          contentContainerStyle={{ alignItems: "flex-start" }}
          onContentSizeChange={(w) => {
            if (w !== contentWidth.current) {
              contentWidth.current = w;
              scroll.current?.scrollTo({ x: index * width, animated: false });
            }
          }}
          scrollEventThrottle={32}
          onScroll={(e) =>
            select(
              Math.max(
                0,
                Math.min(
                  count - 1,
                  Math.round(e.nativeEvent.contentOffset.x / width),
                ),
              ),
            )
          }
        >
          {slides.map((slide, i) => (
            <View
              key={key(i)}
              style={{ width }}
              accessibilityElementsHidden={i !== index}
              importantForAccessibility={
                i === index ? "auto" : "no-hide-descendants"
              }
              onLayout={(e) => {
                const h = Math.ceil(e.nativeEvent.layout.height);
                const id = key(i);
                measure((old) => (old[id] === h ? old : { ...old, [id]: h }));
              }}
            >
              <SlideVisible.Provider value={i === index}>
                {slide}
              </SlideVisible.Provider>
            </View>
          ))}
        </ScrollView>
      )}
      {strip ? (
        strip(index, move)
      ) : compact ? (
        <Text
          pointerEvents="none"
          style={[
            s.meta,
            {
              position: "absolute",
              top: 10,
              right: 10,
              color: "white",
              backgroundColor: "#08131F99",
              paddingHorizontal: 9,
              paddingVertical: 3,
              borderRadius: 14,
              overflow: "hidden",
            },
          ]}
        >
          {index + 1}/{count}
        </Text>
      ) : (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",

            gap: 8,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={l("Önceki ek", "Previous attachment")}
            disabled={!index}
            onPress={() => move(index - 1)}
            style={{ padding: 11, opacity: index ? 1 : 0.25 }}
          >
            <ChevronLeft size={22} color={c.accent} />
          </Pressable>

          {slides.map((_, i) => (
            <View
              key={i}
              style={{
                height: 7,
                width: i === index ? 18 : 7,
                borderRadius: 4,
                backgroundColor: c.accent,
                opacity: i === index ? 1 : 0.25,
              }}
            />
          ))}

          <Text style={s.meta}>
            {index + 1} / {count}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={l("Sonraki ek", "Next attachment")}
            disabled={index === count - 1}
            onPress={() => move(index + 1)}
            style={{ padding: 11, opacity: index === count - 1 ? 0.25 : 1 }}
          >
            <ChevronRight size={22} color={c.accent} />
          </Pressable>
        </View>
      )}
    </View>
  );
}
