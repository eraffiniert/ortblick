import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const preferences = sqliteTable('preferences', { userId: text('user_id').primaryKey(), payload: text('payload').notNull(), revision: integer('revision').notNull().default(1), updatedAt: integer('updated_at').notNull() });
export const sourceCache = sqliteTable('source_cache', { key: text('key').primaryKey(), payload: text('payload').notNull(), fetchedAt: integer('fetched_at').notNull(), expiresAt: integer('expires_at').notNull() });
export const pushSubscriptions = sqliteTable('push_subscriptions', { endpoint:text('endpoint').primaryKey(),userId:text('user_id').notNull(),payload:text('payload').notNull(),createdAt:integer('created_at').notNull() });
export const pushLog = sqliteTable('push_log', {id:text('id').primaryKey(),sentAt:integer('sent_at').notNull()});
export const runtimeState = sqliteTable('runtime_state', {key:text('key').primaryKey(),payload:text('payload').notNull(),updatedAt:integer('updated_at').notNull()});
export const integrationSecrets = sqliteTable('integration_secrets', {userId:text('user_id').primaryKey(),payload:text('payload').notNull(),updatedAt:integer('updated_at').notNull()});
