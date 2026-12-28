import {comparePricingCategories,pricingCategory,pricingCategoryLabels} from './pricing-categories';
import type {PrebuiltComponent,PrebuiltPackage} from './prebuilt-package';

export const prebuiltCategoryLabel=(category:string)=>pricingCategoryLabels[category]??category.replaceAll('_',' ');
/** Use the same category mapping and ordering as Master Pricing while keeping the original line index. */
export function groupPrebuiltBaseLines(lines:PrebuiltPackage['lines'],components:PrebuiltComponent[]){
 const lookup=new Map(components.map(component=>[component.id,component]));
 const groups=new Map<string,{line:PrebuiltPackage['lines'][number];index:number;component?:PrebuiltComponent}[]>();
 lines.forEach((line,index)=>{const component=lookup.get(line.componentId);if(component&&['Batteries','Solar_Panels'].includes(component.category))return;const category=component?pricingCategory(component.id,component.category):'Other_Components';const entries=groups.get(category)??[];entries.push({line,index,component});groups.set(category,entries)});
 return [...groups.entries()].sort(([a],[b])=>comparePricingCategories(a,b)).map(([category,items])=>({category,label:prebuiltCategoryLabel(category),items}));
}
