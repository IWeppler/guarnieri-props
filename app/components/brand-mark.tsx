import Image from "next/image";

export function BrandMark({ size = 40, src }: { size?: number; src?: string }) {
  return (
    <Image
      className="brand-mark"
      src={src || "/logo.webp"}
      alt=""
      width={size}
      height={size}
      // Ya es chico (y un logo propio puede estar en otro dominio): se sirve tal cual.
      unoptimized
    />
  );
}

/** Apellido en mayúsculas, el resto del nombre como está, y el corredor debajo. */
export function BrandName({ name }: { name: string }) {
  const [first, ...rest] = name.trim().split(/\s+/);
  return (
    <span className="brand-name">
      <span className="brand-word"><span className="brand-caps">{first}</span>{rest.length > 0 && " " + rest.join(" ")}</span>
      <span className="brand-agent"><span className="brand-initial">J</span>uan <span className="brand-initial">C</span>ruz</span>
    </span>
  );
}
