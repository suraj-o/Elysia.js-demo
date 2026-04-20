// tests/setup.ts — runs before every test file
// Sets NODE_ENV=test so logger is silenced and DB uses in-memory SQLite

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = ":memory:";
process.env.JWT_SECRET = "test-secret-32-chars-minimum-xxxx";
process.env.PORT = "3001";
