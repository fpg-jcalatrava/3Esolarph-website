'use client';
import {useState} from 'react';
import {requiresAlternativeBatteryApproval} from '../lib/approval';
import {WarrantySelect} from './warranty-select';
export function BatteryReviewFields({inverterBrand,initialBrand,initialModel,initialAh,initialVoltage,showWarranty=true,requireBrandApproval=true}:{showWarranty?:boolean;requireBrandApproval?:boolean;inverterBrand:string;initialBrand:string;initialModel:string;initialAh?:number;initialVoltage?:number}){
 const [brand,setBrand]=useState(initialBrand);
 const alternative=Boolean(brand.trim()&&inverterBrand.trim()&&requiresAlternativeBatteryApproval(inverterBrand,brand));
 return <><label>Battery brand<input name="batteryBrand" value={brand} onChange={event=>setBrand(event.target.value)} maxLength={80} required/></label><label>Confirmed battery model<input name="batteryModel" maxLength={80} defaultValue={initialModel} required/></label><label>Battery capacity (Ah)<input type="number" name="batteryAh" min="0.01" step="0.01" defaultValue={initialAh} required/></label><label>Battery voltage (V)<input type="number" name="batteryVoltage" min="0.01" step="0.01" defaultValue={initialVoltage} required/></label>{showWarranty&&<WarrantySelect name="batteryWarranty" label="Battery warranty" defaultYears={10}/>}{requireBrandApproval&&alternative&&<label className="review-check"><input type="checkbox" name="alternativeApproval" required/><span>I approve the selected battery brand for this inverter.</span></label>}</>;
}
