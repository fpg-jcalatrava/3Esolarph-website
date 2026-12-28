import {describe,expect,it} from 'vitest';
import {groupPrebuiltBaseLines} from '../../src/lib/prebuilt-categories';
import type {PrebuiltComponent} from '../../src/lib/prebuilt-package';
const components:PrebuiltComponent[]=[
 {id:'z',name:'Wire',category:'Cables',unit:'m',priceCentavos:'100',status:'Default'},
 {id:'x',name:'Enclosure',category:'Enclosures',unit:'pc',priceCentavos:'100',status:'Default'},
 {id:'sixkw_battery_lugs',name:'Lugs',category:'Cables',unit:'pc',priceCentavos:'100',status:'Default'},
 {id:'battery',name:'Battery',category:'Batteries',unit:'pc',priceCentavos:'100',status:'Default'},
];
const lines=[{componentId:'z',quantity:'1',optional:false},{componentId:'battery',quantity:'1',optional:true},{componentId:'sixkw_battery_lugs',quantity:'1',optional:false},{componentId:'x',quantity:'2',optional:false},{componentId:'missing',quantity:'1',optional:false}];
describe('pre-built base component grouping',()=>{
 it('uses master pricing categories and sorts them consistently',()=>{const groups=groupPrebuiltBaseLines(lines,components);expect(groups.map(x=>x.category)).toEqual(['Accessories','Cables','Enclosures','Other_Components']);expect(groups[0].items[0].line.componentId).toBe('sixkw_battery_lugs');});
 it('keeps original indices for edits, and separates batteries and panels',()=>{const groups=groupPrebuiltBaseLines(lines,components);expect(groups.flatMap(x=>x.items.map(y=>y.index)).sort()).toEqual([0,2,3,4]);expect(groups.find(x=>x.category==='Other_Components')?.items[0].line.componentId).toBe('missing');});
});
