/* eslint-disable @typescript-eslint/no-require-imports */
const Database = require('better-sqlite3');
const db = new Database(process.env.DATABASE_PATH || '/app/data/3esolar.db', { readonly: true, fileMustExist: true });
const dest = process.argv[2];
if (!dest || !dest.startsWith('/tmp/3esolar-backup-')) throw new Error('Expected a temporary backup path');
db.backup(dest).then(() => { db.close(); console.log('SQLite online backup completed.'); }).catch(error => { console.error(error.message); process.exitCode = 1; });
