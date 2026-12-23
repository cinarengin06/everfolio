import { localize as l } from "./languages";
export const ages = Array.from({ length: 6 }, (_, i) => String(i + 1) + " yaş");
export const preschool = ["Kreş", "Anaokulu"];
export const grades = Array.from({ length: 12 }, (_, i) => String(i + 1));

export function normalizeGrade(value: string | null | undefined) {
  const grade = value?.trim() ?? "";
  const age =
    grade.match(/^([1-6])\s*ya[şs]$/iu) ?? grade.match(/^age\s+([1-6])$/iu);
  if (age) return age[1] + " yaş";
  if (/^(kre[şs]|nursery)$/iu.test(grade)) return "Kreş";
  if (/^(ana\s*okulu|kindergarten)$/iu.test(grade)) return "Anaokulu";
  return (
    grade.match(/^(?:grade\s+)?(\d+)\s*\.?\s*(?:s[ıi]n[ıi]f)?$/iu)?.[1] ?? grade
  );
}

export function displayGrade(value: string, tr: boolean) {
  const grade = normalizeGrade(value);
  if (ages.includes(grade))
    return tr ? grade : l("Yaş", "Age") + " " + grade[0];
  if (grade === "Kreş") return l(grade, "Nursery");
  if (grade === "Anaokulu") return l(grade, "Kindergarten");
  if (!/^\d+$/.test(grade)) return grade;
  return tr ? grade + ". sınıf" : l("Sınıf", "Grade") + " " + grade;
}
