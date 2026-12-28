CREATE TABLE limits (name TEXT PRIMARY KEY, used INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE sessions (owner TEXT PRIMARY KEY, data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE orders (id TEXT PRIMARY KEY, owner TEXT NOT NULL, cart TEXT NOT NULL, amount INTEGER NOT NULL, stamp INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX order_owner ON orders (owner,stamp);
--> statement-breakpoint
CREATE TABLE listings (id TEXT PRIMARY KEY, seller TEXT NOT NULL, title TEXT NOT NULL, details TEXT NOT NULL, price INTEGER NOT NULL, photo INTEGER NOT NULL, sold INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX listing_owner ON listings(seller);
--> statement-breakpoint
CREATE TABLE notes (id TEXT PRIMARY KEY, product TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE, buyer TEXT NOT NULL, message TEXT NOT NULL, reply TEXT NOT NULL DEFAULT '', UNIQUE(product,buyer));
--> statement-breakpoint
CREATE TABLE videos (id TEXT PRIMARY KEY, expires INTEGER NOT NULL, items TEXT NOT NULL);
