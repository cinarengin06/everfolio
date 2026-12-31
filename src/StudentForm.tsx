import { localize as l } from "./languages";
import Camera from "lucide-react-native/icons/camera";
import CircleUserRound from "lucide-react-native/icons/circle-user-round";
import { GradePicker } from "./GradePicker";
import { useRef, useState } from "react";
import { View, Text, Image, Platform } from "react-native";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File } from "expo-file-system";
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
  const [name, rename] = useState(student?.display_name ?? "");
  const [school, setSchool] = useState(student?.school ?? "");
  const [grade, setGrade] = useState(student?.grade ?? "");
  const [more, expand] = useState(first || !!student);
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
    <View style={[s.card, first && { padding: 22, gap: 16, borderRadius: 24 }]}>
      {first && (
        <View style={{ width: 68, height: 68, backgroundColor: c.soft, borderRadius: 24, alignItems: "center", justifyContent: "center" }}>
          <CircleUserRound size={35} strokeWidth={1.5} color={c.ink} />
        </View>
      )}
      <Text accessibilityRole="header" style={first ? s.title : s.heading}>
        {first
          ? l("Çocuğunu tanıyalım", "Your child’s profile")
          : student
            ? l("Profili düzenle", "Edit profile")
            : l("Çocuk ekle", "Add child")}
      </Text>
      {first && (
        <Text style={s.body}>
          {l(
            "Çocuğunun adını yaz, dilersen okulunu ve sınıfını ekle. Birlikte ilk portfolyosunu oluşturalım.",
            "Enter your child’s name and optionally their school and grade. Let’s start their first portfolio.",
          )}
        </Text>
      )}
      {!first && (
        <>
          {photo && (
            <Image
              accessibilityLabel={l("Profil fotoğrafı", "Profile photo")}
              source={{ uri: "data:image/jpeg;base64," + photo }}
              style={{
                width: 104,
                height: 104,
                borderRadius: 52,
                alignSelf: "center",
                borderColor: c.action,
                borderWidth: 2,
              }}
            />
          )}
          <View style={s.wrap}>
            <Button
              disabled={busy || picking}
              icon={Camera}
              text={
                picking
                  ? l("Hazırlanıyor…", "Preparing…")
                  : photo
                    ? l("Fotoğrafı değiştir", "Change photo")
                    : l("Profil fotoğrafı ekle", "Add profile photo")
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
        </>
      )}
      <Field
        label={
          first
            ? l("Çocuğunun adı", "Child’s name")
            : l("Ad veya takma ad", "Name or nickname")
        }
        placeholder={first ? l("Örn. Deniz Kaya", "e.g. Alex Morgan") : undefined}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={80}
        value={name}
        onChangeText={rename}
        editable={!busy}
      />
      {(!first || more) && (
        <GradePicker value={grade} change={setGrade} tr={tr} disabled={busy} />
      )}
      {more ? (
        <>
          <Field
            label={l("Okulu (varsa)", "School (optional)")}
            maxLength={120}
            value={school}
            onChangeText={setSchool}
            editable={!busy}
          />
        </>
      ) : (
        <Button
          text={
            first
              ? l("Yaş, sınıf veya okul ekle", "Add age, grade or school")
              : l("Okul ekle", "Add school")
          }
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
              : first
                ? l("Devam", "Continue")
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
