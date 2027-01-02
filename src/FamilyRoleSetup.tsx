import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardScrollView, KeyboardTextInput } from "./KeyboardForm";
import { Brand, Button, useDesign } from "./design";
import { localize as l } from "./languages";
import { familyRelationships, type FamilyRelationship } from "./familyActivity";

export function FamilyRoleSetup({ name, save, exit }: {
  name: string;
  save: (role: FamilyRelationship, name: string) => Promise<void>;
  exit: () => void;
}) {
  const { s, c } = useDesign();
  const [role, choose] = useState<FamilyRelationship | null>(null);
  const [displayName, setName] = useState(name);
  const [busy, setBusy] = useState(false);
  const [failed, fail] = useState(false);
  const labels = {
    father: l("Babasıyım", "I’m the father"),
    mother: l("Annesiyim", "I’m the mother"),
    child: l("Çocuğum", "I’m the child"),
  };
  async function submit() {
    if (!role || busy || !displayName.trim()) return;
    setBusy(true);
    fail(false);
    try { await save(role, displayName.trim()); }
    catch { fail(true); }
    finally { setBusy(false); }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 22, gap: 16, maxWidth: 500, width: "100%", alignSelf: "center" }}>
        <Brand home />
        <Text style={s.title}>{l("Ailedeki rolünüz", "Your family relationship")}</Text>
        <Text style={s.body}>{l("Ailenize gönderilen bildirimlerde sizi nasıl tanıtalım?", "How should we refer to you in family notifications?")}</Text>
        <Text style={s.label}>{l("Adınız", "Your name")}</Text>
        <KeyboardTextInput style={s.input} accessibilityLabel={l("Adınız", "Your name")} value={displayName} onChangeText={setName} maxLength={80} editable={!busy} autoCapitalize="words" />
        <View style={{ gap: 9 }}>
          {familyRelationships.map((value) => (
            <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: role === value, disabled: busy }} disabled={busy} onPress={() => choose(value)}
              style={[s.card, { borderColor: role === value ? c.accent : c.line, borderWidth: role === value ? 2 : 1, backgroundColor: role === value ? c.soft : c.card }]}>
              <Text style={s.label}>{labels[value]}</Text>
            </Pressable>
          ))}
        </View>
        {failed && <Text accessibilityRole="alert" style={{ color: c.danger }}>{l("Kaydedilemedi. Tekrar deneyin.", "Could not save. Try again.")}</Text>}
        <Button primary text={busy ? l("Kaydediliyor…", "Saving…") : l("Devam et", "Continue")} disabled={!role || !displayName.trim() || busy} press={() => void submit()} />
        <Button text={l("Çıkış yap", "Sign out")} disabled={busy} press={exit} />
      </KeyboardScrollView>
    </SafeAreaView>
  );
}
