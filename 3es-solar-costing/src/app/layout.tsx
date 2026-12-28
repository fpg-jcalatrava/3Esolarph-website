import './style.css';
import {SaveNotification} from '../components/save-notification';
import {RequestLoading} from '../components/request-loading';
export const metadata={title:'3ES Solar Costing',robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}<SaveNotification/><RequestLoading/></body></html>; }
