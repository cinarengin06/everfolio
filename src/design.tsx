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
export const lift = { boxShadow: "0 5px 13px rgba(27, 45, 70, 0.105)" };
export const tones = [
  ["#FFF6EC", "#983621", "#FF704E"],
  ["#E8F1F7", "#2D607F", "#489AD3"],
  ["#FFF3DA", "#875000", "#FF9E08"],
  ["#FCEEF0", "#923552", "#F36887"],
  ["#FFF3E8", "#644B88", "#8E78BD"],
  ["#EFF2E7", "#246252", "#44A891"],
] as const;
export const yearColors = ["#FF805F", "#65ACD4", "#FFB634", "#65ACD4"] as const;
export const tokens = {
  navy: "#0F2B4C",
  gold: "#FFD166",
  peach: "#FFB27D",
  secondary: "#64748B",
  ivory: "#F5F6F8",
  slate: "#E9EEF6",
  coral: "#FF6F61",
  text: "#343434",
  space: [4, 8, 12, 16, 20, 24, 32],
  touch: 48,
  radius: 18,
};
const light = {
  bg: "#F5F6F8",
  ink: tokens.navy,
  body: "#303D4B",
  card: "#FFFFFF",
  sub: "#526177",
  line: "#DFE3EA",
  soft: "#EAEFF5",
  accent: "#B43C25",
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
  const c = useTheme().dark ? night : light;
  const s = StyleSheet.create({
    title: {
      fontFamily: headingFont,
      fontSize: 27,
      letterSpacing: -0.55,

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
      borderWidth: 0,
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
const actionIcons: ReadonlyMap<string, typeof Plus> = new Map([
  ["Geri", ArrowLeft],
  ["Back", ArrowLeft],
  ["Portfolyolarıma dön", ArrowLeft],
  ["Back to my portfolios", ArrowLeft],
  ["Kaydet", Check],
  ["Save", Check],
  ["Anıyı kaydet", Check],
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
  accessibilityLabel,
}: {
  text: string;
  press: () => void;
  primary?: boolean;
  disabled?: boolean;
  icon?: typeof Plus;
  iconAbove?: boolean;
  accessibilityLabel?: string;
}) {
  const { c } = useDesign();
  const Icon = icon ?? actionIcons.get(text);
  const color = primary ? tokens.navy : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? text}
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => ({
        minHeight: 48,
        flexDirection: iconAbove ? "column" : "row",
        gap: Icon ? 7 : 0,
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
      {Icon && <Icon size={iconAbove ? 22 : 18} color={color} />}
      <Text
        style={{
          color,
          flexShrink: 1,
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
  const tr = useTranslation().i18n.language === "tr";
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr ? "Menüyü kapat" : "Close menu"}
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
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
          c === night
            ? require("../assets/brand/mark-dark.png")
            : require("../assets/brand/mark.png")
        }
        style={{ width: home ? 54 : 38, height: home ? 54 : 38 }}
        resizeMode="contain"
      />
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={{
          fontFamily: headingFont,
          color: c.ink,
          fontSize: home ? 31 : 27,
          letterSpacing: -0.55,
          flexShrink: 1,
        }}
      >
        Everfolio
      </Text>
    </View>
  );
}
export function Journey({ height = 120 }: { height?: number }) {
  return (
    <Image
      accessible={false}
      source={require("../assets/brand/journey.png")}
      resizeMode="contain"
      style={{
        width: "100%",
        maxWidth: 420,
        height,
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
        backgroundColor: wide
          ? ["#FFF0DD", "#FDF0E4", "#FFF1DF", "#FCEEF0", "#FFF4E8", "#F0F1E7"][
              index
            ]
          : tones[index][0],
        borderWidth: 1,
        borderColor: "#FFFFFFAA",
        borderRadius: 18,
        flexGrow: 1,
        flexBasis: wide ? "45%" : "29%",
        minHeight: wide ? 120 : 94,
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
        adjustsFontSizeToFit
        numberOfLines={2}
        minimumFontScale={0.9}
        style={{
          color: tokens.navy,
          fontFamily: "NunitoBold",
          fontSize: wide ? 16 : 13,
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
