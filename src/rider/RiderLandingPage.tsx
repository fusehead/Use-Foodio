import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { Button } from '../../components/common/Button';
import {
  Bike,
  Clock,
  DollarSign,
  Smartphone,
  MapPin,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Navigation,
  Compass,
  Users,
} from 'lucide-react';

export const RiderLandingPage: React.FC = () => {
  const navigate = useNavigate();

  const benefits = [
    {
      icon: <Clock className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Flexible Work',
      description: 'Choose when you want to deliver. Work part-time, full-time, or during evening meal peaks.',
    },
    {
      icon: <Compass className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Delivery Opportunities',
      description: 'Receive available delivery requests from top Bangladesh restaurants directly on your smartphone.',
    },
    {
      icon: <Smartphone className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Rider App',
      description: 'Manage deliveries from one place with intuitive turn-by-turn routing and direct customer calling.',
    },
    {
      icon: <DollarSign className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Earnings Tracking',
      description: 'Track your delivery earnings per trip with transparent base pay, distance fees, and peak bonuses.',
    },
    {
      icon: <MapPin className="w-6 h-6 text-[#FF3B14]" />,
      title: 'Local Delivery Network',
      description: 'Deliver around your selected service area across your district and beyond.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Go Online',
      description: 'Open the Foodio Rider app and toggle your status online whenever you are ready.',
    },
    {
      num: '02',
      title: 'Receive Request',
      description: 'Get an instant delivery alert with pickup location, distance, customer area, and earning.',
    },
    {
      num: '03',
      title: 'Pick Up',
      description: 'Head to the restaurant partner, collect the freshly packed meal, and confirm in app.',
    },
    {
      num: '04',
      title: 'Deliver',
      description: 'Ride to the customer doorstep, hand over the warm meal, and receive your payment.',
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
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold uppercase tracking-wide">
                <Bike className="w-4 h-4" />
                <span>Foodio Rider Partner Fleet • Bangladesh</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#111418] tracking-tight leading-[1.1]">
                Ride With <br className="hidden sm:block" />
                <span className="text-[#FF3B14]">Foodio</span>
              </h1>

              <p className="text-base sm:text-lg text-neutral-600 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Deliver great food, earn on your schedule, and become part of Foodio's dedicated delivery network in Bangladesh.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  icon={<ArrowRight className="w-5 h-5" />}
                  onClick={() => navigate('/rider/apply')}
                  className="w-full sm:w-auto shadow-lg shadow-orange-500/20"
                >
                  Become a Rider
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => navigate('/rider/login')}
                  className="w-full sm:w-auto"
                >
                  Rider Login
                </Button>

                <Button
                  variant="ghost"
                  size="lg"
                  onClick={() => navigate('/rider/dashboard')}
                  className="w-full sm:w-auto text-[#FF3B14] font-bold"
                >
                  Explore Demo Portal →
                </Button>
              </div>

              {/* Badges */}
              <div className="pt-6 border-t border-neutral-200/80 grid grid-cols-3 gap-4 text-center lg:text-left">
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">Your Schedule</div>
                  <div className="text-xs text-neutral-500">Ride when you want</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">Weekly Payout</div>
                  <div className="text-xs text-neutral-500">bKash / Nagad / Bank</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">Free Rider Kit</div>
                  <div className="text-xs text-neutral-500">Bag & monsoon armor</div>
                </div>
              </div>
            </div>

            {/* Right Graphic Preview */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-neutral-200/90 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 border flex items-center justify-center">
                      <Bike className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-neutral-900 leading-tight">
                        Rafiqul Islam
                      </h3>
                      <div className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        Online • Rating 4.9 ★ (142 Deliveries)
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                    ON FLEET
                  </span>
                </div>

                {/* Live Request Simulation Card */}
                <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/60 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-neutral-800">
                    <span className="flex items-center gap-1">
                      <Bike className="w-3.5 h-3.5 text-[#FF3B14]" />
                      <span>New Delivery Request</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-orange-100 text-[#FF3B14] font-mono text-[10px]">
                      20s left
                    </span>
                  </div>

                  <div className="text-xs space-y-1 text-neutral-600">
                    <div><strong>Pickup:</strong> Burger House (Main Road)</div>
                    <div><strong>Drop-off:</strong> House 4, Road 2</div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-orange-200/50">
                    <span className="text-neutral-500">3.2 km • Est. 22 min</span>
                    <strong className="text-[#FF3B14] font-extrabold text-sm">৳90 Earning</strong>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-neutral-600">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Instant audio alert upon order readiness</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>In-app route preview & navigation assistance</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Direct customer communication without number leak</span>
                  </div>
                </div>

                <Link
                  to="/rider/apply"
                  className="block w-full py-3 bg-[#111418] hover:bg-neutral-800 text-white text-center font-bold text-xs rounded-xl transition-colors shadow-sm"
                >
                  Start Your Rider Registration →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= WHY RIDE WITH FOODIO (SECTION 4) ================= */}
      <section className="py-20 bg-neutral-50/60 border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-extrabold text-[#FF3B14] uppercase tracking-wider">
              Fleet Benefits
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111418] tracking-tight">
              Why Deliver With Foodio
            </h2>
            <p className="text-sm text-neutral-500">
              Clear pay, dedicated local dispatch support, and an easy-to-use mobile experience.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((b, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-xs hover:shadow-md transition-all space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center">
                  {b.icon}
                </div>
                <h3 className="font-extrabold text-base text-neutral-900">
                  {b.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
                  {b.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HOW RIDING WORKS (SECTION 5) ================= */}
      <section className="py-20 bg-white border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-extrabold text-[#FF3B14] uppercase tracking-wider">
              Four Easy Steps
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111418] tracking-tight">
              How Delivering Works
            </h2>
            <p className="text-sm text-neutral-500">
              A smooth process designed for maximum efficiency on the roads of Bangladesh.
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
              onClick={() => navigate('/rider/apply')}
            >
              Sign Up to Deliver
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
                <span>Bangladesh Active Fleet</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Now Onboarding Motorcycle & Bicycle Riders
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400 max-w-xl">
                Riders needed in every district of Bangladesh.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/rider/apply')}
              >
                Apply as Rider
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
