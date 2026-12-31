import { responsiveLayout } from "./responsive";
import { useState, type ReactNode } from "react";
import { View, Text, Pressable, useWindowDimensions } from "react-native";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import { tones, useDesign, Sheet } from "./design";

type RowProps = {
  icon: typeof ChevronRight;
  tone?: 0 | 1 | 2 | 3 | 4 | 5;
  label: string;
  value?: string;
  danger?: boolean;
  expanded?: boolean;
  press: () => void;
};
export function ProfileRow({
  icon: Icon,
  tone = 0,
  label,
  value,
  danger,
  expanded,
  press,
}: RowProps) {
  const { s, c } = useDesign();
  const { width, fontScale } = useWindowDimensions();
  const { compact } = responsiveLayout(width, fontScale);
  const color = danger ? c.danger : tones[tone][2];
  const Arrow = expanded ? ChevronDown : ChevronRight;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={[label, value].filter(Boolean).join(", ")}
      onPress={press}
      style={({ pressed }) => [
        s.row,
        { minHeight: 52, paddingHorizontal: 12, opacity: pressed ? 0.55 : 1 },
      ]}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: c.isLight ? 16 : 12,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: color + "14",
        }}
      >
        <Icon size={18} color={color} strokeWidth={2.1} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text style={[s.label, danger && { color: c.danger }]}>{label}</Text>
        {!!value && compact && <Text style={s.meta}>{value}</Text>}
      </View>
      {!!value && !compact && (
        <Text style={[s.meta, { maxWidth: "38%", flexShrink: 1 }]}>{value}</Text>
      )}
      {!danger && <Arrow size={17} color={c.sub} />}
    </Pressable>
  );
}
export function ProfileGroup({ children }: { children: ReactNode }) {
  const { s } = useDesign();
  return (
    <View style={[s.card, { gap: 0, padding: 0, paddingVertical: 3 }]}>
      {children}
    </View>
  );
}
export function ProfileSection({
  children,
  ...row
}: Omit<RowProps, "press" | "expanded"> & { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ProfileRow {...row} expanded={open} press={() => setOpen(!open)} />
      <Sheet open={open} close={() => setOpen(false)}>
        {children}
      </Sheet>
    </>
  );
}
