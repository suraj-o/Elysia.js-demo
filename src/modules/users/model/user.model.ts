// ── User domain model ────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  role: "customer" | "admin";
  created_at: string;
  updated_at: string;
}

export type PublicUser = Omit<User, "password">;

export function toPublicUser(user: User): PublicUser {
  const { password: _, ...pub } = user;
  return pub;
}
