import { describe, it, expect, beforeEach, mock } from "bun:test";
import { UserService } from "@/modules/users/service/user.service";
import { AppError } from "@/common/utils/errors";

// ── Mock the repository so tests are DB-free ─────────────────────────────────
const mockRepo = {
  emailExists: mock(() => false),
  create: mock((data: any) => ({
    id: "test-id-123",
    email: data.email,
    password: "hashed",
    name: data.name,
    role: "customer",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  })),
  findById: mock((id: string) =>
    id === "test-id-123"
      ? {
          id: "test-id-123",
          email: "test@example.com",
          password: "hashed",
          name: "Test User",
          role: "customer",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      : null
  ),
  findByEmail: mock((email: string) =>
    email === "existing@example.com"
      ? {
          id: "existing-id",
          email: "existing@example.com",
          password: "hashed-pw",
          name: "Existing",
          role: "customer",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      : null
  ),
  findAll: mock(() => ({ rows: [], total: 0 })),
  exists: mock((id: string) => id === "test-id-123"),
  update: mock(() => null),
  delete: mock(() => true),
};

// Inject mock repo into service
const userService = new UserService();
(userService as any).repo = mockRepo;

describe("UserService", () => {
  beforeEach(() => {
    mockRepo.emailExists.mockClear();
    mockRepo.create.mockClear();
    mockRepo.findById.mockClear();
    mockRepo.findByEmail.mockClear();
  });

  describe("register()", () => {
    it("creates a user and returns public profile (no password)", async () => {
      mockRepo.emailExists.mockReturnValue(false);

      const result = await userService.register({
        email: "new@example.com",
        password: "pass123",
        name: "New User",
      });

      expect(result).not.toHaveProperty("password");
      expect(result.email).toBe("test@example.com"); // mocked create returns fixed user
      expect(mockRepo.create).toHaveBeenCalledTimes(1);
    });

    it("throws conflict when email already exists", async () => {
      mockRepo.emailExists.mockReturnValue(true);

      expect(
        userService.register({ email: "taken@example.com", password: "pw", name: "X" })
      ).rejects.toThrow(AppError);
    });
  });

  describe("getById()", () => {
    it("returns user when found", () => {
      const user = userService.getById("test-id-123");
      expect(user.id).toBe("test-id-123");
      expect(user).not.toHaveProperty("password");
    });

    it("throws 404 when user not found", () => {
      expect(() => userService.getById("missing")).toThrow(AppError);
    });
  });

  describe("list()", () => {
    it("returns paginated result", () => {
      mockRepo.findAll.mockReturnValue({
        rows: [
          { id: "u1", email: "a@b.com", password: "x", name: "A", role: "customer", created_at: "", updated_at: "" },
        ],
        total: 1,
      });

      const result = userService.list(1, 20);
      expect(result.meta.total).toBe(1);
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).not.toHaveProperty("password");
    });
  });
});
