import React from 'react';
import { LegalPage, LegalSection } from './LegalPage';

const sections: LegalSection[] = [
  {
    title: 'Acceptance of Terms',
    paragraphs: [
      'These Terms & Conditions ("Terms") govern your use of the Foodio website and apps (the "Platform"), operated by MABC Technologies ("Foodio", "we", "us"). By creating an account, placing an order or otherwise using the Platform, you agree to these Terms and our Privacy Policy. If you do not agree, please do not use Foodio.',
    ],
  },
  {
    title: 'About the Platform',
    paragraphs: [
      'Foodio is a marketplace that connects customers with independent partner restaurants and independent delivery riders. Restaurants prepare and are responsible for their food, menus, prices and descriptions. Foodio provides the technology to place, manage and deliver orders but does not prepare the food itself unless clearly stated.',
    ],
  },
  {
    title: 'Eligibility and Accounts',
    bullets: [
      'You must be at least 18 years old, or use Foodio with the supervision of a parent or guardian.',
      'You must give accurate and complete information and keep it up to date.',
      'You are responsible for keeping your password secure and for all activity under your account.',
      'We may suspend or close accounts that give false information, break these Terms or misuse the Platform.',
    ],
  },
  {
    title: 'Ordering',
    bullets: [
      'When you place an order you make an offer to buy from the restaurant. An order is confirmed when the restaurant accepts it.',
      'Restaurants may reject or cancel an order, for example if an item is unavailable or the restaurant is closed or too busy. We will tell you if this happens.',
      'Please check your items, delivery address, district and phone number before you confirm. We are not responsible for failed deliveries caused by wrong or incomplete details.',
      'Restaurants are shown according to the district you select. Delivery is only available within the delivery area of the restaurant.',
      'Some restaurants set a minimum order value. Delivery fees and minimum order amounts are shown before you confirm.',
    ],
  },
  {
    title: 'Prices and Payment',
    bullets: [
      'Prices are in Bangladeshi Taka (BDT, ৳) and are set by the restaurants. Delivery fees, service charges, taxes or VAT, if any, are shown at checkout.',
      'You can pay by Cash on Delivery or by any online payment method made available on the Platform, such as mobile wallets or cards.',
      'For Cash on Delivery, please pay the exact order total to the rider on delivery.',
      'Offers and promo codes are subject to their own conditions, may be limited in time or quantity, and can be withdrawn at any time. They cannot be exchanged for cash.',
      'We may correct pricing errors and cancel or adjust affected orders.',
    ],
  },
  {
    title: 'Delivery',
    bullets: [
      'Delivery times shown are estimates only and can be affected by weather, traffic, restaurant preparation time and other factors.',
      'Please be available at the delivery address and reachable on your phone. If we cannot reach you or complete delivery, your order may be cancelled and you may still be charged.',
      'Orders should only be received by you or a person you nominate at the address provided.',
    ],
  },
  {
    title: 'Cancellations, Refunds and Complaints',
    bullets: [
      'You can cancel an order before the restaurant starts preparing it. Once preparation has started, we may not be able to cancel or refund it.',
      'If your order is wrong, missing items, damaged, or not delivered, please contact us as soon as possible, preferably within 24 hours, with your order details and, where possible, a photo. We will review it and may offer a replacement, credit or refund at our discretion.',
      'Approved refunds are returned using the original payment method or as Foodio credit, as appropriate.',
    ],
  },
  {
    title: 'Food Safety and Allergies',
    paragraphs: [
      'Restaurants are responsible for food quality, hygiene and the accuracy of ingredient information. If you have a food allergy or dietary requirement, please tell the restaurant directly before ordering. Foodio cannot guarantee that any item is free from allergens.',
    ],
  },
  {
    title: 'Restaurant Partner Terms',
    bullets: [
      'Restaurants must give accurate information and hold all licences and approvals needed to operate and sell food in Bangladesh.',
      'Applications are reviewed and approved by Foodio. We may reject or remove any restaurant at our discretion.',
      'Restaurants are responsible for the accuracy of their menu, prices, dish photos and opening hours, and for preparing food safely and on time.',
      'Menu photos and content you upload must belong to you or be used with permission, and must not be misleading or unlawful. You give Foodio a non-exclusive licence to display them on the Platform.',
      'Commission, fees and payout terms are agreed with each restaurant when they join and may be updated with notice.',
    ],
  },
  {
    title: 'Delivery Partner (Rider) Terms',
    bullets: [
      'Riders must be at least 18, hold a valid driving licence and vehicle documents where required, and follow traffic and road safety laws.',
      'Riders act as independent partners and not as employees of Foodio, unless a separate written agreement says otherwise.',
      'Riders must handle food hygienically, deliver orders promptly, treat customers and restaurants respectfully, and keep customer information confidential.',
    ],
  },
  {
    title: 'Acceptable Use',
    paragraphs: ['When using Foodio, you agree not to:'],
    bullets: [
      'Break any law or infringe anyone\'s rights.',
      'Place fake or fraudulent orders, abuse offers, or create multiple accounts to misuse promotions.',
      'Harass, threaten or abuse restaurants, riders, customers or our staff.',
      'Post false, offensive or misleading reviews or content.',
      'Try to hack, disrupt, copy or reverse engineer the Platform, or use bots or scrapers without our permission.',
    ],
  },
  {
    title: 'Intellectual Property',
    paragraphs: [
      'The Foodio name, logo, design, software and content are owned by MABC Technologies or its licensors and are protected by law. You may not copy, modify or use them without our written permission. Content that restaurants and users upload remains theirs, but you give us the right to use it to operate and promote the Platform.',
    ],
  },
  {
    title: 'Limitation of Liability',
    paragraphs: [
      'To the fullest extent permitted by law, Foodio is provided "as is" and "as available". We do not guarantee that the Platform will always be uninterrupted or error-free.',
      'Foodio is not liable for the acts or omissions of restaurants or riders, for food quality or safety, or for indirect or consequential losses. Where liability cannot be excluded, our total liability for any claim relating to an order is limited to the amount you paid for that order. Nothing in these Terms limits any rights you have under consumer protection laws of Bangladesh that cannot be excluded.',
    ],
  },
  {
    title: 'Suspension and Termination',
    paragraphs: [
      'We may suspend or end your access to Foodio at any time if you break these Terms, misuse the Platform, or if required by law. You may stop using Foodio and ask us to delete your account at any time.',
    ],
  },
  {
    title: 'Changes to These Terms',
    paragraphs: [
      'We may update these Terms from time to time. The "Last updated" date shows the latest version. If you keep using Foodio after changes take effect, you accept the updated Terms.',
    ],
  },
  {
    title: 'Governing Law and Disputes',
    paragraphs: [
      'These Terms are governed by the laws of the People\'s Republic of Bangladesh. We encourage you to contact us first so we can try to resolve any dispute. If it cannot be resolved, the courts of Dhaka, Bangladesh will have jurisdiction.',
    ],
  },
];

export const TermsPage: React.FC = () => (
  <LegalPage
    title="Terms & Conditions"
    intro="Welcome to Foodio. Please read these Terms & Conditions carefully. They explain the rules for ordering food, partnering as a restaurant, and delivering as a rider on our Platform."
    sections={sections}
  />
);
