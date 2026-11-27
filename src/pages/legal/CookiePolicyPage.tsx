import React from 'react';
import { LegalPage, LegalSection } from './LegalPage';

const sections: LegalSection[] = [
  {
    title: 'What Are Cookies?',
    paragraphs: [
      'Cookies are small text files stored on your device when you visit a website. We also use similar technologies such as your browser\'s local storage and session storage. In this policy, "cookies" includes all of these.',
    ],
  },
  {
    title: 'How Foodio Uses Cookies',
    paragraphs: ['We use cookies and local storage for the following purposes:'],
    bullets: [
      'Essential: keep you signed in, protect your account and keep the site secure. Without these, Foodio cannot work properly.',
      'Preferences: remember your selected district, saved addresses, favourites and display settings so you do not have to set them again.',
      'Cart and orders: remember the items in your cart and help show your order status.',
      'Performance and analytics: help us understand which pages are used and find and fix technical problems so we can improve Foodio.',
      'Maps and fonts: services we use to show maps and load fonts may set their own cookies or receive your IP address when you load them.',
    ],
  },
  {
    title: 'Types of Cookies We Use',
    bullets: [
      'Strictly necessary cookies and local storage items (for example login session, selected location, cart). These cannot be switched off in our systems.',
      'Functional cookies that remember your choices and make the site easier to use.',
      'Analytics cookies that give us anonymous information about how the site is used.',
      'Third-party cookies set by providers such as Google (Firebase, Google Fonts) and map providers (Barikoi, OpenStreetMap). These are controlled by those providers.',
    ],
  },
  {
    title: 'How Long Cookies Last',
    paragraphs: [
      'Session cookies are deleted when you close your browser. Persistent cookies and local storage items stay on your device for a set period or until you delete them, for example until you log out or clear your browser data.',
    ],
  },
  {
    title: 'Managing Cookies',
    paragraphs: [
      'You can control or delete cookies through your browser settings. Most browsers let you block all cookies, block only third-party cookies, or clear them when you close the browser. Please note that if you block essential cookies or clear local storage, you may be logged out, lose your cart and selected district, and some parts of Foodio may stop working.',
    ],
    bullets: [
      'Chrome: Settings > Privacy and security > Cookies and other site data.',
      'Safari: Settings or Preferences > Privacy.',
      'Firefox: Settings > Privacy & Security > Cookies and Site Data.',
      'Edge: Settings > Cookies and site permissions.',
    ],
  },
  {
    title: 'Changes to This Policy',
    paragraphs: [
      'We may update this Cookie Policy from time to time to reflect changes in technology or the law. The "Last updated" date at the top shows when it was last changed. For more about how we handle your personal information, please read our Privacy Policy.',
    ],
  },
];

export const CookiePolicyPage: React.FC = () => (
  <LegalPage
    title="Cookie Policy"
    intro="This Cookie Policy explains what cookies and similar technologies Foodio uses, why we use them, and how you can manage them."
    sections={sections}
  />
);
