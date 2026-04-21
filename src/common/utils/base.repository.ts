import { Database } from "bun:sqlite";
import { getDb } from "@/config/database";

// ── Generic base repository ──────────────────────────────────────────────────
// All module repositories extend this for free CRUD + pagination.

export abstract class BaseRepository<T extends { id: string }> {
  protected db: Database;
  protected abstract table: string;

  constructor() {
    this.db = getDb();
  }

  findById(id: string): T | null {
    return this.db
      .query<T, [string]>(`SELECT * FROM ${this.table} WHERE id = ?`)
      .get(id);
  }

  findAll(page = 1, limit = 20): { rows: T[]; total: number } {
    const offset = (page - 1) * limit;
    const rows = this.db
      .query<T, [number, number]>(
        `SELECT * FROM ${this.table} LIMIT ? OFFSET ?`
      )
      .all(limit, offset);

    const { total } = this.db
      .query<{ total: number }, []>(`SELECT COUNT(*) as total FROM ${this.table}`)
      .get()!;

    return { rows, total };
  }

  delete(id: string): boolean {
    const result = this.db.run(
      `DELETE FROM ${this.table} WHERE id = ?`,
      [id]
    );
    return result.changes > 0;
  }

  exists(id: string): boolean {
    const row = this.db
      .query<{ id: string }, [string]>(
        `SELECT id FROM ${this.table} WHERE id = ? LIMIT 1`
      )
      .get(id);
    return row !== null;
  }

  protected generateId(): string {
    return crypto.randomUUID();
  }
}
