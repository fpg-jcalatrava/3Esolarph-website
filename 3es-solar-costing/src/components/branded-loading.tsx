import {appPath} from '../lib/app-path';
export function BrandedLoading({message='Loading'}:{message?:string}){
 return <div className="branded-loading" role="status" aria-live="polite"><div className="branded-loading-card"><div className="branded-loading-mark"><span className="branded-loading-orbit" aria-hidden="true"/><img src={appPath('/icon.svg')} alt="" width="58" height="58"/></div><strong>{message}</strong><span className="branded-loading-subtitle">3Es Solar Energy Solutions and Services</span></div></div>;
}
