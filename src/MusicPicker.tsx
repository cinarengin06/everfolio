import { EntryAction } from "./EntryActions";
import { useEvent } from "expo";
import { useEffect, useState, useRef } from "react";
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
function NativeTrack({
  uri,
  autoPlay = false,
  compact = false,
}: {
  uri: string;
  autoPlay?: boolean;
  compact?: boolean;
}) {
  const { s, c } = useDesign();
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.volume = 0.45;
    p.audioMixingMode = "doNotMix";
  });
  const { isPlaying: playing } = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });
  const { status } = useEvent(player, "statusChange", {
    status: player.status,
  });
  const started = useRef(false);
  useEffect(() => {
    if (autoPlay && !started.current && status === "readyToPlay") {
      started.current = true;
      void player.play();
    }
  }, [autoPlay, status, player]);
  const failed = status === "error";
  const Icon = playing ? Pause : Play;
  const label = playing
    ? l("Müziği durdur", "Pause music")
    : l("Müziği başlat", "Play music");
  if (failed)
    return (
      <Text style={s.meta}>{l("Şarkı açılamadı.", "Cannot open song.")}</Text>
    );
  const toggle = () => (playing ? player.pause() : player.play());
  const caption = playing ? l("Duraklat", "Pause") : l("Dinle", "Listen");
  if (compact)
    return (
      <EntryAction
        icon={Icon}
        label={caption}
        hint={label}
        tone={2}
        run={toggle}
      />
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={toggle}
      style={[
        s.row,
        { padding: 10, backgroundColor: c.action, borderRadius: 20 },
      ]}
    >
      <Icon color={c.onAction} size={17} />
      <Text style={[s.label, { color: c.onAction }]}>{caption}</Text>
    </Pressable>
  );
}
function WebTrack({ uri, autoPlay }: { uri: string; autoPlay: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  return (
    <>
      <audio
        ref={audio}
        src={uri}
        loop
        autoPlay={autoPlay}
        style={{ display: "none" }}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <EntryAction
        icon={playing ? Pause : Play}
        tone={2}
        label={playing ? l("Duraklat", "Pause") : l("Dinle", "Listen")}
        hint={
          playing
            ? l("Müziği durdur", "Pause music")
            : l("Müziği başlat", "Play music")
        }
        run={() => {
          if (playing) audio.current?.pause();
          else void audio.current?.play().catch(() => setPlaying(false));
        }}
      />
    </>
  );
}
export function MusicPicker({
  choice,
  theme,
  change,
  autoPlay = false,
  compact = false,
}: {
  choice: string;
  theme: number;
  change?: (x: string) => void;
  autoPlay?: boolean;
  compact?: boolean;
}) {
  const { s, c } = useDesign();
  const [track, setTrack] = useState<{
    choice: string;
    theme: number;
    uri: string;
    failed?: boolean;
  }>();
  const [importFailed, fail] = useState(false);
  const [pending, wait] = useState(false);
  const current =
    track?.choice === choice && track.theme === theme ? track : undefined;
  const uri = current?.uri ?? "";
  const failed = importFailed || current?.failed;
  useEffect(() => {
    let live = true;
    void soundtrack(theme, choice).then(
      (uri) => {
        if (live) setTrack({ choice, theme, uri });
      },
      () => {
        if (live) setTrack({ choice, theme, uri: "", failed: true });
      },
    );
    return () => {
      live = false;
    };
  }, [theme, choice]);
  if (!change && choice === "off") return null;
  if (compact) {
    if (!uri) return null;
    if (Platform.OS === "web")
      return <WebTrack key={uri} uri={uri} autoPlay={autoPlay} />;
    return (
      <NativeTrack
        key={choice + ":" + theme}
        uri={uri}
        autoPlay={autoPlay}
        compact
      />
    );
  }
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
          <NativeTrack
            key={choice + ":" + theme}
            uri={uri}
            autoPlay={autoPlay}
          />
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
