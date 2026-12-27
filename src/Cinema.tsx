import { StoryNavigation } from "./StoryNavigation";
import { Children, useId, useState, type ReactNode } from "react";
import {
  PanResponder,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import { localize as l } from "./languages";
import { ThumbnailImage } from "./ThumbnailImage";
import { StoryPhoto } from "./Media";

import { useDesign } from "./design";
export const cinemaGrid = {
  flexDirection: "row",
  flexWrap: "wrap",
  justifyContent: "space-between",
  rowGap: 14,
} as const;
export const cinemaCell = { width: "48.4%", gap: 5 } as const;
type Photo = string | number;

export function CinemaImage({
  image,
  large = false,
}: {
  image?: Photo;
  large?: boolean;
}) {
  const id = "shade" + useId().replace(/[^a-z0-9]/gi, "");
  const Picture = large ? Image : ThumbnailImage;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {image != null && (
        <Picture
          source={typeof image === "number" ? image : { uri: image }}
          resizeMode="cover"
          style={{ width: "100%", height: "100%" }}
        />
      )}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#091210" stopOpacity={0.15} />
            <Stop offset="32%" stopColor="#091210" stopOpacity={0} />
            <Stop offset="78%" stopColor="#091210" stopOpacity={0.8} />
            <Stop offset="100%" stopColor="#091210" stopOpacity={0.99} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export function Cinema({
  title,
  meta,
  summary,
  photos,
  children,
  top,
  background,
  firstPageGallery = false,
}: {
  title: string;
  meta: string;
  summary?: string;
  photos: Photo[];
  children: ReactNode;
  top?: () => void;
  background?: string;
  firstPageGallery?: boolean;
}) {
  const { c } = useDesign();
  const accent = c.accent;
  const [index, set] = useState(-1);
  const { height } = useWindowDimensions();
  const pages = Children.toArray(children);
  const page = Math.min(index, pages.length - 1);
  function go(i: number) {
    set(i);
    top?.();
  }
  const cover = photos[0];
  const coverHeight = Math.min(700, Math.max(390, height * 0.71));
  const art = <CinemaImage large image={cover} />;
  if (page < 0)
    return (
      <View
        style={{
          minHeight: coverHeight,
          borderRadius: 16,
          overflow: "hidden",
          backgroundColor: background ?? c.ink,
          justifyContent: "flex-end",
        }}
      >
        {cover != null ? (
          <View style={StyleSheet.absoluteFill}>
            <StoryPhoto uri={cover} photos={photos} label={title}>
              <View style={{ height: coverHeight }}>{art}</View>
            </StoryPhoto>
          </View>
        ) : (
          art
        )}
        <View pointerEvents="box-none" style={{ padding: 21, gap: 13 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              letterSpacing: 1.1,
              color: "#fff",
            }}
          >
            {meta}
          </Text>
          <Text
            style={{
              fontSize: 38,
              fontWeight: "800",
              letterSpacing: -1.1,
              color: "#fff",
            }}
          >
            {title}
          </Text>
          {!!summary && (
            <Text
              numberOfLines={3}
              style={{ color: "#E1E6DE", fontSize: 15, lineHeight: 22 }}
            >
              {summary}
            </Text>
          )}
          {!!pages.length && (
            <Pressable
              accessibilityRole="button"
              onPress={() => go(0)}
              style={{
                backgroundColor: c.action,
                borderRadius: 32,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                padding: 17,
                marginTop: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "700",
                  color: c.onAction,
                  flex: 1,
                }}
              >
                {l("Anıları keşfet", "Explore memories")}
              </Text>
              <ArrowRight color={c.onAction} size={21} />
            </Pressable>
          )}
        </View>
      </View>
    );
  const previous = page > 0 ? () => go(page - 1) : undefined;
  const next = page + 1 < pages.length ? () => go(page + 1) : undefined;
  const swipe = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) =>
      !(firstPageGallery && page === 0) &&
      g.numberActiveTouches === 1 &&
      g.x0 > 24 &&
      Math.abs(g.dx) > 12 &&
      Math.abs(g.dx) > Math.abs(g.dy) * 1.7 &&
      (g.dx < 0 ? !!next : !!previous),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) < 35 || Math.abs(g.dx) < Math.abs(g.dy) * 1.4) return;
      if (g.dx < 0) next?.();
      else previous?.();
    },
  });
  const controls = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={l("Önceki", "Previous")}
        style={[styles.arrow, { backgroundColor: c.soft }]}
        onPress={() => go(page - 1)}
      >
        <ArrowLeft color={accent} size={21} />
      </Pressable>
      <Text style={{ fontWeight: "700", color: c.ink, letterSpacing: 1 }}>
        {page + 1} / {pages.length}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          page + 1 === pages.length ? l("Kapak", "Cover") : l("Sonraki", "Next")
        }
        style={[styles.arrow, { backgroundColor: c.soft }]}
        onPress={() => go(page + 1 === pages.length ? -1 : page + 1)}
      >
        <ArrowRight color={accent} size={21} />
      </Pressable>
    </View>
  );
  return (
    <View style={{ gap: 16 }}>
      <Pressable accessibilityRole="button" onPress={() => go(-1)}>
        <Text
          style={{
            textAlign: "center",
            color: c.ink,
            fontSize: 17,
            fontWeight: "700",
          }}
        >
          {title}
        </Text>
      </Pressable>
      <View style={{ height: 4, backgroundColor: c.soft, borderRadius: 4 }}>
        <View
          style={{
            height: 4,
            borderRadius: 4,
            width: `${(100 * (page + 1)) / pages.length}%`,
            backgroundColor: c.action,
          }}
        />
      </View>
      <StoryNavigation.Provider value={{ previous, next }}>
        <View key={page} {...swipe.panHandlers}>
          {pages[page]}
        </View>
      </StoryNavigation.Provider>
      {controls}
    </View>
  );
}
const styles = StyleSheet.create({
  arrow: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
});
