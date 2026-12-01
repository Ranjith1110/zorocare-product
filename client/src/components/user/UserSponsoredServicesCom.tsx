import { useState } from 'react';
import type { FC, ReactNode } from 'react';
import {
  FiGift, FiShield, FiCheckCircle, FiChevronRight, FiExternalLink,
  FiVideo, FiEye, FiArrowRight, FiInfo, FiPlus, FiX, FiCheck,
  FiFileText, FiCalendar
} from 'react-icons/fi';
import { TbDental, TbFlask } from 'react-icons/tb';

interface InsuranceDetails {
  partnerName: string;
  planName: string;
  policyNumber: string;
  validTill: string;
  status: 'Active' | 'Inactive';
}

interface SponsoredServiceItem {
  id: string;
  title: string;
  icon: ReactNode;
  iconBg: string;
  iconColor: string;
  image: string;
  // Sponsored state fields
  includedText: string;
  usedText: string;
  remainingText: string;
  sponsoredCta: string;
  // Paid state fields
  paidDescription: string;
  paidPrice: string;
  paidUnit: string;
}

const UserSponsoredServicesCom: FC = () => {
  // Toggleable Insurance State (Default: Linked to WellCare Insurance)
  const [insurance, setInsurance] = useState<InsuranceDetails | null>({
    partnerName: 'WellCare Insurance',
    planName: 'Corporate Health Plan',
    policyNumber: 'WCI-2026-884920',
    validTill: '31 Dec 2026',
    status: 'Active'
  });

  // Modals & Feedback
  const [showAddInsuranceModal, setShowAddInsuranceModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [bookingToast, setBookingToast] = useState<string>('');

  // Add Insurance Form State
  const [insForm, setInsForm] = useState({
    partnerName: '',
    planName: 'Corporate Health Plan',
    policyNumber: ''
  });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  const services: SponsoredServiceItem[] = [
    {
      id: 'tele-consultation',
      title: 'Tele Consultation',
      icon: <FiVideo className="w-4 h-4" />,
      iconBg: 'bg-purple-100/80',
      iconColor: 'text-[#5301ab]',
      image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=300&q=80',
      includedText: '5 Consultations / Year',
      usedText: '1',
      remainingText: '4',
      sponsoredCta: 'Book Consultation',
      paidDescription: 'Consult a doctor online from the comfort of your home.',
      paidPrice: '₹299',
      paidUnit: '/Consultation'
    },
    {
      id: 'lab-test',
      title: 'Lab Test',
      icon: <TbFlask className="w-4 h-4" />,
      iconBg: 'bg-blue-100/80',
      iconColor: 'text-blue-600',
      image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=300&q=80',
      includedText: 'Up to ₹5,000 / Year',
      usedText: '₹1,200',
      remainingText: '₹3,800',
      sponsoredCta: 'Book Lab Test',
      paidDescription: 'Book lab tests with home collection or clinic visit.',
      paidPrice: '₹499',
      paidUnit: '/Test'
    },
    {
      id: 'dental-care',
      title: 'Dental Care',
      icon: <TbDental className="w-4 h-4" />,
      iconBg: 'bg-pink-100/80',
      iconColor: 'text-pink-600',
      image: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=300&q=80',
      includedText: '1 Checkup / Year',
      usedText: '0',
      remainingText: '1',
      sponsoredCta: 'Book Dental Care',
      paidDescription: 'Comprehensive dental checkup and care.',
      paidPrice: '₹499',
      paidUnit: '/Checkup'
    },
    {
      id: 'eye-care',
      title: 'Eye Care',
      icon: <FiEye className="w-4 h-4" />,
      iconBg: 'bg-sky-100/80',
      iconColor: 'text-sky-600',
      image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=300&q=80',
      includedText: '1 Eye Checkup / Year',
      usedText: '0',
      remainingText: '1',
      sponsoredCta: 'Book Eye Care',
      paidDescription: 'Complete eye checkup and vision assessment.',
      paidPrice: '₹499',
      paidUnit: '/Checkup'
    }
  ];

  const handleBookService = (service: SponsoredServiceItem) => {
    const modeLabel = insurance ? 'Sponsored (₹0)' : `Member Price (${service.paidPrice})`;
    setBookingToast(`${service.title} booking initiated — ${modeLabel}`);
    setTimeout(() => setBookingToast(''), 4000);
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

    setInsurance({
      partnerName: insForm.partnerName.trim(),
      planName: insForm.planName,
      policyNumber: insForm.policyNumber.trim().toUpperCase(),
      validTill: '31 Dec 2026',
      status: 'Active'
    });
    setInsForm({ partnerName: '', planName: 'Corporate Health Plan', policyNumber: '' });
    setFormErrors({});
    setShowAddInsuranceModal(false);
    setBookingToast('Insurance linked successfully! Sponsored benefits are now unlocked.');
    setTimeout(() => setBookingToast(''), 4000);
  };

  const handleUnlinkInsurance = () => {
    setInsurance(null);
    setShowDetailsModal(false);
  };

  return (
    <div className="w-full space-y-6 pb-10 animate-in fade-in duration-500">
      {/* Booking / Action Toast */}
      {bookingToast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3.5 rounded-2xl flex items-center justify-between shadow-sm animate-in slide-in-from-top-4 duration-300">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => { setShowAddInsuranceModal(false); setFormErrors({}); }}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center">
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
                    formErrors.partnerName ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-[#5301ab]'
                  }`}
                />
                {formErrors.partnerName && <p className="text-red-500 text-[11px] font-semibold mt-1">{formErrors.partnerName}</p>}
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1">Plan Type</label>
                <select
                  value={insForm.planName}
                  onChange={(e) => setInsForm({ ...insForm, planName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] outline-none bg-white"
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
                    formErrors.policyNumber ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-[#5301ab]'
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
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 relative space-y-5">
            <button
              onClick={() => setShowDetailsModal(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center">
                <FiShield className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading text-[18px] font-bold text-gray-900">{insurance.partnerName}</h3>
                <p className="text-[12px] text-emerald-600 font-bold flex items-center gap-1">
                  <FiCheckCircle className="w-3.5 h-3.5" /> {insurance.status} Policy
                </p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-3 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium flex items-center gap-1.5"><FiFileText className="w-3.5 h-3.5" /> Plan Name</span>
                <span className="font-bold text-gray-900">{insurance.planName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium flex items-center gap-1.5"><FiShield className="w-3.5 h-3.5" /> Policy Number</span>
                <span className="font-mono font-bold text-[#5301ab]">{insurance.policyNumber}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium flex items-center gap-1.5"><FiCalendar className="w-3.5 h-3.5" /> Valid Until</span>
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
                className="px-5 py-2.5 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TOP HEADER ROW
         ========================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-2xl sm:text-[28px] font-extrabold text-gray-900 tracking-tight leading-none">
              Sponsored Services
            </h1>
            <FiGift className="w-6 h-6 text-[#5301ab]" />
          </div>
          <p className="text-[13px] text-gray-500 font-medium mt-1.5">
            {insurance
              ? 'Exclusive healthcare benefits provided by your insurance partner.'
              : 'Access essential healthcare services at special member pricing.'}
          </p>
        </div>

        {/* Right Insurance Status Banner */}
        {insurance ? (
          <div
            onClick={() => setShowDetailsModal(true)}
            className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.06)] px-4 py-3 flex flex-wrap sm:flex-nowrap items-center gap-4 cursor-pointer hover:border-[#5301ab]/30 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-100 text-[#5301ab] flex items-center justify-center shrink-0">
                <FiShield className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-semibold text-gray-400 leading-none">Your Insurance Partner</p>
                <p className="text-[14px] font-extrabold text-gray-900 mt-1 leading-none">{insurance.partnerName}</p>
              </div>
            </div>

            <div className="hidden sm:block h-8 w-px bg-gray-200" />

            <div>
              <p className="text-[10px] font-semibold text-gray-400 leading-none">Plan</p>
              <p className="text-[13px] font-bold text-gray-800 mt-1 leading-none">{insurance.planName}</p>
            </div>

            <div className="flex items-center gap-2 ml-auto sm:ml-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-700 text-[12px] font-bold">
                <FiCheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                {insurance.status}
              </span>
              <FiChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#5301ab] group-hover:translate-x-0.5 transition-all" />
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-r from-[#fff5f2] to-[#fff9f7] rounded-2xl border border-red-100 shadow-sm px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100/80 text-red-500 flex items-center justify-center shrink-0">
                <FiShield className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[14px] font-extrabold text-gray-900 leading-tight">No Insurance Linked</p>
                <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                  You are not currently enrolled under any insurance partner.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowAddInsuranceModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#5301ab]/40 text-[#5301ab] hover:bg-[#5301ab]/5 text-[12px] font-bold shadow-sm transition-all shrink-0"
            >
              <FiPlus className="w-3.5 h-3.5" /> Add Insurance
            </button>
          </div>
        )}
      </div>

      {/* =========================================================
          MAIN CONTENT: LEFT ELIGIBILITY CARD + RIGHT SERVICES GRID
         ========================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* LEFT COLUMN: Eligibility / Unlock Banner */}
        <div className="xl:col-span-3 flex">
          {insurance ? (
            <div className="w-full rounded-3xl bg-gradient-to-b from-[#f3e8ff] via-[#f8f5ff] to-[#ede9fe] border border-purple-100 p-6 flex flex-col items-center justify-center text-center shadow-[0_4px_20px_-10px_rgba(83,1,171,0.08)]">
              <div className="w-14 h-14 rounded-2xl bg-white text-[#5301ab] shadow-sm flex items-center justify-center mb-4">
                <FiShield className="w-7 h-7" />
              </div>
              <h2 className="font-heading text-[18px] font-extrabold text-gray-900 leading-snug">
                You're Eligible for Sponsored Services 🎉
              </h2>
              <p className="text-[12px] text-gray-600 font-medium leading-relaxed mt-3">
                You are covered under <strong className="text-gray-900">{insurance.partnerName}</strong>. Enjoy these included benefits at no extra cost.
              </p>
              <button
                onClick={() => setShowDetailsModal(true)}
                className="w-full mt-6 py-2.5 px-4 rounded-xl bg-white hover:bg-purple-50 border border-[#5301ab]/30 text-[#5301ab] text-[12px] font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                View Insurance Details <FiExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="w-full rounded-3xl bg-gradient-to-b from-[#fff1f2] via-[#fdf2f8] to-[#f5f3ff] border border-pink-100 p-6 flex flex-col items-center justify-center text-center shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)]">
              <div className="relative w-16 h-16 rounded-2xl bg-white text-[#5301ab] shadow-sm flex items-center justify-center mb-4">
                <FiFileText className="w-7 h-7" />
                <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-white shadow-sm">
                  <FiCheck className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              </div>
              <h2 className="font-heading text-[18px] font-extrabold text-gray-900 leading-snug">
                Unlock Sponsored Benefits
              </h2>
              <p className="text-[12px] text-gray-600 font-medium leading-relaxed mt-2.5">
                Link your corporate or individual health insurance to access free and sponsored services.
              </p>
              <button
                onClick={() => setShowAddInsuranceModal(true)}
                className="w-full mt-6 py-3 px-4 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-[#5301ab]/20 transition-all"
              >
                Add Insurance <FiArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: 4 Service Cards + Note Bar */}
        <div className="xl:col-span-9 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h2 className="font-heading text-[17px] font-extrabold text-gray-900 px-0.5">
              {insurance ? 'Your Sponsored Benefits' : 'Available Services (Paid)'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {services.map((service) => (
                <div
                  key={service.id}
                  className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 p-4 flex flex-col justify-between group"
                >
                  {/* Top Visual Header */}
                  <div>
                    <div className="relative rounded-2xl bg-gradient-to-br from-[#f8f9ff] to-[#f3e8ff]/50 p-3.5 min-h-[112px] overflow-hidden border border-gray-100/80">
                      <img
                        src={service.image}
                        alt={service.title}
                        className="absolute right-0 bottom-0 top-0 w-[48%] h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        style={{
                          maskImage: 'linear-gradient(to left, rgba(0,0,0,1) 55%, rgba(0,0,0,0) 100%)',
                          WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,1) 55%, rgba(0,0,0,0) 100%)'
                        }}
                      />

                      <div className="relative z-10 max-w-[65%] space-y-2">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${service.iconBg} ${service.iconColor}`}>
                          {service.icon}
                        </div>
                        <h3 className="font-heading text-[15px] font-extrabold text-gray-900 leading-tight">
                          {service.title}
                        </h3>
                        {insurance && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                            Sponsored
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Middle Body: Sponsored Limits vs Paid Pricing */}
                    {insurance ? (
                      <div className="mt-4 space-y-2 px-1">
                        <p className="text-[12px] text-gray-700 font-medium">
                          <strong className="text-gray-900 font-bold">Included:</strong> {service.includedText}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-gray-500">
                          <span>Used: <strong className="text-gray-800">{service.usedText}</strong></span>
                          <span className="text-gray-300">|</span>
                          <span>Remaining: <strong className="text-gray-900">{service.remainingText}</strong></span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3 px-1">
                        <p className="text-[12px] text-gray-600 font-medium leading-relaxed min-h-[36px]">
                          {service.paidDescription}
                        </p>
                        <div className="flex items-baseline gap-1">
                          <span className="text-[11px] font-semibold text-gray-500">From</span>
                          <span className="font-heading text-xl font-black text-[#5301ab]">{service.paidPrice}</span>
                          <span className="text-[11px] font-medium text-gray-500">{service.paidUnit}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom CTA Button */}
                  <button
                    onClick={() => handleBookService(service)}
                    className="w-full mt-5 py-2.5 px-4 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 shadow-sm shadow-[#5301ab]/20 transition-all"
                  >
                    {insurance ? service.sponsoredCta : 'Book Now'}
                    <FiArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Note Bar (Shown when Insurance is Linked) */}
          {insurance && (
            <div className="rounded-2xl bg-[#f5f3ff] border border-purple-100/80 px-4 py-3 flex items-center gap-2.5 text-[12px] text-gray-600 font-medium">
              <FiInfo className="w-4 h-4 text-[#5301ab] shrink-0" />
              <p>
                <strong className="text-gray-900 font-bold">Note:</strong> Sponsored services are part of your insurance benefits and are available as per your plan limits and terms.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserSponsoredServicesCom;