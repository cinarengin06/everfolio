import { KeyboardScrollView } from "./KeyboardForm";
import { localize as l } from "./languages";

import { Account } from "./Account";
import { useDesign, Button, Loading } from "./design";
import { withProfile, type ProfileFields } from "./profiles";
import { StudentForm } from "./StudentForm";
import { Portfolio } from "./Portfolio";
import { useState, useRef, useEffect, useCallback } from "react";
import { Text, View, AppState } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLaunchReady } from "./launch";
import { useTranslation } from "react-i18next";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Student, Invite } from "./auth";

type Group = {
  id: string;
  name: string;
  role: string;
  students: Student[];
  invites: Invite[];
};
export function Family({
  guest,
  db,
  uid,
  exit,
  authError,
  openPortfolioId,
  openMoment,
  onMomentOpened,
}: {
  guest?: boolean;
  db: SupabaseClient<Database>;
  uid: string;
  exit: () => void;
  authError: string;
  openPortfolioId?: string;
  openMoment?: { id: string; studentId: string };
  onMomentOpened?: () => void;
}) {
  const { c, s } = useDesign();

  const { i18n } = useTranslation();
  const pendingFamily = useRef("");
  const [initialized, initialize] = useState(false);
  const [groups, set] = useState<Group[]>([]);
  const [expires, setExpires] = useState(0);
  const [selected, select] = useState("");
  const [starterStudent, setStarterStudent] = useState("");
  const [busy, wait] = useState(true),
    [error, fail] = useState(false);

  const [token, give] = useState("");
  const [accessRole, setAccessRole] = useState<"viewer" | "editor">("editor");
  const [confirm, ask] = useState("");
  const [asOf, stamp] = useState(0);
  const group = selected ? groups.find((g) => g.id === selected) : groups[0];
  const id = group?.id ?? "";
  function reset() {
    give("");
    ask("");
    fail(false);
  }
  const load = useCallback(async () => {
    const [f, m, s, i] = await Promise.all([
      db.from("families").select("id,name").order("created_at").throwOnError(),
      db.from("family_members").select("family_id,role").eq("user_id", uid).eq("status", "active").throwOnError(),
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
      f.data.some((x) => x.id === previous)
        ? previous
        : (f.data.find((x) => s.data.some((student) => student.family_id === x.id && !student.archived_at))?.id ?? f.data[0]?.id ?? ""),
    );

    set(
      f.data.map((row) => ({
        ...row,
        role: m.data.find((x) => x.family_id === row.id)?.role ?? "viewer",
        students: s.data.filter((x) => x.family_id === row.id),
        invites: i.data.filter((x) => x.family_id === row.id),
      })),
    );
  }, [db, uid]);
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
  useEffect(() => {
    if (!openMoment || !initialized || busy) return;
    const target = groups.find((g) => g.students.some((student) => student.id === openMoment.studentId && !student.archived_at));
    if (target && target.id !== id) {
      const timer = setTimeout(() => select(target.id), 0);
      return () => clearTimeout(timer);
    }
    if (!target) onMomentOpened?.();
  }, [openMoment, initialized, busy, groups, id, onMomentOpened]);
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
  const canWrite = group && group.role !== "viewer";
  const owner = group?.role === "owner";
  const slots =
    group?.invites.filter(
      (x) => x.used_at || Date.parse(x.expires_at) > asOf,
    ) ?? [];
  useEffect(() => {
    if (!owner) return;
    const timer = setInterval(() => stamp(Date.now()), 10000);
    return () => clearInterval(timer);
  }, [owner]);
  const active = group?.students.filter((s) => !s.archived_at) ?? [];
  async function deleteProfile(student: Student) {
    await db.rpc("delete_student", { target_student: student.id }).throwOnError();
    set((old) =>
      old.map((g) =>
        g.id !== student.family_id
          ? g
          : {
              ...g,
              students: g.students.filter((item) => item.id !== student.id),
            },
      ),
    );
  }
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
  const needsProfile = !guest && !active.length && (!group || !!canWrite);
  useLaunchReady(initialized && (needsProfile || error || !active.length));
  if (!initialized)
    return (
      <View
        style={{ flex: 1, backgroundColor: c.bg, justifyContent: "center" }}
      >
        <Loading label={l("Yükleniyor…", "Loading…")} />
      </View>
    );
  if (needsProfile) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <KeyboardScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24, gap: 20, width: "100%", maxWidth: 520, alignSelf: "center" }}>
          <Text style={[s.title, { fontSize: 26 }]}>Everfolio</Text>
          {error ? (
            <View style={s.card}>
              <Text accessibilityRole="alert" style={s.body}>{l("Profil bilgilerine ulaşılamadı.", "Could not load your profile.")}</Text>
              {button(l("Tekrar dene", "Retry"), () => void run(async () => {}), true)}
            </View>
          ) : (
            <StudentForm first tr={i18n.language === "tr"} save={async (values) => {
              const row = await saveProfile(values);
              setStarterStudent(row.id);
            }} />
          )}
          {button(l("Çıkış yap", "Sign out"), exit)}
        </KeyboardScrollView>
      </SafeAreaView>
    );
  }
  return (
    <Portfolio
      key={id}
      uid={uid}
      db={db}
      students={active}
      saveProfile={saveProfile}
      deleteProfile={deleteProfile}
      writable={!!canWrite}
      owner={owner}
      exit={exit}
      account={
        <Account
          guest={guest}
          db={db}
          uid={uid}
          families={groups.map((g) => g.id)}
          exit={exit}
        />
      }
      authError={authError}
      openPortfolioId={openPortfolioId}
      openMoment={openMoment}
      onMomentOpened={onMomentOpened}
      starterStudentId={starterStudent}
      finishStarter={() => setStarterStudent("")}
    >
      {guest && !group && !busy && (
        <Text style={s.body}>
          {l("Aile erişimin sona erdi.", "Your family access has ended.")}
        </Text>
      )}
      {(owner || groups.length > 1) && (
        <>
            {groups.length > 1 && (
              <View style={s.wrap}>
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
            {owner && group && (
              <View style={s.stack}>
                <Text style={s.body}>
                  {l(
                    "Everfolio’nu görmesini istediğin kişiyle kodu paylaş. Uygulamada “Aile koduyla giriş yap” seçeneğini kullanabilir.",
                    "Share this code privately. Choose “Sign in with family code” to view your family.",
                  )}
                </Text>
                <Text style={s.meta}>
                  {l(
                    "Tek kullanımlık · 10 dakika geçerli · En fazla 2 kişi",
                    "Single use · Valid for 10 minutes · Up to 2 people",
                  )}
                </Text>
                {!(token && slots.some((x) => !x.used_at) && expires > asOf) && slots.length < 2 && <>
                  <Text style={s.label}>{l("Erişim izni", "Access level")}</Text>
                  {button(l("Sadece içerikleri görür", "Can view content"), () => setAccessRole("viewer"), accessRole === "viewer")}
                  {button(l("İçerikleri görür, ekler ve silebilir", "Can view, add and delete content"), () => setAccessRole("editor"), accessRole === "editor")}
                </>}
                {token && slots.some((x) => !x.used_at) && expires > asOf ? (
                  <Text selectable style={s.title}>
                    {token}
                  </Text>
                ) : null}
                {slots.map((invite, i) => (
                  <View key={invite.id} style={s.stack}>
                    <Text style={s.label}>
                      {i + 1}.{" "}
                      {invite.role === "editor" ? l("Düzenleyebilir", "Can edit") : l("Sadece görüntüler", "View only")} · {invite.used_at
                        ? l("Erişim açık", "Active access")
                        : l("Katılım bekleniyor", "Pending")}
                    </Text>
                    {confirm === invite.id ? (
                      <>
                        {button(
                          l("Erişimi iptal et", "Revoke access"),
                          () =>
                            void run(async () => {
                              await db
                                .rpc("cancel_access", { invite_id: invite.id })
                                .throwOnError();
                            }),
                          true,
                        )}
                        {button(l("Vazgeç", "Cancel"), () => ask(""))}
                      </>
                    ) : (
                      button(l("İptal et", "Revoke"), () => ask(invite.id))
                    )}
                  </View>
                ))}
                {busy ? (
                  <Loading label={l("İşlem yapılıyor…", "Working…")} />
                ) : (
                  slots.length < 2 &&
                  button(
                    l("Aileye katılım kodu üret", "Generate family code"),
                    () =>
                      void run(async () => {
                        const { data } = await db
                          .rpc("issue_family_code", { fid: id, access_role: accessRole })
                          .throwOnError();
                        setExpires(Date.now() + 600000);
                        return data;
                      }),
                    true,
                  )
                )}
              </View>
            )}
        </>
      )}
      {error && (
        <View style={s.stack}>
          <Text style={s.body}>
            {l("İşlem tamamlanamadı.", "Could not complete this action.")}
          </Text>
          {button(l("Yenile", "Retry"), () => void run(async () => {}))}
        </View>
      )}
    </Portfolio>
  );
}
