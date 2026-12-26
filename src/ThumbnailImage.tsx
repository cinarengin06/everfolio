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
  if (Platform.OS === "web") return;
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

async function createPreview(key: string, uri: string) {
  const hash = await digestStringAsync(CryptoDigestAlgorithm.SHA256, key);
  const directory = new Directory(Paths.cache, "everfolio-preview-v1");
  directory.create({ idempotent: true, intermediates: true });
  const file = new File(directory, hash + ".jpg");
  if (file.exists) return file.uri;
  await reserveWorker();
  try {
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
          await temporary.move(file);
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
  const current = pending.get(key);
  if (current) return current;
  const request = createPreview(key, uri).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

export function ThumbnailImage({ source, onError, ...props }: ImageProps) {
  const uri =
    source && !Array.isArray(source) && typeof source === "object"
      ? source.uri
      : undefined;
  const key = uri ? storageKey(uri) : undefined;
  const [loaded, setLoaded] = useState<{ key: string; uri: string }>();
  useEffect(() => {
    if (!uri || !key) return;
    let active = true;
    void preview(key, uri).then(
      (value) => {
        if (active) setLoaded({ key, uri: value });
      },
      () => {
        if (active) setLoaded({ key, uri });
      },
    );
    return () => {
      active = false;
    };
  }, [key, uri]);
  const selected = key && loaded?.key === key ? loaded.uri : undefined;
  return (
    <Image
      {...props}
      source={key ? (selected ? { uri: selected } : undefined) : source}
      onError={(event) => {
        if (key && uri && selected !== uri) setLoaded({ key, uri });
        else onError?.(event);
      }}
    />
  );
}
