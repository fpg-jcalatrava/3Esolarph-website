import {describe,it,expect} from 'vitest';
import {spreadsheetText} from '../../src/lib/export-safety';
describe('spreadsheet injection protection',()=>{it('escapes formula-like untrusted text',()=>{for(const text of ['=1+1',' +1','-1','@SUM(A1)','\t=1'])expect(spreadsheetText(text).startsWith("'")).toBe(true);expect(spreadsheetText('Solar panel')).toBe('Solar panel');});});
