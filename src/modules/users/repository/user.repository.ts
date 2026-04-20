import { BaseRepository } from "@/common/utils/base.repository";
import type { User } from "../model/user.model";

// ── User repository — all DB queries for users ───────────────────────────────

export class UserRepository extends BaseRepository<User> {
  protected table = "users";

  findByEmail(email: string): User | null {
    return this.db
      .query<User, [string]>("SELECT * FROM users WHERE email = ?")
      .get(email);
  }

  create(data: {
    email: string;
    password: string;
    name: string;
    role?: "customer" | "admin";
  }): User {
    const id = this.generateId();
    this.db.run(
      `INSERT INTO users (id, email, password, name, role)
       VALUES (?, ?, ?, ?, ?)`,
      [id, data.email, data.password, data.name, data.role ?? "customer"]
    );
    return this.findById(id)!;
  }

  update(id: string, data: Partial<Pick<User, "name" | "email">>): User | null {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined) { fields.push("name = ?"); values.push(data.name); }
    if (data.email !== undefined) { fields.push("email = ?"); values.push(data.email); }

    if (!fields.length) return this.findById(id);

    fields.push("updated_at = datetime('now')");
    values.push(id);

    this.db.run(
      `UPDATE users SET ${fields.join(", ")} WHERE id = ?`,
      values
    );
    return this.findById(id);
  }

  emailExists(email: string, excludeId?: string): boolean {
    const row = excludeId
      ? this.db.query<{ id: string }, [string, string]>(
          "SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1"
        ).get(email, excludeId)
      : this.db.query<{ id: string }, [string]>(
          "SELECT id FROM users WHERE email = ? LIMIT 1"
        ).get(email);
    return row !== null;
  }
}
