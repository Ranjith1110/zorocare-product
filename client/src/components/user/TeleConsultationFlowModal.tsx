import { bookingRules, checkFields } from '../../../../server/src/care/validationRules';
import { useFormValidation } from '../care/formValidation';
import { CareApiError } from '../care/careApi';
import { useCare } from '../care/careHooks';
import { Field, Picker } from '../care/CareUi';
import { useRef, useState } from 'react';
import type { FC, ReactNode } from 'react';
import {
  FiArrowLeft, FiArrowRight, FiX, FiCheck, FiCheckCircle,
  FiShield, FiLock, FiZap, FiChevronRight, FiCalendar,
  FiClock, FiVideo, FiHeart, FiActivity, FiUser, FiLoader,
  FiSmartphone, FiCreditCard, FiGlobe, FiBriefcase
} from 'react-icons/fi';
import { TbStethoscope, TbBone, TbEar, TbMoodSmile } from 'react-icons/tb';

import { errorMessage } from '../common/errorMessage';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type FlowStep = 'choose-type' | 'gp-details' | 'choose-speciality' | 'speciality-details' | 'confirm-pay' | 'booked';
type PaymentMethod = 'UPI' | 'Card' | 'NetBanking' | 'Wallet';

interface SpecialityOption {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  originalPrice: number;
  icon: ReactNode;
  iconBg: string;
  iconColor: string;
  highlights: string[];
}

const specialities: SpecialityOption[] = [
  {
    id: 'gynecology',
    name: 'Gynecology',
    subtitle: "Women's Health",
    price: 599,
    originalPrice: 799,
    icon: <FiHeart className="w-5 h-5" />,
    iconBg: 'bg-pink-50',
    iconColor: 'text-pink-600',
    highlights: [
      "Women's health consultation",
      'Menstrual & hormonal issues',
      'Fertility, pregnancy planning',
      'PCOS, menopause & more'
    ],
  },
  {
    id: 'cardiology',
    name: 'Cardiology',
    subtitle: 'Heart Health',
    price: 599,
    originalPrice: 799,
    icon: <FiActivity className="w-5 h-5" />,
    iconBg: 'bg-rose-50',
    iconColor: 'text-rose-500',
    highlights: [
      'Blood pressure & cholesterol review',
      'Chest discomfort & palpitations',
      'ECG & cardiac report analysis',
      'Preventive heart care plan'
    ],
  },
  {
    id: 'orthopedics',
    name: 'Orthopedics',
    subtitle: 'Bones & Joints',
    price: 599,
    originalPrice: 799,
    icon: <TbBone className="w-5 h-5" />,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600',
    highlights: [
      'Back, knee & joint pain relief',
      'Sports injuries & sprains',
      'X-ray & MRI report guidance',
      'Posture & mobility advice'
    ],
  },
  {
    id: 'dermatology',
    name: 'Dermatology',
    subtitle: 'Skin, Hair & Nails',
    price: 599,
    originalPrice: 799,
    icon: <TbMoodSmile className="w-5 h-5" />,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600',
    highlights: [
      'Acne, rashes & skin allergies',
      'Hair fall & scalp treatments',
      'Personalized skincare routine',
      'Prescription & follow-up care'
    ],
  },
  {
    id: 'ent',
    name: 'ENT',
    subtitle: 'Ear, Nose & Throat',
    price: 599,
    originalPrice: 799,
    icon: <TbEar className="w-5 h-5" />,
    iconBg: 'bg-sky-50',
    iconColor: 'text-sky-600',
    highlights: [
      'Sinusitis, cold & throat pain',
      'Earache & hearing concerns',
      'Allergy & breathing guidance',
      'Quick digital prescription'
    ],
  },
  {
    id: 'gastroenterology',
    name: 'Gastroenterology',
    subtitle: 'Digestive Health',
    price: 599,
    originalPrice: 799,
    icon: <TbStethoscope className="w-5 h-5" />,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
    highlights: [
      'Acidity, bloating & indigestion',
      'Gut health & diet planning',
      'Liver & stomach concerns',
      'Lab test recommendations'
    ],
  }
];

export interface TeleConsultationFlowModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceId: string;
  isSponsoredFree: boolean;
  initialBranch?: 'choose-type' | 'choose-speciality';
  onOpenConsultation: (bookingCode: string) => void;
  onBookingSuccess: (bookingData: {
    bookingCode: string;
    serviceId: string;
    consultationTitle: string;
    isSponsoredFree: boolean;
  }) => void;
}

const TeleConsultationFlowModal: FC<TeleConsultationFlowModalProps> = ({
  isOpen,
  onClose,
  serviceId,
  isSponsoredFree,
  initialBranch = 'choose-type',
  onBookingSuccess,
  onOpenConsultation
}) => {
  const [step, setStep] = useState<FlowStep>(initialBranch);
  const [selectedBranch, setSelectedBranch] = useState<'gp' | 'speciality'>(initialBranch==='choose-speciality'?'speciality':'gp');
  const [selectedSpeciality, setSelectedSpeciality] = useState<SpecialityOption>(specialities[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [bookingDate, setBookingDate] = useState<string>('');
  const [bookingTime, setBookingTime] = useState<string>('');
  const activeSubmit=useRef(false);
  const validation=useFormValidation();
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [confirmedCode, setConfirmedCode] = useState<string>('');
  const [calendarAdded, setCalendarAdded] = useState<boolean>(false);

  const dependents=useCare<{dependents:{id:number;name:string;relation:string}[]}>('user',isOpen?'/consultations/options':null);
  const [dependent,setDependent]=useState('');

  if (!isOpen) return null;

  const isGP = selectedBranch === 'gp';
  const consultationTitle = isGP ? 'General Physician' : `${selectedSpeciality.name} Consultation`;
  const feeAmount = isSponsoredFree ? 0 : isGP ? 299 : selectedSpeciality.price;
  const originalFee = isGP ? 399 : selectedSpeciality.originalPrice;

  const handleBack = () => {
    setErrorMsg('');
    if (step === 'gp-details' || step === 'choose-speciality') {
      setStep('choose-type');
    } else if (step === 'speciality-details') {
      setStep('choose-speciality');
    } else if (step === 'confirm-pay') {
      setStep(isGP ? 'gp-details' : 'speciality-details');
    }
  };

  const handleConfirmBooking = async () => {
    if(activeSubmit.current||!validation.check(()=>checkFields(bookingRules,{bookingDate,bookingTime,dependentId:dependent})))return;
    activeSubmit.current=true;
    setSubmitting(true);
    setErrorMsg('');

    try {
      const token = sessionStorage.getItem('user_token') || localStorage.getItem('user_token') || '';
      const storedUser = sessionStorage.getItem('user_data') || localStorage.getItem('user_data');
      let patientName = 'Self';
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          if (parsed.name) patientName = parsed.name;
        } catch {
          // ignore
        }
      }

      const response = await fetch(`${API_URL}/api/user/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          serviceId,
          serviceTitle: consultationTitle,
          consultationType: isGP ? 'General Physician' : 'Speciality Consultation',
          speciality: isGP ? 'General Physician' : selectedSpeciality.name,
          patientName,
          dependentId: dependent || undefined,
          bookingDate,
          bookingTime,
          mode: 'Online Consultation',
          paymentType: isSponsoredFree ? 'Sponsored' : 'Paid',
          paymentMethod: isSponsoredFree ? 'Insurance Sponsored' : paymentMethod,
          amount: feeAmount
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new CareApiError(result.message || 'Booking failed. Please try again.',result.fields);
      }

      const code = result.data?.booking_code;
      if(!code)throw new Error('The booking reference could not be confirmed. Check your history.');
      setConfirmedCode(code);
      setStep('booked');
      onBookingSuccess({
        bookingCode: code,
        serviceId,
        consultationTitle,
        isSponsoredFree
      });
    } catch (err) {
      if(err instanceof CareApiError&&Object.keys(err.fields).length)validation.report(err);
      else setErrorMsg(errorMessage(err) || 'Unable to complete booking.');
    } finally {
      activeSubmit.current=false;
      setSubmitting(false);
    }
  };

  const handleAddToCalendar = () => {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ZoroCare//Consultations//EN',
      'BEGIN:VEVENT',
      'UID:'+confirmedCode+'@zorocare',
      'DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z'),
      'DTSTART:'+bookingDate.replaceAll('-','')+'T'+bookingTime.replace(':','')+'00',
      'SUMMARY:ZoroCare consultation booking',
      'DESCRIPTION:Booking ID '+confirmedCode,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `zorocare-${confirmedCode || 'consultation'}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setCalendarAdded(true);
    window.setTimeout(()=>URL.revokeObjectURL(url),5000);
  };

  return (
    <div role="dialog" aria-modal="true" className="zc-modal-overlay zc-modal-full z-50 animate-in fade-in duration-200">
      <div className="bg-surface rounded-xl max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-lg border border-gray-100 relative animate-in zoom-in-95 duration-200">
        {/* Top Modal Header */}
        <div className="sticky top-0 z-20 bg-surface/95 px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {step !== 'choose-type' && step !== 'booked' && (
              <button
                type="button"
                onClick={handleBack}
                className="p-2 -ml-2 rounded-full text-gray-600 hover:bg-gray-100 hover:text-brand transition-colors"
              >
                <FiArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-heading text-[16px] font-bold text-gray-900">
              {step === 'choose-type' && 'Tele Consultation'}
              {step === 'gp-details' && 'General Physician'}
              {step === 'choose-speciality' && 'Speciality Consultation'}
              {step === 'speciality-details' && `${selectedSpeciality.name} Consultation`}
              {step === 'confirm-pay' && (isSponsoredFree ? 'Confirm Booking' : 'Confirm & Pay')}
              {step === 'booked' && 'Booking Confirmed'}
            </h2>
          </div>

          <button aria-label="Close" data-zc-close
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {/* =====================================================
              STEP 1: TELE CONSULTATION LANDING (GP vs SPECIALITY)
             ===================================================== */}
          {step === 'choose-type' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="rounded-xl overflow-hidden bg-brand-soft border border-purple-100 p-4 text-center">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface text-brand"><FiUser aria-hidden="true" className="h-6 w-6" /></span>
                <h3 className="font-heading text-xl font-bold text-gray-900 mt-4">
                  Consult a Doctor Online
                </h3>
                <p className="text-[12px] text-gray-500 font-medium mt-1">
                  Talk to qualified doctors from the comfort of your home, anytime.
                </p>
              </div>

              <div className="space-y-3">
                {/* Option 1: General Physician */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBranch('gp');
                    setBookingTime('10:30 AM');
                    setStep('gp-details');
                  }}
                  className="w-full p-4 rounded-xl border border-gray-100 hover:border-primary/40 bg-gray-50/70 hover:bg-brand-soft/60 flex items-center justify-between gap-3 text-left transition-all group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-purple-100 text-brand flex items-center justify-center shrink-0">
                      <FiUser className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-heading text-[14px] font-bold text-gray-900 group-hover:text-brand">
                        General Physician
                      </p>
                      <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                        For common health concerns like fever, cold, headache, etc.
                      </p>
                    </div>
                  </div>
                  <FiChevronRight className="w-5 h-5 text-gray-400 group-hover:text-brand shrink-0" />
                </button>

                {/* Option 2: Speciality Consultation */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBranch('speciality');
                    setBookingTime('11:30 AM');
                    setStep('choose-speciality');
                  }}
                  className="w-full p-4 rounded-xl border border-gray-100 hover:border-primary/40 bg-gray-50/70 hover:bg-brand-soft/60 flex items-center justify-between gap-3 text-left transition-all group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                      <TbStethoscope className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-heading text-[14px] font-bold text-gray-900 group-hover:text-brand">
                        Speciality Consultation
                      </p>
                      <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                        Consult with specialist doctors (Gynecologist, Cardiologist, etc.)
                      </p>
                    </div>
                  </div>
                  <FiChevronRight className="w-5 h-5 text-gray-400 group-hover:text-brand shrink-0" />
                </button>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-100 text-center">
                <div className="flex flex-col items-center gap-1">
                  <FiShield className="w-4 h-4 text-brand" />
                  <span className="text-[11px] font-bold text-gray-600">Verified Doctors</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <FiLock className="w-4 h-4 text-brand" />
                  <span className="text-[11px] font-bold text-gray-600">Secure & Private</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <FiZap className="w-4 h-4 text-brand" />
                  <span className="text-[11px] font-bold text-gray-600">Quick Consultation</span>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================
              STEP 2A: GENERAL PHYSICIAN DETAILS
             ===================================================== */}
          {step === 'gp-details' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-brand-soft rounded-xl p-4 border border-purple-100">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface text-brand"><FiUser aria-hidden="true" className="h-6 w-6" /></span>
                <ul className="space-y-2 text-[12px] font-semibold text-gray-700">
                  {[
                    'Consult for common health issues',
                    'Get advice, prescription & next steps',
                    'Online, from anywhere'
                  ].map((point) => (
                    <li key={point} className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <FiCheck className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Fee Card */}
              <div className="rounded-xl bg-gray-50 border border-gray-100 p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Consultation Fee</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="font-heading text-2xl font-bold text-gray-900">
                      {isSponsoredFree ? '₹0' : `₹${feeAmount}`}
                    </span>
                    <span className="text-[13px] font-semibold text-gray-400 line-through">₹{originalFee}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-bold">
                      {isSponsoredFree ? 'SPONSORED' : '25% OFF'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('confirm-pay')}
                className="w-full py-3.5 px-5 rounded-full bg-primary hover:bg-primary-hover text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-primary/20 transition-all"
              >
                {isSponsoredFree ? 'Continue to Confirm Booking' : 'Continue to booking'}
                <FiArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* =====================================================
              STEP 2B: CHOOSE SPECIALITY GRID
             ===================================================== */}
          {step === 'choose-speciality' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <p className="text-[13px] text-gray-500 font-medium">
                Choose a speciality to consult with an expert doctor.
              </p>

              <div className="grid grid-cols-2 gap-3">
                {specialities.map((spec) => {
                  const isSelected = selectedSpeciality.id === spec.id;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => {
                        setSelectedSpeciality(spec);
                        setStep('speciality-details');
                      }}
                      className={`p-4 rounded-xl border text-center flex flex-col items-center gap-2 transition-all hover:-translate-y-0.5 ${
                        isSelected
                          ? 'bg-brand-soft border-primary/50 shadow-sm'
                          : 'bg-surface border-gray-100 hover:border-primary/30 hover:bg-gray-50/70'
                      }`}
                    >
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${spec.iconBg} ${spec.iconColor}`}>
                        {spec.icon}
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-gray-900">{spec.name}</p>
                        <p className="text-[11px] font-medium text-gray-500 mt-0.5">{spec.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* =====================================================
              STEP 3B: SPECIALITY DETAILS
             ===================================================== */}
          {step === 'speciality-details' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-brand-soft rounded-xl p-4 border border-purple-100">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface text-brand"><FiUser aria-hidden="true" className="h-6 w-6" /></span>
                <ul className="space-y-2 text-[12px] font-semibold text-gray-700">
                  {selectedSpeciality.highlights.map((point) => (
                    <li key={point} className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <FiCheck className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-gray-50 border border-gray-100 p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Consultation Fee</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="font-heading text-2xl font-bold text-gray-900">
                      {isSponsoredFree ? '₹0' : `₹${feeAmount}`}
                    </span>
                    <span className="text-[13px] font-semibold text-gray-400 line-through">₹{originalFee}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-bold">
                      {isSponsoredFree ? 'SPONSORED' : '25% OFF'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('confirm-pay')}
                className="w-full py-3.5 px-5 rounded-full bg-primary hover:bg-primary-hover text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-primary/20 transition-all"
              >
                {isSponsoredFree ? 'Continue to Confirm Booking' : 'Continue to booking'}
                <FiArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* =====================================================
              STEP 4: CONFIRM & PAY
             ===================================================== */}
          {step === 'confirm-pay' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Summary Banner */}
              <div className="rounded-xl bg-brand-soft border border-purple-100 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-surface text-brand shadow-xs flex items-center justify-center shrink-0">
                    {isGP ? <FiUser className="w-5 h-5" /> : selectedSpeciality.icon}
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-gray-900">{consultationTitle}</p>
                    <p className="text-[11px] font-medium text-gray-500">Online consultation</p>
                  </div>
                </div>
                <span className="font-heading text-xl font-bold text-brand">
                  {isSponsoredFree ? '₹0' : `₹${feeAmount}`}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field {...validation.field('bookingDate',bookingRules.bookingDate)} label="Preferred date" required type="date" value={bookingDate} onChange={e=>setBookingDate(e.target.value)} />
                <Field {...validation.field('bookingTime',bookingRules.bookingTime)} label="Preferred time" required type="time" value={bookingTime} onChange={e=>setBookingTime(e.target.value)} />
                <Picker {...validation.field('dependentId',bookingRules.dependentId)} label="Patient" value={dependent} empty="Myself" onChange={setDependent}
                  options={(dependents.data?.dependents??[]).map(person=>({value:String(person.id),label:person.name+' · '+person.relation}))}/>
              </div>

              {/* Payment Method (Only when Paid) */}
              {!isSponsoredFree && (
                <div className="space-y-2.5">
                  <p className="text-[12px] font-bold text-gray-900">Preferred payment method</p>
                  <p className="text-xs text-fg-muted">This booking records your preference. Payment is not collected in this dialog.</p>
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
                          paymentMethod === method.id
                            ? 'bg-brand-soft border-primary shadow-xs'
                            : 'bg-surface border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="telePayment"
                          checked={paymentMethod === method.id}
                          onChange={() => setPaymentMethod(method.id)}
                          className="w-4 h-4 text-brand focus:ring-primary"
                        />
                        {method.icon}
                        <span className="text-[13px] font-bold text-gray-800">{method.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="bg-red-50 text-red-600 p-3 rounded-xl text-[12px] font-semibold text-center">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmBooking}
                className="w-full py-3.5 px-5 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-primary/20 transition-all"
              >
                {submitting ? (
                  <>
                    <FiLoader className="w-4 h-4 animate-spin" /> Processing...
                  </>
                ) : (
                  <>
                    {isSponsoredFree ? 'Confirm Free Booking (₹0)' : 'Confirm booking request'}
                    <FiArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* =====================================================
              STEP 5: CONSULTATION BOOKED CONFIRMATION
             ===================================================== */}
          {step === 'booked' && (
            <div className="text-center space-y-5 py-2 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25">
                <FiCheckCircle className="w-8 h-8" />
              </div>

              <div>
                <h3 className="font-heading text-2xl font-bold text-gray-900">
                  Consultation Booked!
                </h3>
                <p className="text-[13px] text-gray-500 font-medium mt-1">
                  Your {consultationTitle} booking was saved. Continue to request an available doctor.
                </p>
                {confirmedCode && (
                  <p className="text-[11px] font-mono font-bold text-brand mt-1.5">
                    Booking ID: {confirmedCode}
                  </p>
                )}
              </div>

              <div className="bg-gray-50 rounded-xl border border-gray-100 p-4 space-y-3 text-[13px] text-left">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 font-semibold flex items-center gap-2">
                    <FiCalendar className="w-4 h-4 text-brand" /> Date
                  </span>
                  <span className="font-bold text-gray-900">{bookingDate}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 font-semibold flex items-center gap-2">
                    <FiClock className="w-4 h-4 text-brand" /> Time
                  </span>
                  <span className="font-bold text-gray-900">{bookingTime}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 font-semibold flex items-center gap-2">
                    <FiVideo className="w-4 h-4 text-brand" /> Mode
                  </span>
                  <span className="font-bold text-gray-900">Online (Video Call)</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleAddToCalendar}
                  className="flex-1 py-3 px-4 rounded-full bg-surface hover:bg-purple-50 border border-primary/30 text-brand text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-all"
                >
                  <FiCalendar className="w-4 h-4" />
                  {calendarAdded ? 'Added to Calendar' : 'Add to Calendar'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenConsultation(confirmedCode)}
                  className="flex-1 py-3 px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-[13px] font-bold shadow-md shadow-primary/20 transition-all"
                >
                  Continue to consultation
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeleConsultationFlowModal;