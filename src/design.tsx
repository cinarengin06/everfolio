import {
  useColorScheme,
  Platform,
  StyleSheet,
  Pressable,
  Text,
  View,
  TextInput,
  Modal,
  type TextInputProps,
} from "react-native";
import type { ReactNode } from "react";
export const serif = Platform.select({
  ios: "Georgia",
  android: "serif",
  default: "Georgia, serif",
});
export const tokens = {
  navy: "#0F2B4C",
  gold: "#FFD166",
  ivory: "#FFF4E6",
  slate: "#E9EEF6",
  coral: "#FF6F61",
  text: "#343434",
  space: [4, 8, 12, 16, 20, 24, 32],
  touch: 48,
  radius: 18,
};
const light = {
  bg: tokens.ivory,
  ink: tokens.navy,
  body: tokens.text,
  card: "#FFFFFF",
  sub: "#526177",
  line: "#E4DDD1",
  soft: "#FFE4D3",
  accent: "#A5372F",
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
      fontFamily: serif,
      fontSize: 30,
      letterSpacing: -0.9,
      fontWeight: "700",
      color: c.ink,
    },
    heading: {
      fontFamily: serif,
      fontSize: 22,
      letterSpacing: -0.45,
      fontWeight: "700",
      color: c.ink,
    },
    label: { color: c.ink, fontSize: 15, fontWeight: "600" },
    body: { fontSize: 16, lineHeight: 24, color: c.body },
    meta: { fontSize: 14, lineHeight: 20, color: c.sub },
    card: {
      borderRadius: 18,
      borderColor: c.line,
      borderWidth: 1,
      padding: 16,
      backgroundColor: c.card,
      gap: 12,
    },
    input: {
      fontSize: 16,
      minHeight: 48,
      borderWidth: 1,
      borderColor: c.line,
      color: c.ink,
      padding: 12,
      borderRadius: 13,
      backgroundColor: c.card,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 9 },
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
    stack: { gap: 14 },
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
        paddingHorizontal: 14,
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
          fontSize: 15,
          fontWeight: "600",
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
        <View style={[s.card, { padding: 24, paddingBottom: 42 }]}>
          {children}
        </View>
      </View>
    </Modal>
  );
}
