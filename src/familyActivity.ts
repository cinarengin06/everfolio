export const familyRelationships = ["father", "mother", "child"] as const;
export type FamilyRelationship = (typeof familyRelationships)[number];
export function relationshipOf(value: unknown): FamilyRelationship | null {
  return familyRelationships.find((role) => role === value) ?? null;
}

const actors = {
  father: ["Babası", "Dad"],
  mother: ["Annesi", "Mom"],
  child: ["Çocuk", "Child"],
};
const categories: Record<string, [string, string]> = {
  memory: ["anı", "memory"],
  project: ["proje", "project"],
  achievement: ["başarı", "achievement"],
  certificate: ["sertifika", "certificate"],
  activity: ["etkinlik", "activity"],
};
export function familyActivityMessage(kind: string, relationship: unknown, category: unknown, tr: boolean) {
  if (kind !== "memory" && kind !== "edit") return null;
  if (typeof category !== "string" || !Object.hasOwn(categories, category)) return null;
  const actor = relationshipOf(relationship);
  const who = actor ? actors[actor][tr ? 0 : 1] : tr ? "Bir aile üyesi" : "A family member";
  const what = categories[category][tr ? 0 : 1];
  if (tr) return kind === "memory" ? who + " yeni bir " + what + " ekledi." : who + " bir " + what + " kaydını güncelledi.";
  return kind === "memory"
    ? who + " added a new " + what + "."
    : who + " updated " + (/^[aeiou]/.test(what) ? "an " : "a ") + what + ".";
}
