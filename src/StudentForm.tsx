import { useRef, useState } from "react";
import { View, Text } from "react-native";
import { Button, Field, useDesign } from "./design";
import type { Student } from "./auth";
import { profileFields, type ProfileFields } from "./profiles";

export function StudentForm({
  tr,
  student,
  save,
  cancel,
  first = false,
}: {
  tr: boolean;
  student?: Student;
  save: (values: ProfileFields) => Promise<void>;
  cancel?: () => void;
  first?: boolean;
}) {
  const { s, c } = useDesign();
  const l = (a: string, b: string) => (tr ? a : b);
  const [name, rename] = useState(student?.display_name ?? "");
  const [school, setSchool] = useState(student?.school ?? "");
  const [grade, setGrade] = useState(student?.grade ?? "");
  const [more, expand] = useState(!!student);
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const saving = useRef(false);
  async function submit() {
    const fields = profileFields(name, grade, school);
    if (saving.current || !fields) return;
    saving.current = true;
    wait(true);
    fail(false);
    try {
      await save(fields);
    } catch {
      fail(true);
    } finally {
      saving.current = false;
      wait(false);
    }
  }
  return (
    <View style={s.card}>
      {first && (
        <Text style={[s.label, { color: c.accent }]}>
          {l("1 / 3   ·   Öğrenci profili", "1 / 3   ·   Student profile")}
        </Text>
      )}
      <Text style={s.heading}>
        {student
          ? l("Profili düzenle", "Edit profile")
          : l("Kimin hikâyesini biriktirelim?", "Whose story shall we tell?")}
      </Text>
      <Text style={s.meta}>
        {first
          ? l(
              "Bir takma ad yeterli. Sizin için özel bir aile alanı oluşturacağız.",
              "A nickname is enough. We’ll create a private family space for you.",
            )
          : l(
              "Takma ad kullanabilirsiniz. Okul ve sınıf isteğe bağlı.",
              "You can use a nickname. School and grade are optional.",
            )}
      </Text>
      <Field
        label={l("Ad veya takma ad", "Name or nickname")}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={80}
        value={name}
        onChangeText={rename}
        editable={!busy}
      />
      {more ? (
        <>
          <Field
            label={l("Sınıf", "Grade")}
            maxLength={32}
            value={grade}
            onChangeText={setGrade}
            editable={!busy}
          />
          <Field
            label={l("Okul", "School")}
            maxLength={120}
            value={school}
            onChangeText={setSchool}
            editable={!busy}
          />
        </>
      ) : (
        <Button
          text={l("Sınıf ve okul ekle", "Add grade and school")}
          press={() => expand(true)}
        />
      )}
      {error && (
        <Text accessibilityRole="alert" style={[s.body, { color: c.danger }]}>
          {l(
            "Profil kaydedilemedi. Bağlantınızı ve erişim izninizi kontrol edin.",
            "Could not save profile. Check your connection and permissions.",
          )}
        </Text>
      )}
      <Button
        primary
        disabled={!name.trim() || busy}
        text={
          busy
            ? l("Kaydediliyor…", "Saving…")
            : student
              ? l("Değişiklikleri kaydet", "Save changes")
              : l("Profil oluştur", "Create profile")
        }
        press={submit}
      />
      {cancel && (
        <Button text={l("Vazgeç", "Cancel")} disabled={busy} press={cancel} />
      )}
    </View>
  );
}
