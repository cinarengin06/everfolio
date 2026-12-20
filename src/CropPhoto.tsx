import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useEffect, useState } from "react";
import { Image, View, Text } from "react-native";
import { Button, Sheet, useDesign } from "./design";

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
  const [size, setSize] = useState<{ width: number; height: number }>();
  const [aspect, setAspect] = useState<number>();
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0.5, y: 0.5 });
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
  const cropWidth = size
    ? Math.max(1, Math.floor(Math.min(size.width, size.height * ratio) / zoom))
    : 0;
  const cropHeight = size
    ? Math.max(1, Math.floor(Math.min(size.height, size.width / ratio) / zoom))
    : 0;
  const x = size ? Math.round((size.width - cropWidth) * position.x) : 0;
  const y = size ? Math.round((size.height - cropHeight) * position.y) : 0;
  const width = Math.min(frame, 300, 260 * ratio);
  const scale = cropWidth ? width / cropWidth : 0;
  async function apply() {
    if (!size || busy) return;
    setBusy(true);
    fail(false);
    try {
      const context = ImageManipulator.manipulate(uri);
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
  const move = (dx: number, dy: number) =>
    setPosition((previous) => ({
      x: Math.max(0, Math.min(1, previous.x + dx)),
      y: Math.max(0, Math.min(1, previous.y + dy)),
    }));
  return (
    <Sheet
      open
      close={() => {
        if (!busy) close();
      }}
    >
      <Text style={s.heading}>{tr ? "Fotoğrafı kırp" : "Crop photo"}</Text>
      <View onLayout={(event) => setFrame(event.nativeEvent.layout.width)}>
        {!!size && !!scale && (
          <View
            style={{
              width,
              height: cropHeight * scale,
              alignSelf: "center",
              overflow: "hidden",
              borderRadius: 10,
            }}
          >
            <Image
              source={{ uri }}
              resizeMode="stretch"
              style={{
                position: "absolute",
                width: size.width * scale,
                height: size.height * scale,
                left: -x * scale,
                top: -y * scale,
              }}
            />
          </View>
        )}
      </View>
      <View style={s.wrap}>
        {[
          [undefined, tr ? "Orijinal" : "Original"],
          [1, "1:1"],
          [0.8, "4:5"],
          [4 / 3, "4:3"],
        ].map(([value, label]) => (
          <Button
            key={label}
            disabled={busy}
            primary={value === aspect}
            text={String(label)}
            press={() => setAspect(value as number | undefined)}
          />
        ))}
      </View>
      <View style={s.wrap}>
        <Button
          text="−"
          accessibilityLabel={tr ? "Uzaklaştır" : "Zoom out"}
          disabled={busy || zoom <= 1}
          press={() => setZoom(Math.max(1, zoom - 0.25))}
        />
        <Button
          text="+"
          accessibilityLabel={tr ? "Yakınlaştır" : "Zoom in"}
          disabled={busy || zoom >= 4}
          press={() => setZoom(Math.min(4, zoom + 0.25))}
        />
        <Button
          text="←"
          accessibilityLabel={tr ? "Sola taşı" : "Move left"}
          disabled={busy || !x}
          press={() => move(-0.15, 0)}
        />
        <Button
          text="↑"
          accessibilityLabel={tr ? "Yukarı taşı" : "Move up"}
          disabled={busy || !y}
          press={() => move(0, -0.15)}
        />
        <Button
          text="↓"
          accessibilityLabel={tr ? "Aşağı taşı" : "Move down"}
          disabled={busy || !size || y >= size.height - cropHeight}
          press={() => move(0, 0.15)}
        />
        <Button
          text="→"
          accessibilityLabel={tr ? "Sağa taşı" : "Move right"}
          disabled={busy || !size || x >= size.width - cropWidth}
          press={() => move(0.15, 0)}
        />
      </View>
      {error && (
        <Text accessibilityRole="alert" style={{ color: c.danger }}>
          {tr
            ? "Fotoğraf kırpılamadı. Tekrar dene."
            : "Could not crop the photo. Try again."}
        </Text>
      )}
      <Button
        primary
        text={tr ? "Kırpmayı uygula" : "Apply crop"}
        disabled={busy || !size}
        press={() => void apply()}
      />
      <Button text={tr ? "Vazgeç" : "Cancel"} disabled={busy} press={close} />
    </Sheet>
  );
}
