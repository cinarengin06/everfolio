import { useEffect, useState } from "react";
import { View, Text, Pressable, Platform } from "react-native";
import { useVideoPlayer } from "expo-video";
import Play from "lucide-react-native/icons/play";
import Pause from "lucide-react-native/icons/pause";
import Music from "lucide-react-native/icons/music";
import Upload from "lucide-react-native/icons/upload";
import VolumeX from "lucide-react-native/icons/volume-x";
import { useDesign } from "./design";
import { pickSong, soundtrack, isSong } from "./music";
import { localize as l } from "./languages";
import { themeLabels } from "./ThemePicker";
function NativeTrack({ uri }: { uri: string }) {
  const { s, c } = useDesign();
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.volume = 0.45;
  });
  const [playing, set] = useState(false),
    [failed, fail] = useState(false);
  useEffect(() => {
    const a = player.addListener("playingChange", (e) => set(e.isPlaying));
    const b = player.addListener("statusChange", (e) =>
      fail(e.status === "error"),
    );
    fail(player.status === "error");
    return () => {
      a.remove();
      b.remove();
    };
  }, [player]);
  const Icon = playing ? Pause : Play;
  return failed ? (
    <Text style={s.meta}>{l("Şarkı açılamadı.", "Cannot open song.")}</Text>
  ) : (
    <Pressable
      accessibilityRole="button"
      onPress={() => (playing ? player.pause() : player.play())}
      style={[
        s.row,
        { padding: 10, backgroundColor: c.action, borderRadius: 20 },
      ]}
    >
      <Icon color={c.onAction} size={17} />
      <Text style={[s.label, { color: c.onAction }]}>
        {playing ? l("Duraklat", "Pause") : l("Dinle", "Listen")}
      </Text>
    </Pressable>
  );
}
export function MusicPicker({
  choice,
  theme,
  change,
}: {
  choice: string;
  theme: number;
  change?: (x: string) => void;
}) {
  const { s, c } = useDesign();
  const [uri, set] = useState(""),
    [failed, fail] = useState(false),
    [pending, wait] = useState(false);
  useEffect(() => {
    let live = true;
    set("");
    fail(false);
    void soundtrack(theme, choice).then(
      (x) => {
        if (live) set(x);
      },
      () => {
        if (live) fail(true);
      },
    );
    return () => {
      live = false;
    };
  }, [theme, choice]);
  if (!change && choice === "off") return null;
  return (
    <View style={s.card}>
      <View style={s.between}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.label}>{l("Fon müziği", "Background music")}</Text>
          <Text style={s.meta}>
            {isSong(choice)
              ? l("Kendi şarkım", "My song")
              : choice === "off"
                ? l("Kapalı", "Off")
                : themeLabels()[theme]}
          </Text>
        </View>
        {!!uri && Platform.OS !== "web" && (
          <NativeTrack key={choice} uri={uri} />
        )}
      </View>
      {!!uri && Platform.OS === "web" && (
        <audio src={uri} controls loop style={{ width: "100%" }} />
      )}
      {change && (
        <View style={s.wrap}>
          {(
            [
              ["theme", Music, l("Tema müziği", "Theme music")],
              ["custom", Upload, l("Şarkı seç", "Choose song")],
              ["off", VolumeX, l("Sessiz", "Silent")],
            ] as const
          ).map(([key, Icon, name]) => {
            const active = key === "custom" ? isSong(choice) : choice === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                disabled={pending}
                style={{
                  flex: 1,
                  minWidth: 76,
                  minHeight: 70,
                  padding: 7,
                  borderRadius: 13,
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 5,
                  backgroundColor: active ? c.action : c.soft,
                }}
                onPress={async () => {
                  fail(false);
                  if (key !== "custom") return change(key);
                  wait(true);
                  try {
                    const id = await pickSong();
                    if (id) change(id);
                  } catch {
                    fail(true);
                  } finally {
                    wait(false);
                  }
                }}
              >
                <Icon color={active ? c.onAction : c.ink} size={18} />
                <Text
                  style={[
                    s.meta,
                    {
                      color: active ? c.onAction : c.ink,
                      fontSize: 12,
                      textAlign: "center",
                    },
                  ]}
                >
                  {name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {change && (
        <Text style={s.meta}>
          {l(
            "Kendi şarkın bu cihazda kalır. Video ve HTML dosyasına eklenir, web bağlantısına eklenmez.",
            "Your song stays on this device. It is included in video and HTML exports, not web links.",
          )}
        </Text>
      )}
      {failed && (
        <Text accessibilityRole="alert" style={{ color: c.danger }}>
          {l(
            "Şarkıyı yeniden seç. MP3, M4A, AAC veya WAV · En fazla 20 MB.",
            "Select the song again. MP3, M4A, AAC or WAV · Up to 20 MB.",
          )}
        </Text>
      )}
    </View>
  );
}
