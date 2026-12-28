/** Process-local backstop; production still needs proxy-level rate limiting. */
const buckets=new Map<string,{count:number;until:number}>();
const windowMs=10*60*1000,limit=30,maxBuckets=5000;
export function allowInquiry(key:string,now=Date.now()):boolean{
 let current=buckets.get(key);if(!current||current.until<=now){if(buckets.size>=maxBuckets){for(const [id,bucket] of buckets)if(bucket.until<=now)buckets.delete(id);if(buckets.size>=maxBuckets)return false}current={count:0,until:now+windowMs};buckets.set(key,current)}
 if(current.count>=limit)return false;current.count++;return true;
}
