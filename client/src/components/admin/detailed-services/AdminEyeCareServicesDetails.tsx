import React, { useState } from 'react';
import type { FC, ReactNode } from 'react';
import {
    FiEye, FiTrendingUp, FiSearch,
    FiFilter, FiDownload, FiEdit2, FiMoreVertical,
    FiPlus, FiExternalLink, FiCheckCircle,
    FiUploadCloud, FiClock, FiArrowLeft, FiArrowUpRight, FiCalendar, FiMapPin
} from 'react-icons/fi';
import { BiChevronDown } from 'react-icons/bi';

import Button from '../../common/Button';
import Input from '../../common/Input';
import ToggleSwitch from '../../common/ToggleSwitch';
import type { ServiceData } from '../AdminManageServiceDetails';

interface Props {
    service: ServiceData;
}

interface KPI {
    title: string;
    value: string;
    trend: string;
    icon: ReactNode;
    color: string;
    bg: string;
}

interface EyePartner {
    id: number;
    name: string;
    location: string;
    services: string;
    vendorPrice: string;
    salePrice: string;
    active: boolean;
    img: string;
}

interface EyeRequest {
    id: string;
    patient: string;
    clinic: string;
    slot: string;
    type: string;
    status: string;
}

interface EyeHistory {
    id: string;
    date: string;
    patient: string;
    clinic: string;
    treatment: string;
    userType: string;
}

const AdminEyeCareServicesDetails: FC<Props> = ({ service }) => {
    const [activeTab, setActiveTab] = useState<string>('Overview');
    const [isAddingPartner, setIsAddingPartner] = useState<boolean>(false);

    const [partnersList, setPartnersList] = useState<EyePartner[]>([
        { id: 1, name: 'Apollo Eye Clinic', location: 'Bengaluru, KA', services: 'Cataract, Lasik, Glaucoma, General Checkup', vendorPrice: '₹1,200/Avg', salePrice: '₹1,600/Avg', active: true, img: 'https://images.unsplash.com/photo-1581594693702-fbdc51b2763b?w=400' },
        { id: 2, name: 'Vasan Eye Care', location: 'Chennai, TN', services: 'General Checkup, Retina, Cornea', vendorPrice: '₹900/Avg', salePrice: '₹1,300/Avg', active: true, img: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400' },
        { id: 3, name: 'Centre for Sight', location: 'Delhi, DL', services: 'Lasik, Pediatric Ophthalmology', vendorPrice: '₹2,500/Avg', salePrice: '₹3,200/Avg', active: false, img: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=400' },
    ]);

    const [requestsList, setRequestsList] = useState<EyeRequest[]>([
        { id: 'EYE-REQ-001', patient: 'Ravi Kumar', clinic: 'Apollo Eye Clinic', slot: 'Today, 04:30 PM', type: 'Lasik Consult', status: 'Pending' },
        { id: 'EYE-REQ-002', patient: 'Sneha Sharma', clinic: 'Vasan Eye Care', slot: 'Tomorrow, 10:00 AM', type: 'General Checkup', status: 'Pending' },
        { id: 'EYE-REQ-003', patient: 'Amit Patel', clinic: 'Apollo Eye Clinic', slot: 'Today, 02:15 PM', type: 'Cataract Screening', status: 'Approved' },
    ]);

    const detailKpis: KPI[] = [
        { title: 'Clinic Partners', value: partnersList.length.toString(), trend: '+3', icon: <FiMapPin />, color: 'text-purple-600', bg: 'bg-purple-50' },
        { title: 'Appointments (This Month)', value: '1,285', trend: '+14%', icon: <FiCalendar />, color: 'text-purple-600', bg: 'bg-purple-50' },
        { title: 'Pending Requests', value: requestsList.filter(r => r.status === 'Pending').length.toString(), trend: '-2%', icon: <FiClock />, color: 'text-orange-500', bg: 'bg-orange-50' },
        { title: 'Revenue Generated', value: '₹14.2 L', trend: '+16%', icon: <FiTrendingUp />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    ];

    const tabs: string[] = ['Overview', 'Eye Clinic Partner', 'Eye Request', 'History', 'Settings'];

    const handleCreatePartner = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        const formData = new FormData(e.currentTarget);
        const newPartner: EyePartner = {
            id: Date.now(),
            name: formData.get('clinicName') as string,
            location: formData.get('location') as string,
            services: formData.get('services') as string,
            vendorPrice: `₹${formData.get('vendorPrice')}/Avg`,
            salePrice: `₹${formData.get('salePrice')}/Avg`,
            active: true,
            img: 'https://images.unsplash.com/photo-1581594693702-fbdc51b2763b?w=400'
        };

        setPartnersList([newPartner, ...partnersList]);
        setIsAddingPartner(false);
    };

    const handleApproveRequest = (id: string) => {
        setRequestsList(requestsList.map(req => 
            req.id === id ? { ...req, status: 'Approved' } : req
        ));
    };

    const renderOverview = () => (
        <div className="p-4 md:p-4 grid grid-cols-1 md:grid-cols-2 gap-4 bg-app-subtle/30 animate-in fade-in duration-300">
            <div className="bg-app-surface p-4 rounded-lg border border-app-divider shadow-sm flex flex-col min-h-[250px]">
                <div className="flex items-center justify-between mb-4">
                    <h4 className="text-[13px] font-bold text-app-text">Appointments Trend</h4>
                    <span className="text-[11px] font-semibold text-app-muted flex items-center gap-1 bg-app-subtle px-2 py-1 rounded">Last 6 Months <BiChevronDown /></span>
                </div>
                <div className="flex-1 relative w-full mt-2">
                    <div className="absolute left-0 top-0 bottom-6 flex flex-col justify-between text-[9px] text-app-muted font-semibold">
                        <span>400</span><span>200</span><span>0</span>
                    </div>
                    <div className="absolute left-6 right-0 top-0 bottom-6">
                        <svg viewBox="0 0 100 40" className="w-full h-full" preserveAspectRatio="none">
                            <defs>
                                <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#9333ea" stopOpacity="0.2" />
                                    <stop offset="100%" stopColor="#9333ea" stopOpacity="0" />
                                </linearGradient>
                            </defs>
                            <path d="M0,35 Q15,15 25,20 T50,10 T75,25 T100,5 L100,40 L0,40 Z" fill="url(#purpleGradient)" />
                            <path d="M0,35 Q15,15 25,20 T50,10 T75,25 T100,5" fill="none" stroke="#9333ea" strokeWidth="1.5" />
                        </svg>
                    </div>
                </div>
            </div>
            <div className="bg-app-surface p-4 rounded-lg border border-app-divider shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-4">
                    <h4 className="text-[13px] font-bold text-app-text">Top Requested Services</h4>
                    <span className="text-[11px] font-semibold text-app-muted flex items-center gap-1 bg-app-subtle px-2 py-1 rounded">This Month <BiChevronDown /></span>
                </div>
                <div className="flex-1 space-y-4 mt-2">
                    {[
                        { name: 'General Eye Checkup', val: 80, count: '540' },
                        { name: 'Cataract Screening', val: 65, count: '310' },
                        { name: 'LASIK Consultation', val: 45, count: '240' },
                        { name: 'Glaucoma Test', val: 30, count: '195' }
                    ].map((serv, i) => (
                        <div key={i} className="flex items-center gap-3">
                            <span className="text-[11px] font-bold text-app-secondary w-44 truncate">{serv.name}</span>
                            <div className="flex-1 h-2 bg-app-subtle rounded-full overflow-hidden">
                                <div className="h-full bg-purple-600 rounded-full" style={{ width: `${serv.val}%` }}></div>
                            </div>
                            <span className="text-[10px] font-bold text-app-text w-12 text-right">{serv.count}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    const renderPartners = () => {
        if (isAddingPartner) {
            return (
                <div className="p-4 md:p-4 animate-in fade-in duration-300 max-w-4xl mx-auto">
                    <div className="flex items-center gap-3 border-b border-app-divider pb-5 mb-5">
                        <Button variant="neutral" className="!p-2" onClick={() => setIsAddingPartner(false)} icon={<FiArrowLeft className="w-4 h-4" />}>
                            {null}
                        </Button>
                        <div>
                            <h3 className="font-bold text-app-text text-[18px]">Onboard Eye Clinic Partner</h3>
                            <p className="text-[12px] text-app-muted font-medium mt-0.5">Add a new clinic, list provided services, and configure pricing margins</p>
                        </div>
                    </div>

                    <form onSubmit={handleCreatePartner} className="space-y-4">
                        <div className="bg-app-surface border border-app-border rounded-lg p-4 space-y-4 shadow-sm">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2">
                                    <Input 
                                        label="Clinic Name" 
                                        required 
                                        name="clinicName" 
                                        placeholder="e.g., Apollo Eye Clinic" 
                                        theme="purple" 
                                    />
                                </div>
                                <div className="space-y-1.5 md:col-span-2">
                                    <label className="text-[12px] font-bold text-app-secondary">Services Provided (Comma separated) <span className="text-red-500">*</span></label>
                                    <textarea required name="services" rows={2} placeholder="e.g., Cataract, Lasik, Glaucoma, General Checkup..." className="w-full bg-app-subtle border border-app-border text-app-text text-[13px] rounded-xl px-4 py-2.5 focus:bg-app-surface focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 outline-none transition-all placeholder-app-muted resize-none" />
                                </div>
                                <Input 
                                    label="Vendor Price (Average ₹)" 
                                    required 
                                    name="vendorPrice" 
                                    type="number" 
                                    placeholder="Cost to platform" 
                                    theme="purple" 
                                />
                                <Input 
                                    label="Sale Price (Average ₹)" 
                                    required 
                                    name="salePrice" 
                                    type="number" 
                                    placeholder="Cost to patient" 
                                    theme="purple" 
                                />
                                <div className="md:col-span-2">
                                    <Input 
                                        label="Clinic Location" 
                                        required 
                                        name="location" 
                                        placeholder="City, State" 
                                        theme="purple" 
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="bg-app-subtle border-2 border-dashed border-app-border rounded-lg p-4 flex flex-col items-center justify-center text-center hover:bg-purple-50/50 hover:border-purple-500/50 transition-colors cursor-pointer group">
                            <div className="w-14 h-14 bg-app-surface rounded-full flex items-center justify-center shadow-sm mb-3 group-hover:scale-110 transition-transform">
                                <FiUploadCloud className="w-6 h-6 text-purple-600" />
                            </div>
                            <h3 className="text-[15px] font-bold text-app-text mb-1">Upload Clinic Image</h3>
                            <p className="text-[12px] text-app-muted font-medium mb-4">High resolution image (16:9 ratio recommended)</p>
                            <Button variant="secondary" className="!text-purple-600 !border-purple-200 hover:!bg-purple-50 pointer-events-none">Browse Files</Button>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button 
                                type="submit"
                                variant="primary" 
                                className="!bg-purple-600 hover:!bg-purple-700 w-full sm:w-auto" 
                                icon={<FiCheckCircle />}
                            >
                                Submit & Add Partner
                            </Button>
                        </div>
                    </form>
                </div>
            );
        }

        return (
            <div className="p-4 animate-in fade-in duration-300">
                <div className="flex flex-col sm:flex-row justify-between gap-4 mb-5">
                    <div className="w-full sm:w-80">
                        <Input 
                            iconLeft={<FiSearch className="w-4 h-4 text-app-muted" />}
                            placeholder="Search clinics..." 
                            theme="purple" 
                        />
                    </div>
                    <Button 
                        variant="primary" 
                        className="!bg-purple-600 hover:!bg-purple-700 w-full sm:w-auto" 
                        icon={<FiPlus />}
                        onClick={() => setIsAddingPartner(true)}
                    >
                        Add Eye Clinic
                    </Button>
                </div>
                <div role="region" tabIndex={0} aria-label="Scrollable records" className="w-full overflow-x-auto border border-app-divider rounded-lg scroll-smooth   [scrollbar-width:thin]">
                    <table className="w-full text-left border-collapse min-w-[950px]">
                        <thead>
                            <tr className="bg-app-subtle/50 border-b border-app-divider">
                                <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider">Clinic Details</th>
                                <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider">Location</th>
                                <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider">Services Provided</th>
                                <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider">Pricing Margin</th>
                                <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider text-center">Status</th>
                                <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app-divider">
                            {partnersList.map((p, i) => (
                                <tr key={i} className="hover:bg-app-subtle/50 transition-colors">
                                    <td className="px-4 py-4">
                                        <div className="flex items-center gap-3">
                                            <img src={p.img} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-app-border" />
                                            <span className="text-[13px] font-bold text-app-text">{p.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 text-[12px] font-medium text-app-secondary flex items-center gap-1.5 mt-2.5"><FiMapPin className="text-app-muted shrink-0"/> {p.location}</td>
                                    <td className="px-4 py-4 text-[12px] font-medium text-app-secondary max-w-xs truncate" title={p.services}>{p.services}</td>
                                    <td className="px-4 py-4">
                                        <div className="text-[11px] text-app-muted">Vendor: <span className="font-bold text-app-text">{p.vendorPrice}</span></div>
                                        <div className="text-[11px] text-app-muted">Sale: <span className="font-bold text-purple-600">{p.salePrice}</span></div>
                                    </td>
                                    <td className="px-4 py-4 text-center">
                                        <ToggleSwitch defaultChecked={p.active} theme="purple" />
                                    </td>
                                    <td className="px-4 py-4 text-center">
                                        <Button variant="neutral" className="!p-1.5 text-app-muted hover:text-purple-600 inline-flex" icon={<FiEdit2 className="w-4 h-4" />}>{null}</Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };

    const renderRequests = () => (
        <div className="p-4 animate-in fade-in duration-300">
            <div className="flex justify-between items-center mb-4">
                <div className="w-full sm:w-[300px]">
                    <Input 
                        iconLeft={<FiSearch className="w-4 h-4 text-app-muted" />}
                        placeholder="Search requests..." 
                        theme="purple" 
                    />
                </div>
                <Button variant="neutral" icon={<FiFilter />}>Filter Live</Button>
            </div>
            <div role="region" tabIndex={0} aria-label="Scrollable records" className="w-full overflow-x-auto border border-app-divider rounded-lg scroll-smooth   [scrollbar-width:thin]">
                <table className="w-full text-left border-collapse min-w-[900px]">
                    <thead>
                        <tr className="bg-app-subtle/50 border-b border-app-divider">
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase">Req ID</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase">Patient Name</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase">Selected Clinic</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase">Treatment Type</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase">Requested Slot</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase">Status</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app-divider">
                        {requestsList.map((req, i) => (
                            <tr key={i} className="hover:bg-app-subtle/50 transition-colors">
                                <td className="px-4 py-4 text-[12px] font-bold text-purple-600">{req.id}</td>
                                <td className="px-4 py-4 text-[13px] font-bold text-app-text">{req.patient}</td>
                                <td className="px-4 py-4 text-[12px] font-medium text-app-secondary flex items-center gap-1.5 mt-0.5"><FiMapPin className="text-app-muted shrink-0"/> {req.clinic}</td>
                                <td className="px-4 py-4 text-[12px] font-bold text-app-text">{req.type}</td>
                                <td className="px-4 py-4 text-[12px] font-medium text-app-secondary">{req.slot}</td>
                                <td className="px-4 py-4">
                                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide ${req.status === 'Approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                                        {req.status}
                                    </span>
                                </td>
                                <td className="px-4 py-4 text-center">
                                    {req.status === 'Pending' ? (
                                        <Button 
                                            variant="primary" 
                                            className="!bg-purple-600 hover:!bg-purple-700 !px-3 !py-1.5 !text-[11px]" 
                                            onClick={() => handleApproveRequest(req.id)}
                                        >
                                            Approve
                                        </Button>
                                    ) : (
                                        <span className="text-[11px] font-bold text-emerald-600 flex items-center justify-center gap-1">
                                            <FiCheckCircle /> Confirmed
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    const mockHistory: EyeHistory[] = [
        { id: 'CHK-EYE-881', date: '15 May 2024', patient: 'Rahul Gupta', clinic: 'Vasan Eye Care', treatment: 'General Checkup', userType: 'Corporate' },
        { id: 'CHK-EYE-882', date: '12 May 2024', patient: 'Priya Sharma', clinic: 'Apollo Eye Clinic', treatment: 'Lasik Follow-up', userType: 'Insurance' },
        { id: 'CHK-EYE-883', date: '05 May 2024', patient: 'Amit Patel', clinic: 'Centre for Sight', treatment: 'Cataract Screening', userType: 'Individual' },
    ];

    const renderHistory = () => (
        <div className="p-4 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-4 border-b border-app-divider pb-5">
                <h3 className="font-bold text-app-text text-[15px]">Completed Eye Checkups</h3>
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 border border-app-border rounded-xl px-3 py-1.5 bg-app-surface shadow-sm">
                        <FiCalendar className="w-3.5 h-3.5 text-app-muted" />
                        <span className="text-[11px] font-semibold text-app-secondary">From: 01 May 2024</span>
                        <span className="text-app-muted mx-1">|</span>
                        <span className="text-[11px] font-semibold text-app-secondary">To: 31 May 2024</span>
                    </div>
                    <Button variant="neutral" icon={<FiFilter />}>Filter</Button>
                    <Button variant="neutral" icon={<FiDownload />}>Export</Button>
                </div>
            </div>
            <div role="region" tabIndex={0} aria-label="Scrollable records" className="w-full overflow-x-auto border border-app-divider rounded-lg scroll-smooth   [scrollbar-width:thin]">
                <table className="w-full text-left border-collapse min-w-[900px]">
                    <thead>
                        <tr className="bg-app-subtle/50 border-b border-app-divider">
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider">Checkup ID</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider">Date</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider">Patient Name</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider">Clinic Partner</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider">Treatment</th>
                            <th className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider text-center">User Type</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app-divider">
                        {mockHistory.map((h, i) => (
                            <tr key={i} className="hover:bg-app-subtle/50 transition-colors">
                                <td className="px-4 py-4 text-[12px] font-bold text-app-secondary">{h.id}</td>
                                <td className="px-4 py-4 text-[12px] font-medium text-app-muted">{h.date}</td>
                                <td className="px-4 py-4 text-[13px] font-bold text-app-text">{h.patient}</td>
                                <td className="px-4 py-4 text-[12px] font-medium text-app-secondary flex items-center gap-1.5 mt-0.5"><FiMapPin className="text-app-muted shrink-0"/> {h.clinic}</td>
                                <td className="px-4 py-4 text-[12px] font-bold text-app-text">{h.treatment}</td>
                                <td className="px-4 py-4 text-[12px] text-center">
                                    <span className={`px-2.5 py-1 rounded text-[10px] font-bold tracking-wide ${h.userType === 'Corporate' ? 'bg-indigo-50 text-indigo-600' : h.userType === 'Insurance' ? 'bg-orange-50 text-orange-600' : 'bg-app-subtle text-app-secondary'}`}>
                                        {h.userType}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    const renderSettings = () => (
        <div className="p-4 md:p-4 animate-in fade-in duration-300 space-y-4 max-w-4xl">
            <div>
                <h3 className="text-[16px] font-bold text-app-text border-b border-app-divider pb-3 mb-4">Operational Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center justify-between bg-app-subtle p-4 rounded-xl border border-app-border">
                        <div><span className="text-[13px] text-app-text font-bold block">Auto-Approve Corporate Requests</span><span className="text-[11px] text-app-muted">Skip manual approval for corporats</span></div>
                        <ToggleSwitch aria-label="Auto-Approve Corporate Requests Skip manual approval for corporats" theme="purple" defaultChecked />
                    </div>
                    <div className="flex items-center justify-between bg-app-subtle p-4 rounded-xl border border-app-border">
                        <div><span className="text-[13px] text-app-text font-bold block">Require Advance Payment</span><span className="text-[11px] text-app-muted">For individual user types</span></div>
                        <ToggleSwitch aria-label="Require Advance Payment For individual user types" theme="purple" defaultChecked />
                    </div>
                    <div className="flex items-center justify-between bg-app-subtle p-4 rounded-xl border border-app-border">
                        <div><span className="text-[13px] text-app-text font-bold block">Send Reminder SMS/WhatsApp</span><span className="text-[11px] text-app-muted">24 hours before appointment</span></div>
                        <ToggleSwitch aria-label="Send Reminder SMS/WhatsApp 24 hours before appointment" theme="purple" defaultChecked />
                    </div>
                    <div className="flex items-center justify-between bg-app-subtle p-4 rounded-xl border border-app-border">
                        <div><span className="text-[13px] text-app-text font-bold block">Post-Consultation Follow-up</span><span className="text-[11px] text-app-muted">Send feedback link to user</span></div>
                        <ToggleSwitch aria-label="Post-Consultation Follow-up Send feedback link to user" theme="purple" defaultChecked />
                    </div>
                </div>
            </div>
            <div className="flex justify-end">
                <Button variant="primary" className="!bg-purple-600 hover:!bg-purple-700" icon={<FiCheckCircle />}>Save Operations Settings</Button>
            </div>
        </div>
    );

    return (
        <div className="bg-app-surface rounded-lg border border-app-divider shadow-none overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div className="p-4 md:p-4 border-b border-app-divider flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex gap-4">
                    <div className={`w-16 h-16 rounded-lg flex items-center justify-center shrink-0 shadow-sm border border-purple-100 bg-purple-50 text-purple-600`}>
                        <FiEye className="w-8 h-8" />
                    </div>
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <h2 className="font-heading text-[22px] font-bold text-app-text">{service.name}</h2>
            <p className="dashboard-sample">Sample data</p>
                            <span className="bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide">Active</span>
                        </div>
                        <p className="text-[13px] text-app-muted font-medium">{service.desc}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Button variant="neutral" icon={<FiExternalLink className="w-4 h-4" />}>View Eye Portal</Button>
                    <Button variant="neutral" className="!p-0 w-10 h-10 shrink-0" icon={<FiMoreVertical className="w-5 h-5" />}>{null}</Button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100 border-b border-app-divider">
                {detailKpis.map((kpi, idx) => (
                    <div key={idx} className="p-4 flex items-start gap-4 hover:bg-app-subtle/50 transition-colors">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${kpi.bg} ${kpi.color}`}>
                            {React.cloneElement(kpi.icon as React.ReactElement<{ className?: string }>, { className: "w-5 h-5" })}
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-app-muted mb-0.5">{kpi.title}</p>
                            <h3 className="font-heading text-[22px] font-bold text-app-text leading-none">{kpi.value}</h3>
                            <p className="text-[11px] font-bold text-emerald-500 flex items-center mt-1">
                                <FiArrowUpRight className="w-3 h-3 mr-0.5" /> {kpi.trend} <span className="text-app-muted font-medium ml-1">vs last month</span>
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="px-4 md:px-4 border-b border-app-divider overflow-x-auto   [scrollbar-width:thin]">
                <div className="flex gap-4">
                    {tabs.map((tab) => (
                        <button 
                            key={tab} 
                            onClick={() => {
                                setActiveTab(tab);
                                setIsAddingPartner(false);
                            }}
                            className={`py-4 text-[13px] font-bold whitespace-nowrap transition-colors border-b-2 ${activeTab === tab ? 'border-purple-600 text-purple-600' : 'border-transparent text-app-muted hover:text-app-text'}`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
            </div>

            <div>
                {activeTab === 'Overview' && renderOverview()}
                {activeTab === 'Eye Clinic Partner' && renderPartners()}
                {activeTab === 'Eye Request' && renderRequests()}
                {activeTab === 'History' && renderHistory()}
                {activeTab === 'Settings' && renderSettings()}
            </div>
        </div>
    );
};

export default AdminEyeCareServicesDetails;