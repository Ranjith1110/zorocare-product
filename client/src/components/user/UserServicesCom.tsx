import { useState, useEffect, useCallback } from 'react';
import type { FC, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiGift, FiShield, FiCheckCircle, FiChevronRight, FiExternalLink,
  FiVideo, FiEye, FiArrowRight, FiInfo, FiPlus, FiX, FiCheck,
  FiFileText, FiCalendar, FiAlertCircle, FiHeart, FiActivity,
  FiUserCheck, FiUser, FiClock, FiLoader, FiSmartphone,
  FiCreditCard, FiGlobe, FiBriefcase, FiTruck, FiTag, FiAward, FiHome
} from 'react-icons/fi';
import { TbDental, TbFlask, TbBrain, TbPhysotherapist, TbPill, TbApple } from 'react-icons/tb';
import TeleConsultationFlowModal from './TeleConsultationFlowModal';

import { errorMessage } from '../common/errorMessage';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type PaymentMethod = 'UPI' | 'Card' | 'NetBanking' | 'Wallet';
type PlanId = 'base' | 'standard' | 'premium' | 'ring_care';

interface InsuranceDetails {
  partnerName: string;
  planName: string;
  policyNumber: string;
  validTill: string;
  status: 'Active' | 'Inactive';
}

interface ActiveSubscription {
  id: number;
  plan_id: PlanId;
  plan_name: string;
  family_access: string;
  end_date: string;
  status: string;
}

interface ServiceItem {
  id: string;
  title: string;
  icon: ReactNode;
  iconBg: string;
  iconColor: string;
  hoverBorder: string;
  image: string;
  /** 'unpaid' = free with quota; 'discount' = subscription discounted; 'paid' = standard paid */
  serviceTier: 'unpaid' | 'discount' | 'paid';
  sourceLabel?: 'Subscription' | 'Insurance';
  // Unpaid quota tracking fields
  limitUnit?: 'count' | 'amount';
  totalLimit?: number;
  usedValue?: number;
  stepValue?: number;
  includedText?: string;
  sponsoredCta: string;
  // Discount fields
  discountPercent?: number;
  discountBadge?: string;
  // Paid pricing fields
  paidDescription: string;
  paidPrice: string;
  paidAmount: number;
  paidUnit: string;
}

interface UnpaidConfirmationData {
  bookingCode: string;
  serviceTitle: string;
  sourceLabel: string;
  date: string;
  time: string;
  remainingText: string;
  convertedToPaid: boolean;
}

const DEFAULT_INSURANCE: InsuranceDetails = {
  partnerName: 'WellCare Insurance',
  planName: 'Corporate Health Plan',
  policyNumber: 'WCI-2026-884920',
  validTill: '31 Dec 2026',
  status: 'Active'
};

/** Services fulfilled by verified partners through their own request pages. They never use the subscription quota flow. */
const PARTNER_PAGES: Record<string, string> = {
  ambulance: '/user/ambulance', 'dental-care': '/user/dental', 'eye-care': '/user/eye', optical: '/user/optical', nri: '/user/nri'
};

// Base catalog of all services
const BASE_CATALOG: Omit<ServiceItem, 'serviceTier' | 'sourceLabel' | 'limitUnit' | 'totalLimit' | 'usedValue' | 'stepValue' | 'includedText' | 'discountPercent' | 'discountBadge'>[] = [
  {
    id: 'tele-consultation',
    title: 'General Doctor Consultation',
    icon: <FiVideo className="w-4 h-4" />,
    iconBg: 'bg-purple-50',
    iconColor: 'text-brand',
    hoverBorder: 'hover:border-primary/40',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Consultation',
    paidDescription: 'Consult a certified general physician online from home.',
    paidPrice: '₹299',
    paidAmount: 299,
    paidUnit: '/Consultation'
  },
  {
    id: 'specialist-consult',
    title: 'Specialist Consultation',
    icon: <FiUserCheck className="w-4 h-4" />,
    iconBg: 'bg-indigo-50',
    iconColor: 'text-indigo-600',
    hoverBorder: 'hover:border-indigo-300',
    image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Specialist',
    paidDescription: 'Priority appointments with Cardiologists, Dermatologists & more.',
    paidPrice: '₹599',
    paidAmount: 599,
    paidUnit: '/Consultation'
  },
  {
    id: 'nutritionist-consult',
    title: 'Nutritionist Consultation',
    icon: <TbApple className="w-4 h-4" />,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
    hoverBorder: 'hover:border-emerald-300',
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Nutritionist',
    paidDescription: 'Personalized diet & nutritional planning with certified experts.',
    paidPrice: '₹499',
    paidAmount: 499,
    paidUnit: '/Session'
  },
  {
    id: 'mental-wellness',
    title: 'Mental Wellness Consultation',
    icon: <TbBrain className="w-4 h-4" />,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600',
    hoverBorder: 'hover:border-amber-300',
    image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Therapy',
    paidDescription: 'Confidential 1-on-1 counseling with certified psychologists.',
    paidPrice: '₹799',
    paidAmount: 799,
    paidUnit: '/Session'
  },
  {
    id: 'full-body-checkup',
    title: 'Preventive Health Checkup',
    icon: <FiHeart className="w-4 h-4" />,
    iconBg: 'bg-rose-50',
    iconColor: 'text-rose-500',
    hoverBorder: 'hover:border-rose-300',
    image: 'https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Checkup',
    paidDescription: 'Comprehensive preventive screening with doctor review.',
    paidPrice: '₹1,499',
    paidAmount: 1499,
    paidUnit: '/Package'
  },
  {
    id: 'ambulance',
    title: 'Ambulance Support',
    icon: <FiTruck className="w-4 h-4" />,
    iconBg: 'bg-red-50',
    iconColor: 'text-red-500',
    hoverBorder: 'hover:border-red-300',
    image: 'https://images.unsplash.com/photo-1587745416684-47953f16f02f?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Request Ambulance',
    paidDescription: 'Rapid 24/7 emergency ambulance dispatch and hospital transfer.',
    paidPrice: 'Request',
    paidAmount: 0,
    paidUnit: ' via partners'
  },
  {
    id: 'lab-test',
    title: 'Diagnostic & Lab Tests',
    icon: <TbFlask className="w-4 h-4" />,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600',
    hoverBorder: 'hover:border-blue-300',
    image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Lab Test',
    paidDescription: 'Book diagnostic lab tests with home collection or clinic visit.',
    paidPrice: '₹499',
    paidAmount: 499,
    paidUnit: '/Test'
  },
  {
    id: 'pharmacy',
    title: 'Pharmacy & Medicines',
    icon: <TbPill className="w-4 h-4" />,
    iconBg: 'bg-teal-50',
    iconColor: 'text-teal-600',
    hoverBorder: 'hover:border-teal-300',
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Order Medicines',
    paidDescription: 'Genuine prescribed medicines delivered to your doorstep.',
    paidPrice: '₹399',
    paidAmount: 399,
    paidUnit: '/Order'
  },
  {
    id: 'home-sample',
    title: 'Home Sample Collection',
    icon: <FiHome className="w-4 h-4" />,
    iconBg: 'bg-violet-50',
    iconColor: 'text-violet-600',
    hoverBorder: 'hover:border-violet-300',
    image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Home Pickup',
    paidDescription: 'Certified phlebotomist doorstep sample collection at your convenience.',
    paidPrice: '₹199',
    paidAmount: 199,
    paidUnit: '/Visit'
  },
  {
    id: 'hospital-clinic',
    title: 'Hospital & Clinic Visits',
    icon: <FiShield className="w-4 h-4" />,
    iconBg: 'bg-orange-50',
    iconColor: 'text-accent',
    hoverBorder: 'hover:border-orange-300',
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Clinic Visit',
    paidDescription: 'Partner hospital & clinic consultations with exclusive member offers.',
    paidPrice: '₹799',
    paidAmount: 799,
    paidUnit: '/Visit'
  },
  {
    id: 'dental-care',
    title: 'Dental Care',
    icon: <TbDental className="w-4 h-4" />,
    iconBg: 'bg-pink-50',
    iconColor: 'text-pink-600',
    hoverBorder: 'hover:border-pink-300',
    image: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Dental Care',
    paidDescription: 'Comprehensive dental checkup, cleaning, and care.',
    paidPrice: 'Request',
    paidAmount: 0,
    paidUnit: ' via partners'
  },
  {
    id: 'eye-care',
    title: 'Eye Care',
    icon: <FiEye className="w-4 h-4" />,
    iconBg: 'bg-sky-50',
    iconColor: 'text-sky-600',
    hoverBorder: 'hover:border-sky-300',
    image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Eye Care',
    paidDescription: 'Complete eye checkup and vision assessment.',
    paidPrice: 'Request',
    paidAmount: 0,
    paidUnit: ' via partners'
  },
  {
    id: 'optical',
    title: 'Optical Services',
    icon: <FiEye className="w-4 h-4" />,
    iconBg: 'bg-indigo-50',
    iconColor: 'text-indigo-600',
    hoverBorder: 'hover:border-indigo-300',
    image: 'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Order Lenses',
    paidDescription: 'Order spectacle and contact lenses from verified optical partners.',
    paidPrice: 'Request',
    paidAmount: 0,
    paidUnit: ' via partners'
  },
  {
    id: 'nri',
    title: 'NRI Services',
    icon: <FiGlobe className="w-4 h-4" />,
    iconBg: 'bg-teal-50',
    iconColor: 'text-teal-600',
    hoverBorder: 'hover:border-teal-300',
    image: 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Enquire Now',
    paidDescription: 'Care packages for the families of NRIs in India.',
    paidPrice: 'Enquire',
    paidAmount: 0,
    paidUnit: ' for a quote'
  },
  {
    id: 'physiotherapy',
    title: 'Physiotherapy',
    icon: <TbPhysotherapist className="w-4 h-4" />,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
    hoverBorder: 'hover:border-emerald-300',
    image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80',
    sponsoredCta: 'Book Session',
    paidDescription: 'At-home or in-clinic rehabilitation and pain relief sessions.',
    paidPrice: '₹699',
    paidAmount: 699,
    paidUnit: '/Session'
  }
];

// Maps active Subscription Plan + Insurance into Sponsored Unpaid, Discounted, and Paid Services
const buildServicesForUser = (
  subscription: ActiveSubscription | null,
  insurance: InsuranceDetails | null
): ServiceItem[] => {
  const planId = subscription?.plan_id;

  // Subscription quotas (exact match to Zorocare Indian Subscription Plan)
  const subQuotas: Record<string, { limit: number; text: string }> = {};
  const subDiscounts: Record<string, { percent: number; badge: string }> = {};

  if (planId === 'base') {
    subQuotas['tele-consultation'] = { limit: 2, text: '2 Consultations / Year' };
    subQuotas['nutritionist-consult'] = { limit: 1, text: '1 Consultation / Year' };
    subDiscounts['lab-test'] = { percent: 5, badge: 'Up to 5% OFF' };
    subDiscounts['pharmacy'] = { percent: 5, badge: 'Up to 5% OFF' };
    subDiscounts['hospital-clinic'] = { percent: 5, badge: '5% Member Offer' };
  } else if (planId === 'standard') {
    subQuotas['tele-consultation'] = { limit: 6, text: '6 Consultations / Year' };
    subQuotas['specialist-consult'] = { limit: 2, text: '2 Consultations / Year' };
    subQuotas['nutritionist-consult'] = { limit: 2, text: '2 Consultations / Year' };
    subQuotas['mental-wellness'] = { limit: 1, text: '1 Consultation / Year' };
    subQuotas['full-body-checkup'] = { limit: 1, text: '1 Checkup / Year' };
    subQuotas['ambulance'] = { limit: 1, text: 'Emergency Assistance' };
    subDiscounts['lab-test'] = { percent: 10, badge: 'Up to 10% OFF' };
    subDiscounts['pharmacy'] = { percent: 10, badge: 'Up to 10% OFF' };
    subDiscounts['home-sample'] = { percent: 25, badge: 'Discounted' };
    subDiscounts['hospital-clinic'] = { percent: 5, badge: '5% Member Offer' };
  } else if (planId === 'premium') {
    subQuotas['tele-consultation'] = { limit: 12, text: '12 Consultations / Year' };
    subQuotas['specialist-consult'] = { limit: 6, text: '6 Consultations / Year' };
    subQuotas['nutritionist-consult'] = { limit: 6, text: '6 Consultations / Year' };
    subQuotas['mental-wellness'] = { limit: 3, text: '3 Consultations / Year' };
    subQuotas['full-body-checkup'] = { limit: 2, text: '2 Checkups / Year' };
    subQuotas['ambulance'] = { limit: 2, text: 'Priority Assistance' };
    subDiscounts['lab-test'] = { percent: 15, badge: 'Up to 15% OFF' };
    subDiscounts['pharmacy'] = { percent: 15, badge: 'Up to 15% OFF' };
    subDiscounts['home-sample'] = { percent: 50, badge: 'Preferential' };
    subDiscounts['hospital-clinic'] = { percent: 10, badge: '10% Member Offer' };
  } else if (planId === 'ring_care') {
    subQuotas['tele-consultation'] = { limit: 24, text: '24 Consultations / Year' };
    subQuotas['specialist-consult'] = { limit: 12, text: '12 Consultations / Year' };
    subQuotas['nutritionist-consult'] = { limit: 12, text: '12 Consultations / Year' };
    subQuotas['mental-wellness'] = { limit: 6, text: '6 Consultations / Year' };
    subQuotas['full-body-checkup'] = { limit: 3, text: '3 Checkups / Year' };
    subQuotas['ambulance'] = { limit: 4, text: '24/7 Ambulance Assistance' };
    subQuotas['home-sample'] = { limit: 12, text: 'Free Home Collection' };
    subDiscounts['lab-test'] = { percent: 20, badge: 'Up to 20% OFF' };
    subDiscounts['pharmacy'] = { percent: 20, badge: 'Up to 20% OFF' };
    subDiscounts['hospital-clinic'] = { percent: 20, badge: '20% Exclusive Offer' };
  }

  // Insurance quotas (if insurance is linked)
  const insQuotas: Record<string, { limit: number; used: number; step: number; unit: 'count' | 'amount'; text: string }> =
    insurance
      ? {
          'tele-consultation': { limit: 5, used: 1, step: 1, unit: 'count', text: '5 Consultations / Year' },
          'lab-test': { limit: 5000, used: 1200, step: 1900, unit: 'amount', text: 'Up to ₹5,000 / Year' },
          'dental-care': { limit: 1, used: 0, step: 1, unit: 'count', text: '1 Checkup / Year' },
          'eye-care': { limit: 1, used: 0, step: 1, unit: 'count', text: '1 Eye Checkup / Year' }
        }
      : {};

  return BASE_CATALOG.map((base) => {
    const subQuota = subQuotas[base.id];
    const insQuota = insQuotas[base.id];
    const discount = subDiscounts[base.id];

    // Priority 1: Subscription Free Quota (or Insurance Free Quota)
    if (subQuota) {
      return {
        ...base,
        serviceTier: 'unpaid',
        sourceLabel: 'Subscription',
        limitUnit: 'count',
        totalLimit: subQuota.limit,
        usedValue: 0,
        stepValue: 1,
        includedText: subQuota.text
      };
    }

    if (insQuota) {
      return {
        ...base,
        serviceTier: 'unpaid',
        sourceLabel: 'Insurance',
        limitUnit: insQuota.unit,
        totalLimit: insQuota.limit,
        usedValue: insQuota.used,
        stepValue: insQuota.step,
        includedText: insQuota.text
      };
    }

    // Priority 2: Subscription Discounted Service
    if (discount) {
      return {
        ...base,
        serviceTier: 'discount',
        sourceLabel: 'Subscription',
        discountPercent: discount.percent,
        discountBadge: discount.badge
      };
    }

    // Priority 3: Standard Paid Service
    return {
      ...base,
      serviceTier: 'paid'
    };
  });
};

const formatDate = (isoDate?: string) => {
  if (!isoDate) return '—';
  return new Date(isoDate).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });
};

const UserServicesCom: FC = () => {
  const navigate = useNavigate();

  const [insurance, setInsurance] = useState<InsuranceDetails | null>(null);
  const [activeSubscription, setActiveSubscription] = useState<ActiveSubscription | null>(null);
  const [loadingSub, setLoadingSub] = useState<boolean>(true);
  const [services, setServices] = useState<ServiceItem[]>(() => buildServicesForUser(null, null));

  // Modals & Feedback
  const [showAddInsuranceModal, setShowAddInsuranceModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [bookingToast, setBookingToast] = useState<string>('');

  // Unpaid Direct Booking State + Confirmation Popup
  const [bookingUnpaidId, setBookingUnpaidId] = useState<string | null>(null);
  const [unpaidConfirmation, setUnpaidConfirmation] = useState<UnpaidConfirmationData | null>(null);

  // Tele Consultation Paid Flow Modal State
  const [teleFlowConfig, setTeleFlowConfig] = useState<{
    isOpen: boolean;
    serviceId: string;
    initialBranch: 'choose-type' | 'choose-speciality';
  }>({
    isOpen: false,
    serviceId: 'tele-consultation',
    initialBranch: 'choose-type'
  });

  // Generic Paid / Discounted Service Booking Flow Modal State
  const [paidFlowService, setPaidFlowService] = useState<ServiceItem | null>(null);
  const [paidStep, setPaidStep] = useState<'confirm-pay' | 'booked'>('confirm-pay');
  const [paidDate, setPaidDate] = useState<string>('Thu, Nov 14, 2026');
  const [paidTime, setPaidTime] = useState<string>('10:30 AM');
  const [paidPaymentMethod, setPaidPaymentMethod] = useState<PaymentMethod>('UPI');
  const [paidSubmitting, setPaidSubmitting] = useState<boolean>(false);
  const [paidError, setPaidError] = useState<string>('');
  const [paidConfirmedCode, setPaidConfirmedCode] = useState<string>('');

  // Add Insurance Form State
  const [insForm, setInsForm] = useState({
    partnerName: '',
    planName: 'Corporate Health Plan',
    policyNumber: ''
  });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  const getAuthToken = () =>
    sessionStorage.getItem('user_token') || localStorage.getItem('user_token') || '';

  const getPatientName = () => {
    const storedUser = sessionStorage.getItem('user_data') || localStorage.getItem('user_data');
    if (!storedUser) return 'Self';
    try {
      const parsed = JSON.parse(storedUser);
      return parsed.name || 'Self';
    } catch {
      return 'Self';
    }
  };

  const showToast = (message: string) => {
    setBookingToast(message);
    setTimeout(() => setBookingToast(''), 4500);
  };

  // Load Insurance from user_data and Active Subscription from API
  const loadUserCoverage = useCallback(async () => {
    setLoadingSub(true);
    let detectedInsurance: InsuranceDetails | null = null;

    const storedUser = sessionStorage.getItem('user_data') || localStorage.getItem('user_data');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        const isInsuranceOnboarded =
          parsed.onboarding_type === 'insurance' ||
          parsed.user_type === 'insurance' ||
          Boolean(parsed.insurance_id || parsed.insurance_partner || parsed.policy_number);

        if (isInsuranceOnboarded) {
          detectedInsurance = {
            partnerName: parsed.insurance_partner || parsed.organization || DEFAULT_INSURANCE.partnerName,
            planName: parsed.insurance_plan || DEFAULT_INSURANCE.planName,
            policyNumber: parsed.policy_number || DEFAULT_INSURANCE.policyNumber,
            validTill: parsed.policy_valid_till || DEFAULT_INSURANCE.validTill,
            status: 'Active'
          };
        }
      } catch (err) {
        console.error('Failed to parse user_data:', err);
      }
    }

    setInsurance(detectedInsurance);

    let detectedSub: ActiveSubscription | null = null;
    try {
      const token = getAuthToken();
      if (token) {
        const response = await fetch(`${API_URL}/api/user/subscriptions`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data?.activeSubscription) {
            detectedSub = result.data.activeSubscription;
          }
        }
      }
    } catch (err) {
      console.error('Failed to load active subscription:', err);
    }

    setActiveSubscription(detectedSub);
    setServices(buildServicesForUser(detectedSub, detectedInsurance));
    setLoadingSub(false);
  }, []);

  useEffect(() => {
    loadUserCoverage();
  }, [loadUserCoverage]);

  const hasActiveInsurance = Boolean(insurance);
  const hasActiveSubscription = Boolean(activeSubscription);
  const hasAnyPlan = hasActiveInsurance || hasActiveSubscription;

  // 1. Sponsored / Included Unpaid Services (remaining quota > 0)
  const unpaidSponsoredServices = services.filter(
    (s) => s.serviceTier === 'unpaid' && (s.usedValue ?? 0) < (s.totalLimit ?? 0)
  );

  // 2. Discounted Services (from active subscription)
  const discountedServices = services.filter((s) => s.serviceTier === 'discount');

  // 3. Paid Services (initially paid + any exhausted unpaid services)
  const paidServices = services.filter(
    (s) =>
      s.serviceTier === 'paid' ||
      (s.serviceTier === 'unpaid' && (s.usedValue ?? 0) >= (s.totalLimit ?? 0))
  );

  const formatQuotaValue = (value: number, unit?: 'count' | 'amount') =>
    unit === 'amount' ? `₹${value.toLocaleString('en-IN')}` : `${value}`;

  const getEffectivePaidAmount = (service: ServiceItem): number => {
    if (service.serviceTier === 'discount' && service.discountPercent) {
      return Math.round(service.paidAmount * (1 - service.discountPercent / 100));
    }
    return service.paidAmount;
  };

  // UNPAID SERVICE: Strictly book directly and show confirmation popup
  const handleBookUnpaidService = async (service: ServiceItem) => {
    if (PARTNER_PAGES[service.id]) {
      navigate(PARTNER_PAGES[service.id]);
      return;
    }
    if (service.id === 'full-body-checkup') {
      navigate('/user/health-checkups');
      return;
    }
    setBookingUnpaidId(service.id);

    const total = service.totalLimit ?? 1;
    const currentUsed = service.usedValue ?? 0;
    const step = service.stepValue ?? 1;
    const nextUsed = Math.min(total, currentUsed + step);
    const remaining = Math.max(0, total - nextUsed);
    const convertedToPaid = nextUsed >= total;

    const todayStr = new Date().toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: '2-digit',
      year: 'numeric'
    });
    const timeStr = '10:30 AM';
    const paymentSource =
      service.sourceLabel === 'Subscription' && activeSubscription
        ? `${activeSubscription.plan_name} Included`
        : 'Insurance Sponsored';

    try {
      const response = await fetch(`${API_URL}/api/user/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({
          serviceId: service.id,
          serviceTitle: service.title,
          consultationType: service.sourceLabel === 'Subscription' ? 'Subscription Benefit' : 'Sponsored Service',
          speciality: service.title,
          patientName: getPatientName(),
          bookingDate: todayStr,
          bookingTime: timeStr,
          mode:
            service.id === 'tele-consultation' ||
            service.id === 'specialist-consult' ||
            service.id === 'nutritionist-consult' ||
            service.id === 'mental-wellness'
              ? 'Online (Video Call)'
              : 'Clinic / Home Visit',
          paymentType: 'Sponsored',
          paymentMethod: paymentSource,
          amount: 0
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to book service.');
      }

      const bookingCode = result.data?.booking_code || `ZC-${Math.floor(100000 + Math.random() * 900000)}`;

      setServices((prev) =>
        prev.map((item) =>
          item.id === service.id ? { ...item, usedValue: nextUsed } : item
        )
      );

      setUnpaidConfirmation({
        bookingCode,
        serviceTitle: service.title,
        sourceLabel: paymentSource,
        date: todayStr,
        time: timeStr,
        remainingText: formatQuotaValue(remaining, service.limitUnit),
        convertedToPaid
      });
    } catch (err) {
      showToast(errorMessage(err) || 'Unable to complete booking.');
    } finally {
      setBookingUnpaidId(null);
    }
  };

  // PAID / DISCOUNTED SERVICE: Always open the paid booking flow
  const handleBookPaidService = (service: ServiceItem) => {
    if (PARTNER_PAGES[service.id]) {
      navigate(PARTNER_PAGES[service.id]);
      return;
    }
    if (service.id === 'full-body-checkup') {
      navigate('/user/health-checkups');
      return;
    }
    if (service.id === 'pharmacy') {
      navigate('/user/medicine-orders');
      return;
    }
    if (service.id === 'tele-consultation' || service.id === 'specialist-consult') {
      setTeleFlowConfig({
        isOpen: true,
        serviceId: service.id,
        initialBranch: service.id === 'specialist-consult' ? 'choose-speciality' : 'choose-type'
      });
      return;
    }

    setPaidFlowService(service);
    setPaidStep('confirm-pay');
    setPaidPaymentMethod('UPI');
    setPaidError('');
    setPaidConfirmedCode('');
  };

  const handleConfirmGenericPaidBooking = async () => {
    if (!paidFlowService) return;
    setPaidSubmitting(true);
    setPaidError('');

    const finalAmount = getEffectivePaidAmount(paidFlowService);

    try {
      const response = await fetch(`${API_URL}/api/user/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({
          serviceId: paidFlowService.id,
          serviceTitle: paidFlowService.title,
          consultationType:
            paidFlowService.serviceTier === 'discount' ? 'Discounted Service' : 'Paid Service',
          speciality: paidFlowService.title,
          patientName: getPatientName(),
          bookingDate: paidDate,
          bookingTime: paidTime,
          mode: 'Clinic / Home Visit',
          paymentType: 'Paid',
          paymentMethod: paidPaymentMethod,
          amount: finalAmount
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Booking failed. Please try again.');
      }

      const code = result.data?.booking_code || `ZC-${Math.floor(100000 + Math.random() * 900000)}`;
      setPaidConfirmedCode(code);
      setPaidStep('booked');
      showToast(`${paidFlowService.title} booked! Booking ID: ${code}`);
    } catch (err) {
      setPaidError(errorMessage(err) || 'Unable to complete booking.');
    } finally {
      setPaidSubmitting(false);
    }
  };

  const handleTeleBookingSuccess = (data: {
    bookingCode: string;
    serviceId: string;
    consultationTitle: string;
    isSponsoredFree: boolean;
  }) => {
    showToast(data.consultationTitle + ' booking saved.');
  };

  const handleLinkInsurance = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { [key: string]: string } = {};
    if (!insForm.partnerName.trim()) errors.partnerName = 'Insurance partner name is required';
    if (!insForm.policyNumber.trim()) errors.policyNumber = 'Policy number is required';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const newIns: InsuranceDetails = {
      partnerName: insForm.partnerName.trim(),
      planName: insForm.planName,
      policyNumber: insForm.policyNumber.trim().toUpperCase(),
      validTill: '31 Dec 2026',
      status: 'Active'
    };

    setInsurance(newIns);
    setServices(buildServicesForUser(activeSubscription, newIns));
    setInsForm({ partnerName: '', planName: 'Corporate Health Plan', policyNumber: '' });
    setFormErrors({});
    setShowAddInsuranceModal(false);
    showToast('Insurance linked successfully! Sponsored benefits are now unlocked.');
  };

  const handleUnlinkInsurance = () => {
    setInsurance(null);
    setServices(buildServicesForUser(activeSubscription, null));
    setShowDetailsModal(false);
    showToast('Insurance unlinked.');
  };

  return (
    <div className="w-full space-y-8 pb-10 animate-in fade-in duration-500">
      {/* Tele Consultation Paid Booking Flow Modal */}
      {teleFlowConfig.isOpen && <TeleConsultationFlowModal
        isOpen={teleFlowConfig.isOpen}
        onClose={() => setTeleFlowConfig((prev) => ({ ...prev, isOpen: false }))}
        serviceId={teleFlowConfig.serviceId}
        isSponsoredFree={false}
        initialBranch={teleFlowConfig.initialBranch}
        onBookingSuccess={handleTeleBookingSuccess}
        onOpenConsultation={code => navigate('/user/consultations?booking=' + encodeURIComponent(code))}
      />}

      {/* UNPAID SERVICE CONFIRMATION POPUP */}
      {unpaidConfirmation && (
        <div role="dialog" aria-modal="true" className="zc-modal-overlay z-50 animate-in fade-in duration-200">
          <div className="bg-surface rounded-xl p-6 sm:p-7 max-w-md w-full shadow-lg border border-gray-100 relative text-center space-y-5 animate-in zoom-in-95 duration-200">
            <button
              type="button" aria-label="Close" data-zc-close
              onClick={() => setUnpaidConfirmation(null)}
              className="absolute top-3 right-3 sm:top-5 sm:right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25">
              <FiCheckCircle className="w-8 h-8" />
            </div>

            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold mb-2">
                {unpaidConfirmation.sourceLabel} • ₹0
              </span>
              <h3 className="font-heading text-2xl font-bold text-gray-900">
                Service Booked!
              </h3>
              <p className="text-[13px] text-gray-500 font-medium mt-1">
                Your <strong>{unpaidConfirmation.serviceTitle}</strong> is confirmed under your active plan benefits.
              </p>
              <p className="text-[11px] font-mono font-bold text-brand mt-1.5">
                Booking ID: {unpaidConfirmation.bookingCode}
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl border border-gray-100 p-4 space-y-2.5 text-[13px] text-left">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-semibold flex items-center gap-2">
                  <FiCalendar className="w-4 h-4 text-brand" /> Date
                </span>
                <span className="font-bold text-gray-900">{unpaidConfirmation.date}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-semibold flex items-center gap-2">
                  <FiClock className="w-4 h-4 text-brand" /> Slot
                </span>
                <span className="font-bold text-gray-900">{unpaidConfirmation.time}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-semibold">Remaining Free Quota</span>
                <span className="font-bold text-emerald-600">{unpaidConfirmation.remainingText}</span>
              </div>
            </div>

            {unpaidConfirmation.convertedToPaid && (
              <div className="rounded-xl bg-orange-50 border border-orange-200/80 p-3 text-[11px] font-semibold text-orange-800">
                Your free quota for this service is now complete. Future bookings are available under <strong>Paid Services</strong>.
              </div>
            )}

            <button
              type="button"
              onClick={() => setUnpaidConfirmation(null)}
              className="w-full py-3 px-5 rounded-full bg-primary hover:bg-primary-hover text-white text-[13px] font-bold shadow-md shadow-primary/20 transition-all"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* GENERIC PAID / DISCOUNTED SERVICE BOOKING FLOW MODAL */}
      {paidFlowService && (
        <div role="dialog" aria-modal="true" className="zc-modal-overlay zc-modal-full z-50 animate-in fade-in duration-200">
          <div className="bg-surface rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto shadow-lg border border-gray-100 relative animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-heading text-[16px] font-bold text-gray-900">
                {paidStep === 'confirm-pay' ? 'Confirm & Pay' : 'Booking Confirmed'}
              </h2>
              <button aria-label="Close" data-zc-close
                type="button"
                onClick={() => setPaidFlowService(null)}
                className="p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {paidStep === 'confirm-pay' ? (
                <div className="space-y-5">
                  <div className="rounded-xl bg-brand-soft border border-purple-100 p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${paidFlowService.iconBg} ${paidFlowService.iconColor}`}>
                        {paidFlowService.icon}
                      </div>
                      <div>
                        <p className="text-[14px] font-bold text-gray-900">{paidFlowService.title}</p>
                        <p className="text-[11px] font-medium text-gray-500">
                          {paidFlowService.serviceTier === 'discount' && paidFlowService.discountBadge
                            ? `${activeSubscription?.plan_name || 'Plan'} • ${paidFlowService.discountBadge}`
                            : hasAnyPlan
                            ? 'Member Rate'
                            : 'Individual Rate'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {paidFlowService.serviceTier === 'discount' && paidFlowService.discountPercent && (
                        <p className="text-[11px] font-semibold text-gray-400 line-through">
                          {paidFlowService.paidPrice}
                        </p>
                      )}
                      <span className="font-heading text-xl font-bold text-brand">
                        ₹{getEffectivePaidAmount(paidFlowService).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Preferred Date</label>
                      <select
                        value={paidDate}
                        onChange={(e) => setPaidDate(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-[12px] font-bold text-gray-800 bg-surface outline-none focus:border-primary"
                      >
                        <option value="Thu, Nov 14, 2026">Thu, Nov 14, 2026</option>
                        <option value="Fri, Nov 15, 2026">Fri, Nov 15, 2026</option>
                        <option value="Sat, Nov 16, 2026">Sat, Nov 16, 2026</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Time Slot</label>
                      <select
                        value={paidTime}
                        onChange={(e) => setPaidTime(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-[12px] font-bold text-gray-800 bg-surface outline-none focus:border-primary"
                      >
                        <option value="09:00 AM">09:00 AM</option>
                        <option value="10:30 AM">10:30 AM</option>
                        <option value="02:00 PM">02:00 PM</option>
                        <option value="05:00 PM">05:00 PM</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-[12px] font-bold text-gray-900">Payment Method</p>
                    <div className="space-y-2">
                      {[
                        { id: 'UPI' as PaymentMethod, label: 'UPI (GPay / PhonePe / Paytm)', icon: <FiSmartphone className="w-4 h-4 text-emerald-600" /> },
                        { id: 'Card' as PaymentMethod, label: 'Debit / Credit Card', icon: <FiCreditCard className="w-4 h-4 text-blue-600" /> },
                        { id: 'NetBanking' as PaymentMethod, label: 'Net Banking', icon: <FiGlobe className="w-4 h-4 text-brand" /> },
                        { id: 'Wallet' as PaymentMethod, label: 'Wallet', icon: <FiBriefcase className="w-4 h-4 text-amber-600" /> }
                      ].map((method) => (
                        <label
                          key={method.id}
                          className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                            paidPaymentMethod === method.id
                              ? 'bg-brand-soft border-primary shadow-xs'
                              : 'bg-surface border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="genericPaidMethod"
                            checked={paidPaymentMethod === method.id}
                            onChange={() => setPaidPaymentMethod(method.id)}
                            className="w-4 h-4 text-brand focus:ring-primary"
                          />
                          {method.icon}
                          <span className="text-[13px] font-bold text-gray-800">{method.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {paidError && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-xl text-[12px] font-semibold text-center">
                      {paidError}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={paidSubmitting}
                    onClick={handleConfirmGenericPaidBooking}
                    className="w-full py-3.5 px-5 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-primary/20 transition-all"
                  >
                    {paidSubmitting ? (
                      <>
                        <FiLoader className="w-4 h-4 animate-spin" /> Processing...
                      </>
                    ) : (
                      <>
                        Pay ₹{getEffectivePaidAmount(paidFlowService).toLocaleString('en-IN')} & Book Now{' '}
                        <FiArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="text-center space-y-5 py-2">
                  <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25">
                    <FiCheckCircle className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-heading text-2xl font-bold text-gray-900">Service Booked!</h3>
                    <p className="text-[13px] text-gray-500 font-medium mt-1">
                      Your <strong>{paidFlowService.title}</strong> is confirmed.
                    </p>
                    <p className="text-[11px] font-mono font-bold text-brand mt-1.5">
                      Booking ID: {paidConfirmedCode}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-xl border border-gray-100 p-4 space-y-2.5 text-[13px] text-left">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 font-semibold">Date</span>
                      <span className="font-bold text-gray-900">{paidDate}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 font-semibold">Time</span>
                      <span className="font-bold text-gray-900">{paidTime}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 font-semibold">Amount Paid</span>
                      <span className="font-bold text-emerald-600">
                        ₹{getEffectivePaidAmount(paidFlowService).toLocaleString('en-IN')} ({paidPaymentMethod})
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaidFlowService(null)}
                    className="w-full py-3 px-5 rounded-full bg-primary hover:bg-primary-hover text-white text-[13px] font-bold shadow-md shadow-primary/20 transition-all"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Booking / Action Toast */}
      {bookingToast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3.5 rounded-xl flex items-center justify-between shadow-sm animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3">
            <FiCheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-[13px] font-bold">{bookingToast}</span>
          </div>
          <button onClick={() => setBookingToast('')} className="text-emerald-600 hover:text-emerald-800">
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Add Insurance Modal */}
      {showAddInsuranceModal && (
        <div role="dialog" aria-modal="true" className="zc-modal-overlay zc-modal-full z-50 animate-in fade-in duration-200">
          <div className="bg-surface rounded-xl p-6 sm:p-7 max-w-md w-full shadow-lg border border-gray-100 relative animate-in zoom-in-95 duration-200">
            <button
              type="button" aria-label="Close" data-zc-close
              onClick={() => { setShowAddInsuranceModal(false); setFormErrors({}); }}
              className="absolute top-3 right-3 sm:top-5 sm:right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-11 h-11 rounded-xl bg-purple-100 text-brand flex items-center justify-center shrink-0">
                <FiShield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-[18px] font-bold text-gray-900">Link Health Insurance</h3>
                <p className="text-[12px] text-gray-500 font-medium">Unlock your sponsored healthcare benefits</p>
              </div>
            </div>

            <form onSubmit={handleLinkInsurance} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1">Insurance Partner</label>
                <input
                  type="text"
                  value={insForm.partnerName}
                  onChange={(e) => { setInsForm({ ...insForm, partnerName: e.target.value }); setFormErrors({ ...formErrors, partnerName: '' }); }}
                  placeholder="e.g. WellCare Insurance"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-[13px] outline-none transition-all ${
                    formErrors.partnerName ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-primary'
                  }`}
                />
                {formErrors.partnerName && <p className="text-red-500 text-[11px] font-semibold mt-1">{formErrors.partnerName}</p>}
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1">Plan Type</label>
                <select
                  value={insForm.planName}
                  onChange={(e) => setInsForm({ ...insForm, planName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-primary text-[13px] outline-none bg-surface"
                >
                  <option value="Corporate Health Plan">Corporate Health Plan</option>
                  <option value="Family Floater Plan">Family Floater Plan</option>
                  <option value="Individual Health Plan">Individual Health Plan</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1">Policy / Member ID</label>
                <input
                  type="text"
                  value={insForm.policyNumber}
                  onChange={(e) => { setInsForm({ ...insForm, policyNumber: e.target.value }); setFormErrors({ ...formErrors, policyNumber: '' }); }}
                  placeholder="e.g. WCI-2026-884920"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-[13px] outline-none transition-all ${
                    formErrors.policyNumber ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-primary'
                  }`}
                />
                {formErrors.policyNumber && <p className="text-red-500 text-[11px] font-semibold mt-1">{formErrors.policyNumber}</p>}
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => { setShowAddInsuranceModal(false); setFormErrors({}); }}
                  className="px-4 py-2.5 rounded-xl text-[13px] font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-[13px] font-bold shadow-md shadow-primary/20 transition-all"
                >
                  <FiCheck className="w-4 h-4" /> Link Insurance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Insurance Details Modal */}
      {showDetailsModal && insurance && (
        <div role="dialog" aria-modal="true" className="zc-modal-overlay z-50 animate-in fade-in duration-200">
          <div className="bg-surface rounded-xl p-6 sm:p-7 max-w-md w-full shadow-lg border border-gray-100 relative space-y-5 animate-in zoom-in-95 duration-200">
            <button
              type="button" aria-label="Close" data-zc-close
              onClick={() => setShowDetailsModal(false)}
              className="absolute top-3 right-3 sm:top-5 sm:right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-brand flex items-center justify-center shrink-0">
                <FiShield className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading text-[18px] font-bold text-gray-900">{insurance.partnerName}</h3>
                <p className="text-[12px] text-emerald-600 font-bold flex items-center gap-1">
                  <FiCheckCircle className="w-3.5 h-3.5" /> {insurance.status} Policy
                </p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 space-y-3 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium flex items-center gap-1.5">
                  <FiFileText className="w-3.5 h-3.5 text-brand" /> Plan Name
                </span>
                <span className="font-bold text-gray-900">{insurance.planName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium flex items-center gap-1.5">
                  <FiShield className="w-3.5 h-3.5 text-brand" /> Policy Number
                </span>
                <span className="font-mono font-bold text-brand">{insurance.policyNumber}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium flex items-center gap-1.5">
                  <FiCalendar className="w-3.5 h-3.5 text-brand" /> Valid Until
                </span>
                <span className="font-bold text-gray-900">{insurance.validTill}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={handleUnlinkInsurance}
                className="text-[12px] font-bold text-red-500 hover:text-red-700 transition-colors"
              >
                Unlink Insurance
              </button>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-[13px] font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-brand" onClick={() => navigate('/user/consultations')}>Instant Doctor Consultation</button>
        <button type="button" className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-brand" onClick={() => navigate('/user/medicine-orders')}>Order Medicine</button>
      </div>

      {/* =========================================================
          1. PREMIUM HERO BANNER (SUBSCRIPTION / INSURANCE / INDIVIDUAL)
         ========================================================= */}
      <div data-tour="services-hero" className="relative overflow-hidden rounded-xl bg-surface border border-line text-fg p-4 sm:p-5 lg:p-6 shadow-xs">

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-fg-subtle">
              {hasActiveSubscription ? (
                <>
                  <FiAward className="w-3.5 h-3.5 text-accent" />
                  <span>{activeSubscription?.plan_name} Active • Free Quotas & Discounts Unlocked</span>
                </>
              ) : hasActiveInsurance ? (
                <>
                  <FiGift className="w-3.5 h-3.5 text-accent" />
                  <span>Insurance Onboarded • Free Quota + Member Rates</span>
                </>
              ) : (
                <>
                  <FiUser className="w-3.5 h-3.5 text-accent" />
                  <span>Individual Account • Special Member Pricing</span>
                </>
              )}
            </div>

            <h1 className="font-heading text-2xl sm:text-[26px] lg:text-[28px] font-bold tracking-tight leading-tight">
              {hasAnyPlan ? 'Sponsored & Plan Services' : 'Healthcare Services'}
            </h1>
            <p className="text-[14px] text-fg-muted font-medium leading-relaxed">
              {hasActiveSubscription
                ? `Your ${activeSubscription?.plan_name} unlocks free ₹0 consultations, diagnostic & pharmacy discounts, and member pricing. Exhausted quotas automatically continue at paid rates.`
                : hasActiveInsurance && insurance
                ? `You are onboarded under ${insurance.partnerName}. Use your ₹0 sponsored benefits first — once a quota is completed, it automatically continues at discounted member rates.`
                : 'Access essential healthcare services at exclusive member pricing, or subscribe to a Zoro Care plan / link insurance to unlock free & discounted benefits.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {hasActiveSubscription ? (
                <button
                  onClick={() => navigate('/user/subscription')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-[13px] font-bold shadow-xs transition-all"
                >
                  Manage Subscription <FiArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => navigate('/user/subscription')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-[13px] font-bold shadow-xs transition-all"
                >
                  <FiAward className="w-4 h-4" /> Explore Subscription Plans
                </button>
              )}

              {hasActiveInsurance ? (
                <button data-tour="services-insurance"
                  onClick={() => setShowDetailsModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface hover:bg-surface-2 border border-line text-fg text-[13px] font-semibold transition-all"
                >
                  View Insurance <FiExternalLink className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button data-tour="services-insurance"
                  onClick={() => setShowAddInsuranceModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface hover:bg-surface-2 border border-line text-fg text-[13px] font-semibold transition-all"
                >
                  <FiPlus className="w-3.5 h-3.5" /> Link Insurance
                </button>
              )}
            </div>
          </div>

          {/* Right Glassmorphic Coverage Card */}
          <div className="bg-surface-2 rounded-xl p-5 border border-line w-full xl:w-auto xl:min-w-[390px] space-y-4">
            {loadingSub ? (
              <div className="py-6 flex items-center justify-center gap-2 text-fg-muted text-[13px] font-semibold">
                <FiLoader className="w-4 h-4 animate-spin" /> Loading your active plan...
              </div>
            ) : hasActiveSubscription && activeSubscription ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-surface-2 flex items-center justify-center shrink-0">
                      <FiAward className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                        Active Subscription
                      </p>
                      <p className="text-[15px] font-bold text-fg leading-tight mt-0.5">
                        {activeSubscription.plan_name}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-400/30 text-emerald-600 text-[11px] font-bold">
                    <FiCheckCircle className="w-3 h-3" /> Active
                  </span>
                </div>

                <div className="grid grid-cols-2 divide-x divide-line pt-3 border-t border-line">
                  <div className="pr-4">
                    <p className="text-[11px] font-medium text-fg-muted">Coverage</p>
                    <p className="text-[13px] font-bold text-fg mt-0.5 truncate">{activeSubscription.family_access}</p>
                  </div>
                  <div className="pl-4">
                    <p className="text-[11px] font-medium text-fg-muted">Valid Until</p>
                    <p className="text-[13px] font-bold text-emerald-600 mt-0.5">{formatDate(activeSubscription.end_date)}</p>
                  </div>
                </div>
              </>
            ) : hasActiveInsurance && insurance ? (
              <div role="button" tabIndex={0} onClick={() => setShowDetailsModal(true)} className="cursor-pointer space-y-4 group">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-surface-2 flex items-center justify-center shrink-0">
                      <FiShield className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                        Insurance Partner
                      </p>
                      <p className="text-[15px] font-bold text-fg leading-tight mt-0.5">
                        {insurance.partnerName}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-400/30 text-emerald-600 text-[11px] font-bold">
                    <FiCheckCircle className="w-3 h-3" /> {insurance.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 divide-x divide-line pt-3 border-t border-line">
                  <div className="pr-4">
                    <p className="text-[11px] font-medium text-fg-muted">Plan</p>
                    <p className="text-[13px] font-bold text-fg mt-0.5 truncate">{insurance.planName}</p>
                  </div>
                  <div className="pl-4 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-medium text-fg-muted">Policy ID</p>
                      <p className="font-mono text-[12px] font-bold text-emerald-600 mt-0.5">{insurance.policyNumber}</p>
                    </div>
                    <FiChevronRight className="w-4 h-4 text-fg-subtle group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-400/20 text-accent flex items-center justify-center shrink-0">
                    <FiAlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[15px] font-bold text-fg leading-tight">Individual Member Account</p>
                    <p className="text-[12px] text-fg-muted font-medium mt-1 leading-relaxed">
                      Subscribe to a Zoro Care plan or link your insurance policy to unlock ₹0 services & discounts.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/user/subscription')}
                  className="w-full py-2.5 px-4 rounded-xl bg-primary text-white hover:bg-primary-hover text-[12px] font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all"
                >
                  <FiAward className="w-4 h-4" /> View Subscription Plans
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================
          2. SPONSORED / INCLUDED SERVICES (UNPAID • ₹0)
         ========================================================= */}
      {hasAnyPlan && (
        <div data-tour="services-sponsored" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
            <div>
              <h2 className="font-heading text-xl sm:text-[22px] font-bold text-gray-900 tracking-tight">
                Sponsored & Included Services (Unpaid • ₹0)
              </h2>
              <p className="text-[13px] text-gray-500 font-medium mt-0.5">
                Book directly using your active {hasActiveSubscription ? activeSubscription?.plan_name : 'insurance'} quota. Completed quotas automatically move to Paid Services below.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 text-[11px] font-bold self-start sm:self-auto">
              <FiCheckCircle className="w-3.5 h-3.5" /> {unpaidSponsoredServices.length} Free Benefits Active
            </span>
          </div>

          {unpaidSponsoredServices.length === 0 ? (
            <div className="rounded-xl bg-gray-50 border border-dashed border-gray-200 p-8 text-center space-y-2">
              <FiActivity className="w-7 h-7 text-brand mx-auto" />
              <p className="text-[14px] font-bold text-gray-900">All Free Quotas Completed</p>
              <p className="text-[12px] text-gray-500 font-medium">
                Your services have been automatically moved to Paid Services below at member rates.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {unpaidSponsoredServices.map((service) => {
                const total = service.totalLimit ?? 1;
                const used = service.usedValue ?? 0;
                const remaining = Math.max(0, total - used);
                const usagePercent = Math.min(100, Math.round((used / total) * 100));
                const isBooking = bookingUnpaidId === service.id;

                return (
                  <div
                    key={service.id}
                    className={`bg-surface rounded-xl border border-gray-100 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 group ${service.hoverBorder}`}
                  >
                    <div className="relative h-36 w-full overflow-hidden bg-gray-100">
                      <img
                        src={service.image}
                        alt={service.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/5 to-transparent" />

                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide shadow-sm bg-emerald-500 text-white">
                        {service.sourceLabel === 'Subscription' ? 'Plan Included • ₹0' : 'Sponsored • ₹0'}
                      </span>

                      <div
                        className={`absolute bottom-3 left-3 w-9 h-9 rounded-xl flex items-center justify-center shadow-md border border-white/80 ${service.iconBg} ${service.iconColor}`}
                      >
                        {service.icon}
                      </div>
                    </div>

                    <div className="p-5 flex flex-col flex-1 justify-between">
                      <div>
                        <h3 className="font-heading text-[16px] font-bold text-gray-900 group-hover:text-brand transition-colors">
                          {service.title}
                        </h3>

                        <div className="mt-3 space-y-2.5">
                          <p className="text-[12px] text-gray-600 font-medium">
                            <strong className="text-gray-900 font-bold">Included:</strong> {service.includedText}
                          </p>

                          <div className="space-y-1.5">
                            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary transition-all duration-500"
                                style={{ width: `${Math.max(usagePercent, 6)}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[11px] font-semibold text-gray-500">
                              <span>
                                Used:{' '}
                                <strong className="text-gray-800">
                                  {formatQuotaValue(used, service.limitUnit)}
                                </strong>
                              </span>
                              <span>
                                Remaining:{' '}
                                <strong className="text-emerald-600">
                                  {formatQuotaValue(remaining, service.limitUnit)}
                                </strong>
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isBooking}
                        onClick={() => handleBookUnpaidService(service)}
                        className="w-full mt-5 py-2.5 px-4 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 shadow-md shadow-primary/20 transition-all"
                      >
                        {isBooking ? (
                          <>
                            <FiLoader className="w-3.5 h-3.5 animate-spin" /> Booking...
                          </>
                        ) : (
                          <>
                            {service.sponsoredCta}
                            <FiArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="rounded-xl bg-brand-soft border border-purple-100 px-5 py-3.5 flex items-center gap-3 text-[12px] text-gray-600 font-medium">
            <div className="w-7 h-7 rounded-lg bg-surface text-brand shadow-xs flex items-center justify-center shrink-0">
              <FiInfo className="w-4 h-4" />
            </div>
            <p>
              <strong className="text-gray-900 font-bold">Note:</strong> Included benefits are part of your active coverage. Once your free limit is reached, the service automatically converts to a Paid Service below.
            </p>
          </div>
        </div>
      )}

      {/* =========================================================
          3. DISCOUNTED SERVICES (SUBSCRIPTION PLAN DISCOUNTS)
         ========================================================= */}
      {discountedServices.length > 0 && (
        <div data-tour="services-discounted" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
            <div>
              <h2 className="font-heading text-xl sm:text-[22px] font-bold text-gray-900 tracking-tight">
                Discounted Services ({activeSubscription?.plan_name})
              </h2>
              <p className="text-[13px] text-gray-500 font-medium mt-0.5">
                Exclusive subscription discounts automatically applied at checkout.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 text-accent border border-orange-200/70 text-[11px] font-bold self-start sm:self-auto">
              <FiTag className="w-3.5 h-3.5" /> {discountedServices.length} Discounted Services
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {discountedServices.map((service) => {
              const discountedPrice = getEffectivePaidAmount(service);

              return (
                <div
                  key={service.id}
                  className={`bg-surface rounded-xl border border-orange-100 overflow-hidden flex flex-col justify-between shadow-[0_6px_24px_-12px_rgba(253,88,0,0.08)] hover:shadow-[0_16px_34px_-14px_rgba(253,88,0,0.18)] hover:-translate-y-1 transition-all duration-300 group ${service.hoverBorder}`}
                >
                  <div className="relative h-36 w-full overflow-hidden bg-gray-100">
                    <img
                      src={service.image}
                      alt={service.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/5 to-transparent" />

                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide shadow-sm bg-accent text-white">
                      {service.discountBadge}
                    </span>

                    <div
                      className={`absolute bottom-3 left-3 w-9 h-9 rounded-xl flex items-center justify-center shadow-md border border-white/80 ${service.iconBg} ${service.iconColor}`}
                    >
                      {service.icon}
                    </div>
                  </div>

                  <div className="p-5 flex flex-col flex-1 justify-between">
                    <div>
                      <h3 className="font-heading text-[16px] font-bold text-gray-900 group-hover:text-brand transition-colors">
                        {service.title}
                      </h3>

                      <p className="text-[12px] text-gray-500 font-medium leading-relaxed mt-2 min-h-[36px]">
                        {service.paidDescription}
                      </p>

                      <div className="flex items-baseline gap-2 pt-3">
                        <span className="font-heading text-2xl font-bold text-brand">
                          ₹{discountedPrice.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[12px] font-semibold text-gray-400 line-through">
                          {service.paidPrice}
                        </span>
                        <span className="text-[11px] font-medium text-gray-500">{service.paidUnit}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBookPaidService(service)}
                      className="w-full mt-5 py-2.5 px-4 rounded-full bg-accent hover:bg-accent-hover text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 shadow-md shadow-accent/20 transition-all"
                    >
                      Book with Discount
                      <FiArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================
          4. PAID SERVICES (EVERY PAID SERVICE OPENS PAID BOOKING FLOW)
         ========================================================= */}
      <div data-tour="services-paid" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div>
            <h2 className="font-heading text-xl sm:text-[22px] font-bold text-gray-900 tracking-tight">
              {hasAnyPlan ? 'Paid Services' : 'Available Services (Paid)'}
            </h2>
            <p className="text-[13px] text-gray-500 font-medium mt-0.5">
              {hasAnyPlan
                ? 'Additional healthcare services and completed free quotas available at member pricing.'
                : 'Book consultations, lab tests, dental, eye care, and wellness packages at transparent member rates.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-50 text-brand border border-purple-100 text-[11px] font-bold self-start sm:self-auto">
            {paidServices.length} Services Available
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {paidServices.map((service) => {
            const isConvertedFromUnpaid = service.serviceTier === 'unpaid';

            return (
              <div
                key={service.id}
                className={`bg-surface rounded-xl border border-gray-100 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 group ${service.hoverBorder}`}
              >
                <div className="relative h-36 w-full overflow-hidden bg-gray-100">
                  <img
                    src={service.image}
                    alt={service.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/5 to-transparent" />

                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide shadow-sm ${
                      isConvertedFromUnpaid
                        ? 'bg-accent text-white'
                        : 'bg-surface/95 text-brand'
                    }`}
                  >
                    {isConvertedFromUnpaid ? 'Quota Used • Paid' : 'Member Rate'}
                  </span>

                  <div
                    className={`absolute bottom-3 left-3 w-9 h-9 rounded-xl flex items-center justify-center shadow-md border border-white/80 ${service.iconBg} ${service.iconColor}`}
                  >
                    {service.icon}
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <h3 className="font-heading text-[16px] font-bold text-gray-900 group-hover:text-brand transition-colors">
                      {service.title}
                    </h3>

                    {isConvertedFromUnpaid && (
                      <p className="text-[11px] font-bold text-accent mt-1">
                        Free quota completed ({service.includedText})
                      </p>
                    )}

                    <p className="text-[12px] text-gray-500 font-medium leading-relaxed mt-2 min-h-[36px]">
                      {service.paidDescription}
                    </p>

                    <div className="flex items-baseline gap-1 pt-3">
                      <span className="text-[11px] font-semibold text-gray-400">From</span>
                      <span className="font-heading text-2xl font-bold text-brand">{service.paidPrice}</span>
                      <span className="text-[11px] font-medium text-gray-500">{service.paidUnit}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleBookPaidService(service)}
                    className="w-full mt-5 py-2.5 px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 shadow-md shadow-primary/20 transition-all"
                  >
                    Book Now
                    <FiArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default UserServicesCom;