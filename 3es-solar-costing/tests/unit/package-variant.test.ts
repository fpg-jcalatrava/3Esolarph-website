import {describe,it,expect} from 'vitest';
import {catalogForInverter,sixKwStartingRows,isItemizedHybrid} from '../../src/lib/six-kw-itemized';
import type {Catalog} from '../../src/lib/costing';

describe('10 kW package variants',()=>{
 const catalog:Catalog={components:[{id:'ten',name:'10 kW',category:'Inverters',unit:'unit',kw:10,type:'Hybrid'},{id:'six',name:'6 kW',category:'Inverters',unit:'unit',kw:6,type:'Hybrid'}],prices:[{id:'standard',price:100,status:'Estimated'},{id:'plus',price:250,status:'Estimated'}],itemizedDefaults10:{sixkw_dc_breaker:{masterId:'standard',qty:'2'}},itemizedDefaults10Plus:{sixkw_dc_breaker:{masterId:'plus',qty:'3'}}};
 it('loads distinct linked component costs and quantities for 10 kW+',()=>{
  const standard=sixKwStartingRows(catalogForInverter(catalog,'ten'),'ten').find(x=>x.id==='sixkw_dc_breaker');
  const plus=sixKwStartingRows(catalogForInverter(catalog,'ten','10plus'),'ten').find(x=>x.id==='sixkw_dc_breaker');
  expect(standard).toMatchObject({qty:'2',price:'100'});expect(plus).toMatchObject({qty:'3',price:'250'});
 });
 it('uses the configured materials for a newly configured 12 kW hybrid',()=>{const extended:Catalog={...catalog,components:[...catalog.components,{id:'twelve',name:'12 kW',category:'Inverters',unit:'unit',kw:12,type:'Hybrid'}],packageDefaults:{'12':{sixkw_dc_breaker:{masterId:'plus',qty:'4'}}}};expect(isItemizedHybrid(extended,'twelve')).toBe(true);expect(sixKwStartingRows(catalogForInverter(extended,'twelve','12'),'twelve').find(x=>x.id==='sixkw_dc_breaker')).toMatchObject({qty:'4',price:'250'});});
 it('rejects 10 kW+ with an incompatible inverter',()=>expect(()=>catalogForInverter(catalog,'six','10plus')).toThrow());
});
