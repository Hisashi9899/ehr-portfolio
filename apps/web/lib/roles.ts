import { cookies } from "next/headers";

export const ROLES = ["看護師", "PT", "管理者"] as const;
export type Role = (typeof ROLES)[number];

export function getRole(): Role | null {
  const c = cookies().get("demo_role")?.value;
  return (ROLES as readonly string[]).includes(c ?? "") ? (c as Role) : null;
}
