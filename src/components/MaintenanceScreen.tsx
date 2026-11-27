import React from 'react';
import { FoodioLogo } from './common/FoodioLogo';
import { Wrench, Mail, Phone } from 'lucide-react';
import { useSiteContact } from '../services/siteSettings';

/** Shown to customers while Maintenance Mode is enabled in Admin -> Settings. */
export const MaintenanceScreen: React.FC = () => {
  const contact = useSiteContact();
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 text-center">
      <FoodioLogo size="lg" showTagline={false} />
      <div className="mt-10 w-16 h-16 rounded-2xl bg-orange-50 text-[#FF3B14] flex items-center justify-center">
        <Wrench className="w-8 h-8" />
      </div>
      <h1 className="mt-6 text-2xl sm:text-3xl font-black text-neutral-900">We’ll be back shortly</h1>
      <p className="mt-3 max-w-md text-sm text-neutral-500 leading-relaxed">
        {contact.platformName} is undergoing a short scheduled update. Please check back in a little while. Thank you for your patience.
      </p>
      <div className="mt-6 space-y-2 text-xs text-neutral-500">
        {contact.supportEmail && (
          <div className="flex items-center justify-center gap-2">
            <Mail className="w-4 h-4 text-[#FF5E1E]" />
            <span>{contact.supportEmail}</span>
          </div>
        )}
        {contact.supportPhone && (
          <div className="flex items-center justify-center gap-2">
            <Phone className="w-4 h-4 text-[#FF5E1E]" />
            <span>{contact.supportPhone}</span>
          </div>
        )}
      </div>
    </div>
  );
};
