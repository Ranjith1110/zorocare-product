import { useState, useEffect } from 'react';
import type { FC, ReactNode } from 'react';
import {
  FiArrowLeft, FiArrowRight, FiX, FiCheck, FiCheckCircle,
  FiShield, FiLock, FiZap, FiChevronRight, FiCalendar,
  FiClock, FiVideo, FiHeart, FiActivity, FiUser, FiLoader,
  FiSmartphone, FiCreditCard, FiGlobe, FiBriefcase
} from 'react-icons/fi';
import { TbStethoscope, TbBone, TbEar, TbMoodSmile } from 'react-icons/tb';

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
  doctorImage: string;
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
    doctorImage: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'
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
    doctorImage: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80'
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
    doctorImage: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80'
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
    doctorImage: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&q=80'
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
    doctorImage: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80'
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
    doctorImage: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=400&q=80'
  }
];

export interface TeleConsultationFlowModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceId: string;
  isSponsoredFree: boolean;
  initialBranch?: 'choose-type' | 'choose-speciality';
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
  onBookingSuccess
}) => {
  const [step, setStep] = useState<FlowStep>(initialBranch);
  const [selectedBranch, setSelectedBranch] = useState<'gp' | 'speciality'>('gp');
  const [selectedSpeciality, setSelectedSpeciality] = useState<SpecialityOption>(specialities[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [bookingDate, setBookingDate] = useState<string>('Thu, Nov 14, 2026');
  const [bookingTime, setBookingTime] = useState<string>('10:30 AM');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [confirmedCode, setConfirmedCode] = useState<string>('');
  const [calendarAdded, setCalendarAdded] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setStep(initialBranch);
      setSelectedBranch(initialBranch === 'choose-speciality' ? 'speciality' : 'gp');
      setErrorMsg('');
      setConfirmedCode('');
      setCalendarAdded(false);
    }
  }, [isOpen, initialBranch]);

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
          bookingDate,
          bookingTime,
          mode: 'Online (Video Call)',
          paymentType: isSponsoredFree ? 'Sponsored' : 'Paid',
          paymentMethod: isSponsoredFree ? 'Insurance Sponsored' : paymentMethod,
          amount: feeAmount
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Booking failed. Please try again.');
      }

      const code = result.data?.booking_code || `ZC-${Math.floor(100000 + Math.random() * 900000)}`;
      setConfirmedCode(code);
      setStep('booked');
      onBookingSuccess({
        bookingCode: code,
        serviceId,
        consultationTitle,
        isSponsoredFree
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCalendar = () => {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:Zoro Care - ${consultationTitle}`,
      `DESCRIPTION:Booking ID: ${confirmedCode} | Mode: Online (Video Call)`,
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
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[2rem] max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-100 relative animate-in zoom-in-95 duration-200">
        {/* Top Modal Header */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {step !== 'choose-type' && step !== 'booked' && (
              <button
                type="button"
                onClick={handleBack}
                className="p-2 -ml-2 rounded-full text-gray-600 hover:bg-gray-100 hover:text-[#5301ab] transition-colors"
              >
                <FiArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-heading text-[16px] font-extrabold text-gray-900">
              {step === 'choose-type' && 'Tele Consultation'}
              {step === 'gp-details' && 'General Physician'}
              {step === 'choose-speciality' && 'Speciality Consultation'}
              {step === 'speciality-details' && `${selectedSpeciality.name} Consultation`}
              {step === 'confirm-pay' && (isSponsoredFree ? 'Confirm Booking' : 'Confirm & Pay')}
              {step === 'booked' && 'Booking Confirmed'}
            </h2>
          </div>

          <button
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
              <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-[#f5f3ff] to-[#ede9fe] border border-purple-100 p-4 text-center">
                <img
                  src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80"
                  alt="Consult a Doctor Online"
                  className="w-full h-40 object-cover rounded-2xl shadow-sm"
                />
                <h3 className="font-heading text-xl font-extrabold text-gray-900 mt-4">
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
                  className="w-full p-4 rounded-2xl border border-gray-100 hover:border-[#5301ab]/40 bg-gray-50/70 hover:bg-[#f5f3ff]/60 flex items-center justify-between gap-3 text-left transition-all group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center shrink-0">
                      <FiUser className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-heading text-[14px] font-extrabold text-gray-900 group-hover:text-[#5301ab]">
                        General Physician
                      </p>
                      <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                        For common health concerns like fever, cold, headache, etc.
                      </p>
                    </div>
                  </div>
                  <FiChevronRight className="w-5 h-5 text-gray-400 group-hover:text-[#5301ab] shrink-0" />
                </button>

                {/* Option 2: Speciality Consultation */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBranch('speciality');
                    setBookingTime('11:30 AM');
                    setStep('choose-speciality');
                  }}
                  className="w-full p-4 rounded-2xl border border-gray-100 hover:border-[#5301ab]/40 bg-gray-50/70 hover:bg-[#f5f3ff]/60 flex items-center justify-between gap-3 text-left transition-all group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                      <TbStethoscope className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-heading text-[14px] font-extrabold text-gray-900 group-hover:text-[#5301ab]">
                        Speciality Consultation
                      </p>
                      <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                        Consult with specialist doctors (Gynecologist, Cardiologist, etc.)
                      </p>
                    </div>
                  </div>
                  <FiChevronRight className="w-5 h-5 text-gray-400 group-hover:text-[#5301ab] shrink-0" />
                </button>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-100 text-center">
                <div className="flex flex-col items-center gap-1">
                  <FiShield className="w-4 h-4 text-[#5301ab]" />
                  <span className="text-[10px] font-bold text-gray-600">Verified Doctors</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <FiLock className="w-4 h-4 text-[#5301ab]" />
                  <span className="text-[10px] font-bold text-gray-600">Secure & Private</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <FiZap className="w-4 h-4 text-[#5301ab]" />
                  <span className="text-[10px] font-bold text-gray-600">Quick Consultation</span>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================
              STEP 2A: GENERAL PHYSICIAN DETAILS
             ===================================================== */}
          {step === 'gp-details' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-br from-[#faf8ff] to-[#f3e8ff]/50 rounded-3xl p-4 border border-purple-100">
                <img
                  src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=300&q=80"
                  alt="General Physician"
                  className="w-24 h-24 rounded-2xl object-cover shadow-sm shrink-0"
                />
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
              <div className="rounded-2xl bg-gray-50 border border-gray-100 p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Consultation Fee</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="font-heading text-3xl font-black text-gray-900">
                      {isSponsoredFree ? '₹0' : `₹${feeAmount}`}
                    </span>
                    <span className="text-[13px] font-semibold text-gray-400 line-through">₹{originalFee}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold">
                      {isSponsoredFree ? 'SPONSORED' : '25% OFF'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('confirm-pay')}
                className="w-full py-3.5 px-5 rounded-full bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-[#5301ab]/20 transition-all"
              >
                {isSponsoredFree ? 'Continue to Confirm Booking' : 'Pay & Book Consultation'}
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
                      className={`p-4 rounded-2xl border text-center flex flex-col items-center gap-2 transition-all hover:-translate-y-0.5 ${
                        isSelected
                          ? 'bg-[#f5f3ff] border-[#5301ab]/50 shadow-sm'
                          : 'bg-white border-gray-100 hover:border-[#5301ab]/30 hover:bg-gray-50/70'
                      }`}
                    >
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${spec.iconBg} ${spec.iconColor}`}>
                        {spec.icon}
                      </div>
                      <div>
                        <p className="text-[13px] font-extrabold text-gray-900">{spec.name}</p>
                        <p className="text-[10px] font-medium text-gray-500 mt-0.5">{spec.subtitle}</p>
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
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-br from-[#faf8ff] to-[#f3e8ff]/50 rounded-3xl p-4 border border-purple-100">
                <img
                  src={selectedSpeciality.doctorImage}
                  alt={selectedSpeciality.name}
                  className="w-24 h-24 rounded-2xl object-cover shadow-sm shrink-0"
                />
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

              <div className="rounded-2xl bg-gray-50 border border-gray-100 p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Consultation Fee</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="font-heading text-3xl font-black text-gray-900">
                      {isSponsoredFree ? '₹0' : `₹${feeAmount}`}
                    </span>
                    <span className="text-[13px] font-semibold text-gray-400 line-through">₹{originalFee}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold">
                      {isSponsoredFree ? 'SPONSORED' : '25% OFF'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('confirm-pay')}
                className="w-full py-3.5 px-5 rounded-full bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-[#5301ab]/20 transition-all"
              >
                {isSponsoredFree ? 'Continue to Confirm Booking' : 'Pay & Book Consultation'}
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
              <div className="rounded-2xl bg-[#f5f3ff] border border-purple-100 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white text-[#5301ab] shadow-xs flex items-center justify-center shrink-0">
                    {isGP ? <FiUser className="w-5 h-5" /> : selectedSpeciality.icon}
                  </div>
                  <div>
                    <p className="text-[14px] font-extrabold text-gray-900">{consultationTitle}</p>
                    <p className="text-[11px] font-medium text-gray-500">Online Consultation (Video Call)</p>
                  </div>
                </div>
                <span className="font-heading text-xl font-black text-[#5301ab]">
                  {isSponsoredFree ? '₹0' : `₹${feeAmount}`}
                </span>
              </div>

              {/* Date & Time Selection */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Preferred Date</label>
                  <select
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-[12px] font-bold text-gray-800 bg-white outline-none focus:border-[#5301ab]"
                  >
                    <option value="Thu, Nov 14, 2026">Thu, Nov 14, 2026</option>
                    <option value="Fri, Nov 15, 2026">Fri, Nov 15, 2026</option>
                    <option value="Sat, Nov 16, 2026">Sat, Nov 16, 2026</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Time Slot</label>
                  <select
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-[12px] font-bold text-gray-800 bg-white outline-none focus:border-[#5301ab]"
                  >
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="02:00 PM">02:00 PM</option>
                    <option value="05:30 PM">05:30 PM</option>
                  </select>
                </div>
              </div>

              {/* Payment Method (Only when Paid) */}
              {!isSponsoredFree && (
                <div className="space-y-2.5">
                  <p className="text-[12px] font-extrabold text-gray-900">Payment Method</p>
                  <div className="space-y-2">
                    {[
                      { id: 'UPI' as PaymentMethod, label: 'UPI (GPay / PhonePe / Paytm)', icon: <FiSmartphone className="w-4 h-4 text-emerald-600" /> },
                      { id: 'Card' as PaymentMethod, label: 'Debit / Credit Card', icon: <FiCreditCard className="w-4 h-4 text-blue-600" /> },
                      { id: 'NetBanking' as PaymentMethod, label: 'Net Banking', icon: <FiGlobe className="w-4 h-4 text-[#5301ab]" /> },
                      { id: 'Wallet' as PaymentMethod, label: 'Wallet', icon: <FiBriefcase className="w-4 h-4 text-amber-600" /> }
                    ].map((method) => (
                      <label
                        key={method.id}
                        className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                          paymentMethod === method.id
                            ? 'bg-[#f5f3ff] border-[#5301ab] shadow-xs'
                            : 'bg-white border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="telePayment"
                          checked={paymentMethod === method.id}
                          onChange={() => setPaymentMethod(method.id)}
                          className="w-4 h-4 text-[#5301ab] focus:ring-[#5301ab]"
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
                className="w-full py-3.5 px-5 rounded-full bg-[#5301ab] hover:bg-[#43008a] disabled:opacity-60 text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-[#5301ab]/20 transition-all"
              >
                {submitting ? (
                  <>
                    <FiLoader className="w-4 h-4 animate-spin" /> Processing...
                  </>
                ) : (
                  <>
                    {isSponsoredFree ? 'Confirm Free Booking (₹0)' : `Pay ₹${feeAmount} & Book Now`}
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
                <h3 className="font-heading text-2xl font-extrabold text-gray-900">
                  Consultation Booked!
                </h3>
                <p className="text-[13px] text-gray-500 font-medium mt-1">
                  Your {consultationTitle} is confirmed.
                </p>
                {confirmedCode && (
                  <p className="text-[11px] font-mono font-bold text-[#5301ab] mt-1.5">
                    Booking ID: {confirmedCode}
                  </p>
                )}
              </div>

              <div className="bg-gray-50 rounded-2xl border border-gray-100 p-4 space-y-3 text-[13px] text-left">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 font-semibold flex items-center gap-2">
                    <FiCalendar className="w-4 h-4 text-[#5301ab]" /> Date
                  </span>
                  <span className="font-bold text-gray-900">{bookingDate}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 font-semibold flex items-center gap-2">
                    <FiClock className="w-4 h-4 text-[#5301ab]" /> Time
                  </span>
                  <span className="font-bold text-gray-900">{bookingTime}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 font-semibold flex items-center gap-2">
                    <FiVideo className="w-4 h-4 text-[#5301ab]" /> Mode
                  </span>
                  <span className="font-bold text-gray-900">Online (Video Call)</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleAddToCalendar}
                  className="flex-1 py-3 px-4 rounded-full bg-white hover:bg-purple-50 border border-[#5301ab]/30 text-[#5301ab] text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-all"
                >
                  <FiCalendar className="w-4 h-4" />
                  {calendarAdded ? 'Added to Calendar' : 'Add to Calendar'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 px-4 rounded-full bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
                >
                  Done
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