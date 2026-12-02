import { useState, useEffect, useRef } from 'react';
import type { FC } from 'react';
import {
  FiCheckCircle, FiSettings, FiRefreshCw, FiHeart, FiDroplet,
  FiMoon, FiZap, FiActivity, FiArrowRight, FiMapPin, FiChevronRight,
  FiPackage, FiCheck, FiCreditCard, FiSmartphone, FiGlobe, FiCopy,
  FiX, FiLink, FiShield, FiBatteryCharging
} from 'react-icons/fi';

type TimeRange = 'Today' | '7 Days' | '30 Days';
type BookingFor = 'Myself' | 'Dependent';
type PaymentMethod = 'UPI' | 'Card' | 'NetBanking';

interface PlacedRingOrder {
  orderId: string;
  bookingFor: BookingFor;
  ringSize: number;
  address: string;
  paymentMethod: PaymentMethod;
  orderedAt: string;
}

const RING_IMG_SRC = '/home/ecosystem-features/smart-ring.png';

const UserSmartRingCom: FC = () => {
  const bookingSectionRef = useRef<HTMLDivElement | null>(null);
  const orderSectionRef = useRef<HTMLDivElement | null>(null);

  // Ownership State: false = Promo View (default); true = Connected Analytics View
  const [hasSmartRing, setHasSmartRing] = useState<boolean>(false);
  const [deviceId, setDeviceId] = useState<string>('ZR-89421');
  const [showConnectModal, setShowConnectModal] = useState<boolean>(false);
  const [connectInputId, setConnectInputId] = useState<string>('');
  const [connectError, setConnectError] = useState<string>('');

  // Analytics State
  const [timeRange, setTimeRange] = useState<TimeRange>('Today');
  const [lastSynced, setLastSynced] = useState<string>('10:24 AM');
  const [syncing, setSyncing] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<boolean>(false);

  // Progressive Booking & Order State
  const [showBookingFlow, setShowBookingFlow] = useState<boolean>(false);
  const [placedOrder, setPlacedOrder] = useState<PlacedRingOrder | null>(null);

  // Booking Form State
  const [bookingFor, setBookingFor] = useState<BookingFor>('Myself');
  const [ringSize, setRingSize] = useState<number>(9);
  const [address, setAddress] = useState<string>('No. 12, 4th Street, Anna Nagar, Chennai – 600040');
  const [isEditingAddress, setIsEditingAddress] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [orderSuccess, setOrderSuccess] = useState<boolean>(false);
  const [showSizeGuide, setShowSizeGuide] = useState<boolean>(false);

  useEffect(() => {
    const storedRingId = sessionStorage.getItem('user_smart_ring_id') || localStorage.getItem('user_smart_ring_id');
    if (storedRingId) {
      setDeviceId(storedRingId);
      setHasSmartRing(true);
      return;
    }

    const storedOrder = sessionStorage.getItem('user_smart_ring_order');
    if (storedOrder) {
      try {
        setPlacedOrder(JSON.parse(storedOrder));
      } catch (err) {
        console.error('Failed to parse stored smart ring order:', err);
      }
    }

    const storedUser = sessionStorage.getItem('user_data') || localStorage.getItem('user_data');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.has_smart_ring === true || parsed.smart_ring_id) {
          if (parsed.smart_ring_id) setDeviceId(parsed.smart_ring_id);
          setHasSmartRing(true);
        }
      } catch (err) {
        console.error('Failed to parse user data:', err);
      }
    }
  }, []);

  const metricsByRange: Record<
    TimeRange,
    { hr: string; spo2: string; sleep: string; deepSleep: string; calories: string; steps: string }
  > = {
    Today: {
      hr: '72',
      spo2: '98',
      sleep: '7h 24m',
      deepSleep: '2h 18m',
      calories: '482',
      steps: '8,420'
    },
    '7 Days': {
      hr: '74',
      spo2: '98',
      sleep: '7h 12m',
      deepSleep: '2h 05m',
      calories: '510',
      steps: '9,140'
    },
    '30 Days': {
      hr: '73',
      spo2: '97',
      sleep: '7h 30m',
      deepSleep: '2h 22m',
      calories: '495',
      steps: '8,890'
    }
  };

  const currentMetrics = metricsByRange[timeRange];

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => {
      const now = new Date();
      setLastSynced(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setSyncing(false);
    }, 700);
  };

  const handleCopyDeviceId = () => {
    navigator.clipboard.writeText(deviceId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleConnectDevice = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = connectInputId.trim().toUpperCase();
    if (!cleaned) {
      setConnectError('Please enter your Smart Ring Device ID (e.g. ZR-89421)');
      return;
    }
    setDeviceId(cleaned);
    sessionStorage.setItem('user_smart_ring_id', cleaned);
    localStorage.setItem('user_smart_ring_id', cleaned);
    setHasSmartRing(true);
    setShowConnectModal(false);
    setConnectInputId('');
    setConnectError('');
  };

  const handleOpenBookingFlow = () => {
    setShowBookingFlow(true);
    setTimeout(() => {
      bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleBookNow = () => {
    const newId = `ZR-ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newOrder: PlacedRingOrder = {
      orderId: newId,
      bookingFor,
      ringSize,
      address,
      paymentMethod,
      orderedAt: `Today, ${nowTime}`
    };

    setPlacedOrder(newOrder);
    sessionStorage.setItem('user_smart_ring_order', JSON.stringify(newOrder));
    setShowBookingFlow(false);
    setOrderSuccess(true);

    setTimeout(() => {
      orderSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);

    setTimeout(() => setOrderSuccess(false), 5000);
  };

  const highlightSpecs = [
    '24×7 Heart Rate & SpO₂',
    'Sleep & Recovery Stages',
    '7-Day Battery Life',
    'Water Resistant Titanium'
  ];

  const benefitCards = [
    {
      title: 'Heart Health',
      desc: 'Continuous resting heart rate, HRV, and real-time cardiac trend tracking.',
      tag: '24×7 Sensor',
      icon: <FiHeart className="w-5 h-5 text-rose-500" />,
      iconBg: 'bg-rose-50',
      tagBg: 'bg-rose-50 text-rose-600',
      hoverBorder: 'hover:border-rose-200'
    },
    {
      title: 'Better Sleep',
      desc: 'Detailed breakdown of Deep, REM, and Light sleep cycles for better rest.',
      tag: 'Sleep Stages',
      icon: <FiMoon className="w-5 h-5 text-[#5301ab]" />,
      iconBg: 'bg-purple-50',
      tagBg: 'bg-purple-50 text-[#5301ab]',
      hoverBorder: 'hover:border-[#5301ab]/30'
    },
    {
      title: 'Stay Active',
      desc: 'Automatic step counting, active calorie burn, and daily movement goals.',
      tag: 'Activity',
      icon: <FiActivity className="w-5 h-5 text-emerald-600" />,
      iconBg: 'bg-emerald-50',
      tagBg: 'bg-emerald-50 text-emerald-700',
      hoverBorder: 'hover:border-emerald-200'
    },
    {
      title: 'Overall Wellness',
      desc: 'Personalized AI readiness insights to help you build healthier daily habits.',
      tag: 'AI Insights',
      icon: <FiDroplet className="w-5 h-5 text-sky-600" />,
      iconBg: 'bg-sky-50',
      tagBg: 'bg-sky-50 text-sky-700',
      hoverBorder: 'hover:border-sky-200'
    }
  ];

  const wellnessInsights = [
    'Your heart rate is within a healthy range.',
    'Oxygen level is excellent (98%).',
    'You had 7h 24m of quality sleep.',
    "You're 84% towards your daily step goal."
  ];

  return (
    <div className="w-full space-y-7 pb-10 animate-in fade-in duration-500">
      {/* Connect Existing Smart Ring Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 relative space-y-5">
            <button
              onClick={() => { setShowConnectModal(false); setConnectError(''); }}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center shrink-0">
                <FiLink className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-gray-900">Connect Your Smart Ring</h3>
                <p className="text-[12px] text-gray-500 font-medium">Enter the Device ID printed on your ring box</p>
              </div>
            </div>
            <form onSubmit={handleConnectDevice} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1.5">Device ID</label>
                <input
                  type="text"
                  value={connectInputId}
                  onChange={(e) => { setConnectInputId(e.target.value); setConnectError(''); }}
                  placeholder="e.g. ZR-89421"
                  className={`w-full px-4 py-3 rounded-xl border text-[13px] font-mono outline-none transition-all ${
                    connectError ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-[#5301ab]'
                  }`}
                />
                {connectError && <p className="text-red-500 text-[11px] font-semibold mt-1.5">{connectError}</p>}
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowConnectModal(false); setConnectError(''); }}
                  className="px-4 py-2.5 rounded-xl text-[13px] font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
                >
                  Connect Ring
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ring Size Guide Modal */}
      {showSizeGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 relative space-y-4">
            <button
              onClick={() => setShowSizeGuide(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>
            <h3 className="font-heading text-lg font-bold text-gray-900">How to Find Your Ring Size</h3>
            <p className="text-[12px] text-gray-600 leading-relaxed">
              Wrap a strip of paper snugly around the base of your index or middle finger, mark where it overlaps, and match the length below:
            </p>
            <div className="grid grid-cols-3 gap-2.5 text-center text-[12px]">
              {[
                { size: 6, mm: '51.9 mm' },
                { size: 7, mm: '54.4 mm' },
                { size: 8, mm: '57.0 mm' },
                { size: 9, mm: '59.5 mm' },
                { size: 10, mm: '62.1 mm' },
                { size: 11, mm: '64.6 mm' }
              ].map((item) => (
                <button
                  key={item.size}
                  onClick={() => { setRingSize(item.size); setShowSizeGuide(false); }}
                  className={`p-3 rounded-xl border font-bold transition-all ${
                    ringSize === item.size
                      ? 'bg-[#5301ab] text-white border-[#5301ab] shadow-sm'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-[#5301ab]'
                  }`}
                >
                  <div>Size {item.size}</div>
                  <div className={`text-[10px] font-medium mt-0.5 ${ringSize === item.size ? 'text-purple-200' : 'text-gray-400'}`}>
                    {item.mm}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Order Confirmation Banner */}
      {orderSuccess && placedOrder && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3.5 rounded-2xl flex items-center justify-between shadow-sm animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3">
            <FiCheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-[13px] font-bold">
              Smart Ring booked successfully! Order ID: <span className="font-mono">{placedOrder.orderId}</span> (Size {placedOrder.ringSize}, {placedOrder.bookingFor})
            </p>
          </div>
          <button onClick={() => setOrderSuccess(false)} className="text-emerald-600 hover:text-emerald-800">
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* =========================================================
          VIEW A: CONNECTED SMART RING ANALYTICS
         ========================================================= */}
      {hasSmartRing ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch animate-in fade-in duration-300">
          {/* Left: Premium Connected Device Card */}
          <div className="xl:col-span-3 relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5301ab] via-[#6610c7] to-[#3c007d] text-white p-6 flex flex-col items-center justify-between text-center shadow-[0_14px_38px_-12px_rgba(83,1,171,0.45)]">
            <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#fd5800]/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-purple-300/20 blur-3xl" />

            <div className="relative z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Smart Ring Connected
            </div>

            <div className="relative z-10 my-5 w-36 h-36 rounded-full bg-white/10 backdrop-blur-md border border-white/15 p-4 flex items-center justify-center shadow-inner">
              <img
                src={RING_IMG_SRC}
                alt="Zoro Care Smart Ring"
                className="w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]"
              />
            </div>

            <div className="relative z-10 w-full space-y-3">
              <div>
                <h2 className="font-heading text-[18px] font-extrabold text-white">Zoro Care Smart Ring</h2>
                <div className="flex items-center justify-center gap-1.5 text-[12px] text-purple-200 font-medium mt-1">
                  <span>Device ID:</span>
                  <span className="font-mono font-bold text-white">{deviceId}</span>
                  <button
                    onClick={handleCopyDeviceId}
                    title="Copy Device ID"
                    className="text-purple-200 hover:text-white p-1 transition-colors"
                  >
                    {copiedId ? <FiCheck className="w-3.5 h-3.5 text-emerald-300" /> : <FiCopy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 py-2 px-3 rounded-xl bg-white/10 border border-white/15 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                  <FiBatteryCharging className="w-3.5 h-3.5" /> 82%
                </span>
                <span className="text-white/25">|</span>
                <span className="text-purple-100">Synced {lastSynced}</span>
              </div>

              <button
                onClick={handleSync}
                className="w-full py-2.5 px-4 rounded-xl bg-white text-[#5301ab] hover:bg-purple-50 text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <FiSettings className="w-4 h-4" /> Device Settings
              </button>

              <button
                onClick={() => {
                  setHasSmartRing(false);
                  setShowBookingFlow(false);
                }}
                className="w-full py-1.5 text-[11px] font-semibold text-purple-200 hover:text-white transition-colors"
              >
                Book Another Ring
              </button>
            </div>
          </div>

          {/* Right: Health at a Glance + 5 Metric Cards + Trends/Insights/AI */}
          <div className="xl:col-span-9 flex flex-col gap-5">
            {/* Header Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight">
                  Your Health at a Glance
                </h1>
                <p className="text-[13px] text-gray-500 font-medium mt-0.5">
                  Real-time biometric insights synced from your Zoro Care Smart Ring.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center bg-white p-1 rounded-full border border-gray-200/80 shadow-sm">
                  {(['Today', '7 Days', '30 Days'] as TimeRange[]).map((range) => (
                    <button
                      key={range}
                      onClick={() => setTimeRange(range)}
                      className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all ${
                        timeRange === range
                          ? 'bg-[#5301ab] text-white shadow-sm'
                          : 'text-gray-500 hover:text-gray-900'
                      }`}
                    >
                      {range}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleSync}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-gray-200/80 text-[11px] font-semibold text-gray-600 hover:border-[#5301ab]/40 hover:text-[#5301ab] shadow-sm transition-all"
                >
                  <FiRefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-[#5301ab]' : ''}`} />
                  <span>Last Updated: {lastSynced}</span>
                </button>
              </div>
            </div>

            {/* 5 Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Heart Rate */}
              <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-gray-500">Heart Rate</span>
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
                    <FiHeart className="w-4 h-4" />
                  </div>
                </div>
                <p className="font-heading text-2xl font-extrabold text-gray-900 mt-2">
                  {currentMetrics.hr} <span className="text-[11px] font-bold text-gray-400">bpm</span>
                </p>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-semibold text-gray-400">60–80 bpm</span>
                  <svg className="w-11 h-4" viewBox="0 0 48 20" fill="none">
                    <path d="M2 14 L10 14 L15 6 L22 16 L29 8 L37 12 L46 7" stroke="#f43f5e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {/* SpO2 */}
              <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-gray-500">SpO₂</span>
                  <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-500 flex items-center justify-center">
                    <FiDroplet className="w-4 h-4" />
                  </div>
                </div>
                <p className="font-heading text-2xl font-extrabold text-gray-900 mt-2">
                  {currentMetrics.spo2}<span className="text-[13px] font-bold text-gray-400">%</span>
                </p>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-semibold text-gray-400">95–100%</span>
                  <svg className="w-11 h-4" viewBox="0 0 48 20" fill="none">
                    <path d="M2 12 L12 10 L20 14 L30 7 L38 11 L46 8" stroke="#0ea5e9" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {/* Sleep */}
              <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-gray-500">Sleep</span>
                  <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center">
                    <FiMoon className="w-4 h-4" />
                  </div>
                </div>
                <p className="font-heading text-2xl font-extrabold text-gray-900 mt-2">
                  {currentMetrics.sleep}
                </p>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-semibold text-gray-400">Deep: {currentMetrics.deepSleep}</span>
                  <div className="flex items-end gap-0.5 h-3.5">
                    {[45, 70, 55, 95, 80, 60].map((h, idx) => (
                      <span key={idx} className="w-1 rounded-full bg-[#7c3aed]" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Calories */}
              <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-gray-500">Calories</span>
                  <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#fd5800] flex items-center justify-center">
                    <FiZap className="w-4 h-4" />
                  </div>
                </div>
                <p className="font-heading text-2xl font-extrabold text-gray-900 mt-2">
                  {currentMetrics.calories} <span className="text-[11px] font-bold text-gray-400">kcal</span>
                </p>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-semibold text-gray-400">Goal: 600</span>
                  <svg className="w-11 h-4" viewBox="0 0 48 20" fill="none">
                    <path d="M2 15 L12 11 L20 14 L29 7 L38 12 L46 6" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {/* Steps */}
              <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-gray-500">Steps</span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <FiActivity className="w-4 h-4" />
                  </div>
                </div>
                <p className="font-heading text-2xl font-extrabold text-gray-900 mt-2">
                  {currentMetrics.steps}
                </p>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-semibold text-gray-400">Goal: 10k</span>
                  <div className="flex items-end gap-0.5 h-3.5">
                    {[35, 55, 65, 50, 85, 100].map((h, idx) => (
                      <span key={idx} className="w-1 rounded-full bg-emerald-500" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Analytics Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1">
              {/* Health Trends Chart */}
              <div className="lg:col-span-6 bg-white rounded-3xl border border-gray-100 p-5 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.05)] flex flex-col justify-between">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="font-heading text-[15px] font-bold text-gray-900">Health Trends</h3>
                  <div className="flex items-center gap-3 text-[11px] font-semibold text-gray-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#7c3aed]" /> Heart Rate
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-sky-500" /> SpO₂
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" /> Sleep
                    </span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg viewBox="0 0 420 155" className="w-full h-36 min-w-[300px]">
                    <defs>
                      <linearGradient id="spo2AreaPrem" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.16" />
                        <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>
                    {[
                      { y: 20, label: '100' },
                      { y: 48, label: '90' },
                      { y: 76, label: '80' },
                      { y: 104, label: '70' },
                      { y: 132, label: '60' }
                    ].map((row) => (
                      <g key={row.label}>
                        <line x1="34" y1={row.y} x2="405" y2={row.y} stroke="#f3f4f6" strokeWidth="1" />
                        <text x="24" y={row.y + 3} textAnchor="end" className="fill-gray-400 text-[9px] font-semibold">
                          {row.label}
                        </text>
                      </g>
                    ))}

                    <path
                      d="M50 38 L108 42 L166 34 L224 40 L282 32 L340 36 L398 35 L398 132 L50 132 Z"
                      fill="url(#spo2AreaPrem)"
                    />
                    <polyline
                      points="50,38 108,42 166,34 224,40 282,32 340,36 398,35"
                      fill="none"
                      stroke="#0ea5e9"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {[
                      [50, 38], [108, 42], [166, 34], [224, 40], [282, 32], [340, 36], [398, 35]
                    ].map(([cx, cy], idx) => (
                      <circle key={`s-${idx}`} cx={cx} cy={cy} r="3" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" />
                    ))}

                    <polyline
                      points="50,90 108,96 166,88 224,93 282,78 340,76 398,84"
                      fill="none"
                      stroke="#7c3aed"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {[
                      [50, 90], [108, 96], [166, 88], [224, 93], [282, 78], [340, 76], [398, 84]
                    ].map(([cx, cy], idx) => (
                      <circle key={`h-${idx}`} cx={cx} cy={cy} r="3" fill="#ffffff" stroke="#7c3aed" strokeWidth="2" />
                    ))}

                    <polyline
                      points="50,115 108,119 166,115 224,110 282,116 340,120 398,112"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {[
                      [50, 115], [108, 119], [166, 115], [224, 110], [282, 116], [340, 120], [398, 112]
                    ].map(([cx, cy], idx) => (
                      <circle key={`sl-${idx}`} cx={cx} cy={cy} r="3" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
                    ))}

                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => (
                      <text
                        key={day}
                        x={50 + idx * 58}
                        y="149"
                        textAnchor="middle"
                        className="fill-gray-500 text-[9px] font-semibold"
                      >
                        {day}
                      </text>
                    ))}
                  </svg>
                </div>
              </div>

              {/* Wellness Insights */}
              <div className="lg:col-span-3 bg-white rounded-3xl border border-gray-100 p-5 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.05)] flex flex-col">
                <div className="flex items-center gap-2 mb-3.5">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center">
                    <FiZap className="w-4 h-4" />
                  </div>
                  <h3 className="font-heading text-[14px] font-bold text-gray-900">Wellness Insights</h3>
                </div>

                <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                  {wellnessInsights.map((text, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-[12px] text-gray-700 font-medium leading-snug">
                      <FiCheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{text}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI Health Summary */}
              <div className="lg:col-span-3 bg-gradient-to-br from-[#faf8ff] to-[#f3e8ff]/70 rounded-3xl border border-purple-100 p-5 shadow-[0_6px_24px_-12px_rgba(83,1,171,0.08)] flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-white text-[#5301ab] shadow-sm flex items-center justify-center">
                      <FiHeart className="w-4 h-4" />
                    </div>
                    <h3 className="font-heading text-[14px] font-bold text-gray-900">AI Health Summary</h3>
                  </div>
                  <p className="text-[12px] text-gray-700 font-medium leading-relaxed">
                    Your overall health is good. Keep maintaining a consistent sleep routine and stay active to improve your daily readiness.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-purple-200/60 flex items-center justify-between text-[11px] font-bold text-[#5301ab]">
                  <span>Readiness Score</span>
                  <span className="bg-white px-2.5 py-0.5 rounded-full shadow-sm">86 / 100</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* =========================================================
           VIEW B: PREMIUM NON-OWNER VIEW (MATCHING USER DASHBOARD)
           1. Premium Hero Banner (always visible)
           2. 4 Benefit Cards (always visible)
           3. Book a Smart Ring – Step by Step (only after clicking CTA)
           4. Your Smart Ring Order (only after booking is completed)
           ========================================================= */
        <div className="space-y-7 animate-in fade-in duration-300">
          {/* 1. PREMIUM HERO BANNER (Matches UserDashboardCom.tsx) */}
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5301ab] via-[#6610c7] to-[#3c007d] text-white p-6 sm:p-8 lg:p-10 shadow-[0_14px_38px_-12px_rgba(83,1,171,0.45)]">
            <div className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-[#fd5800]/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-purple-400/20 blur-3xl" />

            <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-8 items-center">
              {/* Left Copy & CTAs */}
              <div className="xl:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[11px] font-bold tracking-wide">
                  <FiShield className="w-3.5 h-3.5 text-orange-300" />
                  <span>Zoro Care Wearable • 24×7 Health Tracking</span>
                </div>

                <div>
                  <h1 className="font-heading text-2xl sm:text-3xl lg:text-[36px] font-extrabold tracking-tight leading-tight">
                    Zoro Care Smart Ring
                  </h1>
                  <p className="text-[14px] sm:text-[15px] text-purple-100/90 font-medium mt-2 max-w-xl leading-relaxed">
                    A simple, stylish, and powerful titanium wearable engineered to monitor your heart rate, blood oxygen, sleep stages, and daily recovery 24×7.
                  </p>
                </div>

                {/* Spec Pills */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {highlightSpecs.map((spec) => (
                    <span
                      key={spec}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-white backdrop-blur-sm"
                    >
                      <FiCheck className="w-3 h-3 text-emerald-300 stroke-[3]" />
                      {spec}
                    </span>
                  ))}
                </div>

                {/* Price + Action Buttons */}
                <div className="flex flex-wrap items-center gap-3.5 pt-3">
                  <button
                    type="button"
                    onClick={handleOpenBookingFlow}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#fd5800] hover:bg-[#e55000] text-white text-[13px] font-bold shadow-lg shadow-[#fd5800]/30 transition-all"
                  >
                    {placedOrder ? 'Book Another Ring' : 'Book a Smart Ring — ₹7,999'}
                    <FiArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowConnectModal(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[13px] font-semibold backdrop-blur-md transition-all"
                  >
                    <FiLink className="w-3.5 h-3.5 text-orange-300" />
                    Already have a Ring? Connect
                  </button>
                </div>
              </div>

              {/* Right Glassmorphic Product Showcase Card */}
              <div className="xl:col-span-5 flex justify-center xl:justify-end">
                <div className="w-full max-w-[360px] bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/15 shadow-xl flex flex-col items-center">
                  <div className="w-full flex items-center justify-between text-[11px] font-bold text-purple-100 mb-3">
                    <span>Wear it. Track it.</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                      In Stock
                    </span>
                  </div>

                  <div className="w-44 h-44 flex items-center justify-center my-2">
                    <img
                      src={RING_IMG_SRC}
                      alt="Zoro Care Smart Ring"
                      className="w-full h-full object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)] hover:scale-105 transition-transform duration-500"
                    />
                  </div>

                  <div className="w-full grid grid-cols-3 divide-x divide-white/15 pt-4 mt-2 border-t border-white/15 text-center">
                    <div>
                      <p className="text-[10px] font-medium text-purple-200">Starting At</p>
                      <p className="font-heading text-[16px] font-extrabold text-white mt-0.5">₹7,999</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium text-purple-200">Battery</p>
                      <p className="font-heading text-[16px] font-extrabold text-emerald-300 mt-0.5">7 Days</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium text-purple-200">Sizes</p>
                      <p className="font-heading text-[16px] font-extrabold text-white mt-0.5">6 – 11</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. HOW IT HELPS YOU (4 PREMIUM ELEVATED CARDS) */}
          <div className="space-y-4">
            <div className="px-1">
              <h2 className="font-heading text-xl sm:text-[22px] font-extrabold text-gray-900 tracking-tight">
                How It Helps You
              </h2>
              <p className="text-[13px] text-gray-500 font-medium mt-0.5">
                Designed for effortless 24×7 wellness insights without bulky screens.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {benefitCards.map((card) => (
                <div
                  key={card.title}
                  className={`bg-white rounded-3xl border border-gray-100 p-5 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] hover:shadow-[0_14px_30px_-14px_rgba(83,1,171,0.16)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between ${card.hoverBorder}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${card.iconBg}`}>
                      {card.icon}
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide ${card.tagBg}`}>
                      {card.tag}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading text-[15px] font-extrabold text-gray-900">{card.title}</h3>
                    <p className="text-[12px] text-gray-500 font-medium mt-1.5 leading-relaxed">{card.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. BOOK A SMART RING – STEP BY STEP (ONLY SHOWN WHEN CLICKED) */}
          {showBookingFlow && (
            <div
              ref={bookingSectionRef}
              className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_10px_32px_-12px_rgba(83,1,171,0.12)] p-6 sm:p-7 flex flex-col justify-between animate-in fade-in slide-in-from-bottom-4 duration-300"
            >
              <div className="flex items-center justify-between gap-3 mb-6">
                <div>
                  <h3 className="font-heading text-lg sm:text-xl font-extrabold text-gray-900">
                    Book a Smart Ring – Step by Step
                  </h3>
                  <p className="text-[12px] text-gray-500 font-medium mt-0.5">
                    Select recipient, ring size, delivery address, and payment method.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBookingFlow(false)}
                  className="p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                  title="Close booking form"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
                {/* Step 1: For Whom */}
                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 mb-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#5301ab] text-white text-[11px] font-bold flex items-center justify-center">1</span>
                    <span className="text-[13px] font-bold text-gray-900">For Whom?</span>
                  </div>
                  <div className="space-y-2 my-auto">
                    {(['Myself', 'Dependent'] as BookingFor[]).map((opt) => (
                      <label
                        key={opt}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer text-[12px] font-bold transition-all ${
                          bookingFor === opt
                            ? 'bg-white border-[#5301ab] text-[#5301ab] shadow-sm'
                            : 'bg-white/60 border-gray-200/70 text-gray-600 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="bookingFor"
                          checked={bookingFor === opt}
                          onChange={() => setBookingFor(opt)}
                          className="w-3.5 h-3.5 text-[#5301ab] focus:ring-[#5301ab]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Step 2: Ring Size */}
                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-6 h-6 rounded-full bg-[#5301ab] text-white text-[11px] font-bold flex items-center justify-center">2</span>
                      <span className="text-[13px] font-bold text-gray-900">Ring Size</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSizeGuide(true)}
                      className="text-[11px] font-bold text-[#5301ab] hover:underline mb-3 block"
                    >
                      How to find my ring size?
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[6, 7, 8, 9, 10, 11].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setRingSize(size)}
                        className={`py-2 rounded-xl text-[12px] font-bold border transition-all ${
                          ringSize === size
                            ? 'bg-[#5301ab] text-white border-[#5301ab] shadow-sm'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-[#5301ab]/40'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 3: Delivery Location */}
                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 mb-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#5301ab] text-white text-[11px] font-bold flex items-center justify-center">3</span>
                    <span className="text-[13px] font-bold text-gray-900">Delivery Location</span>
                  </div>
                  {isEditingAddress ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-[#5301ab]/40 text-[11px] font-medium text-gray-800 bg-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setIsEditingAddress(false)}
                        className="text-[11px] font-bold text-[#5301ab] hover:underline"
                      >
                        Save Address
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingAddress(true)}
                      className="flex items-start justify-between gap-2 text-left bg-white p-3 rounded-xl border border-gray-200/80 hover:border-[#5301ab]/40 transition-colors"
                    >
                      <div className="flex items-start gap-2">
                        <FiMapPin className="w-3.5 h-3.5 text-[#5301ab] shrink-0 mt-0.5" />
                        <span className="text-[11px] font-medium text-gray-700 leading-snug">{address}</span>
                      </div>
                      <FiChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                    </button>
                  )}
                </div>

                {/* Step 4: Payment */}
                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 mb-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#5301ab] text-white text-[11px] font-bold flex items-center justify-center">4</span>
                    <span className="text-[13px] font-bold text-gray-900">Payment</span>
                  </div>
                  <div className="space-y-2">
                    {[
                      { id: 'UPI' as PaymentMethod, label: 'UPI (GPay / PhonePe)', icon: <FiSmartphone className="w-3.5 h-3.5 text-emerald-600" /> },
                      { id: 'Card' as PaymentMethod, label: 'Debit / Credit Card', icon: <FiCreditCard className="w-3.5 h-3.5 text-blue-600" /> },
                      { id: 'NetBanking' as PaymentMethod, label: 'Net Banking', icon: <FiGlobe className="w-3.5 h-3.5 text-[#5301ab]" /> }
                    ].map((method) => (
                      <label
                        key={method.id}
                        className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer text-[11px] font-bold transition-all ${
                          paymentMethod === method.id
                            ? 'bg-white border-[#5301ab] text-gray-900 shadow-sm'
                            : 'bg-white/60 border-gray-200/70 text-gray-600'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === method.id}
                          onChange={() => setPaymentMethod(method.id)}
                          className="w-3.5 h-3.5 text-[#5301ab] focus:ring-[#5301ab]"
                        />
                        {method.icon}
                        <span className="truncate">{method.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5 mt-5 border-t border-gray-100">
                <p className="text-[12px] text-gray-500 font-medium">
                  Selected: <strong className="text-gray-900">{bookingFor}</strong> • Size <strong className="text-gray-900">{ringSize}</strong> • <strong className="text-gray-900">{paymentMethod}</strong>
                </p>
                <button
                  type="button"
                  onClick={handleBookNow}
                  className="px-6 py-3 rounded-full bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
                >
                  Pay & Book Now (₹7,999)
                </button>
              </div>
            </div>
          )}

          {/* 4. YOUR SMART RING ORDER TRACKER (ONLY SHOWN AFTER BOOKING) */}
          {placedOrder && (
            <div
              ref={orderSectionRef}
              className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] p-6 sm:p-7 animate-in fade-in slide-in-from-bottom-4 duration-300"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-purple-50 text-[#5301ab] flex items-center justify-center">
                    <FiPackage className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-[17px] font-extrabold text-gray-900">Your Smart Ring Order</h3>
                    <p className="text-[12px] text-gray-500 font-medium">
                      For {placedOrder.bookingFor} • Size {placedOrder.ringSize} • Paid via {placedOrder.paymentMethod}
                    </p>
                  </div>
                </div>

                <div className="bg-[#f5f3ff] border border-purple-100 rounded-2xl px-4 py-2 text-center self-start sm:self-auto">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">Order ID</p>
                  <p className="font-mono text-[12px] font-extrabold text-[#5301ab]">{placedOrder.orderId}</p>
                </div>
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 flex-1">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                      <FiCheck className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                    <div>
                      <p className="text-[12px] font-bold text-emerald-700 leading-none">Order Confirmed</p>
                      <p className="text-[10px] text-gray-500 font-medium mt-1">{placedOrder.orderedAt}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-white border-[4px] border-[#5301ab] shrink-0" />
                    <div>
                      <p className="text-[12px] font-bold text-[#5301ab] leading-none">To Arrive</p>
                      <p className="text-[10px] text-gray-500 font-medium mt-1">Expected in 3–5 business days</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-gray-200 border-4 border-white shrink-0" />
                    <div>
                      <p className="text-[12px] font-bold text-gray-400 leading-none">Out for Delivery</p>
                      <p className="text-[10px] text-gray-400 font-medium mt-1">Pending dispatch</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-gray-200 border-4 border-white shrink-0" />
                    <div>
                      <p className="text-[12px] font-bold text-gray-400 leading-none">Delivered</p>
                      <p className="text-[10px] text-gray-400 font-medium mt-1 truncate max-w-[140px]" title={placedOrder.address}>
                        {placedOrder.address}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#f5f3ff] to-[#ede9fe] border border-purple-100 p-2.5 flex items-center justify-center shrink-0 self-center md:self-auto">
                  <img
                    src={RING_IMG_SRC}
                    alt="Zoro Care Smart Ring"
                    className="w-full h-full object-contain drop-shadow-sm"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserSmartRingCom;