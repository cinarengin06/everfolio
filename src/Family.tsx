import { ProfileGroup, ProfileSection } from "./ProfileMenu";
import Users from "lucide-react-native/icons/users";
import { displayGrade } from "./grade";
import { Account } from "./Account";
import { useDesign, Button, Loading } from "./design";
import { withProfile, type ProfileFields } from "./profiles";
import { StudentForm } from "./StudentForm";
import { Portfolio } from "./Portfolio";
import { useState, useRef, useEffect, useCallback } from "react";
import { Text, TextInput, View, AppState } from "react-native";
import { useTranslation } from "react-i18next";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Student, Invite } from "./auth";
import { z } from "zod";

type Group = {
  id: string;
  name: string;
  role: string;
  students: Student[];
  invites: Invite[];
};
export function Family({
  db,
  uid,
  exit,
  authError,
}: {
  db: SupabaseClient<Database>;
  uid: string;
  exit: () => void;
  authError: string;
}) {
  const { c, s } = useDesign();
  const styles = {
    card: s.card,
    row: s.wrap,
    input: s.input,
    heading: s.heading,
    text: s.body,
  };
  const { i18n, t } = useTranslation();
  const l = (tr: string, en: string) => (i18n.language === "tr" ? tr : en);
  const pendingFamily = useRef("");
  const [initialized, initialize] = useState(false);
  const [groups, set] = useState<Group[]>([]);
  const [manage, toggleManage] = useState(false);
  const [selected, select] = useState("");
  const [busy, wait] = useState(true),
    [error, fail] = useState(false);
  const [mode, show] = useState("");
  const [fields, write] = useState<Record<string, string>>({});
  const [editor, edit] = useState(false);
  const [token, give] = useState("");
  const [confirm, ask] = useState("");
  const [asOf, stamp] = useState(0);
  const group = selected ? groups.find((g) => g.id === selected) : groups[0];
  const id = group?.id ?? "";
  function reset(next = "") {
    show(next);
    write({});
    edit(false);
    give("");
    ask("");
    fail(false);
  }
  const load = useCallback(async () => {
    const [f, m, s, i] = await Promise.all([
      db.from("families").select("id,name").order("created_at").throwOnError(),
      db.from("family_members").select("family_id,role").throwOnError(),
      db.from("students").select("*").order("created_at").throwOnError(),
      db
        .from("invitations")
        .select("id,family_id,label,role,expires_at,used_at,revoked_at")
        .is("revoked_at", null)
        .throwOnError(),
    ]);
    fail(false);
    stamp(Date.now());
    select((previous) =>
      f.data.some((x) => x.id === previous) ? previous : (f.data[0]?.id ?? ""),
    );

    set(
      f.data.map((row) => ({
        ...row,
        role: m.data.find((x) => x.family_id === row.id)?.role ?? "viewer",
        students: s.data.filter((x) => x.family_id === row.id),
        invites: i.data.filter((x) => x.family_id === row.id),
      })),
    );
  }, [db]);
  useEffect(() => {
    let live = true;
    const refresh = () => {
      wait(true);
      load()
        .catch(() => {
          if (live) {
            set([]);
            fail(true);
          }
        })
        .finally(() => {
          if (live) {
            wait(false);
            initialize(true);
          }
        });
    };
    refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [load]);
  async function run(action: () => Promise<string | void>) {
    if (busy) return;
    wait(true);
    fail(false);
    try {
      const result = await action();
      reset();
      if (result) give(result);
      await load();
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  function button(
    label: string,
    onPress: () => void,
    primary = false,
    key = label,
  ) {
    return (
      <Button
        key={key}
        disabled={busy}
        primary={primary}
        text={label}
        press={onPress}
      />
    );
  }
  function input(key: string, label: string, maxLength = 80) {
    return (
      <View style={{ gap: 6 }}>
        <Text style={styles.text}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          style={styles.input}
          editable={!busy}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType={key === "email" ? "email-address" : "default"}
          maxLength={maxLength}
          value={fields[key] ?? ""}
          onChangeText={(v) => write((prev) => ({ ...prev, [key]: v }))}
        />
      </View>
    );
  }
  const value = (key: string) => fields[key]?.trim() || "";
  const required = (key: string) => z.string().min(1).parse(value(key));
  const role = (r: string) =>
    r === "owner"
      ? l("Aile sahibi", "Owner")
      : r === "editor"
        ? l("Düzenleyici", "Editor")
        : l("Görüntüleyici", "Viewer");
  function save() {
    return run(async () => {
      if (mode === "create")
        select(
          (
            await db
              .rpc("create_family", { family_name: required("name") })
              .throwOnError()
          ).data,
        );
      if (mode === "join")
        select(
          (
            await db
              .rpc("join_family", { code: required("code") })
              .throwOnError()
          ).data,
        );
      if (mode === "invite")
        return (
          await db
            .rpc("invite_adult", {
              fid: id,
              nickname: required("name"),
              address: z.email().parse(value("email")),
              access_role: editor ? "editor" : "viewer",
            })
            .throwOnError()
        ).data;
    });
  }
  const canWrite = group && group.role !== "viewer";
  const owner = group?.role === "owner";
  const active = group?.students.filter((s) => !s.archived_at) ?? [];
  async function saveProfile(values: ProfileFields, student?: Student) {
    if (!id && !pendingFamily.current) {
      pendingFamily.current = (
        await db
          .rpc("create_family", { family_name: l("Ailem", "My family") })
          .throwOnError()
      ).data;
    }
    const family_id = id || pendingFamily.current;
    const table = db.from("students");
    const { data: row } = await (
      student
        ? table
            .update(values)
            .eq("id", student.id)
            .eq("family_id", family_id)
            .is("archived_at", null)
        : table.insert({ ...values, family_id })
    )
      .select("*")
      .single()
      .throwOnError();
    if (!id) {
      set([
        {
          id: family_id,
          name: l("Ailem", "My family"),
          role: "owner",
          students: [row],
          invites: [],
        },
      ]);
      select(family_id);
      pendingFamily.current = "";
    } else {
      set((old) =>
        old.map((g) =>
          g.id !== family_id
            ? g
            : {
                ...g,
                students: withProfile(g.students, row),
              },
        ),
      );
    }
    return row;
  }
  if (!initialized)
    return (
      <View
        style={{ flex: 1, backgroundColor: c.bg, justifyContent: "center" }}
      >
        <Loading label={l("Yükleniyor…", "Loading…")} />
      </View>
    );
  return (
    <Portfolio
      key={id}
      uid={uid}
      db={db}
      students={active}
      saveProfile={saveProfile}
      writable={!!canWrite}
      owner={owner}
      exit={exit}
      account={
        <Account
          db={db}
          uid={uid}
          families={groups.map((g) => g.id)}
          exit={exit}
        />
      }
      authError={authError}
    >
      {!group && !busy && !error && !mode && (
        <StudentForm
          first
          tr={i18n.language === "tr"}
          save={async (values) => {
            await saveProfile(values);
          }}
        />
      )}
      <ProfileGroup>
        <ProfileSection
          tone={2}
          icon={Users}
          label={l("Aile yönetimi", "Manage family")}
          value={group?.name}
        >
          {groups.length > 1 && (
            <View style={styles.row}>
              {groups.map((g) =>
                button(
                  g.name,
                  () => {
                    reset();
                    select(g.id);
                  },
                  id === g.id,
                  g.id,
                ),
              )}
            </View>
          )}
          {group && (
            <View style={styles.card}>
              <Text style={styles.heading}>
                {group.name} · {role(group.role)}
              </Text>
              {!group.students.some((s) => !s.archived_at) && (
                <Text style={styles.text}>{t("empty")}</Text>
              )}
              {canWrite &&
                group.students.length > 0 &&
                button(
                  manage
                    ? l("Kapat", "Close")
                    : l("Arşivle veya geri al", "Archive or restore"),
                  () => toggleManage(!manage),
                )}
              {canWrite &&
                manage &&
                group.students.map((s) => (
                  <View key={s.id} style={styles.row}>
                    <Text style={[styles.text, { flexGrow: 1, flexShrink: 1 }]}>
                      {[
                        s.display_name,
                        s.school,
                        s.grade &&
                          displayGrade(s.grade, i18n.language === "tr"),
                        s.archived_at && l("Arşivde", "Archived"),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                    {canWrite &&
                      button(
                        s.archived_at
                          ? l("Geri al", "Restore")
                          : l("Arşivle", "Archive"),
                        () =>
                          run(async () => {
                            await db
                              .from("students")
                              .update({
                                archived_at: s.archived_at
                                  ? null
                                  : new Date().toISOString(),
                              })
                              .eq("id", s.id)
                              .select("id")
                              .single()
                              .throwOnError();
                          }),
                      )}
                  </View>
                ))}
            </View>
          )}
          {owner && (
            <View style={styles.card}>
              <Text style={styles.heading}>
                {l("Aile erişimi", "Family access")}
              </Text>
              {group.invites.map((i) => (
                <View key={i.id}>
                  <Text style={styles.text}>
                    {i.label} · {role(i.role)} ·{" "}
                    {i.used_at
                      ? l("Aktif", "Active")
                      : Date.parse(i.expires_at) <= asOf
                        ? l("Süresi doldu", "Expired")
                        : l("Bekliyor", "Pending")}
                  </Text>
                  {confirm === i.id ? (
                    <View style={styles.row}>
                      {button(
                        l("Onayla", "Confirm"),
                        () =>
                          run(async () => {
                            await db
                              .rpc("cancel_access", { invite_id: i.id })
                              .throwOnError();
                          }),
                        true,
                      )}
                      {button(l("Vazgeç", "Cancel"), () => ask(""))}
                    </View>
                  ) : (
                    button(
                      i.used_at
                        ? l("Erişimi kaldır", "Revoke access")
                        : l("Daveti iptal et", "Cancel invitation"),
                      () => ask(i.id),
                    )
                  )}
                </View>
              ))}
              {button(l("+ Yetişkin davet et", "+ Invite an adult"), () =>
                reset("invite"),
              )}
            </View>
          )}
          {token && (
            <View style={styles.card}>
              <Text style={styles.text}>
                {l(
                  "Bu tek kullanımlık kodu kopyalayıp davet ettiğiniz kişiye özel olarak gönderin. 48 saat geçerlidir.",
                  "Copy and share this single-use code privately with the invited adult. Valid for 48 hours.",
                )}
              </Text>
              <Text selectable style={styles.heading}>
                {token}
              </Text>
              {button(l("Kapat", "Close"), () => give(""))}
            </View>
          )}
          {!mode && !busy && (
            <View style={styles.row}>
              {group &&
                button(
                  l("Aile oluştur", "Create family"),
                  () => reset("create"),
                  !group,
                )}
              {button(l("Davet koduyla katıl", "Join with code"), () =>
                reset("join"),
              )}
            </View>
          )}
          {mode !== "" && (
            <View style={styles.card}>
              {mode === "create" && input("name", l("Aile adı", "Family name"))}
              {mode === "join" &&
                input("code", l("Davet kodu", "Invitation code"))}
              {mode === "invite" && (
                <>
                  {input("name", l("Davetlinin adı", "Invitee name"))}
                  {input(
                    "email",
                    l("Davetlinin e-postası", "Invitee email"),
                    254,
                  )}
                  <View style={styles.row}>
                    {button(role("viewer"), () => edit(false), !editor)}
                    {button(role("editor"), () => edit(true), editor)}
                  </View>
                </>
              )}
              {button(
                mode === "invite"
                  ? l("Kod oluştur", "Generate code")
                  : mode === "join"
                    ? l("Katıl", "Join")
                    : l("Kaydet", "Save"),
                save,
                true,
              )}
              {button(l("Vazgeç", "Cancel"), () => reset())}
            </View>
          )}
          {group || error
            ? button(l("Yenile", "Refresh"), () => run(async () => {}))
            : null}
        </ProfileSection>
      </ProfileGroup>
      {busy && <Loading label={l("Yükleniyor…", "Loading…")} />}
      {error && (
        <Text accessibilityRole="alert" style={{ color: c.danger }}>
          {t("error")}
        </Text>
      )}
    </Portfolio>
  );
}
