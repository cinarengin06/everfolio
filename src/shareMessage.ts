export type ShareDetails = {
  title?: string;
  student?: string;
  sender?: string;
  memory?: boolean;
};

function possessiveName(name: string) {
  const lower = name.toLocaleLowerCase("tr-TR");
  const vowel = lower.match(/[aeıioöuü]/g)?.at(-1) ?? "a";
  const suffix =
    "aı".includes(vowel) ? "ın" :
    "ei".includes(vowel) ? "in" :
    "ou".includes(vowel) ? "un" : "ün";
  return name + "'" + (/[aeıioöuü]$/.test(lower) ? "n" : "") + suffix;
}

export function formatShareMessage(details: ShareDetails, turkish: boolean) {
  const sender = details.sender?.trim();
  const student = details.student?.split(" · ")[0].trim();
  const title = details.title?.trim();
  if (turkish) {
    const actor = sender || "Bir aile üyesi";
    const subject = student ? possessiveName(student) + " " : "";
    const content = details.memory
      ? student ? "anısını" : "anıyı"
      : student ? "portfolyosunu" : "portfolyoyu";
    const namedContent = title ? title + " isimli " + content : student ? content :
      details.memory ? "bir anı" : "bir portfolyo";
    return actor + ", " + subject + namedContent +
      " paylaştı. Everfolio üzerinden hemen görüntüle!";
  }
  const actor = sender || "A family member";
  const kind = details.memory ? "memory" : "portfolio";
  const content = student ? student + "'s " + kind : "a " + kind;
  return actor + " shared " + content + (title ? ' titled "' + title + '"' : "") +
    ". View it now on Everfolio!";
}
