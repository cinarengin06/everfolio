import { useState } from "react";
import { Pressable, View, Text, ScrollView } from "react-native";
import BookOpen from "lucide-react-native/icons/book-open";
import Check from "lucide-react-native/icons/check";
import Heart from "lucide-react-native/icons/heart";
import Leaf from "lucide-react-native/icons/leaf";
import Sun from "lucide-react-native/icons/sun";
import Cpu from "lucide-react-native/icons/cpu";
import Palette from "lucide-react-native/icons/palette";
import Flower from "lucide-react-native/icons/flower-2";
import Rocket from "lucide-react-native/icons/rocket";
import Trophy from "lucide-react-native/icons/trophy";
import Moon from "lucide-react-native/icons/moon";
import Smile from "lucide-react-native/icons/smile";
import Party from "lucide-react-native/icons/party-popper";
import { localize as l } from "./languages";
import { appPalettes, portfolioPalettes } from "./palettes";
import { useDesign } from "./design";
export const themeIcons = [
  Heart,
  Leaf,
  Sun,
  Cpu,
  Palette,
  Flower,
  Rocket,
  Trophy,
  Moon,
  Smile,
  Party,
];
export function themeLabels() {
  return [
    l("Mercan", "Coral"),
    l("Adaçayı", "Sage"),
    l("Şeftali", "Peach"),
    l("Teknoloji", "Technology"),
    l("Sanat", "Art"),
    l("Çiçek Bahçesi", "Flower garden"),
    l("Uzay Macerası", "Space adventure"),
    l("Yarışma", "Competition"),
    l("Duygusal", "Sentimental"),
    l("Mutlu Anlar", "Happy moments"),
    l("Coşku", "Celebration"),
  ];
}
export function ThemePicker({
  active,
  select,
  disabled = false,
  app = false,
}: {
  active: number;
  select: (i: number) => void;
  disabled?: boolean;
  app?: boolean;
}) {
  const { s, c } = useDesign();
  const labels = app ? [...themeLabels(), l("Everfolio · Klasik", "Everfolio · Classic")] : themeLabels();
  const [start] = useState(() => Math.max(0, active - 1) * (app ? 114 : 134));
  return (
    <View style={{ gap: 10 }}>
      <View style={s.between}>
        <Text style={[s.label, { flex: 1 }]}>
          {app
            ? l("Uygulama teması", "App theme")
            : l("Portfolyo teması", "Portfolio theme")}
        </Text>
        <Text style={[s.meta, { color: c.accent, flexShrink: 1 }]}>
          {labels[active]}
        </Text>
      </View>
      <ScrollView
        contentOffset={{ x: start, y: 0 }}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 9, paddingEnd: 8 }}
      >
        {(app ? appPalettes : portfolioPalettes).map((p, i) => {
          const Icon = themeIcons[i] ?? BookOpen,
            checked = i === active;
          return (
            <Pressable
              key={i}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              disabled={disabled}
              onPress={() => select(i)}
              style={{
                width: app ? 105 : 125,
                minHeight: app ? 82 : 102,
                overflow: "hidden",
                padding: 10,
                borderRadius: 16,
                borderColor: checked ? p.accent : c.line,
                borderWidth: checked ? 2 : 1,
                justifyContent: "space-between",
                backgroundColor: p.cover,
                gap: 8,
              }}
            >
              <View
                style={{
                  position: "absolute",
                  right: -22,
                  top: -18,
                  opacity: 0.1,
                  transform: [{ rotate: "16deg" }],
                }}
              >
                <Icon size={84} color={p.accent} />
              </View>
              <View style={s.between}>
                <Icon size={24} color={p.accent} />
                {checked && (
                  <View
                    style={{
                      borderRadius: 12,
                      padding: 3,
                      backgroundColor: p.accent,
                    }}
                  >
                    <Check size={14} color="#fff" />
                  </View>
                )}
              </View>
              <Text
                numberOfLines={2}
                adjustsFontSizeToFit
                style={[s.label, { color: p.ink, fontSize: 13 }]}
              >
                {labels[i]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
