import { useEffect, useState } from "react";
import { Image, Platform, type ImageProps } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
import { digestStringAsync, CryptoDigestAlgorithm } from "expo-crypto";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

const pending = new Map<string, Promise<string>>();
const waiting: (() => void)[] = [];
const maxWorkers = 3;
let workers = 0;
let created = 0;
let account = "";
let generation = 0;
const prepared = new Map<string, string>();

function previewDirectory(owner: string) {
  return new Directory(Paths.cache, "everfolio-preview-v2-" + owner);
}

// Scope derived local files and memory to the authenticated account. A late
// request from an old session must not repopulate the next user's cache.
export function setPreviewAccount(next: string) {
  if (next === account) return;
  const previous = account;
  account = next;
  generation++;
  prepared.clear();
  pending.clear();
  if (Platform.OS !== "web") {
    for (const directory of [
      ...(previous ? [previewDirectory(previous)] : []),
      new Directory(Paths.cache, "everfolio-preview-v1"),
    ]) {
      try {
        if (directory.exists) directory.delete();
      } catch {
        // System cache eviction is best effort.
      }
    }
  }
}

export function previewScope() {
  return generation;
}
export function rememberImagePreview(uri: string, jpeg: string, scope: number) {
  const key = storageKey(uri);
  if (!key || scope !== generation || !account || !jpeg.startsWith("/9j/")) return;
  prepared.delete(key);
  prepared.set(key, "data:image/jpeg;base64," + jpeg);
  if (prepared.size > 250) {
    const oldest = prepared.keys().next().value;
    if (oldest) prepared.delete(oldest);
  }
}
export function getImagePreview(uri: string) {
  const key = storageKey(uri);
  return key ? prepared.get(key) : undefined;
}

async function reserveWorker() {
  if (workers >= maxWorkers)
    await new Promise<void>((resolve) => waiting.push(resolve));
  else workers++;
}

function releaseWorker() {
  const next = waiting.shift();
  if (next) next();
  else workers--;
}

function storageKey(uri: string) {
  try {
    const url = new URL(uri);
    if (
      url.protocol === "https:" &&
      url.pathname.startsWith("/storage/v1/object/sign/everfolio/")
    )
      return url.origin + url.pathname;
  } catch {
    // Bundled images, local files and inline images use the existing renderer.
  }
}

function prune(directory: Directory, keep: string) {
  const files = directory
    .list()
    .filter((entry): entry is File => entry instanceof File);
  files.sort((a, b) => (b.modificationTime ?? 0) - (a.modificationTime ?? 0));
  for (const file of files.slice(250)) {
    if (file.uri !== keep) file.delete();
  }
}

async function createPreview(key: string, uri: string, owner: string, scope: number) {
  const hash = await digestStringAsync(CryptoDigestAlgorithm.SHA256, key);
  if (scope !== generation || !owner) throw Error("preview session changed");
  const directory = previewDirectory(owner);
  directory.create({ idempotent: true, intermediates: true });
  const file = new File(directory, hash + ".jpg");
  if (file.exists) return file.uri;
  await reserveWorker();
  try {
    if (scope !== generation) throw Error("preview session changed");
    const context = ImageManipulator.manipulate(uri, {
      maxWidth: 640,
      maxHeight: 640,
    });
    try {
      const image = await context.renderAsync();
      try {
        const saved = await image.saveAsync({
          format: SaveFormat.JPEG,
          compress: 0.78,
        });
        const temporary = new File(saved.uri);
        try {
          if (scope !== generation) throw Error("preview session changed");
          await temporary.move(file);
          if (scope !== generation) {
            if (file.exists) file.delete();
            throw Error("preview session changed");
          }
        } finally {
          if (temporary.uri !== file.uri && temporary.exists)
            temporary.delete();
        }
        if (++created % 15 === 1) {
          try {
            prune(directory, file.uri);
          } catch {
            /* Cache eviction is best effort. */
          }
        }
        return file.uri;
      } finally {
        image.release();
      }
    } finally {
      context.release();
    }
  } finally {
    releaseWorker();
  }
}

function preview(key: string, uri: string) {
  const requestKey = generation + ":" + key;
  const current = pending.get(requestKey);
  if (current) return current;
  const request = createPreview(key, uri, account, generation).finally(
    () => pending.delete(requestKey),
  );
  pending.set(requestKey, request);
  return request;
}

export function ThumbnailImage({ source, onError, ...props }: ImageProps) {
  const uri =
    source && typeof source === "object" && "uri" in source
      ? source.uri
      : undefined;
  const key = uri ? storageKey(uri) : undefined;
  const cached = uri ? getImagePreview(uri) : undefined;
  const [loaded, setLoaded] = useState<{ key: string; uri: string }>();
  useEffect(() => {
    if (!uri || !key || cached || Platform.OS === "web" || !account) return;
    let active = true;
    const scope = generation;
    void preview(key, uri).then(
      (value) => {
        if (active && scope === generation) setLoaded({ key, uri: value });
      },
      () => {
        if (active && scope === generation) setLoaded({ key, uri });
      },
    );
    return () => {
      active = false;
    };
  }, [key, uri, cached]);
  const selected = cached ?? (key && loaded?.key === key ? loaded.uri : undefined);
  return (
    <Image
      {...props}
      source={selected ? { uri: selected } :
        key && Platform.OS !== "web" && account ? undefined : source}
      onError={(event) => {
        if (key && uri && selected !== uri) {
          prepared.delete(key);
          setLoaded({ key, uri });
        } else onError?.(event);
      }}
    />
  );
}
