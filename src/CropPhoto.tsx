import { localize as l } from "./languages";
import RotateCw from "lucide-react-native/icons/rotate-cw";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useEffect, useRef, useState } from "react";
import { Image, View, Text, type GestureResponderEvent } from "react-native";
import { Button, Sheet, useDesign } from "./design";

type Point = { x: number; y: number };
type Gesture = {
  count: number;
  center: Point;
  distance: number;
  anchor: Point;
  zoom: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function CropPhoto({
  uri,
  close,
  save,
  tr,
}: {
  uri: string;
  close: () => void;
  save: (uri: string) => Promise<void>;
  tr: boolean;
}) {
  const { s, c } = useDesign();
  const [original, setSize] = useState<{ width: number; height: number }>();
  const [aspect, setAspect] = useState<number>();
  const [angle, rotate] = useState(0);
  const [adjustment, adjust] = useState({
    zoom: 1,
    position: { x: 0.5, y: 0.5 },
  });
  const { zoom, position } = adjustment;
  const gesture = useRef<Gesture | undefined>(undefined);
  const pinchPoint = useRef<Point>({ x: 0.5, y: 0.5 });
  const lastAdjustment = useRef(adjustment);
  const size =
    original &&
    (angle % 180 === 0
      ? original
      : { width: original.height, height: original.width });
  function update(next: typeof adjustment) {
    lastAdjustment.current = next;
    adjust(next);
  }
  function reset() {
    gesture.current = undefined;
    update({ zoom: 1, position: { x: 0.5, y: 0.5 } });
  }
  const [frame, setFrame] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState(false);
  useEffect(() => {
    let active = true;
    Image.getSize(
      uri,
      (width, height) => {
        if (active) setSize({ width, height });
      },
      () => {
        if (active) fail(true);
      },
    );
    return () => {
      active = false;
    };
  }, [uri]);
  const ratio = aspect ?? (size ? size.width / size.height : 1);
  const baseWidth = size ? Math.min(size.width, size.height * ratio) : 0;
  const baseHeight = size ? Math.min(size.height, size.width / ratio) : 0;
  const cropWidth = Math.max(1, Math.floor(baseWidth / zoom));
  const cropHeight = Math.max(1, Math.floor(baseHeight / zoom));
  const x = size ? Math.round((size.width - cropWidth) * position.x) : 0;
  const y = size ? Math.round((size.height - cropHeight) * position.y) : 0;
  const width = Math.min(frame, 300, 260 * ratio);
  const height = width / ratio;
  const scale = baseWidth ? (width / baseWidth) * zoom : 0;

  function track(event: GestureResponderEvent, start = false) {
    if (!size || !width || busy) return;
    const touches = event.nativeEvent.touches;
    const first = touches[0];
    const second = touches[1];
    if (!first || touches.length > 2) {
      gesture.current = undefined;
      return;
    }
    const center = second
      ? {
          x: (first.pageX + second.pageX) / 2,
          y: (first.pageY + second.pageY) / 2,
        }
      : { x: first.pageX, y: first.pageY };
    const distance = second
      ? Math.hypot(second.pageX - first.pageX, second.pageY - first.pageY)
      : 0;
    const seed = gesture.current;
    if (start || !seed || seed.count !== touches.length) {
      const current = lastAdjustment.current;
      const visibleWidth = baseWidth / current.zoom;
      const visibleHeight = baseHeight / current.zoom;
      // Keep the photo point beneath the pinch midpoint stationary.
      const relativeX = second
        ? (first.locationX + second.locationX) / 2 / width
        : 0.5;
      const relativeY = second
        ? (first.locationY + second.locationY) / 2 / height
        : 0.5;
      gesture.current = {
        count: touches.length,
        center,
        distance,
        zoom: current.zoom,
        anchor: {
          x:
            (size.width - visibleWidth) * current.position.x +
            visibleWidth * relativeX,
          y:
            (size.height - visibleHeight) * current.position.y +
            visibleHeight * relativeY,
        },
      };
      pinchPoint.current = { x: relativeX, y: relativeY };
      return;
    }
    const nextZoom =
      second && seed.distance > 0
        ? clamp((seed.zoom * distance) / seed.distance, 1, 4)
        : seed.zoom;
    const visibleWidth = baseWidth / nextZoom;
    const visibleHeight = baseHeight / nextZoom;
    const roomX = size.width - visibleWidth;
    const roomY = size.height - visibleHeight;
    const relativeX = pinchPoint.current.x + (center.x - seed.center.x) / width;
    const relativeY =
      pinchPoint.current.y + (center.y - seed.center.y) / height;
    update({
      zoom: nextZoom,
      position: {
        x:
          roomX > 0
            ? clamp((seed.anchor.x - visibleWidth * relativeX) / roomX, 0, 1)
            : 0.5,
        y:
          roomY > 0
            ? clamp((seed.anchor.y - visibleHeight * relativeY) / roomY, 0, 1)
            : 0.5,
      },
    });
  }
  async function apply() {
    if (!size || busy) return;
    setBusy(true);
    fail(false);
    try {
      const context = ImageManipulator.manipulate(uri);
      if (angle) context.rotate(angle);
      context.crop({
        originX: x,
        originY: y,
        width: cropWidth,
        height: cropHeight,
      });
      const image = await context.renderAsync();
      const result = await image.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.9,
      });
      await save(result.uri);
    } catch {
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet
      open
      close={() => {
        if (!busy) close();
      }}
    >
      <Text style={s.heading}>{l("Fotoğrafı kırp", "Crop photo")}</Text>
      <View onLayout={(event) => setFrame(event.nativeEvent.layout.width)}>
        {!!size && !!original && !!scale && (
          <View
            onStartShouldSetResponder={() => !busy}
            onResponderGrant={(event) => track(event, true)}
            onResponderMove={(event) => track(event)}
            onResponderRelease={() => {
              gesture.current = undefined;
            }}
            onResponderTerminate={() => {
              gesture.current = undefined;
            }}
            onResponderTerminationRequest={() => false}
            style={{
              width,
              height,
              alignSelf: "center",
              overflow: "hidden",
              borderRadius: 10,
            }}
          >
            <View
              pointerEvents="none"
              style={{ position: "absolute", inset: 0 }}
            >
              <Image
                source={{ uri }}
                resizeMode="stretch"
                style={{
                  position: "absolute",
                  width: original.width * scale,
                  height: original.height * scale,
                  left: ((size.width - original.width) / 2 - x) * scale,
                  top: ((size.height - original.height) / 2 - y) * scale,
                  transform: [{ rotate: angle + "deg" }],
                }}
              />
            </View>
          </View>
        )}
      </View>
      <View style={s.wrap}>
        {[
          [undefined, l("Orijinal", "Original")],
          [1, "1:1"],
          [0.8, "4:5"],
          [4 / 3, "4:3"],
        ].map(([value, label]) => (
          <Button
            key={label}
            disabled={busy}
            primary={value === aspect}
            text={String(label)}
            press={() => {
              setAspect(value as number | undefined);
              reset();
            }}
          />
        ))}
      </View>
      <Button
        icon={RotateCw}
        text={l("90° döndür", "Rotate 90°")}
        disabled={busy || !size}
        press={() => {
          rotate((current) => (current + 90) % 360);
          reset();
        }}
      />
      {error && (
        <Text accessibilityRole="alert" style={{ color: c.danger }}>
          {l(
            "Fotoğraf kırpılamadı. Tekrar dene.",
            "Could not crop the photo. Try again.",
          )}
        </Text>
      )}
      <Button
        primary
        text={l("Kırpmayı uygula", "Apply crop")}
        disabled={busy || !size}
        press={() => void apply()}
      />
      <Button text={l("Vazgeç", "Cancel")} disabled={busy} press={close} />
    </Sheet>
  );
}
