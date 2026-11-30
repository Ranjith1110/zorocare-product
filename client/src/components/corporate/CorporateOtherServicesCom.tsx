import { useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useState } from 'react';
import type { FC, ReactNode } from 'react';
import {
    FiCalendar, FiCheckCircle, FiClock, FiShield,
    FiArrowUpRight, FiActivity, FiMapPin,
    FiFileText, FiPhoneCall, FiGrid,
    FiCreditCard, FiGlobe, FiHeadphones, FiHeart, FiEye
} from 'react-icons/fi';
import { TbDental, TbTruckDelivery } from "react-icons/tb";

import Button from '../common/Button';

// Detailed Components
import CDWellnessServicesOtherServices from './other-services/CDWellnessServicesOtherServices';
import CDCareProgramsOtherServices from './other-services/CDCareProgramsOtherServices';
import CDDetalCheckupOtherServices from './other-services/CDDetalCheckupOtherServices';
import CDEyeCheckupsOtherServices from './other-services/CDEyeCheckupsOtherServices';
import CDAmbulanceServicesOtherServices from './other-services/CDAmbulanceServicesOtherServices';

// --- Interfaces ---
interface KPI {
    title: string; value: string; trend: string; isPositive: boolean; icon: ReactNode; color: string; bg: string;
}
export interface ServiceCard {
    title: string; description: string; image: string; icon: ReactNode; color: string; bg: string; buttonText: string; buttonColor: string;
}
interface ValueProp {
    title: string; description: string; icon: ReactNode;
}
interface Step {
    id: number; title: string; description: string; icon: ReactNode;
}

const CorporateOtherServicesCom: FC = () => {
    const { pathname } = useLocation();
    const { session } = useAuth();
    const [selectedCard, setSelectedService] = useState<ServiceCard | null>(null);
    const directService: Record<string, string> = {
        '/corporate/wellness-services': 'Wellness Services',
        '/corporate/care-programs': 'Care Programs',
        '/corporate/dental': 'Dental Services',
    };

    const topKPIs: KPI[] = [
        { title: 'Total Bookings', value: '1,856', trend: '18.4%', isPositive: true, icon: <FiCalendar className="w-6 h-6" />, color: 'text-app-link', bg: 'bg-app-selected' },
        { title: 'Services Availed', value: '1,245', trend: '16.7%', isPositive: true, icon: <FiShield className="w-6 h-6" />, color: 'text-emerald-500', bg: 'bg-emerald-50' },
        { title: 'Active Bookings', value: '321', trend: '12.2%', isPositive: true, icon: <FiClock className="w-6 h-6" />, color: 'text-orange-500', bg: 'bg-orange-50' },
        { title: 'Total Spend', value: '₹18.6 Lakhs', trend: '14.3%', isPositive: true, icon: <FiFileText className="w-6 h-6" />, color: 'text-blue-500', bg: 'bg-blue-50' },
    ];

    const availableServices: ServiceCard[] = [
        {
            title: 'Wellness Services',
            description: 'Yoga, fitness, nutrition, mental wellness and lifestyle coaching for healthier employees.',
            image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&h=250&fit=crop',
            icon: <FiActivity className="w-5 h-5" />, color: 'text-app-link', bg: 'bg-app-selected',
            buttonText: 'Explore Services', buttonColor: '!bg-[#5301ab] hover:!bg-[#43008a]'
        },
        {
            title: 'Care Programs',
            description: 'Elder care, chronic care management, postpartum care and personalized care programs.',
            image: 'https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?w=400&h=250&fit=crop',
            icon: <FiHeart className="w-5 h-5" />, color: 'text-emerald-500', bg: 'bg-emerald-50',
            buttonText: 'Explore Services', buttonColor: '!bg-[#5301ab] hover:!bg-[#43008a]'
        },
        {
            title: 'Dental Services',
            description: 'Dental checkups, cleaning, fillings, orthodontics and specialized dental treatments.',
            image: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=400&h=250&fit=crop',
            icon: <TbDental className="w-5 h-5" />, color: 'text-blue-500', bg: 'bg-blue-50',
            buttonText: 'Explore Services', buttonColor: '!bg-[#5301ab] hover:!bg-[#43008a]'
        },
        {
            title: 'Eye & Optical Services',
            description: 'Comprehensive eye checkups, vision care, treatments and optical products.',
            image: 'https://images.unsplash.com/photo-1581594693702-fbdc51b2763b?w=400&h=250&fit=crop',
            icon: <FiEye className="w-5 h-5" />, color: 'text-app-link', bg: 'bg-app-selected',
            buttonText: 'Explore Services', buttonColor: '!bg-[#5301ab] hover:!bg-[#43008a]'
        },
        {
            title: 'Ambulance Services',
            description: '24x7 emergency ambulance support with trained medical professionals.',
            image: 'https://images.unsplash.com/photo-1587556930799-8dca6a12157a?w=400&h=250&fit=crop',
            icon: <TbTruckDelivery className="w-5 h-5" />, color: 'text-red-500', bg: 'bg-red-50',
            buttonText: 'Explore Services', buttonColor: '!bg-[#5301ab] hover:!bg-[#43008a]'
        }
    ];

    const servicePermissions: Record<string, string[]> = {
        'Wellness Services': ['wellnessServices'],
        'Care Programs': ['carePrograms'],
        'Dental Services': ['dental'],
        'Eye & Optical Services': ['eye', 'optical'],
        'Ambulance Services': ['ambulance'],
    };
    const visibleServices = availableServices.filter(card =>
        servicePermissions[card.title]?.some(key => session?.user.permissions?.[key] === true),
    );
    const selectedService = visibleServices.find(card => card.title === directService[pathname.toLowerCase().replace(/\/$/, '')]) ??
        visibleServices.find(card => card.title === selectedCard?.title);

    const valueProps: ValueProp[] = [
        { title: 'Wide Network', description: '500+ trusted service partners across India', icon: <FiGlobe className="w-6 h-6 text-app-link" /> },
        { title: 'Cashless Options', description: 'Cashless & insured services available', icon: <FiCreditCard className="w-6 h-6 text-app-link" /> },
        { title: 'Easy Booking', description: 'Quick & hassle-free booking process', icon: <FiCalendar className="w-6 h-6 text-app-link" /> },
        { title: '24x7 Support', description: 'We\'re here to help your team anytime', icon: <FiHeadphones className="w-6 h-6 text-app-link" /> },
        { title: 'Secure & Reliable', description: 'Verified providers & quality assured', icon: <FiShield className="w-6 h-6 text-app-link" /> },
    ];

    const bookingSteps: Step[] = [
        { id: 1, title: 'Choose a Service', description: 'Select the service category you need.', icon: <FiGrid className="w-5 h-5 text-app-link" /> },
        { id: 2, title: 'Select Provider', description: 'Pick a nearby provider or service partner.', icon: <FiMapPin className="w-5 h-5 text-app-link" /> },
        { id: 3, title: 'Book & Confirm', description: 'Choose date, time and confirm your booking.', icon: <FiCalendar className="w-5 h-5 text-app-link" /> },
        { id: 4, title: 'Avail Service', description: 'Receive the service and make payment if applicable.', icon: <FiCreditCard className="w-5 h-5 text-app-link" /> },
    ];

    if (selectedService) {
        switch (selectedService.title) {
            case 'Wellness Services':
                return <CDWellnessServicesOtherServices onBack={() => setSelectedService(null)} />;
            case 'Care Programs':
                return <CDCareProgramsOtherServices onBack={() => setSelectedService(null)} />;
            case 'Dental Services':
                return <CDDetalCheckupOtherServices onBack={() => setSelectedService(null)} />;
            case 'Eye & Optical Services':
                return <CDEyeCheckupsOtherServices onBack={() => setSelectedService(null)} />;
            case 'Ambulance Services':
                return <CDAmbulanceServicesOtherServices onBack={() => setSelectedService(null)} />;
            default:
                return (
                    <div className="w-full space-y-4 animate-in fade-in duration-150 pb-10">
                        <div className="bg-app-surface p-4 rounded-md border border-app-divider shadow-sm text-center">
                            <h3 className="text-xl font-bold text-app-text mb-2">{selectedService.title}</h3>
                            <p className="text-app-muted mb-5">Detailed management module for this service is currently under construction.</p>
                            <Button variant="primary" onClick={() => setSelectedService(null)}>Go Back to Services</Button>
                        </div>
                    </div>
                );
        }
    }

    return (
        <div className="w-full space-y-4 animate-in fade-in duration-150 pb-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
                <div>
                    <h1 className="text-[10px] font-bold text-app-link uppercase tracking-wider mb-1">Corporate Dashboard</h1>
                    <h2 className="font-heading text-2xl font-bold text-app-text leading-tight">Other Services</h2>
            <p className="dashboard-sample">Sample data</p>
                    <p className="text-[13px] text-app-muted font-medium mt-1">Access a range of essential healthcare and support services for your employees.</p>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {topKPIs.map((kpi, idx) => (
                    <div key={idx} className="bg-app-surface p-4 sm:p-4 rounded-md border border-app-divider shadow-none flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3 sm:gap-4 hover:shadow-sm transition-shadow">
                        <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-md flex items-center justify-center shrink-0 ${kpi.bg} ${kpi.color}`}>
                            {kpi.icon}
                        </div>
                        <div>
                            <p className="text-[9px] sm:text-[10px] font-bold text-app-muted mb-1 uppercase tracking-wider">{kpi.title}</p>
                            <h3 className="font-heading text-lg sm:text-xl font-bold text-app-text leading-none">{kpi.value}</h3>
                            <p className={`text-[9px] font-bold flex items-center justify-center sm:justify-start gap-0.5 mt-1.5 ${kpi.isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                                <FiArrowUpRight className="w-3 h-3" /> {kpi.trend} <span className="text-app-muted font-medium font-sans ml-0.5 hidden sm:inline">vs last month</span>
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex gap-4 sm:gap-4 overflow-x-auto pb-4 scroll-smooth   [scrollbar-width:thin] snap-x snap-mandatory">
                {visibleServices.map((service, idx) => (
                    <div key={idx} className="bg-app-surface rounded-md border border-app-divider shadow-none flex flex-col w-[85vw] sm:min-w-[260px] sm:max-w-[280px] shrink-0 hover:shadow-sm transition-shadow relative overflow-hidden group snap-center">
                        <div className="relative w-full">
                            <div className="h-[140px] w-full overflow-hidden rounded-t-md bg-app-subtle">
                                <img src={service.image} alt={service.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                            </div>
                            <div className="absolute -bottom-6 left-5 w-12 h-12 rounded-md flex items-center justify-center shadow-sm bg-app-surface border border-app-divider z-10">
                                <div className={`w-10 h-10 rounded-md flex items-center justify-center ${service.bg} ${service.color}`}>
                                    {service.icon}
                                </div>
                            </div>
                        </div>

                        <div className="pt-9 p-4 flex flex-col flex-1">
                            <h4 className="font-bold text-[15px] text-app-text leading-tight mb-2">{service.title}</h4>
                            <p className="text-[11px] text-app-muted font-medium leading-relaxed mb-5 flex-1 min-h-[40px]">{service.description}</p>
                            <Button
                                variant="primary"
                                className={`w-full mt-auto !py-2.5 !text-[13px] ${service.buttonColor}`}
                                onClick={() => setSelectedService(service)}
                            >
                                {service.buttonText}
                            </Button>
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-app-surface rounded-md border border-app-divider p-4 sm:p-4 md:p-4 shadow-none">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-4">
                    {valueProps.map((prop, idx) => (
                        <div key={idx} className="flex items-center gap-4">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-app-selected flex items-center justify-center shrink-0">
                                {prop.icon}
                            </div>
                            <div>
                                <h4 className="font-bold text-[13px] text-app-text mb-0.5 leading-tight">{prop.title}</h4>
                                <p className="text-[10px] text-app-muted font-medium leading-relaxed">{prop.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
                <div className="xl:col-span-8 flex flex-col gap-4">
                    <div className="bg-app-surface p-4 sm:p-4 md:p-4 rounded-md border border-app-divider shadow-none overflow-hidden">
                        <h3 className="font-bold text-app-text text-[16px] mb-5 sm:mb-5">How It Works</h3>

                        <div className="hidden md:block w-full relative mt-4">
                            <div className="absolute top-[12px] left-[12%] right-[12%] h-[1px] border-b border-dashed border-app-border z-0"></div>

                            <div className="flex items-start justify-between gap-4">
                                {bookingSteps.map((step, idx) => (
                                    <div key={idx} className="flex-1 flex flex-col items-center relative z-10 group">
                                        <div className="w-6 h-6 bg-[#5301ab] text-white rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm ring-4 ring-white z-20 mb-4">
                                            {step.id}
                                        </div>
                                        <div className="w-14 h-14 rounded-md bg-app-surface border border-app-divider shadow-sm flex items-center justify-center group-hover:border-[#5301ab]/30 group-hover:bg-app-selected transition-colors relative z-10 mb-3">
                                            {step.icon}
                                        </div>
                                        <div className="text-center px-2">
                                            <h4 className="font-bold text-[13px] text-app-text leading-tight mb-1">{step.title}</h4>
                                            <p className="text-[10px] text-app-muted font-medium leading-relaxed max-w-[140px] mx-auto">{step.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="md:hidden space-y-4 relative ml-4 mt-4">
                            <div className="absolute left-[11px] top-6 bottom-6 w-[1px] bg-app-subtle z-0 border-l border-dashed border-app-border"></div>

                            {bookingSteps.map((step, idx) => (
                                <div key={idx} className="flex gap-4 group relative z-10">
                                    <div className="flex flex-col items-center shrink-0">
                                        <div className="w-6 h-6 bg-[#5301ab] text-white rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm ring-4 ring-white z-20 mb-2">
                                            {step.id}
                                        </div>
                                    </div>
                                    <div className="flex-1 pt-0.5">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-10 h-10 rounded-md bg-app-surface border border-app-divider shadow-sm flex items-center justify-center shrink-0">
                                                {step.icon}
                                            </div>
                                            <h4 className="font-bold text-[13px] text-app-text leading-tight">{step.title}</h4>
                                        </div>
                                        <p className="text-[11px] text-app-muted font-medium leading-relaxed">{step.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-gradient-to-r from-purple-50 to-indigo-50/50 rounded-md border border-purple-100/60 p-4 sm:p-4 md:p-4 flex flex-col sm:flex-row items-center gap-4 sm:gap-4 shadow-sm relative overflow-hidden flex-1 text-center sm:text-left">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-md bg-[#5301ab] text-white flex items-center justify-center shadow-sm shadow-none/30 shrink-0 relative z-10">
                            <FiCheckCircle className="w-6 h-6 sm:w-8 sm:h-8" />
                        </div>
                        <div className="relative z-10 flex-1">
                            <h3 className="font-bold text-[16px] sm:text-[18px] text-app-link leading-tight mb-1.5">Employee Health, Our Priority</h3>
                            <p className="text-[11px] sm:text-[12px] text-app-secondary font-medium leading-relaxed sm:max-w-md">We bring trusted services closer to your team for a healthier and happier life. Manage with confidence!</p>
                        </div>
                        <div className="absolute right-0 bottom-0 w-[50%] sm:w-[40%] opacity-90 pointer-events-none transform translate-y-2 hidden sm:block">
                            <img src="https://cdn3d.iconscout.com/3d/premium/thumb/health-insurance-4993426-4161757.png" alt="Health Shield" className="w-full h-auto drop-shadow-xl" />
                        </div>
                    </div>
                </div>

                <div className="xl:col-span-4 bg-app-subtle/80 rounded-md border border-app-divider shadow-none p-4 md:p-4 flex flex-col relative overflow-hidden h-full min-h-[300px] sm:min-h-[400px]">
                    <div className="relative z-10">
                        <h3 className="font-bold text-app-text text-[18px] mb-2 leading-tight">Need Help?</h3>
                        <p className="text-[12px] text-app-secondary font-medium leading-relaxed mb-5 max-w-[200px]">Our support team is available 24x7 to assist you with tracking and service related queries.</p>
                        <Button variant="primary" className="!bg-[#5301ab] hover:!bg-[#43008a] !py-2.5 !text-[12px] shadow-sm shadow-none/20 w-fit" icon={<FiPhoneCall className="w-4 h-4" />}>
                            Contact Support
                        </Button>
                    </div>
                    <div className="absolute -right-4 -bottom-4 w-[70%] sm:w-[60%] xl:w-[90%] pointer-events-none drop-shadow-2xl opacity-50 sm:opacity-100">
                        <img src="https://cdn3d.iconscout.com/3d/premium/thumb/customer-service-girl-5437899-4551717.png" alt="Support Agent 3D" className="w-full h-auto object-contain" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CorporateOtherServicesCom;