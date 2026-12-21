import { useState } from "react";
import { Text, View } from "react-native";
import GraduationCap from "lucide-react-native/icons/graduation-cap";
import { Button, Sheet, useDesign } from "./design";
import { ages, preschool, grades, displayGrade, normalizeGrade } from "./grade";

export function GradePicker({
  value,
  change,
  tr,
  disabled,
  filterOptions,
}: {
  value: string;
  change: (grade: string) => void;
  tr: boolean;
  disabled?: boolean;
  filterOptions?: string[];
}) {
  const { s } = useDesign();
  const [open, show] = useState(false);
  const current = normalizeGrade(value);
  const title = tr ? "Yaş veya sınıf" : "Age or grade";
  const standard = [...ages, ...preschool, ...grades];
  const available = new Set(
    (filterOptions ?? [current]).map(normalizeGrade).filter(Boolean),
  );
  const sections = [
    { title: tr ? "Yaş" : "Age", options: ages },
    { title: tr ? "Okul öncesi" : "Preschool", options: preschool },
    { title: tr ? "Sınıf" : "Grade", options: grades },
    {
      title: tr ? "Diğer" : "Other",
      options: [...available].filter((item) => !standard.includes(item)),
    },
  ];
  function select(next: string) {
    change(next);
    show(false);
  }
  return (
    <>
      <Button
        detail={!filterOptions}
        icon={GraduationCap}
        disabled={disabled}
        text={
          current
            ? (filterOptions ? title + " · " : "") + displayGrade(current, tr)
            : title
        }
        press={() => show(true)}
      />
      <Sheet open={open} close={() => show(false)}>
        <Text style={s.heading}>{title}</Text>
        {sections.map(({ title, options }) => {
          const visible = options.filter(
            (item) => !filterOptions || available.has(item),
          );
          return visible.length ? (
            <View key={title} style={{ gap: 8 }}>
              <Text style={s.label}>{title}</Text>
              <View style={s.wrap}>
                {visible.map((item) => (
                  <Button
                    key={item}
                    text={displayGrade(item, tr)}
                    primary={current === item}
                    press={() => select(item)}
                  />
                ))}
              </View>
            </View>
          ) : null;
        })}
        <Button
          text={
            filterOptions
              ? tr
                ? "Tümü"
                : "All"
              : tr
                ? "Seçimi kaldır"
                : "Clear selection"
          }
          press={() => select("")}
        />
      </Sheet>
    </>
  );
}
