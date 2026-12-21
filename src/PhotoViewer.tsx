import { useRef, useState } from "react";
import {
  Animated,
  Image,
  Modal,
  Pressable,
  View,
  StyleSheet,
  type GestureResponderEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import X from "lucide-react-native/icons/x";
import { useTranslation } from "react-i18next";

type Props = { uri: string | number; label: string; close: () => void };

export function PhotoViewer({ uri, label, close }: Props) {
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
            key={frame.width + "x" + frame.height}
            uri={uri}
            label={label}
            {...frame}
          />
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
  height,
}: Omit<Props, "close"> & { width: number; height: number }) {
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
    const touches = event.nativeEvent.touches;
    const [a, b] = Array.from(touches);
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
      onResponderRelease={() => {
        last.current = null;
      }}
      onResponderTerminate={() => {
        last.current = null;
      }}
    >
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
    </View>
  );
}
