import React from 'react';
import { Link } from 'react-router-dom';
import { FoodioLogo } from './common/FoodioLogo';
import { MapPin, Mail, Phone } from 'lucide-react';
import { useSiteContact } from '../services/siteSettings';

interface FooterProps {
  onOpenDownload: () => void;
  onOpenPartner: () => void;
  onOpenRider: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenDownload,
  onOpenPartner,
  onOpenRider,
}) => {
  const contact = useSiteContact();
  return (
    <footer className="bg-[#111418] text-neutral-300 pt-16 pb-12 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10 pb-12 border-b border-neutral-800">
          {/* Brand & Mission (spans 2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <FoodioLogo variant="dark" size="lg" showTagline={true} />
            <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed max-w-sm">
              Your Food. Your Way. Bangladesh’s dedicated food ordering and fast doorstep delivery platform, bringing local flavors closer to every neighborhood.
            </p>

            <div className="pt-2 text-xs text-neutral-400 space-y-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FF5E1E] shrink-0" />
                <span>{contact.supportAddress}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#FF5E1E] shrink-0" />
                <span>{contact.supportEmail}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#FF5E1E] shrink-0" />
                <span>{contact.supportPhone}</span>
              </div>
            </div>
          </div>

          {/* Column 1: Company */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              Company
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  About Foodio
                </Link>
              </li>
              <li>
                <Link to="/restaurants" className="hover:text-white transition-colors">
                  Bangladesh Launch
                </Link>
              </li>
              <li>
                <span className="cursor-default hover:text-white transition-colors">
                  Careers <span className="text-[10px] text-[#FF5E1E] font-semibold">(Hiring)</span>
                </span>
              </li>
              <li>
                <span className="cursor-default hover:text-white transition-colors">
                  Contact Us
                </span>
              </li>
            </ul>
          </div>

          {/* Column 2: For Customers */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              For Customers
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li>
                <Link to="/restaurants" className="hover:text-white transition-colors">
                  Explore Restaurants
                </Link>
              </li>
              <li>
                <Link to="/offers" className="hover:text-white transition-colors">
                  Daily Offers
                </Link>
              </li>
              <li>
                <Link to="/account/orders" className="hover:text-white transition-colors">
                  Track & Orders
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-white transition-colors">
                  Customer Account
                </Link>
              </li>
              <li>
                <button
                  onClick={onOpenDownload}
                  className="hover:text-white transition-colors text-left cursor-pointer"
                >
                  Download App
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: For Partners & Riders */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              Partners & Riders
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li>
                <Link
                  to="/partner"
                  className="hover:text-white transition-colors text-orange-400 font-medium block"
                >
                  Partner With Foodio
                </Link>
              </li>
              <li>
                <Link
                  to="/partner/dashboard"
                  className="hover:text-white transition-colors text-xs flex items-center gap-1.5 text-neutral-300"
                >
                  <span>Restaurant Portal</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-orange-500/20 text-[#FF5E1E] font-bold">
                    LIVE
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  to="/partner/apply"
                  className="hover:text-white transition-colors text-xs text-neutral-400 block"
                >
                  Merchant Onboarding
                </Link>
              </li>
              <li>
                <Link
                  to="/rider"
                  className="hover:text-white transition-colors text-orange-400 font-medium block"
                >
                  Ride With Foodio
                </Link>
              </li>
              <li>
                <Link
                  to="/rider/dashboard"
                  className="hover:text-white transition-colors text-xs flex items-center gap-1.5 text-neutral-300"
                >
                  <span>Rider Portal</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-orange-500/20 text-[#FF5E1E] font-bold">
                    LIVE
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  to="/rider/apply"
                  className="hover:text-white transition-colors text-xs text-neutral-400 block"
                >
                  Rider Onboarding
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              Legal
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/cookies" className="hover:text-white transition-colors">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <span className="cursor-default hover:text-white transition-colors">
                  Food Hygiene Standards
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div>
            <p>© 2026 Foodio. All rights reserved.</p>
            <p className="mt-0.5 font-medium text-neutral-400">
              A product of <strong className="text-white">MABC Technologies</strong>.
            </p>
          </div>

          {/* Social media */}
          <div className="flex items-center gap-3">
            <span className="text-neutral-400">Follow Foodio:</span>
            {[
              { name: 'Facebook', url: 'https://www.facebook.com/foodiobd' },
              { name: 'Instagram', url: 'https://www.instagram.com/foodio_bd' },
            ].map(platform => (
              <a
                key={platform.name}
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Foodio on ${platform.name}`}
                className="px-2.5 py-1 rounded-lg bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700 transition-colors text-[11px] font-semibold cursor-pointer"
              >
                {platform.name}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
