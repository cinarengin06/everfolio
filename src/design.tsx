import { KeyboardScrollView, KeyboardTextInput } from "./KeyboardForm";
import { OperationProgress, reportedPercent } from "./OperationProgress";
import { appPalettes, premiumPaletteIndex, tint } from "./palettes";
import { localize as l } from "./languages";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import Crop from "lucide-react-native/icons/crop";
import Download from "lucide-react-native/icons/download";
import Ellipsis from "lucide-react-native/icons/ellipsis";
import Pencil from "lucide-react-native/icons/pencil";
import Plus from "lucide-react-native/icons/plus";
import ShareIcon from "lucide-react-native/icons/share";
import Trash2 from "lucide-react-native/icons/trash-2";
import X from "lucide-react-native/icons/x";
import { useTranslation } from "react-i18next";
import { useTheme } from "./theme";
import {
  Platform,
  Image,
  ActivityIndicator,
  AccessibilityInfo,
  Animated,
  StyleSheet,
  Pressable,
  Text,
  View,
  Modal,
  KeyboardAvoidingView,
  PanResponder,
  type TextInputProps,
} from "react-native";
import type { ReactNode } from "react";
import { createElement, useState, useRef, useEffect } from "react";
export const headingFont =
  Platform.OS === "ios"
    ? "System"
    : Platform.OS === "web"
      ? "system-ui, sans-serif"
      : "sans-serif";
export const lift = { boxShadow: "0 3px 9px rgba(15, 43, 76, 0.07)" };
export const tones = [
  ["#FFF6EC", "#983621", "#FF704E"],
  ["#FCE9E5", "#913E30", "#FF6F61"],
  ["#FFEADB", "#89421F", "#FFB37C"],
  ["#FCEEF0", "#923552", "#F36887"],
  ["#FFF3E8", "#315377", "#7699B7"],
  ["#EFF2E7", "#246252", "#44A891"],
] as const;
export const yearColors = ["#FFB37C", "#BAD0DD", "#F8C5B7", "#BDD3DC"] as const;
export const tokens = {
  navy: "#0F2B4C",
  gold: "#FFB37C",
  peach: "#FFB37C",
  secondary: "#526174",
  ivory: "#FAFAF9",
  slate: "#FCE9E5",
  coral: "#FF6F61",
  text: "#0F2B4C",
  space: [4, 8, 12, 16, 20, 24, 32],
  touch: 48,
  radius: 18,
};
const light = {
  bg: tokens.ivory,
  isLight: true,
  action: tokens.coral,
  onAction: tokens.navy,
  ink: tokens.navy,
  body: "#293E55",
  card: "#FFFFFF",
  sub: "#596675",
  line: "#DEE3E8",
  soft: "#EFF2F5",
  accent: "#AF3825",
  danger: "#B12F27",
};
const night = {
  bg: "#101C2B",
  isLight: false,
  action: tokens.coral,
  onAction: tokens.navy,
  ink: "#FFF9F5",
  body: "#E2EBF5",
  card: "#192B41",
  sub: "#BBC9DB",
  line: "#344961",
  soft: "#3C3942",
  accent: "#FF998F",
  danger: "#FFB3A9",
};
export function useDesign() {
  const { dark, palette } = useTheme();
  const base = dark ? night : light;
  const p = appPalettes[palette] ?? appPalettes[0];
  const highlight = tint(p.accent, p.cover, 0.57);
  const c =
    palette === premiumPaletteIndex
      ? dark
        ? { ...night, bg: "#101D2B", card: "#1A2C3F", ink: "#F9F6F0", body: "#E8E2D8", sub: "#C1C7CD", line: "#354657", soft: "#304357", action: "#DCC8A3", onAction: "#122A42", accent: "#DCC8A3" }
        : { ...light, bg: "#F9F6F0", card: "#FFFDFA", ink: "#182C43", body: "#293E55", sub: "#756E65", line: "#E7DFD1", soft: "#EFE7D9", action: "#122A42", onAction: "#FFFFFF", accent: "#122A42" }
      : palette === 0
      ? base
      : {
          ...base,
          bg: dark
            ? tint("#0B1019", p.ink, 0.38)
            : tint(p.cover, "#FFFFFF", 0.55),
          card: dark
            ? tint("#171E29", p.ink, 0.46)
            : tint("#FFFFFF", p.cover, 0.11),
          ink: dark ? tint(p.cover, "#FFFFFF", 0.6) : p.ink,
          body: dark
            ? tint(p.cover, "#FFFFFF", 0.16)
            : tint(p.ink, "#333333", 0.18),
          soft: dark ? tint("#1B1D26", p.accent, 0.26) : p.cover,
          line: dark
            ? tint("#313543", p.accent, 0.37)
            : tint(p.cover, p.ink, 0.12),
          action: dark ? highlight : p.accent,
          onAction: dark ? "#091220" : "#FFFFFF",
          accent: dark ? highlight : p.accent,
        };
  const androidText = Platform.OS === "android" ? { includeFontPadding: true } : {};
  const s = StyleSheet.create({
    title: {
      ...androidText,
      fontFamily: headingFont,
      fontWeight: "bold",
      fontSize: 24,
      letterSpacing: -0.55,

      color: c.ink,
    },
    heading: {
      ...androidText,
      fontFamily: headingFont,
      fontWeight: "bold",
      fontSize: 20,
      letterSpacing: -0.45,

      color: c.ink,
    },
    label: { ...androidText, color: c.ink, fontSize: 15, fontFamily: "InterSemi" },
    body: {
      ...androidText,
      fontFamily: "InterRegular",
      fontSize: 16,
      lineHeight: 24,
      color: c.body,
    },
    meta: {
      ...androidText,
      fontFamily: "InterRegular",
      fontSize: 14,
      lineHeight: 20,
      color: c.sub,
    },
    card: {
      ...(c.isLight ? {} : lift),
      borderRadius: 14,
      borderColor: c.line,
      borderWidth: c.isLight ? StyleSheet.hairlineWidth : 1,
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
      borderRadius: 13,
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
const actionIcons: ReadonlyMap<string, typeof Plus> = new Map([
  ["Geri", ArrowLeft],
  ["Back", ArrowLeft],
  ["Portfolyolarıma dön", ArrowLeft],
  ["Back to my portfolios", ArrowLeft],
  ["Kaydet", Check],
  ["Save", Check],
  ["Kaydet", Check],
  ["Save memory", Check],
  ["Ekleri kaydet", Check],
  ["Save attachments", Check],
  ["Onayla", Check],
  ["Confirm", Check],
  ["Kopyala", Copy],
  ["Duplicate", Copy],
  ["Kırp", Crop],
  ["Crop", Crop],
  ["Kırpmayı uygula", Crop],
  ["Apply crop", Crop],
  ["Arşivi indir · ZIP", Download],
  ["Download archive · ZIP", Download],
  ["Yönet ve paylaş", Ellipsis],
  ["Manage and share", Ellipsis],
  ["Düzenle", Pencil],
  ["Edit", Pencil],
  ["Oluştur", Plus],
  ["Create", Plus],
  ["Portfolyo oluştur", Plus],
  ["Create portfolio", Plus],
  ["Anıyı paylaş", ShareIcon],
  ["Share memory", ShareIcon],
  ["Paylaş", ShareIcon],
  ["Share", ShareIcon],
  ["Bağlantı oluştur ve paylaş", ShareIcon],
  ["Create and share link", ShareIcon],
  ["Sil", Trash2],
  ["Delete", Trash2],
  ["Portfolyoyu sil", Trash2],
  ["Delete portfolio", Trash2],
  ["Kalıcı olarak sil", Trash2],
  ["Permanently delete", Trash2],
  ["Kaydı sil", Trash2],
  ["Delete entry", Trash2],
  ["Kaldır", Trash2],
  ["Remove", Trash2],
  ["Kapat", X],
  ["Close", X],
  ["Vazgeç", X],
  ["Cancel", X],
  ["İptal", X],
]);

export function Button({
  text,
  press,
  primary = false,
  disabled = false,
  icon,
  iconAbove = false,
  detail = false,
  accessibilityLabel,
}: {
  text: string;
  press: () => void;
  primary?: boolean;
  disabled?: boolean;
  icon?: typeof Plus;
  iconAbove?: boolean;
  detail?: boolean;
  accessibilityLabel?: string;
}) {
  const { c } = useDesign();
  const [pending, work] = useState(false);
  const running = useRef(false);
  useTranslation();
  function activate() {
    if (running.current || disabled) return;
    const result: unknown = press();
    if (result instanceof Promise) {
      running.current = true;
      work(true);
      void result.finally(() => {
        running.current = false;
        work(false);
      });
    }
  }
  const Icon =
    icon ??
    actionIcons.get(text) ??
    Array.from(actionIcons).find(([label]) => l(label, label) === text)?.[1];
  const color = primary ? c.onAction : c.ink;
  if (detail)
    return (
      <Pressable
        disabled={disabled || pending}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? text}
        accessibilityState={{ disabled: disabled || pending, busy: pending }}
        onPress={activate}
        style={({ pressed }) => ({
          minHeight: 52,
          paddingHorizontal: 8,
          maxWidth: "100%",
          minWidth: 0,
          flexShrink: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          borderBottomWidth: 1,
          borderColor: c.line,
          opacity: disabled || pressed ? 0.55 : 1,
        })}
      >
        {pending ? <ActivityIndicator size="small" color={c.ink} /> : Icon &&
          createElement(Icon, { size: 21, color: c.ink, strokeWidth: 1.6 })}
        <Text
          style={{
            flex: 1,
            minWidth: 0,
            fontFamily: "InterRegular",
            fontSize: 16,
            color: c.ink,
          }}
        >
          {text}
        </Text>
        <ChevronRight size={18} color={c.sub} />
      </Pressable>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? text}
      disabled={disabled || pending}
      accessibilityState={{ disabled: disabled || pending, busy: pending }}
      onPress={activate}
      style={({ pressed }) => ({
        minHeight: 48,
        flexDirection: iconAbove ? "column" : "row",
        gap: Icon ? 7 : 0,
        justifyContent: "center",
        alignItems: "center",
        maxWidth: "100%",
        minWidth: 0,
        flexShrink: 1,
        paddingHorizontal: 14,
        transform: [{ scale: Platform.OS === "android" ? 1 : pressed ? 0.975 : 1 }],
        paddingVertical: 10,
        borderRadius: 13,
        borderWidth: 1,
        borderColor: primary ? c.action : c.isLight ? c.soft : c.line,
        backgroundColor: primary ? c.action : c.isLight ? c.soft : c.card,
        opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
      })}
    >
      {pending ? <ActivityIndicator size="small" color={color} /> : Icon && createElement(Icon, { size: iconAbove ? 22 : 18, color })}
      <Text
        style={{
          color,
          flexShrink: 1,
          minWidth: 0,
          maxWidth: "100%",
          fontSize: 16,
          fontFamily: "InterSemi",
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
      <KeyboardTextInput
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
  const { i18n } = useTranslation();
  const [offset] = useState(() => new Animated.Value(0));
  const snap = () =>
    Animated.spring(offset, {
      toValue: 0,
      useNativeDriver: true,
      overshootClamping: true,
    }).start();
  const drag = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4,
    onPanResponderMove: (_, g) => offset.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy > 55 || (g.dy > 12 && g.vy > 0.6)) close();
      snap();
    },
    onPanResponderTerminate: snap,
  });
  useEffect(() => {
    if (open) offset.setValue(0);
  }, [open, offset]);
  return (
    <Modal
      transparent
      visible={open}
      onRequestClose={close}
      animationType="slide"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "#10172488",
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={l("Menüyü kapat", "Close menu")}
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          style={{
            direction: i18n.language === "ar" ? "rtl" : "ltr",
            maxHeight: "88%",
            flexShrink: 1,
            backgroundColor: s.card.backgroundColor,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            transform: [{ translateY: offset }],
          }}
        >
          <View
            {...drag.panHandlers}
            accessibilityRole="button"
            accessibilityLabel={l("Kapat", "Close")}
            accessibilityActions={[{ name: "activate" }]}
            onAccessibilityAction={close}
            style={{
              height: 40,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                width: 46,
                height: 5,
                borderRadius: 5,
                backgroundColor: s.card.borderColor,
              }}
            />
          </View>
          <KeyboardScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={false}
            style={{ flexShrink: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingBottom: 42,
              gap: 14,
            }}
          >
            {children}
          </KeyboardScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Brand({ home = false }: { home?: boolean }) {
  const { c } = useDesign();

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
        accessible={false}
        source={
          c.isLight
            ? require("../assets/brand/mark.png")
            : require("../assets/brand/mark-dark.png")
        }
        resizeMode="contain"
        style={{ width: home ? 41 : 38, height: home ? 41 : 38 }}
      />
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={{
          fontFamily: headingFont,
          fontWeight: "bold",
          color: c.ink,
          fontSize: home ? 23 : 21,
          letterSpacing: -0.55,
          flexShrink: 1,
        }}
      >
        Everfolio
      </Text>
    </View>
  );
}
export function Journey({
  height = 120,
  tile = 3,
}: {
  height?: number;
  tile?: number;
}) {
  return (
    <View
      style={{
        borderRadius: 18,
        overflow: "hidden",
        height,
        justifyContent: "center",
        backgroundColor: tile === 0 ? "#FFF0E6" : "#F5E8DB",
      }}
    >
      <View style={{ width: "100%", aspectRatio: 1 }}>
        <Image
          accessible={false}
          source={require("../assets/brand/album-scenes.png")}
          style={{
            position: "absolute",
            width: "200%",
            height: "200%",
            top: tile >= 2 ? "-100%" : 0,
            left: tile % 2 ? "-100%" : 0,
          }}
        />
      </View>
    </View>
  );
}
export function Loading({ label, large = false }: { label: string; large?: boolean }) {
  const { c } = useDesign();
  return <OperationProgress label={label} status={l("İşlem sürüyor", "In progress")}
    accent={c.accent} ink={c.ink} muted={c.ink} surface={c.card} track={c.soft}
    progress={reportedPercent(label)} large={large} />;
}
export function Tile({
  label,
  icon,
  index,
  press,
  count,
  wide = false,
  compact = false,
  columns,
}: {
  label: string;
  icon: ReactNode;
  index: number;
  press: () => void;
  count?: number;
  wide?: boolean;
  compact?: boolean;
  columns?: 1 | 2 | 4;
}) {
  const { c } = useDesign();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      style={({ pressed }) => ({
        ...(c.isLight ? {} : lift),
        backgroundColor: c.isLight
          ? c.card
          : wide
            ? [
                "#FFF0DD",
                "#FDF0E4",
                "#FFF1DF",
                "#FCEEF0",
                "#FFF4E8",
                "#F0F1E7",
              ][index]
            : tones[index][0],
        borderWidth: 1,
        borderColor: c.isLight ? c.line : "#FFFFFFAA",
        borderRadius: wide ? 18 : 14,
        flexGrow: 1,
        flexBasis: columns === 1 ? "100%" : columns === 2 ? "45%" : compact ? 0 : wide ? "45%" : "29%",
        minWidth: 0,
        minHeight: wide ? 120 : columns && columns < 4 ? 88 : compact ? 72 : 68,
        paddingVertical: wide ? 12 : 7,
        paddingHorizontal: columns && columns < 4 ? 8 : compact ? 4 : 4,
        alignItems: "center",
        justifyContent: "center",
        gap: wide ? 8 : 5,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      {icon}
      <Text
        adjustsFontSizeToFit={!columns}
        numberOfLines={columns ? undefined : 2}
        minimumFontScale={0.9}
        style={{
          color: tokens.navy,
          fontFamily: "InterSemi",
          fontSize: wide ? 16 : columns && columns < 4 ? 14 : compact ? 11 : 12,
          textAlign: "center",
          maxWidth: "100%",
        }}
      >
        {label}
      </Text>
      {count !== undefined && (
        <Text
          style={{
            color: tokens.navy,
            fontFamily: "InterSemi",
            fontSize: compact ? 12 : 14,
          }}
        >
          {count}
        </Text>
      )}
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
  const [opacity] = useState(() => new Animated.Value(1));
  const lastPage = useRef(page);
  useEffect(() => {
    if (lastPage.current === page) return;
    lastPage.current = page;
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
