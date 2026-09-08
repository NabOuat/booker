import Image from "next/image";
import { Shield } from "lucide-react";

export default function TeamLogo({
  src,
  alt,
  size = 32,
}: {
  src: string | null;
  alt: string;
  size?: number;
}) {
  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center text-text-muted"
      >
        <Shield size={size * 0.6} strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      className="object-contain"
    />
  );
}
