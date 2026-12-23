import { useState } from "react";
import { Text, Pressable } from "react-native";
import { useTranslation } from "react-i18next";
import Languages from "lucide-react-native/icons/languages";
import { ProfileRow } from "./ProfileMenu";
import { languages, localize as l } from "./languages";
import { Sheet, useDesign } from "./design";
export function LanguagePicker({ profile = false }: { profile?: boolean }) {
  const { i18n } = useTranslation(),
    { s, c } = useDesign();
  const [open, show] = useState(false);
  const name = languages[i18n.language];
  const label = l("Dil", "Language");
  return (
    <>
      {profile ? (
        <ProfileRow
          tone={4}
          icon={Languages}
          label={label}
          value={name}
          press={() => show(true)}
        />
      ) : (
        <Pressable
          style={s.row}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => show(true)}
        >
          <Languages size={18} color={c.ink} />
          <Text style={s.label}>{name}</Text>
        </Pressable>
      )}
      <Sheet open={open} close={() => show(false)}>
        <Text style={s.heading}>{label}</Text>
        {Object.entries(languages).map(([code, title]) => (
          <Pressable
            key={code}
            style={[s.between, { minHeight: 44 }]}
            accessibilityRole="radio"
            accessibilityState={{ checked: i18n.language === code }}
            onPress={() => {
              show(false);
              void i18n.changeLanguage(code);
            }}
          >
            <Text style={s.label}>{title}</Text>
            <Text style={s.label}>{i18n.language === code ? "✓" : ""}</Text>
          </Pressable>
        ))}
      </Sheet>
    </>
  );
}
