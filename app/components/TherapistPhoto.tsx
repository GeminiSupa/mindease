import Image from "next/image";
import { initials } from "../therapist-format";

export default function TherapistPhoto({ name, src, size = 96 }: { name: string; src?: string | null; size?: number }) {
  return src
    ? <Image alt={`Portrait of ${name}`} className="tp-photo" height={size} src={src} style={{ height: size, width: size }} unoptimized width={size} />
    : <span aria-hidden="true" className="tp-photo tp-initials" style={{ height: size, width: size }}>{initials(name)}</span>;
}
