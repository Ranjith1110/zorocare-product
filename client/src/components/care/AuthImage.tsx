import { ImageWithFallback } from '../common/service-management/serviceUi';
import { useAuthImage } from './authImageHooks';
import type { Account } from './careApi';

export function AuthImage({role,path,alt,className,version}:{role:Account;path:string|null;alt:string;className?:string;version?:number}) {
    return <ImageWithFallback src={useAuthImage(role,path,version)} alt={alt} className={className} />;
}

