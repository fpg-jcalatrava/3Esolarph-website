-- Remove legacy public-site authentication only; preserve all other data.
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS admin_users;
