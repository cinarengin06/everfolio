import { Asset } from "expo-asset";
import { getDocumentAsync } from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";
import { randomUUID } from "expo-crypto";

const tracks = [
  require("../assets/music/0.mp3"),
  require("../assets/music/1.mp3"),
  require("../assets/music/2.mp3"),
  require("../assets/music/3.mp3"),
  require("../assets/music/4.mp3"),
  require("../assets/music/5.mp3"),
  require("../assets/music/6.mp3"),
  require("../assets/music/7.mp3"),
  require("../assets/music/8.mp3"),
  require("../assets/music/9.mp3"),
  require("../assets/music/10.mp3"),
];
const formats: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  aac: "audio/aac",
};
export const isSong = (id: string) =>
  /^[a-f0-9-]{36}\.(mp3|m4a|wav|aac)$/.test(id);
export function songChoice(value?: string) {
  return value === "theme" || (value && isSong(value)) ? value : "off";
}
// Store only a random reference in portfolio settings. Never sync the song or its name.
async function webSong(id: string, write?: string) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("everfolio-tracks", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("songs");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    return await new Promise<string>((resolve, reject) => {
      const tx = db.transaction("songs", write ? "readwrite" : "readonly");
      const store = tx.objectStore("songs");
      const request = write ? store.put(write, id) : store.get(id);
      tx.oncomplete = () =>
        request.result
          ? resolve(String(request.result))
          : reject(Error("music"));
      tx.onabort = () => reject(Error("music"));
    });
  } finally {
    db.close();
  }
}
function dataURL(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error("music"));
    reader.readAsDataURL(blob);
  });
}
export async function pickSong() {
  const result = await getDocumentAsync({
    type: "audio/*",
    copyToCacheDirectory: true,
    multiple: false,
    base64: false,
  });
  if (result.canceled) return;
  const file = result.assets[0],
    ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!Object.hasOwn(formats, ext) || !file.size || file.size > 20_000_000)
    throw Error("music");
  const id =
    (Platform.OS === "web" ? crypto.randomUUID() : randomUUID()) + "." + ext;
  if (Platform.OS === "web") {
    if (!file.file) throw Error("music");
    await webSong(
      id,
      await dataURL(file.file.slice(0, file.file.size, formats[ext])),
    );
  } else {
    const original = new File(file.uri);
    original.copy(new File(Paths.document, "everfolio-song-" + id));
  }
  return id;
}
export async function soundtrack(
  theme: number,
  choice: string,
  inline = false,
) {
  if (choice === "off") return "";
  try {
    const bundled = choice === "theme";
    if (!bundled && !isSong(choice)) throw Error();
    if (!bundled && Platform.OS === "web") return await webSong(choice);
    const asset = bundled
      ? await Asset.fromModule(tracks[theme] ?? tracks[0]).downloadAsync()
      : null;
    const uri = asset
      ? (asset.localUri ?? asset.uri)
      : new File(Paths.document, "everfolio-song-" + choice).uri;
    if (Platform.OS === "web") {
      if (!inline) return uri;
      const response = await fetch(uri);
      if (!response.ok) throw Error();
      const blob = await response.blob();
      return await dataURL(blob.slice(0, blob.size, "audio/mpeg"));
    }
    const file = new File(uri);
    if (!file.exists) throw Error();
    const type = bundled ? "audio/mpeg" : formats[choice.split(".").pop()!];
    return inline ? "data:" + type + ";base64," + (await file.base64()) : uri;
  } catch {
    throw Error("music");
  }
}
