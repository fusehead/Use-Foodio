import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Button } from '../../components/common/Button';
import {
  Store,
  TrendingUp,
  ShoppingBag,
  Clock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Users,
  Smartphone,
  BarChart3,
  HelpCircle,
  MapPin,
} from 'lucide-react';

export const PartnerLandingPage: React.FC = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Users className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Reach More Customers',
      description:
        'Let customers across your district and beyond discover your signature dishes on the Foodio platform.',
    },
    {
      icon: <ShoppingBag className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Receive Online Orders',
      description:
        'Manage incoming customer orders with a dedicated digital tablet/mobile order portal. Never miss an order during rush hours.',
    },
    {
      icon: <Store className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Manage Your Menu',
      description:
        'Complete control over food items, pricing, photos, daily combos, and instant availability toggle for sold-out ingredients.',
    },
    {
      icon: <BarChart3 className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Track Your Business',
      description:
        'Understand your top-selling meals, peak ordering hours, and sales volume with honest, clear reports designed for kitchen owners.',
    },
    {
      icon: <Clock className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Manage Your Restaurant',
      description:
        'Control opening hours, multi-shift operating schedules, prep times, and temporary kitchen pauses directly from your dashboard.',
    },
    {
      icon: <Sparkles className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Build Your Digital Presence',
      description:
        'Give your restaurant a modern, mouth-watering online brand presence backed by MABC Technologies engineering.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Apply',
      description: 'Submit your basic restaurant details, menu overview, and operating zone in Bangladesh.',
    },
    {
      num: '02',
      title: 'Verification',
      description: 'The Foodio onboarding team verifies your kitchen premises, hygiene standards, and documents.',
    },
    {
      num: '03',
      title: 'Setup',
      description: 'Your restaurant storefront, digital menu, dish photos, and opening schedule are configured.',
    },
    {
      num: '04',
      title: 'Go Live',
      description: 'Start receiving orders, preparing fresh food, and handing off to trained Foodio riders.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      {/* ================= HERO SECTION ================= */}
      <section className="relative overflow-hidden pt-28 pb-20 lg:pt-36 lg:pb-28 bg-gradient-to-b from-orange-50/70 via-white to-white border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-100 text-[#FF3B14] text-xs font-extrabold uppercase tracking-wide">
                <Store className="w-4 h-4" />
                <span>Foodio Merchant Partner Program</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#111418] tracking-tight leading-[1.1]">
                Grow Your Restaurant <br className="hidden sm:block" />
                <span className="text-[#FF3B14]">With Foodio</span>
              </h1>

              <p className="text-base sm:text-lg text-neutral-600 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Reach more customers, receive online orders, and manage your restaurant from one place. Built specifically for local restaurants and kitchens in Bangladesh.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  icon={<ArrowRight className="w-5 h-5" />}
                  onClick={() => navigate('/partner/apply')}
                  className="w-full sm:w-auto shadow-lg shadow-orange-500/20"
                >
                  Partner With Foodio
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => navigate('/partner/login')}
                  className="w-full sm:w-auto"
                >
                  Already a Partner? Login
                </Button>

                <Button
                  variant="ghost"
                  size="lg"
                  onClick={() => navigate('/partner/dashboard')}
                  className="w-full sm:w-auto text-[#FF3B14] font-bold"
                >
                  Preview Demo Portal →
                </Button>
              </div>

              {/* Trust badges */}
              <div className="pt-6 border-t border-neutral-200/80 grid grid-cols-3 gap-4 text-center lg:text-left">
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">0% Setup Fee</div>
                  <div className="text-xs text-neutral-500">For early launch partners</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">Weekly Payouts</div>
                  <div className="text-xs text-neutral-500">Direct bank / mobile banking</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">Dedicated Fleet</div>
                  <div className="text-xs text-neutral-500">Trained local riders</div>
                </div>
              </div>
            </div>

            {/* Right Graphic / Interactive Preview */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-neutral-200/90 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                  <div className="flex items-center gap-2.5">
                    <img loading="lazy" decoding="async"
                      src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=100&q=80"
                      alt=""
                      className="w-10 h-10 rounded-xl object-cover border"
                    />
                    <div>
                      <h3 className="font-bold text-sm text-neutral-900 leading-tight">
                        Royal Burger House & Grill
                      </h3>
                      <div className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        Accepting Orders • Rating 4.8
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                    LIVE STORE
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/60 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-neutral-800">
                    <span>🔔 Incoming Order Simulation</span>
                    <span className="text-[#FF3B14]">#FD-1032</span>
                  </div>
                  <p className="text-xs text-neutral-600">
                    2x Smoky Beef Tower Burger + 1x Large Fries
                  </p>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-orange-200/50">
                    <span className="font-semibold text-neutral-500">Main Road • Dhaka</span>
                    <strong className="text-[#FF3B14] font-extrabold">৳540 (COD)</strong>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-neutral-600">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Instant audio alert upon customer checkout</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>One-click rider dispatch upon food readiness</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Real-time earnings ledger & commission tracker</span>
                  </div>
                </div>

                <Link
                  to="/partner/apply"
                  className="block w-full py-3 bg-[#111418] hover:bg-neutral-800 text-white text-center font-bold text-xs rounded-xl transition-colors shadow-sm"
                >
                  Start Your 5-Minute Application →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= WHY PARTNER SECTION ================= */}
      <section className="py-20 bg-neutral-50/60 border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-extrabold text-[#FF3B14] uppercase tracking-wider">
              Partner Advantages
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111418] tracking-tight">
              Everything You Need to Grow Online
            </h2>
            <p className="text-sm text-neutral-500">
              Foodio equips kitchen owners with modern tools to scale delivery operations without complex tech infrastructure.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-xs hover:shadow-md transition-all space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center">
                  {feat.icon}
                </div>
                <h3 className="font-extrabold text-base text-neutral-900">
                  {feat.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
                  {feat.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HOW IT WORKS (4 STEPS) ================= */}
      <section className="py-20 bg-white border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-extrabold text-[#FF3B14] uppercase tracking-wider">
              Simple Onboarding
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111418] tracking-tight">
              How Foodio Partnership Works
            </h2>
            <p className="text-sm text-neutral-500">
              Four streamlined steps from initial application to receiving daily delivery orders.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map(step => (
              <div
                key={step.num}
                className="p-6 rounded-3xl bg-neutral-50 border border-neutral-200/80 space-y-3 relative group hover:border-[#FF3B14]/40 transition-colors"
              >
                <div className="text-3xl font-extrabold text-[#FF3B14] font-mono">
                  {step.num}
                </div>
                <h3 className="font-bold text-lg text-neutral-900">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="text-center pt-4">
            <Button
              variant="primary"
              size="lg"
              icon={<ArrowRight className="w-5 h-5" />}
              onClick={() => navigate('/partner/apply')}
            >
              Start Application Now
            </Button>
          </div>
        </div>
      </section>

      {/* ================= LOCAL COVERAGE HIGHLIGHT ================= */}
      <section className="py-16 bg-neutral-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-800 text-[#FF5E1E] text-xs font-bold">
                <MapPin className="w-3.5 h-3.5" />
                <span>Bangladesh Launch Phase</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Now Onboarding Restaurants Across All Upazilas
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400 max-w-xl">
                all 8 divisions and 64 districts of Bangladesh.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/partner/apply')}
              >
                Register My Kitchen
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
