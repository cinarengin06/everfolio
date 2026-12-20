import { normalizeGrade } from "./grade";
import type { Student } from "./auth";

export type ProfileFields = Pick<
  Student,
  "display_name" | "grade" | "school" | "photo_jpeg"
>;

export function profileFields(
  name: string,
  grade: string,
  school: string,
): ProfileFields | null {
  const display_name = name.trim();
  if (!display_name) return null;
  return {
    display_name,
    grade: normalizeGrade(grade) || null,
    school: school.trim() || null,
  };
}

export function withProfile(students: Student[], row: Student) {
  return students.some((x) => x.id === row.id)
    ? students.map((x) => (x.id === row.id ? row : x))
    : [...students, row];
}

export function studentRecords<T extends { student_id: string }>(
  rows: T[],
  id: string,
) {
  return rows.filter((row) => row.student_id === id);
}
