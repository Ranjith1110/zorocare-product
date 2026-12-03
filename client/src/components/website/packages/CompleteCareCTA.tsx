import React from 'react';
import { ShieldCheck, Users, ArrowRight, Sparkles } from 'lucide-react';

const CompleteCareCTA: React.FC = () => {
    return (
        <section className="relative w-full bg-ink py-20 lg:py-32 overflow-hidden">
            

            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="flex flex-col lg:flex-row gap-12 lg:gap-20 items-center">

                    {/* --- LEFT SIDE: Features --- */}
                    <div className="w-full lg:w-1/2">
                        
                        {/* Section Pill */}
                        <div className="flex items-center gap-2 mb-6">
                            <span className="bg-white/5 border border-white/10 text-accent text-xs font-bold px-4 py-2 rounded-full tracking-wider uppercase flex items-center gap-2 shadow-[0_0_15px_rgba(253,88,0,0.15)]">
                                <Sparkles className="w-3.5 h-3.5" />
                                Complete Care
                            </span>
                        </div>

                        {/* Main Heading */}
                        <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-white leading-[1.2] mb-12 tracking-tight">
                            Healthcare support designed around your <span className="text-brand ">complete health journey.</span>
                        </h2>

                        <div className="space-y-5">
                            {/* Feature 1 */}
                            <div className="flex items-start gap-5 p-6 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors duration-300 group">
                                <div className="w-14 h-14 rounded-xl bg-primary/20 flex items-center justify-center shrink-0 border border-primary/30 group-hover:scale-110 transition-transform duration-300">
                                    <ShieldCheck className="w-7 h-7 text-brand" strokeWidth={1.5} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-white mb-2">Trusted & Secure</h3>
                                    <p className="text-gray-400 font-medium leading-relaxed">
                                        A healthcare experience built around trust, privacy, and security.
                                    </p>
                                </div>
                            </div>

                            {/* Feature 2 */}
                            <div className="flex items-start gap-5 p-6 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors duration-300 group">
                                <div className="w-14 h-14 rounded-xl bg-accent/20 flex items-center justify-center shrink-0 border border-accent/30 group-hover:scale-110 transition-transform duration-300">
                                    <Users className="w-7 h-7 text-accent" strokeWidth={1.5} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-white mb-2">For Every Stage</h3>
                                    <p className="text-gray-400 font-medium leading-relaxed">
                                        Flexible care designed for individuals and families at every stage of life.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* --- RIGHT SIDE: Call to Action Card --- */}
                    <div className="w-full lg:w-1/2">
                        <div className="relative bg-primary rounded-xl p-6 md:p-8 shadow-lg border border-white/10 overflow-hidden text-center lg:text-left group hover:-translate-y-2 transition-transform duration-500">
                            

                            <div className="relative z-10">
                                <h3 className="text-3xl md:text-4xl lg:text-[40px] font-extrabold text-white mb-6 leading-[1.15] tracking-tight">
                                    Ready to take control of your healthcare?
                                </h3>
                                <p className="text-white/80 text-lg font-medium mb-10 leading-relaxed">
                                    Choose a package that works for you and start your ZoroCare journey today.
                                </p>
                                
                                <button className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-surface text-brand px-6 py-4 rounded-full font-bold text-[16px] hover:bg-gray-50 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] transition-all duration-300">
                                    Get Started
                                    <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
                                </button>
                            </div>
                            
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
};

export default CompleteCareCTA;