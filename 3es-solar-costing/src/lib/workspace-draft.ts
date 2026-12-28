/** Browser-tab drafts are scoped to a user and contain only calculator inputs. */
export const draftKey=(userId:string,module:'solar-planner'|'agent-calculator')=>`3es:${userId}:${module}:v1`;
export function readDraft<T>(key:string):T|undefined{try{const raw=sessionStorage.getItem(key);return raw?JSON.parse(raw) as T:undefined}catch{return undefined}}
export function writeDraft(key:string,value:unknown){try{sessionStorage.setItem(key,JSON.stringify(value))}catch{/* Storage is optional; the form still works. */}}
