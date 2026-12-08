import Link from "next/link";

export default function NotFound() {
  return (
    <main className="glow flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
      <p className="display text-7xl">404</p>
      <p className="text-muted">Esta página no existe.</p>
      <Link href="/" className="btn btn-3d" style={{ padding: "0 24px" }}>Volver al inicio</Link>
    </main>
  );
}
