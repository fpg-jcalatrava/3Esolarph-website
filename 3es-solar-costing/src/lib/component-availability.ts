/** Only explicit model uncertainty hides an item; missing prices and provisional string limits are separate. */
export function hasUnconfirmedModel(component:{name:string;model?:unknown}):boolean {
 const value=[component.name,typeof component.model==='string'?component.model:''].join(' ');
 return /\bmodel\s*(?:is\s*)?(?:unconfirmed|pending|unknown|unspecified|not\s+(?:confirmed|specified))\b|\b(?:unconfirmed|pending|unknown|unspecified)\s+model\b/i.test(value);
}
