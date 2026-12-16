import {
  useColorScheme,
  Image,
  ScrollView,
  ActivityIndicator,
  AccessibilityInfo,
  Animated,
  StyleSheet,
  Pressable,
  Text,
  View,
  TextInput,
  Modal,
  type TextInputProps,
} from "react-native";
import type { ReactNode } from "react";
import { useRef, useEffect } from "react";
export const headingFont = "NunitoBlack";
export const lift = { boxShadow: "0 4px 12px rgba(69, 39, 17, 0.075)" };
export const tones = [
  ["#FFE3D8", "#AC4133"],
  ["#E1EEFB", "#315C91"],
  ["#FFF0CA", "#94560E"],
  ["#FBE4E9", "#A93957"],
  ["#EDE7F9", "#69559A"],
  ["#DAF0E8", "#256958"],
] as const;
export const tokens = {
  navy: "#0F2B4C",
  gold: "#FFD166",
  peach: "#FFB27D",
  secondary: "#64748B",
  ivory: "#FFF4E6",
  slate: "#E9EEF6",
  coral: "#FF6F61",
  text: "#343434",
  space: [4, 8, 12, 16, 20, 24, 32],
  touch: 48,
  radius: 18,
};
const light = {
  bg: "#FFFAF4",
  ink: tokens.navy,
  body: tokens.text,
  card: "#FFFFFF",
  sub: "#526177",
  line: "#E4DDD1",
  soft: "#FFECE1",
  accent: "#B3372D",
  danger: "#99382D",
};
const night = {
  bg: "#101723",
  ink: "#F9F6EF",
  body: "#F5EFE4",
  card: "#1E2A40",
  sub: "#C1CADA",
  line: "#3D4B64",
  soft: "#383647",
  accent: "#EED19C",
  danger: "#FFB3A9",
};
export function useDesign() {
  const c = useColorScheme() === "dark" ? night : light;
  const s = StyleSheet.create({
    title: {
      fontFamily: headingFont,
      fontSize: 30,
      letterSpacing: -0.9,

      color: c.ink,
    },
    heading: {
      fontFamily: headingFont,
      fontSize: 22,
      letterSpacing: -0.45,

      color: c.ink,
    },
    label: { color: c.ink, fontSize: 15, fontFamily: "InterSemi" },
    body: {
      fontFamily: "InterRegular",
      fontSize: 16,
      lineHeight: 24,
      color: c.body,
    },
    meta: {
      fontFamily: "InterRegular",
      fontSize: 14,
      lineHeight: 20,
      color: c.sub,
    },
    card: {
      ...lift,
      borderRadius: 22,
      borderColor: c.line,
      borderWidth: StyleSheet.hairlineWidth,
      padding: 16,
      backgroundColor: c.card,
      gap: 12,
    },
    input: {
      fontFamily: "InterRegular",
      fontSize: 16,
      minHeight: 48,
      borderWidth: 1,
      borderColor: c.line,
      color: c.ink,
      padding: 12,
      borderRadius: 16,
      backgroundColor: c.card,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 8 },
    wrap: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
    },
    between: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    stack: { gap: 16 },
  });
  return { s, c };
}
export function Button({
  text,
  press,
  primary = false,
  disabled = false,
}: {
  text: string;
  press: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  const { c } = useDesign();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => ({
        minHeight: 48,
        justifyContent: "center",
        alignItems: "center",
        maxWidth: "100%",
        paddingHorizontal: 16,
        transform: [{ scale: pressed ? 0.975 : 1 }],
        paddingVertical: 10,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: primary ? tokens.coral : c.line,
        backgroundColor: primary ? tokens.coral : c.card,
        opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
      })}
    >
      <Text
        style={{
          color: primary ? tokens.navy : c.ink,
          fontSize: 16,
          fontFamily: "NunitoBold",
          textAlign: "center",
        }}
      >
        {text}
      </Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { s, c } = useDesign();
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.sub}
        style={[
          s.input,
          props.multiline && { minHeight: 120, textAlignVertical: "top" },
        ]}
        {...props}
      />
    </View>
  );
}
export function Sheet({
  open,
  close,
  children,
}: {
  open: boolean;
  close: () => void;
  children: ReactNode;
}) {
  const { s } = useDesign();
  return (
    <Modal
      transparent
      visible={open}
      onRequestClose={close}
      animationType="slide"
    >
      <View
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "#10172488",
        }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          style={{
            flexGrow: 0,
            maxHeight: "88%",
            backgroundColor: s.card.backgroundColor,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
          }}
          contentContainerStyle={{ padding: 24, paddingBottom: 44, gap: 16 }}
        >
          <View
            style={{
              alignSelf: "center",
              width: 44,
              height: 5,
              borderRadius: 5,
              backgroundColor: s.card.borderColor,
            }}
          />
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function Brand() {
  const { c } = useDesign();
  const dark = useColorScheme() === "dark";
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        flexShrink: 1,
      }}
    >
      <Image
        source={
          dark
            ? require("../assets/brand/mark-dark.png")
            : require("../assets/brand/mark.png")
        }
        style={{ height: 40, width: 40 }}
      />
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={{
          fontFamily: headingFont,
          color: c.ink,
          fontSize: 26,
          letterSpacing: -0.9,
          flexShrink: 1,
        }}
      >
        Everfolio
      </Text>
    </View>
  );
}
export function Journey() {
  return (
    <Image
      accessible={false}
      source={require("../assets/brand/journey.png")}
      resizeMode="contain"
      style={{
        width: "100%",
        maxWidth: 420,
        aspectRatio: 2,
        alignSelf: "center",
      }}
    />
  );
}
export function Loading({ label }: { label: string }) {
  const { s, c } = useDesign();
  return (
    <View style={[s.row, { justifyContent: "center", padding: 24 }]}>
      <ActivityIndicator color={c.accent} />
      <Text accessibilityLiveRegion="polite" style={s.meta}>
        {label}
      </Text>
    </View>
  );
}
export function Tile({
  label,
  icon,
  index,
  press,
  wide = false,
}: {
  label: string;
  icon: ReactNode;
  index: number;
  press: () => void;
  wide?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      style={({ pressed }) => ({
        ...lift,
        backgroundColor: tones[index][0],
        borderRadius: 18,
        flexGrow: 1,
        flexBasis: wide ? "45%" : "29%",
        minHeight: wide ? 99 : 86,
        paddingVertical: 12,
        paddingHorizontal: 4,
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      {icon}
      <Text
        style={{
          color: tokens.navy,
          fontFamily: "NunitoBold",
          fontSize: wide ? 16 : 14,
          textAlign: "center",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Fade({
  page,
  children,
}: {
  page: string;
  children: ReactNode;
}) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (!live || reduce) return;
        opacity.setValue(0.72);
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }).start();
      })
      .catch(() => {});
    return () => {
      live = false;
      opacity.stopAnimation();
      opacity.setValue(1);
    };
  }, [page, opacity]);
  return <Animated.View style={{ gap: 16, opacity }}>{children}</Animated.View>;
}
