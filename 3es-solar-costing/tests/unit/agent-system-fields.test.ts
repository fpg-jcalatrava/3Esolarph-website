import {describe,it,expect,vi} from 'vitest';
import * as React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
vi.stubGlobal('React',React);
import {SystemFields} from '../../src/components/system-fields';
const props={agentBatterySelection:true,inverters:[{id:'inv6',name:'Deye Inverter',kw:6,brand:'Deye',type:'Hybrid'}],presets:[],initial:{inverter:'inv6',panels:'10',rows:'2',strings:'2',batteries:'1'},initialPackage:'6',availablePackages:['6'],packageConfigurations:{'6':{panels:10,rows:2,strings:2,batteries:1}},batteryChoices:[{id:'a',name:'Deye A',brand:'Deye'},{id:'b',name:'Deye B',brand:'Deye'},{id:'x',name:'Other Battery',brand:'Other'}],initialBatteryId:'a'};
describe('agent system fields',()=>{
 it('defaults to hybrid and hides grid-tied inverters while grid-tied costing is unavailable',()=>{const html=renderToStaticMarkup(React.createElement(SystemFields,{...props,inverters:[...props.inverters,{id:'grid',name:'Grid-tied model',kw:6,brand:'GoodWe',type:'Grid-tied'}]}));expect(html).toMatch(/checked="" value="Hybrid"/);expect(html).toMatch(/disabled="" name="systemType" value="Grid-tied"/);expect(html).toContain('Deye Inverter');expect(html).not.toContain('Grid-tied model');});
 it('allows choosing the supported battery options without showing unrelated brands or costs',()=>{const html=renderToStaticMarkup(React.createElement(SystemFields,props));expect(html).toContain('Deye A');expect(html).toContain('Deye B');expect(html).not.toContain('Other Battery');expect(html).not.toContain('Price pending');expect(html).not.toContain('markup');});
});
