import Image from "next/image";

/**
 * The MindEase leaf figure. Its navy head disappears on dark backgrounds,
 * so pass `onDark` there to get the version on a white tile.
 */
export function BrandMark({ onDark = false, priority = false }: { onDark?: boolean; priority?: boolean }) {
  return onDark
    ? <Image className="brand-tile" src="/brand/mindease-app-icon.svg" alt="" width={44} height={44} priority={priority} />
    : <Image className="brand-mark" src="/brand/mindease-mark.svg" alt="" width={29} height={46} priority={priority} />;
}

/** "MindEase" in the logo's two colours. */
export function BrandName() {
  return <>Mind<b className="brand-ease">Ease</b></>;
}
