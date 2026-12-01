import { useState, useEffect, useRef } from 'react';
import type { FC } from 'react';
import {
  FiCheckCircle, FiSettings, FiRefreshCw, FiHeart, FiDroplet,
  FiMoon, FiZap, FiActivity, FiArrowRight, FiMapPin, FiChevronRight,
  FiPackage, FiCheck, FiCreditCard, FiSmartphone, FiGlobe, FiCopy,
  FiX, FiLink
} from 'react-icons/fi';

type TimeRange = 'Today' | '7 Days' | '30 Days';
type BookingFor = 'Myself' | 'Dependent';
type PaymentMethod = 'UPI' | 'Card' | 'NetBanking';

const RING_IMG_SRC = '/home/ecosystem-features/smart-ring.png';

const UserSmartRingCom: FC = () => {
  const bookingSectionRef = useRef<HTMLDivElement | null>(null);

  // Ownership State: false = Promo & Booking View (default); true = Connected Analytics View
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

  // Booking State
  const [bookingFor, setBookingFor] = useState<BookingFor>('Myself');
  const [ringSize, setRingSize] = useState<number>(9);
  const [address, setAddress] = useState<string>('No. 12, 4th Street, Anna Nagar, Chennai – 600040');
  const [isEditingAddress, setIsEditingAddress] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [orderSuccess, setOrderSuccess] = useState<boolean>(false);
  const [orderId, setOrderId] = useState<string>('ZR-ORD-784523');
  const [showSizeGuide, setShowSizeGuide] = useState<boolean>(false);

  useEffect(() => {
    const storedRingId = sessionStorage.getItem('user_smart_ring_id') || localStorage.getItem('user_smart_ring_id');
    if (storedRingId) {
      setDeviceId(storedRingId);
      setHasSmartRing(true);
      return;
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
      sleep: '7 h 24 m',
      deepSleep: '2 h 18 m',
      calories: '482',
      steps: '8,420'
    },
    '7 Days': {
      hr: '74',
      spo2: '98',
      sleep: '7 h 12 m',
      deepSleep: '2 h 05 m',
      calories: '510',
      steps: '9,140'
    },
    '30 Days': {
      hr: '73',
      spo2: '97',
      sleep: '7 h 30 m',
      deepSleep: '2 h 22 m',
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

  const scrollToBooking = () => {
    bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBookNow = () => {
    const newId = `ZR-ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    setOrderId(newId);
    setOrderSuccess(true);
    setTimeout(() => setOrderSuccess(false), 5000);
  };

  const featuresList = [
    'Track heart rate continuously',
    'Monitor blood oxygen (SpO₂)',
    'Understand your sleep (quality & duration)',
    'Track daily activity, steps & calories',
    'Get early wellness insights & alerts'
  ];

  const benefitCards = [
    {
      title: 'Heart Health',
      desc: 'Keep track of your heart rate & trends',
      icon: <FiHeart className="w-5 h-5 text-rose-500" />,
      cardBg: 'bg-rose-50/70 border-rose-100'
    },
    {
      title: 'Better Sleep',
      desc: 'Know your sleep stages & rest quality',
      icon: <FiMoon className="w-5 h-5 text-[#5301ab]" />,
      cardBg: 'bg-purple-50/70 border-purple-100'
    },
    {
      title: 'Stay Active',
      desc: 'Track steps, calories & activity levels',
      icon: <FiActivity className="w-5 h-5 text-emerald-600" />,
      cardBg: 'bg-emerald-50/70 border-emerald-100'
    },
    {
      title: 'Overall Wellness',
      desc: 'Understand your body and build healthier habits',
      icon: <FiDroplet className="w-5 h-5 text-sky-600" />,
      cardBg: 'bg-sky-50/70 border-sky-100'
    }
  ];

  const wellnessInsights = [
    'Your heart rate is within a healthy range.',
    'Oxygen level is excellent (98%).',
    'You had 7 h 24 m of quality sleep.',
    "You're 84% towards your daily step goal."
  ];

  return (
    <div className="w-full space-y-6 pb-10 animate-in fade-in duration-500">
      {/* Connect Existing Smart Ring Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 relative space-y-4">
            <button
              onClick={() => { setShowConnectModal(false); setConnectError(''); }}
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <FiX className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center">
                <FiLink className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-gray-900">Connect Your Smart Ring</h3>
                <p className="text-[12px] text-gray-500 font-medium">Enter the Device ID printed on your ring box</p>
              </div>
            </div>
            <form onSubmit={handleConnectDevice} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1">Device ID</label>
                <input
                  type="text"
                  value={connectInputId}
                  onChange={(e) => { setConnectInputId(e.target.value); setConnectError(''); }}
                  placeholder="e.g. ZR-89421"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-[13px] font-mono outline-none transition-all ${
                    connectError ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-[#5301ab]'
                  }`}
                />
                {connectError && <p className="text-red-500 text-[11px] font-semibold mt-1">{connectError}</p>}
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
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 relative space-y-4">
            <button
              onClick={() => setShowSizeGuide(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <FiX className="w-5 h-5" />
            </button>
            <h3 className="font-heading text-lg font-bold text-gray-900">How to Find Your Ring Size</h3>
            <p className="text-[12px] text-gray-600 leading-relaxed">
              Wrap a strip of paper snugly around the base of your index or middle finger, mark where it overlaps, and match the length below:
            </p>
            <div className="grid grid-cols-3 gap-2 text-center text-[12px]">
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
                  className={`p-2.5 rounded-xl border font-bold transition-all ${
                    ringSize === item.size
                      ? 'bg-[#5301ab] text-white border-[#5301ab]'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-[#5301ab]'
                  }`}
                >
                  <div>Size {item.size}</div>
                  <div className={`text-[10px] font-medium ${ringSize === item.size ? 'text-purple-200' : 'text-gray-400'}`}>
                    {item.mm}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Order Confirmation Banner */}
      {orderSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3.5 rounded-2xl flex items-center justify-between shadow-sm animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3">
            <FiCheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-[13px] font-bold">
              Smart Ring booked successfully! Order ID: <span className="font-mono">{orderId}</span> (Size {ringSize}, {bookingFor})
            </p>
          </div>
          <button onClick={() => setOrderSuccess(false)} className="text-emerald-600 hover:text-emerald-800">
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* =========================================================
          VIEW A: CONNECTED SMART RING ANALYTICS (LIGHT THEME)
         ========================================================= */}
      {hasSmartRing ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch animate-in fade-in duration-300">
          {/* Left: Connected Smart Ring Card */}
          <div className="xl:col-span-3 bg-gradient-to-b from-[#f5f3ff] via-[#faf8ff] to-[#ede9fe]/70 rounded-3xl border border-purple-100 shadow-[0_4px_20px_-10px_rgba(83,1,171,0.08)] p-5 flex flex-col items-center justify-between text-center">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-emerald-100 shadow-sm text-[12px] font-bold text-emerald-700">
              <FiCheckCircle className="w-4 h-4 text-emerald-500" />
              Smart Ring Connected
            </div>

            <div className="my-4 w-40 h-40 flex items-center justify-center">
              <img
                src={RING_IMG_SRC}
                alt="Zoro Care Smart Ring"
                className="w-full h-full object-contain drop-shadow-[0_12px_18px_rgba(83,1,171,0.18)]"
              />
            </div>

            <div className="w-full space-y-2.5">
              <h2 className="font-heading text-[18px] font-extrabold text-gray-900">
                Zoro Care Smart Ring
              </h2>

              <div className="flex items-center justify-center gap-1.5 text-[12px] text-gray-600 font-semibold">
                <span>Device ID:</span>
                <span className="font-mono font-bold text-gray-900">{deviceId}</span>
                <button
                  onClick={handleCopyDeviceId}
                  title="Copy Device ID"
                  className="text-[#5301ab] hover:text-[#43008a] p-1"
                >
                  {copiedId ? <FiCheck className="w-3.5 h-3.5 text-emerald-600" /> : <FiCopy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-gray-600">
                <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
                  <span className="w-4 h-2.5 rounded-sm border border-emerald-500 p-0.5 inline-flex items-center">
                    <span className="w-2.5 h-full bg-emerald-500 rounded-[1px]" />
                  </span>
                  82%
                </span>
                <span className="text-gray-300">•</span>
                <span>Last sync: Today, {lastSynced}</span>
              </div>

              <button
                onClick={handleSync}
                className="w-full mt-2 py-2.5 px-4 rounded-xl bg-white hover:bg-purple-50 border border-[#5301ab]/30 text-[#5301ab] text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <FiSettings className="w-4 h-4" /> Device Settings
              </button>

              <button
                onClick={() => setHasSmartRing(false)}
                className="w-full py-1.5 text-[11px] font-bold text-gray-500 hover:text-[#5301ab] transition-colors"
              >
                Book Another Ring
              </button>
            </div>
          </div>

          {/* Right: Health at a Glance + 5 Metric Cards + Trends/Insights/AI */}
          <div className="xl:col-span-9 flex flex-col gap-4">
            {/* Header Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight">
                  Your Health at a Glance
                </h1>
                <p className="text-[12px] text-gray-500 font-medium mt-0.5">
                  Real-time health insights from your Zoro Care Smart Ring.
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {/* Heart Rate */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                    <FiHeart className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-gray-500">Heart Rate</p>
                    <p className="font-heading text-xl font-extrabold text-gray-900 leading-tight mt-0.5">
                      {currentMetrics.hr} <span className="text-[11px] font-bold text-gray-500">bpm</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-medium text-gray-400">Resting: 60–80 bpm</span>
                  <svg className="w-12 h-5" viewBox="0 0 48 20" fill="none">
                    <path d="M2 14 L10 14 L15 6 L22 16 L29 8 L37 12 L46 7" stroke="#f43f5e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {/* SpO2 */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-500 flex items-center justify-center shrink-0">
                    <FiDroplet className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-gray-500">SpO₂ (Oxygen)</p>
                    <p className="font-heading text-xl font-extrabold text-gray-900 leading-tight mt-0.5">
                      {currentMetrics.spo2} <span className="text-[12px] font-bold text-gray-500">%</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-medium text-gray-400">Normal: 95–100%</span>
                  <svg className="w-12 h-5" viewBox="0 0 48 20" fill="none">
                    <path d="M2 12 L12 10 L20 14 L30 7 L38 11 L46 8" stroke="#0ea5e9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {/* Sleep */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center shrink-0">
                    <FiMoon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-gray-500">Sleep</p>
                    <p className="font-heading text-[18px] font-extrabold text-gray-900 leading-tight mt-0.5">
                      {currentMetrics.sleep}
                    </p>
                  </div>
                </div>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-medium text-gray-400">Deep: {currentMetrics.deepSleep}</span>
                  <div className="flex items-end gap-0.5 h-4">
                    {[45, 70, 55, 95, 80, 60].map((h, idx) => (
                      <span key={idx} className="w-1 rounded-full bg-[#7c3aed]" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Calories */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#fd5800] flex items-center justify-center shrink-0">
                    <FiZap className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-gray-500">Calories</p>
                    <p className="font-heading text-xl font-extrabold text-gray-900 leading-tight mt-0.5">
                      {currentMetrics.calories} <span className="text-[11px] font-bold text-gray-500">kcal</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-medium text-gray-400">Goal: 600 kcal</span>
                  <svg className="w-12 h-5" viewBox="0 0 48 20" fill="none">
                    <path d="M2 15 L12 11 L20 14 L29 7 L38 12 L46 6" stroke="#f97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {/* Steps */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <FiActivity className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-gray-500">Steps</p>
                    <p className="font-heading text-xl font-extrabold text-gray-900 leading-tight mt-0.5">
                      {currentMetrics.steps}
                    </p>
                  </div>
                </div>
                <div className="flex items-end justify-between mt-3 pt-2 border-t border-gray-50">
                  <span className="text-[10px] font-medium text-gray-400">Goal: 10,000</span>
                  <div className="flex items-end gap-0.5 h-4">
                    {[35, 55, 65, 50, 85, 100].map((h, idx) => (
                      <span key={idx} className="w-1 rounded-full bg-emerald-500" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Analytics Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
              {/* Health Trends Chart */}
              <div className="lg:col-span-6 bg-white rounded-3xl border border-gray-100 p-5 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex flex-col justify-between">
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
                      <span className="w-2 h-2 rounded-full bg-emerald-500" /> Sleep (hrs)
                    </span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg viewBox="0 0 420 155" className="w-full h-36 min-w-[300px]">
                    <defs>
                      <linearGradient id="spo2AreaLight" x1="0" y1="0" x2="0" y2="1">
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
                      fill="url(#spo2AreaLight)"
                    />
                    <polyline
                      points="50,38 108,42 166,34 224,40 282,32 340,36 398,35"
                      fill="none"
                      stroke="#0ea5e9"
                      strokeWidth="2"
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
                      strokeWidth="2"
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
                      strokeWidth="2"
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
              <div className="lg:col-span-3 bg-white rounded-3xl border border-gray-100 p-5 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex flex-col">
                <div className="flex items-center gap-2 mb-3.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-50 text-[#5301ab] flex items-center justify-center">
                    <FiZap className="w-4 h-4" />
                  </div>
                  <h3 className="font-heading text-[14px] font-bold text-gray-900">Wellness Insights</h3>
                </div>

                <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                  {wellnessInsights.map((text, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-[12px] text-gray-700 font-medium leading-snug">
                      <div className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <FiCheck className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                      <span>{text}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI Health Summary */}
              <div className="lg:col-span-3 bg-gradient-to-br from-[#f3e8ff] via-[#f5f3ff] to-[#ede9fe] rounded-3xl border border-purple-100 p-5 shadow-[0_4px_20px_-10px_rgba(83,1,171,0.06)] flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-7 h-7 rounded-lg bg-white text-[#5301ab] shadow-sm flex items-center justify-center">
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
           VIEW B: NON-OWNER VIEW (CLEAN LIGHT THEME MATCHING REF)
           ========================================================= */
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* 1. CLEAN LIGHT PROMO CARD */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] p-6 lg:p-7">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
              {/* Left: Title + 5 Checkmark Features */}
              <div className="xl:col-span-3 space-y-3">
                <div>
                  <h1 className="font-heading text-2xl font-extrabold text-gray-900 leading-tight">
                    Zoro Care Smart Ring
                  </h1>
                  <p className="text-[13px] text-gray-600 font-medium mt-1 leading-relaxed">
                    A simple, stylish and powerful way to monitor your health 24×7.
                  </p>
                </div>

                <ul className="space-y-2 pt-1">
                  {featuresList.map((feature) => (
                    <li key={feature} className="flex items-center gap-2.5 text-[12px] font-semibold text-gray-700">
                      <span className="w-4 h-4 rounded-full bg-[#5301ab] text-white flex items-center justify-center shrink-0">
                        <FiCheck className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Center-Left: Clean Ring Image on Soft Lavender Backdrop */}
              <div className="xl:col-span-3 flex items-center justify-center">
                <div className="w-full max-w-[240px] aspect-square rounded-3xl bg-gradient-to-b from-[#f5f3ff] to-[#ede9fe]/70 border border-purple-100/80 p-6 flex items-center justify-center">
                  <img
                    src={RING_IMG_SRC}
                    alt="Zoro Care Smart Ring"
                    className="w-full h-full object-contain drop-shadow-[0_14px_20px_rgba(83,1,171,0.18)] hover:scale-105 transition-transform duration-500"
                  />
                </div>
              </div>

              {/* Center-Right: How It Helps You (4 Pastel Cards) */}
              <div className="xl:col-span-4 space-y-3">
                <h2 className="font-heading text-[15px] font-extrabold text-gray-900">How It Helps You</h2>
                <div className="grid grid-cols-2 gap-2.5">
                  {benefitCards.map((card) => (
                    <div
                      key={card.title}
                      className={`rounded-2xl border p-3.5 text-center flex flex-col items-center justify-center ${card.cardBg}`}
                    >
                      <div className="mb-1.5">{card.icon}</div>
                      <p className="text-[12px] font-bold text-gray-900 leading-tight">{card.title}</p>
                      <p className="text-[10px] text-gray-600 font-medium mt-1 leading-snug">{card.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Pricing & Actions */}
              <div className="xl:col-span-2 flex flex-col justify-between space-y-4 xl:border-l xl:border-gray-100 xl:pl-6">
                <div>
                  <h3 className="font-heading text-[15px] font-extrabold text-gray-900 leading-snug">
                    Get Your Zoro Care Smart Ring Today!
                  </h3>
                  <p className="text-[11px] font-semibold text-gray-500 mt-3">Starting at</p>
                  <p className="font-heading text-3xl font-black text-[#5301ab] leading-none mt-1">₹7,999</p>
                </div>

                <div className="space-y-2">
                  <button
                    onClick={scrollToBooking}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 shadow-md shadow-[#5301ab]/20 transition-all"
                  >
                    Book a Smart Ring <FiArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConnectModal(true)}
                    className="w-full py-2 px-3 rounded-xl bg-[#f5f3ff] hover:bg-[#ede9fe] text-[#5301ab] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-all"
                  >
                    <FiLink className="w-3.5 h-3.5" /> Connect Existing Ring
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 2. STEP-BY-STEP BOOKING + ORDER TRACKING */}
          <div ref={bookingSectionRef} className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Left: Book a Smart Ring – Step by Step */}
            <div className="xl:col-span-8 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] p-5 sm:p-6 flex flex-col justify-between">
              <h3 className="font-heading text-[16px] font-extrabold text-gray-900 mb-4">
                Book a Smart Ring – Step by Step
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
                {/* Step 1: For Whom */}
                <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-5 h-5 rounded-full bg-[#5301ab] text-white text-[11px] font-bold flex items-center justify-center">1</span>
                    <span className="text-[12px] font-bold text-gray-900">For Whom?</span>
                  </div>
                  <div className="space-y-2.5 my-auto">
                    {(['Myself', 'Dependent'] as BookingFor[]).map((opt) => (
                      <label key={opt} className="flex items-center gap-2.5 cursor-pointer text-[12px] font-semibold text-gray-700">
                        <input
                          type="radio"
                          name="bookingFor"
                          checked={bookingFor === opt}
                          onChange={() => setBookingFor(opt)}
                          className="w-4 h-4 text-[#5301ab] focus:ring-[#5301ab] border-gray-300"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Step 2: Ring Size */}
                <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-5 h-5 rounded-full bg-[#5301ab] text-white text-[11px] font-bold flex items-center justify-center">2</span>
                      <span className="text-[12px] font-bold text-gray-900">Ring Size</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSizeGuide(true)}
                      className="text-[10px] font-bold text-[#5301ab] hover:underline mb-3 block"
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
                        className={`py-1.5 rounded-lg text-[12px] font-bold border transition-all ${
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
                <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-5 h-5 rounded-full bg-[#5301ab] text-white text-[11px] font-bold flex items-center justify-center">3</span>
                    <span className="text-[12px] font-bold text-gray-900">Delivery Location</span>
                  </div>
                  {isEditingAddress ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full p-2 rounded-xl border border-[#5301ab]/40 text-[11px] font-medium text-gray-800 bg-white outline-none"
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
                      className="flex items-start justify-between gap-2 text-left bg-white p-2.5 rounded-xl border border-gray-200/80 hover:border-[#5301ab]/40 transition-colors"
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
                <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-5 h-5 rounded-full bg-[#5301ab] text-white text-[11px] font-bold flex items-center justify-center">4</span>
                    <span className="text-[12px] font-bold text-gray-900">Payment</span>
                  </div>
                  <div className="space-y-2">
                    {[
                      { id: 'UPI' as PaymentMethod, label: 'UPI (GPay / PhonePe)', icon: <FiSmartphone className="w-3.5 h-3.5 text-emerald-600" /> },
                      { id: 'Card' as PaymentMethod, label: 'Debit / Credit Card', icon: <FiCreditCard className="w-3.5 h-3.5 text-blue-600" /> },
                      { id: 'NetBanking' as PaymentMethod, label: 'Net Banking', icon: <FiGlobe className="w-3.5 h-3.5 text-[#5301ab]" /> }
                    ].map((method) => (
                      <label key={method.id} className="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-gray-700">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === method.id}
                          onChange={() => setPaymentMethod(method.id)}
                          className="w-3.5 h-3.5 text-[#5301ab] focus:ring-[#5301ab] border-gray-300"
                        />
                        {method.icon}
                        <span className="truncate">{method.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 mt-4 border-t border-gray-100">
                <p className="text-[12px] text-gray-500 font-medium">
                  Selected: <strong className="text-gray-900">{bookingFor}</strong> • Size <strong className="text-gray-900">{ringSize}</strong> • {paymentMethod}
                </p>
                <button
                  type="button"
                  onClick={handleBookNow}
                  className="px-6 py-2.5 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
                >
                  Pay & Book Now (₹7,999)
                </button>
              </div>
            </div>

            {/* Right: Your Smart Ring Order Tracker */}
            <div className="xl:col-span-4 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] p-5 sm:p-6 flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center">
                  <FiPackage className="w-4 h-4" />
                </div>
                <h3 className="font-heading text-[16px] font-extrabold text-gray-900">Your Smart Ring Order</h3>
              </div>

              <div className="flex items-center justify-between gap-4 flex-1">
                <div className="space-y-4 relative before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-100">
                  <div className="relative flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 z-10">
                      <FiCheck className="w-3 h-3 stroke-[3]" />
                    </div>
                    <div>
                      <p className="text-[12px] font-bold text-emerald-700 leading-none">Order Confirmed</p>
                      <p className="text-[10px] text-gray-500 font-medium mt-1">Today, 10:32 AM</p>
                    </div>
                  </div>

                  <div className="relative flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-white border-[4px] border-[#5301ab] shrink-0 z-10" />
                    <div>
                      <p className="text-[12px] font-bold text-[#5301ab] leading-none">To Arrive</p>
                      <p className="text-[10px] text-gray-500 font-medium mt-1">Expected Delivery: Wed, Nov 19, 2026</p>
                    </div>
                  </div>

                  <div className="relative flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-gray-200 border-4 border-white shrink-0 z-10" />
                    <div>
                      <p className="text-[12px] font-bold text-gray-400 leading-none">Out for Delivery</p>
                    </div>
                  </div>

                  <div className="relative flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-gray-200 border-4 border-white shrink-0 z-10" />
                    <div>
                      <p className="text-[12px] font-bold text-gray-400 leading-none">Delivered</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center shrink-0">
                  <div className="w-20 h-20 flex items-center justify-center">
                    <img
                      src={RING_IMG_SRC}
                      alt="Zoro Care Smart Ring"
                      className="w-full h-full object-contain drop-shadow-md"
                    />
                  </div>
                  <div className="mt-2 bg-[#f5f3ff] border border-purple-100 rounded-xl px-3 py-1.5 text-center">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">Order ID</p>
                    <p className="font-mono text-[11px] font-extrabold text-gray-900">{orderId}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserSmartRingCom;