/** Email acceptance is the recorded delivery milestone, not a read notification. */
export function ecommerceNeedsAction(source:string|undefined,projectId:string|undefined,sentProjectIds:ReadonlySet<string>){return source==='ECOMMERCE'&&Boolean(projectId)&&!sentProjectIds.has(projectId!)}
