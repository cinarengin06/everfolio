import { responsiveLayout } from "./responsive";
import { createContext, useContext } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react-native";
import { tones, useDesign } from "./design";

const Compact = createContext(false);
const Detail = createContext(false);
export function EntryActions({
  children,
  compact = false,
  detail = false,
}: {
  children: ReactNode;
  compact?: boolean;
  detail?: boolean;
}) {
  const { s, c } = useDesign();
  if (detail)
    return (
      <Detail.Provider value={true}>
        <View style={[s.wrap, { gap: 7, borderTopWidth: 1, borderColor: c.line, paddingTop: 12 }]}>{children}</View>
      </Detail.Provider>
    );
  if (compact)
    return (
      <Compact.Provider value={true}>
        <View style={[s.row, { gap: 0 }]}>{children}</View>
      </Compact.Provider>
    );
  return (
    <Compact.Provider value={false}>
      <View
        style={[
          s.row,
          {
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-start",
            gap: 4,
            paddingVertical: 6,
          },
        ]}
      >
        {children}
      </View>
    </Compact.Provider>
  );
}

export function EntryAction({
  icon: Icon,
  tone = 0,
  label,
  hint,
  run,
  disabled = false,
  selected,
  danger = false,
  primary = false,
}: {
  icon: LucideIcon;
  tone?: 0 | 1 | 2 | 3 | 4 | 5;
  label: string;
  hint?: string;
  run: () => void;
  disabled?: boolean;
  selected?: boolean;
  danger?: boolean;
  primary?: boolean;
}) {
  const { s, c } = useDesign();
  const compact = useContext(Compact);
  const detail = useContext(Detail);
  const { width, fontScale } = useWindowDimensions();
  const density = responsiveLayout(width, fontScale);
  const color = danger ? c.danger : selected ? "#EC5045" : tones[tone][2];
  if (detail) {
    const textColor = primary ? c.onAction : danger ? c.danger : c.ink;
    return (
      <Pressable
        accessibilityRole="button" accessibilityLabel={hint ?? label}
        accessibilityState={{ disabled, selected }} disabled={disabled} onPress={run}
        style={({ pressed }) => ({
          flexGrow: 1, flexBasis: fontScale > 1.25 || width < 340 ? "100%" : "28%",
          minWidth: 0, minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center",
          gap: 5, paddingHorizontal: 7, paddingVertical: 9, borderRadius: 11,
          backgroundColor: primary ? c.action : c.card, borderWidth: 1,
          borderColor: primary ? c.action : c.line, opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        })}
      >
        <Icon size={17} strokeWidth={1.8} color={textColor} />
        <Text style={[s.label, { color: textColor, fontSize: 13, flexShrink: 1, textAlign: "center" }]}>{label}</Text>
      </Pressable>
    );
  }
  if (compact)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={hint ?? label}
        accessibilityState={{ disabled, selected }}
        disabled={disabled}
        onPress={run}
        style={{
          width: 44,
          height: 44,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Icon
          size={23}
          strokeWidth={2.1}
          color={color}
          fill={selected ? color : "none"}
        />
      </Pressable>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={run}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: density.entryColumns === 2 ? "45%" : density.entryColumns === 3 ? "29%" : "15%",
        minWidth: 0,
        maxWidth: "100%",
        alignItems: "center",
        gap: 5,
        minHeight: 54,
        paddingHorizontal: 1,
        paddingVertical: 4,
        opacity: disabled ? 0.4 : pressed ? 0.65 : 1,
      })}
    >
      <View
        style={{
          backgroundColor: color + (selected ? "25" : "14"),
          borderRadius: 14,
          padding: 6,
        }}
      >
        <Icon size={22} strokeWidth={2.1} color={color} fill={selected ? color : "none"} />
      </View>
      <Text
        style={[s.meta, { textAlign: "center", fontSize: 12, color: c.ink, maxWidth: "100%", flexShrink: 1 }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
