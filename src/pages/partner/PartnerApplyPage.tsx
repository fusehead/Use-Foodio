import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import { DistrictOptions } from '../../components/common/DistrictOptions';
import {
  Store,
  Briefcase,
  FileText,
  Upload,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Clock,
  MapPin,
  AlertCircle,
  FileCheck,
} from 'lucide-react';

const availableCuisines = [
  'Burgers',
  'Fast Food',
  'Chicken',
  'Bangla',
  'Biriyani',
  'Chinese',
  'Pizza',
  'Cafe',
  'Dessert',
];

export const PartnerApplyPage: React.FC = () => {
  const {
    applicationDraft,
    updateApplicationDraft,
    submitApplication,
    submittedApplicationId,
  } = usePartner();

  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(
    submittedApplicationId
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Validate step before advancing
  const validateStep = (step: number): boolean => {
    const errs: Record<string, string> = {};

    if (step === 1) {
      if (!applicationDraft.restaurantName.trim()) {
        errs.restaurantName = 'Restaurant name is required.';
      }
      if (!applicationDraft.ownerName.trim()) {
        errs.ownerName = 'Owner name is required.';
      }
      if (!applicationDraft.phone || applicationDraft.phone.length < 11) {
        errs.phone = 'Valid 11-digit phone number is required.';
      }
      if (!applicationDraft.email || !applicationDraft.email.includes('@')) {
        errs.email = 'Valid business email is required.';
      }
      if (!applicationDraft.address.trim()) {
        errs.address = 'Street address is required.';
      }
    }

    if (step === 2) {
      if (!applicationDraft.tradeLicenseNumber.trim()) {
        errs.tradeLicenseNumber = 'Trade license number is required.';
      }
      if (!applicationDraft.businessDescription.trim()) {
        errs.businessDescription = 'Please provide a short description of your kitchen.';
      }
    }

    if (step === 3) {
      if (!applicationDraft.description.trim()) {
        errs.description = 'Menu description is required.';
      }
      if (applicationDraft.cuisines.length === 0) {
        errs.cuisines = 'Please select at least one cuisine type.';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(5, prev + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError('');
    try {
      const appId = await submitApplication();
      setSubmittedAppId(appId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setSubmitError(err?.message || 'Could not send your application. Please check your internet and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleCuisine = (c: string) => {
    const current = applicationDraft.cuisines;
    if (current.includes(c)) {
      updateApplicationDraft({ cuisines: current.filter(x => x !== c) });
    } else {
      updateApplicationDraft({ cuisines: [...current, c] });
    }
  };

  // If application was already submitted or just finished
  if (submittedAppId) {
    return (
      <div className="min-h-screen bg-neutral-50/60 pt-24 pb-20 flex items-center justify-center p-4">
        <div className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-2xl space-y-6 text-center animate-scaleIn">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-4xl animate-bounce">
            🎉
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
              Application Submitted
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto leading-relaxed">
              Thank you for choosing Foodio. Our team will review your application and contact you regarding the next steps.
            </p>
          </div>

          {/* Details Card */}
          <div className="bg-neutral-50 rounded-2xl p-5 border border-neutral-200/70 text-left space-y-3 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <span className="text-neutral-500 font-semibold">Application Reference ID:</span>
              <strong className="font-mono text-sm text-[#FF3B14]">{submittedAppId}</strong>
            </div>

            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <span className="text-neutral-500 font-semibold">Current Status:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                Under Review
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-neutral-500 font-semibold">Target Launch Market:</span>
              <span className="font-bold text-neutral-800">
                {applicationDraft.area || 'Dhaka'}, Bangladesh
              </span>
            </div>
          </div>

          <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-blue-900 text-left text-[11px] leading-relaxed">
            <strong>Demo Notice:</strong> This is a frontend demo application. You can explore the active restaurant management dashboard right now using demo credentials.
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="primary"
              size="md"
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/partner/dashboard')}
            >
              Explore Partner Dashboard
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={() => navigate('/')}
            >
              Back to Foodio
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const stepTitles = [
    'Restaurant Information',
    'Business Information',
    'Restaurant Details',
    'Documents',
    'Review Application',
  ];

  return (
    <div className="min-h-screen bg-neutral-50/60 pt-20 pb-24">
      {/* Top Header */}
      <div className="bg-white border-b border-neutral-100 py-6">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to="/partner" className="inline-block mb-1">
              <FoodioLogo size="sm" showTagline={false} />
            </Link>
            <h1 className="text-2xl font-extrabold text-[#111418] tracking-tight">
              Restaurant Partner Application
            </h1>
            <p className="text-xs text-neutral-500">
              Join Foodio’s delivery network in Bangladesh. Step {currentStep} of 5.
            </p>
          </div>

          {/* Quick Pre-fill for reviewer convenience */}
          <button
            type="button"
            onClick={() => {
              updateApplicationDraft({
                restaurantName: 'Taste House Bangladesh',
                ownerName: 'Shahidul Alam',
                phone: '01712998877',
                email: 'shahidul@tastehouse.com.bd',
                category: 'Fast Food',
                address: 'Plot 4, Main Road, Dhaka',
                area: 'Dhaka',
                city: 'Bangladesh',
                businessType: 'Sole Proprietorship',
                tradeLicenseNumber: 'TRAD/NRSD/2024/9021',
                businessDescription: 'Popular local fast food & bakery specializing in fried chicken and pizza.',
                employeeCount: '5-10',
                yearsInOperation: '3 years',
                description: 'Fresh artisanal pizzas and crispy broast chicken.',
                cuisines: ['Burgers', 'Pizza', 'Fast Food'],
                openingHoursSummary: '11:00 AM — 11:30 PM',
                averagePrepTime: '20 mins',
                tradeLicenseUploaded: true,
                businessDocUploaded: true,
                supportingDocUploaded: true,
              });
            }}
            className="px-3 py-1.5 rounded-xl border border-orange-200 bg-orange-50/80 hover:bg-orange-100 text-xs font-bold text-[#FF3B14] transition-colors cursor-pointer"
          >
            Auto-Fill Sample Data
          </button>
        </div>

        {/* Progress Bar */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map(step => (
              <div key={step} className="space-y-1">
                <div
                  className={`h-2 rounded-full transition-all ${
                    step < currentStep
                      ? 'bg-emerald-500'
                      : step === currentStep
                      ? 'bg-[#FF3B14]'
                      : 'bg-neutral-200'
                  }`}
                />
                <div className="hidden sm:block text-[10px] font-bold truncate text-neutral-500">
                  {stepTitles[step - 1]}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Multi-Step Form Container */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-sm space-y-6">
          {/* ================= STEP 1: RESTAURANT INFO ================= */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 1: Restaurant Information
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Tell us about your kitchen, location, and owner contact details.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Restaurant Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={applicationDraft.restaurantName}
                    onChange={e => updateApplicationDraft({ restaurantName: e.target.value })}
                    placeholder="e.g. Royal Burger House"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.restaurantName && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.restaurantName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Owner / Manager Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={applicationDraft.ownerName}
                    onChange={e => updateApplicationDraft({ ownerName: e.target.value })}
                    placeholder="e.g. Kabir Hossain"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.ownerName && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.ownerName}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Phone Number (BD Mobile) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={applicationDraft.phone}
                    onChange={e => updateApplicationDraft({ phone: e.target.value })}
                    placeholder="01711223344"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.phone && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Business Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={applicationDraft.email}
                    onChange={e => updateApplicationDraft({ email: e.target.value })}
                    placeholder="owner@restaurant.com"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.email && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={applicationDraft.category}
                    onChange={e => updateApplicationDraft({ category: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl bg-white focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  >
                    {[
                      'Restaurant',
                      'Fast Food',
                      'Cafe',
                      'Bakery',
                      'Dessert',
                      'Cloud Kitchen',
                      'Other',
                    ].map(cat => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Bangladesh Zone / Area *
                  </label>
                  <select
                    value={applicationDraft.area}
                    onChange={e => updateApplicationDraft({ area: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl bg-white focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  >
                    <DistrictOptions />
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    disabled
                    value="Bangladesh"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-200 rounded-xl bg-neutral-100 text-neutral-500 font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Kitchen / Shop Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={applicationDraft.address}
                  onChange={e => updateApplicationDraft({ address: e.target.value })}
                  placeholder="e.g. Shop 12, Ground Floor, Central Market"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
                {errors.address && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.address}</p>
                )}
              </div>
            </div>
          )}

          {/* ================= STEP 2: BUSINESS INFO ================= */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 2: Business Information
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Operating credentials and basic organization parameters.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Business Entity Type *
                  </label>
                  <select
                    value={applicationDraft.businessType}
                    onChange={e => updateApplicationDraft({ businessType: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl bg-white focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  >
                    <option value="Sole Proprietorship">Sole Proprietorship</option>
                    <option value="Partnership">Partnership</option>
                    <option value="Private Limited Company">Private Limited Company</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Trade License Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={applicationDraft.tradeLicenseNumber}
                    onChange={e => updateApplicationDraft({ tradeLicenseNumber: e.target.value })}
                    placeholder="e.g. TRAD/NRSD/2023/8842"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.tradeLicenseNumber && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.tradeLicenseNumber}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Number of Kitchen Employees
                  </label>
                  <select
                    value={applicationDraft.employeeCount}
                    onChange={e => updateApplicationDraft({ employeeCount: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl bg-white focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  >
                    <option value="1-4">1-4 employees</option>
                    <option value="5-10">5-10 employees</option>
                    <option value="11-25">11-25 employees</option>
                    <option value="25+">25+ employees</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Years in Operation
                  </label>
                  <select
                    value={applicationDraft.yearsInOperation}
                    onChange={e => updateApplicationDraft({ yearsInOperation: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl bg-white focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  >
                    <option value="Less than 1 year">Less than 1 year</option>
                    <option value="1-2 years">1-2 years</option>
                    <option value="3-5 years">3-5 years</option>
                    <option value="5+ years">5+ years</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Business Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={applicationDraft.businessDescription}
                  onChange={e => updateApplicationDraft({ businessDescription: e.target.value })}
                  placeholder="Tell us briefly about your restaurant history, dining capacity, or signature specialties..."
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
                {errors.businessDescription && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.businessDescription}</p>
                )}
              </div>
            </div>
          )}

          {/* ================= STEP 3: RESTAURANT DETAILS ================= */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 3: Restaurant Details & Cuisine
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Customer-facing menu description and preparation guidelines.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Restaurant Tagline / Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={applicationDraft.description}
                  onChange={e => updateApplicationDraft({ description: e.target.value })}
                  placeholder="e.g. Gourmet flame-grilled burgers, crispy chicken, and homemade sauces made fresh to order."
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                />
                {errors.description && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.description}</p>
                )}
              </div>

              {/* Cuisines */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-2">
                  Cuisines Offered (Select all that apply) *
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableCuisines.map(c => {
                    const selected = applicationDraft.cuisines.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleCuisine(c)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#111418] text-white border-[#111418]'
                            : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        {selected && '✓ '} {c}
                      </button>
                    );
                  })}
                </div>
                {errors.cuisines && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.cuisines}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Standard Opening Hours Summary
                  </label>
                  <input
                    type="text"
                    value={applicationDraft.openingHoursSummary}
                    onChange={e => updateApplicationDraft({ openingHoursSummary: e.target.value })}
                    placeholder="e.g. 11:00 AM — 11:00 PM"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Average Food Preparation Time
                  </label>
                  <select
                    value={applicationDraft.averagePrepTime}
                    onChange={e => updateApplicationDraft({ averagePrepTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-neutral-300 rounded-xl bg-white focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  >
                    <option value="15 mins">15 mins (Fast Food / Beverages)</option>
                    <option value="20 mins">20 mins (Standard Kitchen)</option>
                    <option value="30 mins">30 mins (Biriyani / Platters)</option>
                    <option value="45 mins">45 mins (Specialty Cooked)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 4: DOCUMENTS ================= */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 4: Business Verification Documents
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Upload verification copies. (Frontend prototype mode: simulated document attachments).
                </p>
              </div>

              {/* Secure Notice */}
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong>Notice:</strong> Secure document verification will be implemented with the production backend. For this prototype, click to toggle simulated upload states.
                </div>
              </div>

              <div className="space-y-3">
                {/* Doc 1 */}
                <div className="p-4 rounded-2xl border border-neutral-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-600">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900">Trade License Copy *</div>
                      <div className="text-[11px] text-neutral-400">PDF, JPG, or PNG (Max 5MB)</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateApplicationDraft({
                        tradeLicenseUploaded: !applicationDraft.tradeLicenseUploaded,
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      applicationDraft.tradeLicenseUploaded
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {applicationDraft.tradeLicenseUploaded ? '✓ Attached' : 'Attach File'}
                  </button>
                </div>

                {/* Doc 2 */}
                <div className="p-4 rounded-2xl border border-neutral-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-600">
                      <FileCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900">Owner NID / Identification</div>
                      <div className="text-[11px] text-neutral-400">National ID card front/back</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateApplicationDraft({
                        businessDocUploaded: !applicationDraft.businessDocUploaded,
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      applicationDraft.businessDocUploaded
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {applicationDraft.businessDocUploaded ? '✓ Attached' : 'Attach File'}
                  </button>
                </div>

                {/* Doc 3 */}
                <div className="p-4 rounded-2xl border border-neutral-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-600">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900">Kitchen / Storefront Photo</div>
                      <div className="text-[11px] text-neutral-400">Signboard and dining premises</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateApplicationDraft({
                        supportingDocUploaded: !applicationDraft.supportingDocUploaded,
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      applicationDraft.supportingDocUploaded
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {applicationDraft.supportingDocUploaded ? '✓ Attached' : 'Attach File'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 5: REVIEW APPLICATION ================= */}
          {currentStep === 5 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 5: Review Your Application
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Please verify all submitted information before final transmission.
                </p>
              </div>

              {/* Review Cards */}
              <div className="space-y-4 text-xs">
                {/* 1. Restaurant */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between font-bold text-neutral-900 border-b border-neutral-200/80 pb-2">
                    <span className="flex items-center gap-1.5 text-sm">
                      <Store className="w-4 h-4 text-[#FF3B14]" />
                      <span>Restaurant Overview</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="text-[#FF3B14] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-neutral-600">
                    <div>
                      <strong>Name:</strong> {applicationDraft.restaurantName}
                    </div>
                    <div>
                      <strong>Category:</strong> {applicationDraft.category}
                    </div>
                    <div>
                      <strong>Zone:</strong> {applicationDraft.area}, {applicationDraft.city}
                    </div>
                    <div>
                      <strong>Address:</strong> {applicationDraft.address}
                    </div>
                  </div>
                </div>

                {/* 2. Owner */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between font-bold text-neutral-900 border-b border-neutral-200/80 pb-2">
                    <span className="flex items-center gap-1.5 text-sm">
                      <Briefcase className="w-4 h-4 text-[#FF3B14]" />
                      <span>Owner Information</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="text-[#FF3B14] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-neutral-600">
                    <div>
                      <strong>Owner:</strong> {applicationDraft.ownerName}
                    </div>
                    <div>
                      <strong>Phone:</strong> {applicationDraft.phone}
                    </div>
                    <div className="col-span-2">
                      <strong>Email:</strong> {applicationDraft.email}
                    </div>
                  </div>
                </div>

                {/* 3. Business */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between font-bold text-neutral-900 border-b border-neutral-200/80 pb-2">
                    <span className="flex items-center gap-1.5 text-sm">
                      <FileText className="w-4 h-4 text-[#FF3B14]" />
                      <span>Business Parameters</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-[#FF3B14] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-neutral-600">
                    <div>
                      <strong>Type:</strong> {applicationDraft.businessType}
                    </div>
                    <div>
                      <strong>Trade License:</strong> {applicationDraft.tradeLicenseNumber}
                    </div>
                    <div>
                      <strong>Employees:</strong> {applicationDraft.employeeCount}
                    </div>
                    <div>
                      <strong>Experience:</strong> {applicationDraft.yearsInOperation}
                    </div>
                  </div>
                </div>

                {/* 4. Operations */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between font-bold text-neutral-900 border-b border-neutral-200/80 pb-2">
                    <span className="flex items-center gap-1.5 text-sm">
                      <Clock className="w-4 h-4 text-[#FF3B14]" />
                      <span>Operations & Cuisine</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-[#FF3B14] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-neutral-600">
                    <div>
                      <strong>Hours:</strong> {applicationDraft.openingHoursSummary}
                    </div>
                    <div>
                      <strong>Average Prep:</strong> {applicationDraft.averagePrepTime}
                    </div>
                    <div className="col-span-2">
                      <strong>Cuisines:</strong> {applicationDraft.cuisines.join(', ')}
                    </div>
                  </div>
                </div>

                {/* 5. Documents */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between font-bold text-neutral-900 border-b border-neutral-200/80 pb-2">
                    <span className="flex items-center gap-1.5 text-sm">
                      <ShieldCheck className="w-4 h-4 text-[#FF3B14]" />
                      <span>Documents Status</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(4)}
                      className="text-[#FF3B14] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="text-neutral-600 space-y-1">
                    <div className="flex items-center gap-2">
                      <span>Trade License:</span>
                      <span className="font-bold text-emerald-600">Attached (Mock)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>Verification Check:</span>
                      <span className="font-bold text-neutral-500">Will be verified by Foodio Onboarding</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Action Buttons */}
          <div className="pt-6 border-t border-neutral-100 flex items-center justify-between">
            {currentStep > 1 ? (
              <Button
                variant="outline"
                size="md"
                icon={<ArrowLeft className="w-4 h-4" />}
                onClick={handleBack}
              >
                Back
              </Button>
            ) : (
              <Link
                to="/partner"
                className="text-xs font-bold text-neutral-500 hover:text-neutral-900"
              >
                Cancel Application
              </Link>
            )}

            {currentStep < 5 ? (
              <Button
                variant="primary"
                size="md"
                icon={<ArrowRight className="w-4 h-4" />}
                onClick={handleNext}
              >
                Next Step
              </Button>
            ) : (
              <Button
                variant="primary"
                size="lg"
                icon={<CheckCircle2 className="w-5 h-5" />}
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isSubmitting ? 'Submitting Application...' : 'Submit Application ✓'}
              </Button>
            )}
          </div>
          {submitError && (
            <p className="mt-3 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{submitError}</p>
          )}
        </div>
      </div>
    </div>
  );
};
