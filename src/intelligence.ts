import { z } from "zod";
import type { Moment, Student } from "./auth";
export const field = z.object({
  value: z.string().max(10000),
  origin: z.enum(["extracted", "inferred", "suggested"]),
  confidence: z.number().min(0).max(1),
  sourceReference: z.string().max(180),
  requiresReview: z.boolean(),
});
export const resultSchema = z.object({
  fields: z.record(z.string(), field),
  partial: z.boolean(),
  usage: z.object({
    model: z.string(),
    input: z.number(),
    output: z.number(),
    seconds: z.number(),
    providerUSD: z.number(),
  }),
});
export type Analysis = z.infer<typeof resultSchema>;
export type Details = {
  facts: Record<string, string>;
  hashes: string[];
  analysis?: Analysis;
};
export const extra: Record<string, string[]> = {
  contentType: ["İçerik türü", "Content type"],
  subcategory: ["Alan", "Subject"],
  organization: ["Kurum", "Organization"],
  event: ["Etkinlik", "Event"],
  location: ["Konum", "Location"],
  achievement: ["Başarı türü", "Achievement"],
  award: ["Ödül", "Award"],
  ranking: ["Derece", "Ranking"],
  role: ["Öğrencinin rolü", "Role"],
  summary: ["Portfolyo özeti", "Portfolio summary"],
  language: ["Dil", "Language"],
  topics: ["Konular", "Topics"],
  highlights: ["Zaman noktaları", "Key moments"],
  transcript: ["Konuşma dökümü", "Transcript"],
  development: ["Gelişim önerileri", "Suggested development"],
  references: ["Kaynaklar", "References"],
};
export const normalize = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
export function matchingStudents(students: Student[], name: string) {
  const parts = normalize(name).split(" ");
  return students.filter(
    (x) =>
      normalize(x.display_name) === normalize(name) ||
      parts.includes(normalize(x.display_name)),
  );
}
export function duplicate(
  rows: Moment[],
  title: string,
  date: string,
  hashes: string[],
  event = "",
) {
  return (
    rows.find((r) => hashes.some((h) => r.intelligence?.hashes.includes(h))) ??
    rows.find(
      (r) =>
        (!!title &&
          normalize(r.title) === normalize(title) &&
          (!date || !r.event_date || date === r.event_date)) ||
        (!!event &&
          normalize(event) === normalize(r.intelligence?.facts.event ?? "") &&
          date === r.event_date),
    )
  );
}
