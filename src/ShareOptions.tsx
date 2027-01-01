import { Button } from "./design";
import { localize as l } from "./languages";
import Link from "lucide-react-native/icons/link";
import Film from "lucide-react-native/icons/film";
import FileUp from "lucide-react-native/icons/file-up";
import Printer from "lucide-react-native/icons/printer";

export function ShareOptions({ onLink, onVideo, onPdf, onPrint, disabled = false }: {
  onLink: () => void;
  onVideo: () => void;
  onPdf: () => void;
  onPrint: () => void;
  disabled?: boolean;
}) {
  return <>
    <Button icon={Link} text={l("Link olarak", "As a link")} press={onLink} disabled={disabled} />
    <Button icon={Film} text={l("Video olarak", "As a video")} press={onVideo} disabled={disabled} />
    <Button icon={FileUp} text={l("PDF olarak", "As a PDF")} press={onPdf} disabled={disabled} />
    <Button icon={Printer} text={l("Yazdır", "Print")} press={onPrint} disabled={disabled} />
  </>;
}
