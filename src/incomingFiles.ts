import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import * as Sharing from "expo-sharing";
export type IncomingFiles = Pick<
  Sharing.UseIncomingShareResult,
  "resolvedSharedPayloads" | "clearSharedPayloads"
>;
export function useIncomingFiles(enabled: boolean): IncomingFiles {
  const [items, set] = useState<Sharing.ResolvedSharePayload[]>([]);
  const reading = useRef(false);
  useEffect(() => {
    if (!enabled || Platform.OS === "web") return;
    let live = true;
    async function read() {
      if (reading.current || items.length) return;
      reading.current = true;
      try {
        // Builds installed before share extension support have no App Group.
        if (
          !Sharing.getSharedPayloads().some((p) =>
            ["file", "audio", "video", "image"].includes(p.shareType),
          )
        )
          return;
        const files = await Sharing.getResolvedSharedPayloadsAsync();
        if (live) set(files);
      } catch {
        /* Keep sign-in and editing available on builds without the extension. */
      } finally {
        reading.current = false;
      }
    }
    void read();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void read();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [enabled, items.length]);
  return {
    resolvedSharedPayloads: items,
    clearSharedPayloads() {
      try {
        Sharing.clearSharedPayloads();
      } finally {
        set([]);
      }
    },
  };
}
