import {beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({find:vi.fn(),summaries:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('../../src/server/db',()=>({db:{packageTemplate:{findUnique:mocks.find}}}));
vi.mock('../../src/server/package-summaries',()=>({getPackageSummaries:mocks.summaries}));
import {publicOffer,getPublicOfferPreview} from '../../src/server/public-catalog';
import {publicCatalogSchema} from '../../src/lib/public-catalog';
import {GET} from '../../src/app/api/public-catalog/route';
const base={key:'6',kw:6,inverter:'6 kW hybrid inverter',battery:'314 Ah battery',panels:10,batteries:1,batteryAh:314,batteryKwh:16.0768,sameBrand:true,rows:2,strings:2,highlights:[],targetBill:9300,billAfterSolar:129,monthlySavings:9171,paybackYears:3.2,priceCentavos:35000000n};
const snapshot={schemaVersion:1 as const,revision:'98a614b6-c234-4a7d-bcd2-9820a3aa4e11',publishedAt:'2026-12-19T00:00:00.000Z',packages:[publicOffer(base)!]};
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('PUBLIC_CATALOG_TOKEN','a'.repeat(40));mocks.summaries.mockResolvedValue([base]);mocks.find.mockResolvedValue({data:snapshot})});
describe('public catalog',()=>{
 it('exports only an explicit customer-safe offer',()=>{const offer=publicOffer(base)!;expect(offer.priceCentavos).toBe(35000000);expect(offer.batteryKwh).toBe(16.0768);expect(offer).not.toHaveProperty('highlights');expect(offer).not.toHaveProperty('monthlySavings');expect(publicCatalogSchema.safeParse({...snapshot,packages:[{...offer,supplierCost:1}]}).success).toBe(false)});
 it('does not publish incomplete or unpriced offers',()=>{expect(publicOffer({...base,priceCentavos:null})).toBeNull();expect(publicOffer({...base,batteryKwh:null})).toBeNull()});
 it('builds a stable preview hash that changes when pricing changes',async()=>{const first=await getPublicOfferPreview();mocks.summaries.mockResolvedValue([{...base,priceCentavos:36000000n}]);expect((await getPublicOfferPreview()).hash).not.toBe(first.hash)});
 it('requires the private service token',async()=>{expect((await GET(new Request('http://internal/api/public-catalog'))).status).toBe(401);expect(mocks.find).not.toHaveBeenCalled();expect((await GET(new Request('http://internal/api/public-catalog',{headers:{authorization:'Bearer '+('a'.repeat(40))}}))).status).toBe(200)});
 it('does not return a catalog until explicitly published',async()=>{mocks.find.mockResolvedValue(null);expect((await GET(new Request('http://internal/api/public-catalog',{headers:{authorization:'Bearer '+('a'.repeat(40))}}))).status).toBe(404)});
});
