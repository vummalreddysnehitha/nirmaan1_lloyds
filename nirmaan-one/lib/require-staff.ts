import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export async function requireStaff() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  // Better Auth's default "user" role represents program staff here.
  const roles = (session.user.role ?? "")
    .split(",")
    .map((role) => role.trim());

  if (!roles.some((role) => role === "user" || role === "admin")) {
    throw new Error("You do not have permission to access this resource.");
  }

  return session;
}