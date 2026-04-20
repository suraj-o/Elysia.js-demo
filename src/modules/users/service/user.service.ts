import { UserRepository } from "../repository/user.repository";
import { toPublicUser, type PublicUser } from "../model/user.model";
import { AppError } from "@/common/utils/errors";
import { paginate, type PaginatedResult } from "@/common/types/api.types";
import { config } from "@/config/env";

// ── User service — business logic ────────────────────────────────────────────

export class UserService {
  private repo = new UserRepository();

  async register(data: {
    email: string;
    password: string;
    name: string;
  }): Promise<PublicUser> {
    if (this.repo.emailExists(data.email)) {
      throw AppError.conflict("Email already registered");
    }

    const hashed = await Bun.password.hash(data.password);
    const user = this.repo.create({ ...data, password: hashed });
    return toPublicUser(user);
  }

  async login(
    email: string,
    password: string
  ): Promise<PublicUser> {
    const user = this.repo.findByEmail(email);
    if (!user) throw AppError.unauthorized("Invalid credentials");

    const valid = await Bun.password.verify(password, user.password);
    if (!valid) throw AppError.unauthorized("Invalid credentials");

    return toPublicUser(user);
  }

  getById(id: string): PublicUser {
    const user = this.repo.findById(id);
    if (!user) throw AppError.notFound("User");
    return toPublicUser(user);
  }

  list(page = 1, limit = config.pagination.defaultPageSize): PaginatedResult<PublicUser> {
    const safe = Math.min(limit, config.pagination.maxPageSize);
    const { rows, total } = this.repo.findAll(page, safe);
    return paginate(rows.map(toPublicUser), total, page, safe);
  }

  update(id: string, data: Partial<{ name: string; email: string }>): PublicUser {
    if (!this.repo.exists(id)) throw AppError.notFound("User");

    if (data.email && this.repo.emailExists(data.email, id)) {
      throw AppError.conflict("Email already taken");
    }

    const updated = this.repo.update(id, data);
    return toPublicUser(updated!);
  }

  delete(id: string): void {
    if (!this.repo.exists(id)) throw AppError.notFound("User");
    this.repo.delete(id);
  }
}
