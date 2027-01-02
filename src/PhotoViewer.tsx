import { localize as l } from "./languages";
import { getImagePreview } from "./ThumbnailImage";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  StyleSheet,
  Image,
  Modal,
  Text,
  Pressable,
  View,
  type GestureResponderEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import X from "lucide-react-native/icons/x";
import { useTranslation } from "react-i18next";

type Photo = string | number;
type Props = { uri: Photo; photos?: Photo[]; label: string; close: () => void };

export function PhotoViewer({ uri, photos, label, close }: Props) {
  const list = photos?.includes(uri) ? photos : [uri];
  const [page, setPage] = useState(() => list.indexOf(uri));
  const index = Math.min(page, list.length - 1);
  useTranslation();
  const [controlsVisible, setControlsVisible] = useState(true);
  const [frame, resize] = useState({ width: 0, height: 0 });
  return (
    <Modal
      visible
      animationType="fade"
      onRequestClose={close}
      statusBarTranslucent
    >
      <View
        style={{ flex: 1, backgroundColor: "black" }}
        onLayout={({ nativeEvent: { layout } }) =>
          resize({ width: layout.width, height: layout.height })
        }
      >
        {frame.width > 0 && frame.height > 0 && (
          <ZoomPhoto
            key={frame.width + "x" + frame.height + "-" + index}
            uri={list[index]}
            before={list[index - 1]}
            after={list[index + 1]}
            toggleControls={() => setControlsVisible((v) => !v)}
            close={close}
            turn={(delta) => setPage(index + delta)}
            label={label}
            {...frame}
          />
        )}
        {controlsVisible && list.length > 1 && (
          <SafeAreaView
            edges={["bottom"]}
            pointerEvents="none"
            style={{ position: "absolute", bottom: 14, alignSelf: "center" }}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={{
                color: "white",
                fontSize: 15,
                fontWeight: "600",
                backgroundColor: "#101823AA",
                borderRadius: 16,
                overflow: "hidden",
                paddingHorizontal: 14,
                paddingVertical: 6,
              }}
            >
              {index + 1} / {list.length}
            </Text>
          </SafeAreaView>
        )}
        {controlsVisible && (
          <SafeAreaView
            edges={["top", "right"]}
            pointerEvents="box-none"
            style={{ position: "absolute", top: 0, right: 0 }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={l("Kapat", "Close")}
              onPress={close}
              style={{
                margin: 12,
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: "#19232FCD",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={24} color="white" />
            </Pressable>
          </SafeAreaView>
        )}
      </View>
    </Modal>
  );
}

function ZoomPhoto({
  uri,
  label,
  width,
  before,
  after,
  turn,
  toggleControls,
  close,
  height,
}: Omit<Props, "photos"> & {
  before?: Photo;
  after?: Photo;
  turn: (delta: number) => void;
  toggleControls: () => void;
  width: number;
  height: number;
}) {
  const [slide] = useState(() => new Animated.Value(0));
  const [pull] = useState(() => new Animated.Value(0));
  type Tap = { x: number; y: number; time: number };
  const tap = useRef<Tap | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const drag = useRef<
    (Tap & { dx: number; dy: number; moved: boolean; zoomed: boolean }) | null
  >(null);
  const settling = useRef(false);
  function release(now: number, cancel = false) {
    last.current = null;
    const g = drag.current;
    drag.current = null;
    if (cancel) tap.current = null;
    if (!g) return;
    const { dx, dy } = g;
    if (!cancel && !g.moved && now - g.time < 300) {
      slide.setValue(0);
      pull.setValue(0);
      clearTimeout(timer.current);
      const first = tap.current;
      if (
        first &&
        now - first.time < 330 &&
        Math.hypot(first.x - g.x, first.y - g.y) < 36
      ) {
        tap.current = null;
        const zoom = g.zoomed ? 1 : 2;
        applyZoom(zoom, g.x * (1 - zoom), g.y * (1 - zoom));
      } else {
        tap.current = { x: g.x, y: g.y, time: now };
        timer.current = setTimeout(() => {
          if (!tap.current || drag.current) return;
          tap.current = null;
          toggleControls();
        }, 330);
      }
      return;
    }
    tap.current = null;
    if (g.zoomed) return;
    const delta = dx < 0 ? 1 : -1;
    const dismiss =
      !cancel && dy > Math.min(height * 0.13, 96) && dy > Math.abs(dx);
    const turnPage =
      !cancel &&
      Math.abs(dx) > Math.min(width * 0.16, 72) &&
      Math.abs(dx) > Math.abs(dy) &&
      (dx < 0 ? after : before) != null;
    settling.current = true;
    const animate = (value: Animated.Value, toValue: number) =>
      Animated.timing(value, { toValue, duration: 160, useNativeDriver: true });
    Animated.parallel([
      animate(slide, turnPage ? -delta * width : 0),
      animate(pull, dismiss ? height : 0),
    ]).start(({ finished }) => {
      settling.current = false;
      if (!finished) return;
      if (dismiss) close();
      else if (turnPage) turn(delta);
    });
  }
  const preview = typeof uri === "string" ? getImagePreview(uri) : undefined;
  const [aspect, setAspect] = useState(width / height);
  const [x] = useState(() => new Animated.Value(0));
  const [y] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(1));
  const position = useRef({ x: 0, y: 0, scale: 1 });
  const last = useRef<{
    x: number;
    y: number;
    distance: number;
    count: number;
  } | null>(null);
  function move(event: GestureResponderEvent) {
    if (settling.current) return;
    const touches = event.nativeEvent.touches;
    const [a, b] = Array.from(touches);
    if (touches.length > 1) {
      drag.current = null;
      tap.current = null;
      pull.setValue(0);
      slide.setValue(0);
    }
    if (!a || touches.length > 2) {
      last.current = null;
      return;
    }
    const point = {
      x: (a.pageX + (b ?? a).pageX - width) / 2,
      y: (a.pageY + (b ?? a).pageY - height) / 2,
      distance: b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0,
      count: touches.length,
    };
    const prev = last.current;
    last.current = point;
    if (!prev && !b) {
      drag.current = {
        x: point.x,
        y: point.y,
        time: event.nativeEvent.timestamp,
        dx: 0,
        dy: 0,
        moved: false,
        zoomed: position.current.scale > 1,
      };
    }
    if (drag.current && !b) {
      const g = drag.current;
      g.dx = point.x - g.x;
      g.dy = point.y - g.y;
      if (Math.hypot(g.dx, g.dy) > 10) g.moved = true;
      if (!g.zoomed) {
        const vertical = Math.abs(g.dy) > Math.abs(g.dx);
        const edge = g.dx < 0 ? after == null : before == null;
        slide.setValue(
          vertical
            ? 0
            : Math.max(-width, Math.min(width, g.dx * (edge ? 0.16 : 1))),
        );
        pull.setValue(vertical ? Math.max(0, g.dy) : 0);
        return;
      }
    }
    if (!prev || prev.count !== point.count) return;
    const old = position.current;
    const zoom = prev.distance
      ? Math.max(1, Math.min(6, (old.scale * point.distance) / prev.distance))
      : old.scale;
    // Anchor zoom to the gesture midpoint and stop dragging at the image edges.
    applyZoom(
      zoom,
      point.x + ((old.x - prev.x) * zoom) / old.scale,
      point.y + ((old.y - prev.y) * zoom) / old.scale,
    );
  }
  function applyZoom(zoom: number, tx: number, ty: number) {
    const limit = (value: number, extent: number) =>
      Math.sign(value) * Math.min(Math.abs(value), Math.max(0, extent / 2));
    const next = {
      x: limit(tx, Math.min(width, height * aspect) * zoom - width),
      y: limit(ty, Math.min(height, width / aspect) * zoom - height),
      scale: zoom,
    };
    position.current = next;
    x.setValue(next.x);
    y.setValue(next.y);
    scale.setValue(zoom);
  }
  return (
    <View
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      onResponderStart={move}
      onResponderMove={move}
      onResponderEnd={move}
      onResponderRelease={(event) => release(event.nativeEvent.timestamp)}
      onResponderTerminate={(event) =>
        release(event.nativeEvent.timestamp, true)
      }
    >
      <Animated.View
        pointerEvents="none"
        style={{
          flex: 1,
          transform: [{ translateX: slide }, { translateY: pull }],
          opacity: pull.interpolate({
            inputRange: [0, height],
            outputRange: [1, 0],
            extrapolate: "clamp",
          }),
        }}
      >
        {[before, after].map((photo, i) =>
          photo == null ? null : (
            <Image
              key={i}
              accessible={false}
              source={typeof photo === "string" ? { uri: getImagePreview(photo) ?? photo } : photo}
              resizeMode="contain"
              style={{
                position: "absolute",
                top: 0,
                left: i ? width : -width,
                width,
                height,
              }}
            />
          ),
        )}
        <Animated.View
          pointerEvents="none"
          style={{
            flex: 1,
            transform: [{ translateX: x }, { translateY: y }, { scale }],
          }}
        >
          <Image
            accessibilityLabel={label}
            style={{ position: "absolute", top: 0, left: 0, width, height }}
            source={typeof uri === "number" ? uri : { uri }}
            defaultSource={preview ? { uri: preview } : undefined}
            resizeMode="contain"
            onLoad={({ nativeEvent: { source } }) => {
              if (source?.width && source.height)
                setAspect(source.width / source.height);
            }}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

