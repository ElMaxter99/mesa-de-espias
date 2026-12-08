"use client";
import qrcode from "qrcode-generator";
import { useMemo } from "react";

export function Qr({ text, size = 160 }: { text: string; size?: number }) {
  const svg = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [text]);
  return (
    <span
      role="img"
      aria-label={`Código QR para entrar: ${text}`}
      style={{ display: "inline-block", width: size, height: size, background: "#fff", borderRadius: 12, padding: 6, lineHeight: 0 }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
