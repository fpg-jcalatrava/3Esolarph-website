/* eslint-disable @typescript-eslint/no-require-imports */
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const readline = require('node:readline/promises');
(async () => {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 14) throw new Error('Set ADMIN_PASSWORD to a unique password of at least 14 characters.');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const email = (await rl.question('Administrator email: ')).trim().toLowerCase();
  rl.close();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Invalid email address.');
  const db = new Database(process.env.DATABASE_PATH || '/app/data/3esolar.db', {fileMustExist: true});
  db.pragma('busy_timeout = 10000');
  const hash = await bcrypt.hash(password, 12);
  db.transaction(() => {
    if (db.prepare('SELECT count(*) AS n FROM admin_users').get().n) throw new Error('An administrator already exists.');
    db.prepare('INSERT INTO admin_users (email,password_hash) VALUES (?,?)').run(email, hash);
  }).immediate();
  db.close();
  console.log('Administrator created.');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
