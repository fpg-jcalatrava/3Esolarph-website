import {appPath} from '../lib/app-path';
import Image from 'next/image';
export function BrandLogo(){return <span className="public-brand-logo"><Image src={appPath('/3es-brand-logo-transparent.png')} alt="3Es Solar Energy Solutions and Services" width={2172} height={724} className="public-brand-logo-image" unoptimized priority/></span>}
