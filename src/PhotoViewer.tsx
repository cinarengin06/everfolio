import { useRef, useState } from "react";
import {
  Animated,
  Image,
  Modal,
  Text,
  Pressable,
  View,
  StyleSheet,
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
  const tr = useTranslation().i18n.language === "tr";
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
            turn={(delta) => setPage(index + delta)}
            label={label}
            {...frame}
          />
        )}
        {list.length > 1 && (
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
        <SafeAreaView
          edges={["top", "right"]}
          pointerEvents="box-none"
          style={{ position: "absolute", top: 0, right: 0 }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr ? "Kapat" : "Close"}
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
  height,
}: Omit<Props, "close" | "photos"> & {
  before?: Photo;
  after?: Photo;
  turn: (delta: number) => void;
  width: number;
  height: number;
}) {
  const [slide] = useState(() => new Animated.Value(0));
  const drag = useRef<{ x: number; y: number; dx: number; dy: number } | null>(
    null,
  );
  const settling = useRef(false);
  function release(cancel = false) {
    last.current = null;
    const gesture = drag.current;
    drag.current = null;
    if (!gesture) return;
    const { dx, dy } = gesture;
    const delta = dx < 0 ? 1 : -1;
    const canTurn =
      !cancel &&
      Math.abs(dx) > Math.min(width * 0.16, 72) &&
      Math.abs(dx) > Math.abs(dy) &&
      (dx < 0 ? after : before) != null;
    settling.current = true;
    Animated.timing(slide, {
      toValue: canTurn ? -delta * width : 0,
      duration: 160,
      useNativeDriver: true,
    }).start(({ finished }) => {
      settling.current = false;
      if (finished && canTurn) turn(delta);
    });
  }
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
    if (
      !prev &&
      !b &&
      position.current.scale === 1 &&
      (before != null || after != null)
    ) {
      drag.current = { x: point.x, y: point.y, dx: 0, dy: 0 };
    }
    if (drag.current && !b) {
      const g = drag.current;
      g.dx = point.x - g.x;
      g.dy = point.y - g.y;
      const edge = g.dx < 0 ? after == null : before == null;
      slide.setValue(
        Math.max(-width, Math.min(width, g.dx * (edge ? 0.16 : 1))),
      );
      return;
    }
    if (!prev || prev.count !== point.count) return;
    const old = position.current;
    const zoom = prev.distance
      ? Math.max(1, Math.min(6, (old.scale * point.distance) / prev.distance))
      : old.scale;
    // Anchor zoom to the gesture midpoint and stop dragging at the image edges.
    const limit = (value: number, extent: number) =>
      Math.sign(value) * Math.min(Math.abs(value), Math.max(0, extent / 2));
    const next = {
      x: limit(
        point.x + ((old.x - prev.x) * zoom) / old.scale,
        Math.min(width, height * aspect) * zoom - width,
      ),
      y: limit(
        point.y + ((old.y - prev.y) * zoom) / old.scale,
        Math.min(height, width / aspect) * zoom - height,
      ),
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
      onResponderRelease={() => release()}
      onResponderTerminate={() => release(true)}
    >
      <Animated.View
        pointerEvents="none"
        style={{ flex: 1, transform: [{ translateX: slide }] }}
      >
        {[before, after].map((photo, i) =>
          photo == null ? null : (
            <Image
              key={i}
              accessible={false}
              source={typeof photo === "number" ? photo : { uri: photo }}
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
            style={StyleSheet.absoluteFill}
            source={typeof uri === "number" ? uri : { uri }}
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
