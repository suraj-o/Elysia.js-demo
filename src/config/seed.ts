import { runMigrations } from "./database";
import { getDb } from "./database";

async function seed() {
  runMigrations();
  const db = getDb();

  console.log("🌱 Seeding database...");

  // Admin user
  const adminPw = await Bun.password.hash("admin123");
  db.run(
    `INSERT OR IGNORE INTO users (id, email, password, name, role)
     VALUES ('admin-001', 'admin@ecom.dev', ?, 'Admin User', 'admin')`,
    [adminPw]
  );

  // Customer user
  const custPw = await Bun.password.hash("customer123");
  db.run(
    `INSERT OR IGNORE INTO users (id, email, password, name, role)
     VALUES ('cust-001', 'customer@ecom.dev', ?, 'John Doe', 'customer')`,
    [custPw]
  );

  // Products
  const products = [
    { id: "prod-001", name: "Wireless Headphones", description: "Noise-cancelling over-ear headphones", price: 149.99, stock: 50, category: "electronics", image_url: "https://placehold.co/400x400?text=Headphones" },
    { id: "prod-002", name: "Mechanical Keyboard", description: "TKL mechanical keyboard with RGB", price: 89.99, stock: 30, category: "electronics", image_url: "https://placehold.co/400x400?text=Keyboard" },
    { id: "prod-003", name: "Running Shoes", description: "Lightweight breathable running shoes", price: 79.99, stock: 100, category: "footwear", image_url: "https://placehold.co/400x400?text=Shoes" },
    { id: "prod-004", name: "Coffee Maker", description: "12-cup programmable coffee maker", price: 59.99, stock: 25, category: "kitchen", image_url: "https://placehold.co/400x400?text=Coffee" },
    { id: "prod-005", name: "Yoga Mat", description: "Non-slip 6mm thick yoga mat", price: 29.99, stock: 75, category: "sports", image_url: "https://placehold.co/400x400?text=Yoga" },
  ];

  for (const p of products) {
    db.run(
      `INSERT OR IGNORE INTO products (id, name, description, price, stock, category, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [p.id, p.name, p.description, p.price, p.stock, p.category, p.image_url]
    );
  }

  console.log("✅ Seed complete");
  console.log("   Admin:    admin@ecom.dev    / admin123");
  console.log("   Customer: customer@ecom.dev / customer123");
  process.exit(0);
}

seed();
