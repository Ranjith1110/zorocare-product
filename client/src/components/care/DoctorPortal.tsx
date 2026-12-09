import { activationCodeRule, checkFields, emailRule, passwordRule } from '../../../../server/src/care/validationRules';
import { useFormValidation } from './formValidation';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import Button from '../common/Button';
import MobileAppNav from '../common/MobileAppNav';
import ThemeSelector from '../common/ThemeSelector';
import GuidedTourLauncher from '../common/guided-tour/GuidedTourLauncher';
import { useRegisterTourNav } from '../common/guided-tour/useRegisterTourNav';
import { care, formatDate } from './careApi';
import { Badge, Field, Metrics, Notice } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import type { Doctor } from './careTypes';
import { ConsultationList, PrescriptionHistory } from './ConsultationList';

const links=[
    {name:'Dashboard',path:'/doctor/dashboard'},
    {name:'Consultations',path:'/doctor/consultations'},
    {name:'Prescriptions',path:'/doctor/prescriptions'},
    {name:'Profile',path:'/doctor/profile'},
];
const paths=links.map(link=>link.path);

export function DoctorLogin() {
    const navigate=useNavigate();
    const [code]=useState(()=>new URLSearchParams(window.location.hash.slice(1)).get('activate')??'');
    const [activate,setActivate]=useState(!!code);
    const [done,setDone]=useState(false);
    const action=useCareAction();
    const validation=useFormValidation();
    async function submit(e:FormEvent<HTMLFormElement>){
        e.preventDefault();
        const fields=new FormData(e.currentTarget);
        if(!validation.check(()=>checkFields(activate?{code:activationCodeRule,password:passwordRule(true)}:
            {email:emailRule,password:passwordRule(false)},Object.fromEntries(fields))))return;
        if(activate){
            const result=await action.run(()=>care('doctor','/auth/activate',{method:'POST',body:{code:fields.get('code'),password:fields.get('password')}}),undefined,validation.report);
            if(result){history.replaceState(null,'','/doctor-login');setActivate(false);setDone(true);}
            return;
        }
        const result=await action.run(()=>care<{token:string;user:{id:number;name:string;email:string}}>('doctor','/auth/login',{
            method:'POST',body:{email:fields.get('email'),password:fields.get('password')},
        }),undefined,validation.report);
        if(!result)return;
        sessionStorage.setItem('doctor_token',result.token);
        sessionStorage.setItem('doctor_user',JSON.stringify(result.user));
        localStorage.setItem('doctor_auth','true');
        navigate('/doctor/dashboard',{replace:true});
    }
    return <main className="grid min-h-dvh place-items-center bg-canvas p-4">
        <div className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-5">
            <Link to="/"><img src="/logo-stright.png" alt="ZoroCare" className="h-9 w-auto" /></Link>
            <h1 className="font-heading text-xl font-bold">{activate?'Set your doctor password':'Doctor sign in'}</h1>
            <Notice error={validation.general||(action.notice?.error?action.notice.text:undefined)} text={done?'Password set. Sign in to open your workspace.':undefined}/>
            <form key={activate?'activate':'login'} noValidate className="grid gap-3" onSubmit={e=>void submit(e)}>
                {activate?<Field label="Activation code" {...validation.field('code',activationCodeRule)} defaultValue={code} required autoComplete="off"/>:
                    <Field label="Email" {...validation.field('email',emailRule)} type="email" required autoComplete="username"/>}
                <Field label="Password" {...validation.field('password',passwordRule(activate))} type="password" required
                    autoComplete={activate?'new-password':'current-password'}/>
                <Button type="submit" disabled={action.busy}>{action.busy?'Submitting…':activate?'Set password':'Sign in'}</Button>
            </form>
            <Button variant="neutral" onClick={()=>{validation.check(()=>{});setActivate(v=>!v);}}>{activate?'Return to sign in':'Use an activation code'}</Button>
        </div>
    </main>;
}

export function DoctorLayout() {
    const [more,setMore]=useState(false);
    const [account,setAccount]=useState(false);
    const profile=useCare<Doctor>('doctor','/profile',15000);
    const navigate=useNavigate();
    useRegisterTourNav(profile.data?paths:[]);
    const action=useCareAction();
    function logout(){
        sessionStorage.removeItem('doctor_token');
        sessionStorage.removeItem('doctor_user');
        localStorage.removeItem('doctor_auth');
        navigate('/doctor-login',{replace:true});
    }
    return <div className="min-h-dvh bg-canvas text-fg">
        <div className="mx-auto flex min-h-dvh w-full max-w-[1600px] flex-col">
            <header className="zc-appbar sticky top-0 z-30 flex min-h-14 items-center justify-between gap-3 border-b border-line bg-surface px-4 lg:px-8">
                <Link to="/doctor/dashboard" aria-label="ZoroCare Doctor dashboard"><img src="/logo-stright.png" alt="ZoroCare" className="h-8 w-auto"/></Link>
                <nav data-tour="nav-desktop" aria-label="Doctor workspace" className="hidden flex-1 items-center justify-center gap-2 lg:flex">
                    {links.map(link=><NavLink key={link.path} to={link.path} className={({isActive})=>'rounded-lg px-3 py-2 text-sm font-semibold '+(isActive?'bg-brand-soft text-brand':'text-fg-muted hover:bg-surface-2')}>
                        {link.name}</NavLink>)}
                </nav>
                <div className="relative flex items-center gap-2">
                    {profile.data&&<Button variant="secondary" disabled={action.busy} onClick={async()=>{
                        const updated=await action.run(()=>care('doctor','/profile/availability',{method:'PUT',body:{available:!profile.data?.available}}));
                        if(updated)profile.reload();
                    }}>{profile.data.available?'Go unavailable':'Go available'}</Button>}
                    <Button data-tour="account-menu" variant="neutral" className="hidden lg:inline-flex" aria-expanded={account} onClick={()=>setAccount(v=>!v)}>Account</Button>
                    {account&&<div className="absolute right-0 top-full hidden w-56 space-y-2 rounded-lg border border-line bg-surface p-2 shadow lg:block">
                        <ThemeSelector/><GuidedTourLauncher variant="menu" onActivate={()=>setAccount(false)}/>
                        <Button variant="neutral" onClick={logout}>Sign out</Button>
                    </div>}
                </div>
            </header>
            <main className="zc-main flex-1 space-y-3 p-4 sm:p-6 lg:p-8">
                <Notice loading={profile.loading} error={profile.error||(action.notice?.error?action.notice.text:undefined)}/>
                {profile.error&&<Button variant="neutral" onClick={logout}>Return to sign in</Button>}
                {profile.data&&<Outlet context={profile.data}/>}
            </main>
            {profile.data&&<MobileAppNav links={links} primaryPaths={paths} accountName={profile.data.name} accountDetail={profile.data.email}
                open={more} onOpenChange={setMore} onLogout={logout}/>}
        </div>
    </div>;
}

export function DoctorOverview() {
    const summary=useCare<Record<string,number>>('doctor','/consultations/summary',6000);
    const fields=[['today','Today'],['pending','Pending requests'],['accepted','Accepted'],
        ['in_progress','In progress'],['completed','Completed'],['generated','Prescriptions generated'],['prescription_pending','Prescriptions pending']];
    return <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-heading text-xl font-bold">Doctor dashboard</h1>
            <Link className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-brand" to="/doctor/prescriptions">Review prescriptions</Link>
        </div>
        <Notice error={summary.error} loading={summary.loading}/>
        {summary.data&&<div data-tour="doctor-metrics"><Metrics items={fields.map(([key,name])=>({name,value:summary.data?.[key]??0}))}/></div>}
        <section data-tour="doctor-requests" className="space-y-2"><h2 className="font-semibold">Incoming requests</h2>
            <ConsultationList role="doctor" compact refresh initialStatus="pending"/></section>
        <section className="space-y-2"><h2 className="font-semibold">Recent consultations</h2><ConsultationList role="doctor" compact refresh/></section>
    </div>;
}
export function DoctorConsultations() {
    return <div className="space-y-4"><h1 className="font-heading text-xl font-bold">Consultations</h1>
        <div data-tour="doctor-consultations"><ConsultationList role="doctor" refresh/></div></div>;
}
export function DoctorPrescriptions() {
    return <div className="space-y-4"><h1 className="font-heading text-xl font-bold">Prescriptions</h1>
        <section className="space-y-2"><h2 className="font-semibold">Consultations awaiting a prescription</h2><ConsultationList role="doctor" initialStatus="completed"/></section>
        <section className="space-y-2" data-tour="doctor-prescriptions"><h2 className="font-semibold">Drafts and issued prescriptions</h2><PrescriptionHistory role="doctor"/></section>
    </div>;
}
export function DoctorProfile() {
    const profile=useCare<Doctor>('doctor','/profile');
    const doctor=profile.data;
    return <section data-tour="doctor-profile" className="space-y-4">
        <h1 className="font-heading text-xl font-bold">Doctor profile</h1>
        <Notice error={profile.error} loading={profile.loading}/>
        {doctor&&<div className="space-y-3 rounded-lg border border-line bg-surface p-4">
            <div className="flex gap-2"><Badge value={doctor.verified_at?'verified':'unverified'}/><Badge value={doctor.active?'active':'inactive'}/></div>
            <dl className="grid gap-3 sm:grid-cols-2">{[['Name',doctor.name],['Email',doctor.email],['Mobile',doctor.mobile],
                ['Specialization',doctor.specialty],['Registration',doctor.registration],['Verified',formatDate(doctor.verified_at)]].map(([key,value])=>
                <div className="min-w-0" key={key}><dt className="text-xs text-fg-muted">{key}</dt><dd className="break-words text-sm">{value}</dd></div>)}</dl>
        </div>}
    </section>;
}
