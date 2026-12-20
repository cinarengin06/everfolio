import { Pressable, Text, View } from "react-native";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react-native";
import { useDesign } from "./design";

export function EntryActions({ children }: { children: ReactNode }) {
  const { s } = useDesign();
  return (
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
  );
}

export function EntryAction({
  icon: Icon,
  label,
  hint,
  run,
  disabled = false,
  selected,
  danger = false,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  run: () => void;
  disabled?: boolean;
  selected?: boolean;
  danger?: boolean;
}) {
  const { s, c } = useDesign();
  const color = danger ? c.danger : c.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={run}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: "19%",
        minWidth: 49,
        alignItems: "center",
        gap: 5,
        minHeight: 54,
        padding: 4,
        opacity: disabled ? 0.4 : pressed ? 0.65 : 1,
      })}
    >
      <View
        style={{
          backgroundColor: selected ? c.soft : "transparent",
          borderRadius: 14,
          padding: 6,
        }}
      >
        <Icon size={22} color={color} fill={selected ? color : "none"} />
      </View>
      <Text
        style={[s.meta, { textAlign: "center", fontSize: 12, color: c.ink }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
