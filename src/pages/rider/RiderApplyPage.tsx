import React, { useState } from 'react';
import { assertApplicantAvailable, isValidNidNumber } from '../../services/riderIdentity';
import { Link, useNavigate } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { Button } from '../../components/common/Button';
import { FoodioLogo } from '../../components/common/FoodioLogo';
import {
  User,
  Bike,
  MapPin,
  FileCheck,
  PhoneCall,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { LAUNCH_DISTRICTS } from '../../data/bangladeshLocations';

const availableAreas = LAUNCH_DISTRICTS;

export const RiderApplyPage: React.FC = () => {
  const {
    applicationDraft,
    updateApplicationDraft,
    submitApplication,
    submittedApplicationId,
    resetApplicationDraft,
  } = useRider();

  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(
    submittedApplicationId
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Edit a field AND remove that field's old error message right away (before, the red message stayed on the
  // screen after the rider had already filled the field correctly).
  const update = (data: Partial<typeof applicationDraft>) => {
    updateApplicationDraft(data);
    setErrors(prev => {
      const next = { ...prev };
      Object.keys(data).forEach(k => delete next[k]);
      return next;
    });
  };

  const needsMotorDocs = applicationDraft.vehicleType === 'motorcycle' || applicationDraft.vehicleType === 'scooter';

  const validateStep = (step: number): boolean => {
    const errs: Record<string, string> = {};

    if (step === 1) {
      if (!applicationDraft.fullName.trim()) errs.fullName = 'Full name is required.';
      // Accept 01XXXXXXXXX, with or without spaces / dashes / +88.
      const phoneDigits = (applicationDraft.phone || '').replace(/\D/g, '').replace(/^88(?=01)/, '');
      if (!/^01\d{9}$/.test(phoneDigits)) {
        errs.phone = 'Valid 11-digit mobile number is required (e.g. 01812345678).';
      }
      const emailTrim = (applicationDraft.email || '').trim();
      if (!emailTrim) errs.email = 'E-mail address is required (your login details are sent there).';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) errs.email = 'Please enter a valid e-mail address.';
      if (!isValidNidNumber(applicationDraft.nidNumber)) {
        errs.nidNumber = 'Valid NID number is required (10, 13 or 17 digits).';
      }
      if (!applicationDraft.address.trim()) errs.address = 'Present address is required.';
    }

    if (step === 2) {
      if (needsMotorDocs) {
        if (!applicationDraft.vehicleNumber.trim()) {
          errs.vehicleNumber = 'Registration plate number is required.';
        }
        if (!applicationDraft.drivingLicenseNumber.trim()) {
          errs.drivingLicenseNumber = 'Driving license number is required.';
        }
      }
    }

    if (step === 3) {
      if (applicationDraft.selectedAreas.length === 0) {
        errs.selectedAreas = 'Please select at least one preferred delivery zone.';
      }
    }

    if (step === 5) {
      if (!applicationDraft.emergencyName.trim()) {
        errs.emergencyName = 'Emergency contact person is required.';
      }
      if (!applicationDraft.emergencyPhone.trim()) {
        errs.emergencyPhone = 'Emergency contact number is required.';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const [checkingStep, setCheckingStep] = useState(false);

  const handleNext = async () => {
    if (!validateStep(currentStep)) return;
    if (currentStep === 1) {
      // One person = one application: the e-mail, phone number and NID number must not have been used before.
      setCheckingStep(true);
      try {
        await assertApplicantAvailable({
          email: applicationDraft.email,
          phone: applicationDraft.phone,
          nid: applicationDraft.nidNumber,
        });
      } catch (err: any) {
        const field = err?.field as 'email' | 'phone' | 'nid' | undefined;
        const key = field === 'nid' ? 'nidNumber' : field || 'submit';
        setErrors({ [key]: err?.message || 'These details have already been used.' });
        setCheckingStep(false);
        return;
      }
      setCheckingStep(false);
    }
    setCurrentStep(prev => Math.min(6, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    setErrors(prev => ({ ...prev, submit: '' }));
    try {
      const appId = await submitApplication();
      setSubmittedAppId(appId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.warn('Could not send the rider application:', err);
      const e = err as any;
      if (e?.code === 'duplicate-applicant') {
        // Somebody used the same e-mail / phone / NID in the meantime: back to step 1 to correct it.
        const key = e.field === 'nid' ? 'nidNumber' : e.field;
        setErrors({ [key]: e.message });
        setCurrentStep(1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setErrors(prev => ({ ...prev, submit: e?.message && /NID/.test(e.message) ? e.message : 'Could not send your application. Please check your internet and try again.' }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleArea = (area: string) => {
    const curr = applicationDraft.selectedAreas;
    if (curr.includes(area)) {
      update({ selectedAreas: curr.filter(a => a !== area) });
    } else {
      update({ selectedAreas: [...curr, area] });
    }
  };

  // If already submitted or just finished
  if (submittedAppId) {
    return (
      <div className="min-h-screen bg-neutral-50/60 pb-20 flex items-center justify-center p-4" style={{ paddingTop: 'calc(6rem + var(--sat, 0px))' }}>
        <div className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-2xl space-y-6 text-center animate-scaleIn">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-4xl animate-bounce">
            🎉
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
              Application Submitted
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto leading-relaxed">
              Your rider application has been submitted for review. Our Bangladesh dispatch coordinator will call you to schedule a quick document check and hand over your rider bag.
            </p>
          </div>

          <div className="bg-neutral-50 rounded-2xl p-5 border border-neutral-200/70 text-left space-y-3 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <span className="text-neutral-500 font-semibold">Rider Application ID:</span>
              <strong className="font-mono text-sm text-[#FF3B14]">{submittedAppId}</strong>
            </div>

            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <span className="text-neutral-500 font-semibold">Current Verification Status:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                Under Review
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-neutral-500 font-semibold">Registered Vehicle:</span>
              <span className="font-bold text-neutral-800 capitalize">
                {applicationDraft.vehicleType}
                {applicationDraft.vehicleModel.trim() ? ` (${applicationDraft.vehicleModel.trim()})` : ''}
              </span>
            </div>
          </div>

          <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-neutral-700 text-left text-[11px] leading-relaxed">
            Keep your Application ID. Once the team approves your application, you will receive your Rider login ID and password
            on the phone number you gave. After your first login the app will ask for your photo and NID.
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="primary"
              size="md"
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/rider/login')}
            >
              Rider Login
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={() => navigate('/')}
            >
              Back to Foodio
            </Button>
          </div>

          <button
            type="button"
            onClick={() => {
              resetApplicationDraft();
              setSubmittedAppId(null);
              setErrors({});
              setCurrentStep(1);
            }}
            className="text-[11px] font-bold text-neutral-500 hover:text-neutral-900 underline cursor-pointer"
          >
            Submit another application (for a different rider)
          </button>
        </div>
      </div>
    );
  }

  const stepTitles = [
    'Personal Info',
    'Vehicle',
    'Service Area',
    'Documents',
    'Emergency Contact',
    'Review Application',
  ];

  return (
    <div className="min-h-screen bg-neutral-50/60 pb-24" style={{ paddingTop: 'calc(5rem + var(--sat, 0px))' }}>
      {/* Header */}
      <div className="bg-white border-b border-neutral-100 py-6">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to="/rider" className="inline-block mb-1">
              <FoodioLogo size="sm" showTagline={false} />
            </Link>
            <h1 className="text-2xl font-extrabold text-[#111418] tracking-tight">
              Foodio Rider Application
            </h1>
            <p className="text-xs text-neutral-500">
              Step {currentStep} of 6: {stepTitles[currentStep - 1]}
            </p>
          </div>

        </div>

        {/* Progress Bar */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className="grid grid-cols-6 gap-2">
            {[1, 2, 3, 4, 5, 6].map(step => (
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

      {/* Main Multi-Step Form */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200/90 shadow-sm space-y-6">
          {/* ================= STEP 1: PERSONAL INFORMATION ================= */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 1: Personal Information
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Your legal identity and current residential contact details in Bangladesh.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Full Legal Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={applicationDraft.fullName}
                    onChange={e => update({ fullName: e.target.value })}
                    placeholder="e.g. Rafiqul Islam"
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.fullName && <p className="text-rose-600 mt-1">{errors.fullName}</p>}
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Mobile Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={applicationDraft.phone}
                    onChange={e => update({ phone: e.target.value })}
                    placeholder="01812998877"
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.phone && <p className="text-rose-600 mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={applicationDraft.email}
                    onChange={e => update({ email: e.target.value })}
                    placeholder="rider@example.com"
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.email && <p className="text-rose-600 mt-1">{errors.email}</p>}
                  <p className="text-neutral-500 mt-1">Your login details are e-mailed here after approval. One e-mail can be used for one application only.</p>
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    NID Number *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={applicationDraft.nidNumber}
                    onChange={e => update({ nidNumber: e.target.value })}
                    placeholder="10, 13 or 17 digit NID number"
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.nidNumber && <p className="text-rose-600 mt-1">{errors.nidNumber}</p>}
                  <p className="text-neutral-500 mt-1">One NID can be used for one application only.</p>
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={applicationDraft.dateOfBirth}
                    onChange={e => update({ dateOfBirth: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-neutral-700 mb-1">
                    Residential Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={applicationDraft.address}
                    onChange={e => update({ address: e.target.value })}
                    placeholder="Holding number, Road, Village/Ward"
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.address && <p className="text-rose-600 mt-1">{errors.address}</p>}
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 2: VEHICLE INFORMATION ================= */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 2: Vehicle Information
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Specify the vehicle you will use for doorstep order deliveries.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'motorcycle', label: 'Motorcycle', icon: '🏍️' },
                  { id: 'bicycle', label: 'Bicycle', icon: '🚲' },
                  { id: 'scooter', label: 'Scooter', icon: '🛵' },
                  { id: 'other', label: 'Other', icon: '🛴' },
                ].map(v => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      update(
                        v.id === 'motorcycle' || v.id === 'scooter'
                          ? { vehicleType: v.id as any }
                          : { vehicleType: v.id as any, vehicleNumber: '', drivingLicenseNumber: '', vehicleModel: applicationDraft.vehicleModel }
                      )
                    }
                    className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                      applicationDraft.vehicleType === v.id
                        ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    <div className="text-2xl mb-1">{v.icon}</div>
                    <div className="text-xs font-bold">{v.label}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Vehicle Model / Make
                  </label>
                  <input
                    type="text"
                    value={applicationDraft.vehicleModel}
                    onChange={e => update({ vehicleModel: e.target.value })}
                    placeholder={needsMotorDocs ? 'e.g. Yamaha FZ / Hero Splendor' : 'Optional'}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                </div>

                {needsMotorDocs && (
                  <>
                    <div>
                      <label className="block font-bold text-neutral-700 mb-1">
                        Vehicle License Plate Number *
                      </label>
                      <input
                        type="text"
                        value={applicationDraft.vehicleNumber}
                        onChange={e => update({ vehicleNumber: e.target.value })}
                        placeholder="DHAKA-METRO-LA-44-9821"
                        className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                      />
                      {errors.vehicleNumber && (
                        <p className="text-rose-600 mt-1">{errors.vehicleNumber}</p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-bold text-neutral-700 mb-1">
                        BRTA Driving License Number *
                      </label>
                      <input
                        type="text"
                        value={applicationDraft.drivingLicenseNumber}
                        onChange={e =>
                          update({ drivingLicenseNumber: e.target.value })
                        }
                        placeholder="DL/NRSD/2021/7732"
                        className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                      />
                      {errors.drivingLicenseNumber && (
                        <p className="text-rose-600 mt-1">{errors.drivingLicenseNumber}</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ================= STEP 3: SERVICE AREA ================= */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 3: Preferred Service Area
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Select the zones in Bangladesh where you prefer to receive delivery opportunities.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {availableAreas.map(area => {
                  const isChecked = applicationDraft.selectedAreas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleArea(area)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                        isChecked
                          ? 'bg-[#111418] text-white border-[#111418]'
                          : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      <span className="text-xs font-bold">{area}</span>
                      {isChecked && <CheckCircle2 className="w-4 h-4 text-[#FF3B14]" />}
                    </button>
                  );
                })}
              </div>
              {errors.selectedAreas && (
                <p className="text-xs text-rose-600 font-bold">{errors.selectedAreas}</p>
              )}

              <p className="text-[11px] text-neutral-400">
                Notice: Select every district where you can deliver. Riders are onboarded district by district.
              </p>
            </div>
          )}

          {/* ================= STEP 4: DOCUMENT VERIFICATION ================= */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 4: Documents & Profile Photo
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Nothing to upload right now.
                </p>
              </div>

              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-start gap-3 text-xs text-emerald-900">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <strong>You will upload these from the Rider app after approval:</strong>
                  <ul className="list-disc pl-4 space-y-0.5">
                    <li>Your own profile photo</li>
                    <li>A photo of your National ID (NID) card</li>
                    <li>A photo of your BRTA driving license (only if you ride a motorcycle or scooter)</li>
                  </ul>
                  <div>
                    The first time you sign in to the Rider Portal, the app will ask for them. Our team checks the documents and marks your account
                    as Verified.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 5: EMERGENCY CONTACT ================= */}
          {currentStep === 5 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 5: Emergency Contact
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Required contact person for road safety and fleet management.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Contact Person Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={applicationDraft.emergencyName}
                    onChange={e => update({ emergencyName: e.target.value })}
                    placeholder="e.g. Nurul Islam"
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.emergencyName && (
                    <p className="text-rose-600 mt-1">{errors.emergencyName}</p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Relationship *
                  </label>
                  <select
                    value={applicationDraft.emergencyRelationship}
                    onChange={e =>
                      update({ emergencyRelationship: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl bg-white focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  >
                    <option value="Brother">Brother</option>
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Sister">Sister</option>
                    <option value="Friend">Friend</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-neutral-700 mb-1">
                    Emergency Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={applicationDraft.emergencyPhone}
                    onChange={e => update({ emergencyPhone: e.target.value })}
                    placeholder="01711223344"
                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
                  />
                  {errors.emergencyPhone && (
                    <p className="text-rose-600 mt-1">{errors.emergencyPhone}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 6: APPLICATION REVIEW ================= */}
          {currentStep === 6 && (
            <div className="space-y-6 animate-fadeIn text-xs">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">
                  Step 6: Review Your Application
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Please review all information before final submission.
                </p>
              </div>

              {/* Cards */}
              <div className="space-y-3">
                {/* Personal */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-1">
                  <div className="flex justify-between font-bold text-neutral-900 border-b border-neutral-200 pb-1.5">
                    <span>Personal Details</span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="text-[#FF3B14] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div><strong>Name:</strong> {applicationDraft.fullName}</div>
                  <div><strong>Phone:</strong> {applicationDraft.phone}</div>
                  <div><strong>Email:</strong> {applicationDraft.email}</div>
                  <div><strong>NID:</strong> {applicationDraft.nidNumber}</div>
                  <div><strong>Address:</strong> {applicationDraft.address}</div>
                </div>

                {/* Vehicle */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-1">
                  <div className="flex justify-between font-bold text-neutral-900 border-b border-neutral-200 pb-1.5">
                    <span>Vehicle & License</span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-[#FF3B14] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="capitalize"><strong>Type:</strong> {applicationDraft.vehicleType}</div>
                  <div><strong>Model:</strong> {applicationDraft.vehicleModel || 'Not provided'}</div>
                  {needsMotorDocs && (
                    <>
                      <div><strong>Plate:</strong> {applicationDraft.vehicleNumber}</div>
                      <div><strong>License:</strong> {applicationDraft.drivingLicenseNumber}</div>
                    </>
                  )}
                </div>

                {/* Service Area */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-1">
                  <div className="flex justify-between font-bold text-neutral-900 border-b border-neutral-200 pb-1.5">
                    <span>Selected Delivery Zones</span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-[#FF3B14] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div>{applicationDraft.selectedAreas.join(', ')}</div>
                </div>

                {/* Documents */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-1">
                  <div className="font-bold text-neutral-900 border-b border-neutral-200 pb-1.5">
                    <span>Documents</span>
                  </div>
                  <div className="text-neutral-600">
                    You will upload your photo and NID (plus driving license if you ride a motorcycle or scooter) in the Rider app on your first login.
                  </div>
                </div>

                {/* Emergency */}
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-1">
                  <div className="flex justify-between font-bold text-neutral-900 border-b border-neutral-200 pb-1.5">
                    <span>Emergency Contact</span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(5)}
                      className="text-[#FF3B14] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div><strong>Name:</strong> {applicationDraft.emergencyName} ({applicationDraft.emergencyRelationship})</div>
                  <div><strong>Phone:</strong> {applicationDraft.emergencyPhone}</div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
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
                to="/rider"
                className="text-xs font-bold text-neutral-500 hover:text-neutral-900"
              >
                Cancel
              </Link>
            )}

            {errors.submit && currentStep === 6 && (
              <p className="text-xs text-rose-600 font-bold basis-full order-last">{errors.submit}</p>
            )}

            {currentStep < 6 ? (
              <Button
                variant="primary"
                size="md"
                icon={<ArrowRight className="w-4 h-4" />}
                onClick={handleNext}
                loading={checkingStep}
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
        </div>
      </div>
    </div>
  );
};
