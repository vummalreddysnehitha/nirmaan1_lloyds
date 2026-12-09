import Brand from "./components/brand";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page-shell">
      <Brand />
      <h1 className="page-title mt-10">Page not found</h1>
      <Link href="/" className="text-link">Return home</Link>
    </main>
  );
}
