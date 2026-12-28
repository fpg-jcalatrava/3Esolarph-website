import {describe,expect,it} from 'vitest';
import Database from 'better-sqlite3';
import {readFileSync} from 'node:fs';
describe('inquiry outbox migration',()=>{
 it('is repeatable and preserves existing inquiries',()=>{const db=new Database(':memory:');db.pragma('foreign_keys = ON');db.exec('CREATE TABLE inquiries (reference TEXT PRIMARY KEY, name TEXT NOT NULL); INSERT INTO inquiries VALUES (\'3ES-123456789A\',\'Existing\')');const migration=readFileSync('migrations/004-website-inquiry-outbox.sql','utf8');db.exec(migration);db.exec(migration);db.prepare('INSERT INTO inquiry_outbox(reference,payload_json) VALUES (?,?)').run('3ES-123456789A','{}');expect(db.prepare('SELECT name FROM inquiries').get()).toEqual({name:'Existing'});expect(db.prepare('SELECT state FROM inquiry_outbox').get()).toEqual({state:'pending'});db.close()});
});
