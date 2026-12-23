export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  return /^(?:everfolio:\/\/|\/)?expo-sharing(?:[/?#]|$)/i.test(path)
    ? "/"
    : path;
}
