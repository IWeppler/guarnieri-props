import Image from "next/image";

export function BrandMark({ size = 40, src }: { size?: number; src?: string }) {
  return (
    <Image
      className="brand-mark"
      src={src || "/logo.png"}
      alt=""
      width={size}
      height={size}
      unoptimized
    />
  );
}
