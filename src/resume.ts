export const chunkSize = 6 * 1024 * 1024;
export type Checkpoint = { key?: string; url?: string };
export async function resume(opts: {
  base: string;
  token: string;
  key: string;
  mime: string;
  size: number;
  state: Checkpoint;
  read: (start: number, end: number) => Promise<ArrayBuffer>;
  progress: (n: number) => void;
  persist: () => Promise<void>;
  request?: typeof fetch;
}) {
  const {
    base,
    token,
    key,
    mime,
    size,
    state,
    read,
    progress,
    persist,
    request = fetch,
  } = opts;
  const endpoint = base.replace(/\/$/, "") + "/storage/v1/upload/resumable";
  const allowed = (s: string) => {
    const url = new URL(s, endpoint);
    if (
      url.origin !== new URL(endpoint).origin ||
      !url.pathname.startsWith(new URL(endpoint).pathname + "/")
    )
      throw Error("location");
    return url.href;
  };
  const headers = {
    "Tus-Resumable": "1.0.0",
    Authorization: "Bearer " + token,
  };
  let offset = 0;
  if (state.key !== key) {
    state.key = key;
    delete state.url;
  }
  if (state.url) {
    const head = await request(allowed(state.url), {
      method: "HEAD",
      headers,
      redirect: "error",
    });
    if (head.status === 404 || head.status === 410) delete state.url;
    else {
      if (!head.ok || !head.headers.has("Upload-Offset")) throw Error("head");
      offset = Number(head.headers.get("Upload-Offset"));
      if (!Number.isSafeInteger(offset) || offset < 0 || offset > size)
        throw Error("offset");
    }
  }
  if (!state.url) {
    const metadata = Object.entries({
      bucketName: "everfolio",
      objectName: key,
      contentType: mime,
      cacheControl: "3600",
    })
      .map(([k, v]) => k + " " + btoa(v))
      .join(",");
    const res = await request(endpoint, {
      method: "POST",
      headers: {
        ...headers,
        "Upload-Length": String(size),
        "Upload-Metadata": metadata,
      },
      redirect: "error",
    });
    if (res.status === 413) throw Error("too_large");
    const location = res.headers.get("Location");
    if (!res.ok || !location) throw Error("create");
    state.url = allowed(location);
    await persist();
  }
  while (offset < size) {
    const end = Math.min(size, offset + chunkSize);
    const body = await read(offset, end);
    if (body.byteLength !== end - offset) throw Error("length");
    const res = await request(allowed(state.url), {
      method: "PATCH",
      headers: {
        ...headers,
        "Content-Type": "application/offset+octet-stream",
        "Upload-Offset": String(offset),
      },
      body,
      redirect: "error",
    });
    if (res.status === 413) throw Error("too_large");
    if (!res.ok || Number(res.headers.get("Upload-Offset")) !== end)
      throw Error("patch");
    offset = end;
    progress(Math.floor((100 * offset) / size));
  }
}
