import { useRef, useState } from "react";
import { View, Text, Image, Platform } from "react-native";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File } from "expo-file-system";
import { Button, Field, useDesign, Journey } from "./design";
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
  const [photo, setPhoto] = useState<string | null | undefined>(
    student?.photo_jpeg,
  );
  const [picking, setPicking] = useState(false);
  async function pickPhoto() {
    setPicking(true);
    fail(false);
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (result.canceled) return;
      const context = ImageManipulator.manipulate(result.assets[0].uri, {
        maxWidth: 288,
        maxHeight: 288,
      });
      try {
        const image = await context.renderAsync();
        try {
          const jpg = await image.saveAsync({
            format: SaveFormat.JPEG,
            base64: true,
            compress: 0.7,
          });
          if (Platform.OS === "web") URL.revokeObjectURL(jpg.uri);
          else new File(jpg.uri).delete();
          if (!jpg.base64 || jpg.base64.length > 180000) throw Error("photo");
          setPhoto(jpg.base64);
        } finally {
          image.release();
        }
      } finally {
        context.release();
      }
    } catch {
      fail(true);
    } finally {
      setPicking(false);
    }
  }
  const saving = useRef(false);
  async function submit() {
    const fields = profileFields(name, grade, school);
    if (saving.current || picking || !fields) return;
    saving.current = true;
    wait(true);
    fail(false);
    try {
      await save(
        photo === undefined ? fields : { ...fields, photo_jpeg: photo },
      );
    } catch {
      fail(true);
    } finally {
      saving.current = false;
      wait(false);
    }
  }
  return (
    <View style={s.card}>
      {first && <Journey />}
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
      {photo && (
        <Image
          accessibilityLabel={l("Profil fotoğrafı", "Profile photo")}
          source={{ uri: "data:image/jpeg;base64," + photo }}
          style={{
            width: 104,
            height: 104,
            borderRadius: 52,
            alignSelf: "center",
            borderColor: c.soft,
            borderWidth: 4,
          }}
        />
      )}
      <View style={s.wrap}>
        <Button
          disabled={busy || picking}
          text={
            picking
              ? l("Hazırlanıyor…", "Preparing…")
              : photo
                ? l("Fotoğrafı değiştir", "Change photo")
                : l("＋ Profil fotoğrafı ekle", "＋ Add profile photo")
          }
          press={() => void pickPhoto()}
        />
        {!!photo && (
          <Button
            disabled={busy || picking}
            text={l("Fotoğrafı kaldır", "Remove photo")}
            press={() => setPhoto(null)}
          />
        )}
      </View>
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
        disabled={!name.trim() || busy || picking}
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
