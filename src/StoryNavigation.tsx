import { createContext, useContext, type ReactNode } from "react";
import { View, Pressable } from "react-native";
import Left from "lucide-react-native/icons/chevron-left";
import Right from "lucide-react-native/icons/chevron-right";
import { localize as l } from "./languages";

export const StoryNavigation = createContext<{
  previous?: () => void;
  next?: () => void;
} | null>(null);

export function PhotoNavigation({ children }: { children: ReactNode }) {
  const navigation = useContext(StoryNavigation);
  if (!navigation) return <>{children}</>;
  return (
    <View>
      {children}
      {(["previous", "next"] as const).map((direction) => {
        const press = navigation[direction];
        if (!press) return null;
        const left = direction === "previous";
        const Icon = left ? Left : Right;
        return (
          <Pressable
            key={direction}
            accessibilityRole="button"
            accessibilityLabel={
              left ? l("Önceki", "Previous") : l("Sonraki", "Next")
            }
            onPress={press}
            style={({ pressed }) => ({
              position: "absolute",
              top: "50%",
              marginTop: -22,
              ...(left ? { left: 8 } : { right: 8 }),
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: pressed ? "#101820D9" : "#10182091",
              borderColor: "#FFFFFF66",
              borderWidth: 1,
              alignItems: "center",
              justifyContent: "center",
            })}
          >
            <Icon color="white" size={26} />
          </Pressable>
        );
      })}
    </View>
  );
}
