import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";
export const profileViews = sqliteTable("profile_views", {
 profile: text("profile").notNull(), session: text("session").notNull(), createdAt: integer("created_at").notNull()
}, t => [primaryKey({columns:[t.profile,t.session]})]);
