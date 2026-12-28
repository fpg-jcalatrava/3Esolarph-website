'use client';
import type {CommercialFields as Values} from '../lib/commercial-input';
import {CommercialFields} from './commercial-fields';
import {updateCommercialDefaults} from '../app/commercial/actions';
export function CommercialDefaultsForm({values,version,size}:{values:Values;version:number;size?:string}){
 return <form action={updateCommercialDefaults}><input type="hidden" name="size" value={size??'6'}/><input type="hidden" name="version" value={version}/><CommercialFields values={values} showMinimum/><button>Save Commercial Defaults</button></form>;
}
