import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { app } from "@/index";

// ── Integration tests — hit the real Elysia app in-process ──────────────────
// Elysia exposes app.handle(request) — no network needed, fast as unit tests.

const BASE = "http://localhost";

async function req(
  method: string,
  path: string,
  options: { body?: unknown; token?: string } = {}
) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.token) headers["Authorization"] = `Bearer ${options.token}`;

  const res = await app.handle(
    new Request(`${BASE}${path}`, {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    })
  );

  const text = await res.text();
  let json: any;
  try { json = JSON.parse(text); } catch { json = text; }

  return { status: res.status, body: json };
}

// ── Shared state across tests ─────────────────────────────────────────────────
let adminToken = "";
let customerToken = "";
let createdProductId = "";
let createdOrderId = "";

describe("Health", () => {
  it("GET /health returns ok", async () => {
    const { status, body } = await req("GET", "/health");
    expect(status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.runtime).toBe("bun");
  });
});

describe("Auth — Users", () => {
  it("POST /api/users/register creates a new user", async () => {
    const { status, body } = await req("POST", "/api/users/register", {
      body: { email: `test${Date.now()}@ecom.dev`, password: "pass1234", name: "Test User" },
    });
    expect(status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.token).toBeDefined();
    expect(body.data.user.password).toBeUndefined();
    customerToken = body.data.token;
  });

  it("POST /api/users/login with wrong password returns 401", async () => {
    const { status, body } = await req("POST", "/api/users/login", {
      body: { email: "admin@ecom.dev", password: "wrong" },
    });
    expect(status).toBe(401);
    expect(body.success).toBe(false);
  });

  it("POST /api/users/login with correct credentials returns token", async () => {
    const { status, body } = await req("POST", "/api/users/login", {
      body: { email: "admin@ecom.dev", password: "admin123" },
    });
    expect(status).toBe(200);
    expect(body.data.token).toBeDefined();
    adminToken = body.data.token;
  });

  it("GET /api/users/me returns current user", async () => {
    const { status, body } = await req("GET", "/api/users/me", { token: customerToken });
    expect(status).toBe(200);
    expect(body.data.password).toBeUndefined();
  });

  it("GET /api/users/me without token returns 401", async () => {
    const { status } = await req("GET", "/api/users/me");
    expect(status).toBe(401);
  });
});

describe("Products", () => {
  it("GET /api/products lists products (public)", async () => {
    const { status, body } = await req("GET", "/api/products");
    expect(status).toBe(200);
    expect(Array.isArray(body.data.data)).toBe(true);
  });

  it("GET /api/products?category=electronics filters correctly", async () => {
    const { status, body } = await req("GET", "/api/products?category=electronics");
    expect(status).toBe(200);
    body.data.data.forEach((p: any) => expect(p.category).toBe("electronics"));
  });

  it("GET /api/products/categories returns category list", async () => {
    const { status, body } = await req("GET", "/api/products/categories");
    expect(status).toBe(200);
    expect(Array.isArray(body.data)).toBe(true);
  });

  it("POST /api/products creates product (admin)", async () => {
    const { status, body } = await req("POST", "/api/products", {
      token: adminToken,
      body: {
        name: "Integration Test Product",
        description: "Created in test",
        price: 49.99,
        stock: 20,
        category: "test",
      },
    });
    expect(status).toBe(200);
    expect(body.data.name).toBe("Integration Test Product");
    createdProductId = body.data.id;
  });

  it("POST /api/products without admin token returns 403", async () => {
    const { status } = await req("POST", "/api/products", {
      token: customerToken,
      body: { name: "Sneaky", price: 1, stock: 1, category: "x" },
    });
    expect(status).toBe(403);
  });

  it("GET /api/products/:id returns product", async () => {
    const { status, body } = await req("GET", `/api/products/${createdProductId}`);
    expect(status).toBe(200);
    expect(body.data.id).toBe(createdProductId);
  });

  it("PATCH /api/products/:id updates product (admin)", async () => {
    const { status, body } = await req("PATCH", `/api/products/${createdProductId}`, {
      token: adminToken,
      body: { price: 39.99 },
    });
    expect(status).toBe(200);
    expect(body.data.price).toBe(39.99);
  });
});

describe("Cart", () => {
  it("GET /api/cart returns empty cart", async () => {
    const { status, body } = await req("GET", "/api/cart", { token: customerToken });
    expect(status).toBe(200);
    expect(body.data.items).toHaveLength(0);
    expect(body.data.total).toBe(0);
  });

  it("POST /api/cart/items adds a product", async () => {
    const { status, body } = await req("POST", "/api/cart/items", {
      token: customerToken,
      body: { product_id: createdProductId, quantity: 2 },
    });
    expect(status).toBe(200);
    expect(body.data.item_count).toBe(2);
  });

  it("PATCH /api/cart/items/:productId updates quantity", async () => {
    const { status, body } = await req(
      "PATCH",
      `/api/cart/items/${createdProductId}`,
      { token: customerToken, body: { quantity: 3 } }
    );
    expect(status).toBe(200);
    expect(body.data.item_count).toBe(3);
  });

  it("DELETE /api/cart/items/:productId removes item", async () => {
    const { status, body } = await req(
      "DELETE",
      `/api/cart/items/${createdProductId}`,
      { token: customerToken }
    );
    expect(status).toBe(200);
    expect(body.data.items).toHaveLength(0);
  });
});

describe("Orders", () => {
  it("POST /api/orders places an order", async () => {
    const { status, body } = await req("POST", "/api/orders", {
      token: customerToken,
      body: {
        shipping_address: "123 Main Street, Mumbai, MH 400001, India",
        items: [{ product_id: createdProductId, quantity: 1 }],
      },
    });
    expect(status).toBe(200);
    expect(body.data.status).toBe("pending");
    expect(body.data.items).toHaveLength(1);
    createdOrderId = body.data.id;
  });

  it("GET /api/orders/my returns customer orders", async () => {
    const { status, body } = await req("GET", "/api/orders/my", { token: customerToken });
    expect(status).toBe(200);
    expect(body.data.data.length).toBeGreaterThan(0);
  });

  it("GET /api/orders/:id returns the order", async () => {
    const { status, body } = await req(`GET`, `/api/orders/${createdOrderId}`, {
      token: customerToken,
    });
    expect(status).toBe(200);
    expect(body.data.id).toBe(createdOrderId);
  });

  it("PATCH /api/orders/:id/status updates status (admin)", async () => {
    const { status, body } = await req(
      "PATCH",
      `/api/orders/${createdOrderId}/status`,
      { token: adminToken, body: { status: "confirmed" } }
    );
    expect(status).toBe(200);
    expect(body.data.status).toBe("confirmed");
  });

  it("PATCH with invalid transition returns 400", async () => {
    // confirmed → pending is not a valid transition
    const { status } = await req(
      "PATCH",
      `/api/orders/${createdOrderId}/status`,
      { token: adminToken, body: { status: "pending" } }
    );
    expect(status).toBe(400);
  });
});
