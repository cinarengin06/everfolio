export function normalizeGrade(value: string | null | undefined) {
  const grade = value?.trim() ?? "";
  return (
    grade.match(/^(?:grade\s+)?(\d+)\s*\.?\s*(?:s[ıi]n[ıi]f)?$/iu)?.[1] ?? grade
  );
}

export function displayGrade(value: string, tr: boolean) {
  const grade = normalizeGrade(value);
  if (!/^\d+$/.test(grade)) return grade;
  return tr ? grade + ". sınıf" : "Grade " + grade;
}
