import Image from "next/image";
import Link from "next/link";
import logo from "../../logo.png";

export default function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Nirmaan One home">
      <Image src={logo} alt="Nirmaan" className="brand-logo" priority />
      <span>Nirmaan <strong>One</strong></span>
    </Link>
  );
}
