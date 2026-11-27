import React from 'react';
import { LegalPage, LegalSection } from './LegalPage';

const sections: LegalSection[] = [
  {
    title: 'Who We Are',
    paragraphs: [
      'Foodio is an online food ordering and delivery platform operated by MABC Technologies in Bangladesh. We connect customers, partner restaurants and delivery riders. In this policy, "Foodio", "we", "us" and "our" refer to MABC Technologies and the Foodio website and apps.',
      'This policy explains what personal information we collect, why we collect it, how we use and protect it, and the choices you have. By using Foodio you agree to the practices described here.',
    ],
  },
  {
    title: 'Information We Collect',
    paragraphs: ['Depending on how you use Foodio (as a customer, restaurant partner or rider), we may collect:'],
    bullets: [
      'Account details: your name, phone number, email address and password (passwords are handled by our authentication provider and are never shown to us in plain text).',
      'Delivery details: saved addresses, district or area, delivery instructions and the location you select in the app.',
      'Order details: restaurants and dishes you order, order totals, payment method (for example Cash on Delivery or online payment), order status and history, ratings and reviews.',
      'Restaurant partner details: restaurant name, owner name, phone, email, address, district, cuisine, trade licence number, opening hours, menu items, dish photos and uploaded documents.',
      'Rider details: name, phone, email, vehicle type, service areas, documents required for verification, delivery history and earnings records.',
      'Device and usage data: browser type, device type, pages viewed, approximate location derived from your selected district, and technical logs used to keep the service secure.',
      'Precise location: only when you choose to share it, for example to set a delivery pin on the map or, for riders, to show live delivery progress.',
      'Messages you send us: support requests, feedback and partner or rider applications.',
    ],
  },
  {
    title: 'How We Use Your Information',
    bullets: [
      'To create and manage your account and to log you in securely.',
      'To process and deliver your orders, show order tracking, and let restaurants and riders fulfil them.',
      'To contact you about your order, account, or support request, including order updates and important service notices.',
      'To review and verify restaurant and rider applications and to show restaurants in the correct district.',
      'To show relevant restaurants, offers and categories for the district you select.',
      'To prevent fraud, abuse and unauthorised access, and to keep the platform safe.',
      'To improve Foodio, fix problems and understand how the platform is used.',
      'To comply with legal obligations in Bangladesh.',
    ],
  },
  {
    title: 'Who We Share Information With',
    paragraphs: ['We do not sell your personal information. We share it only as needed to run the service:'],
    bullets: [
      'Restaurants receive your name, order details, delivery address and a contact number so they can prepare and hand over your order.',
      'Delivery riders receive the pickup and drop-off address, your name and the contact details needed to complete the delivery. Where available, phone numbers may be masked.',
      'Service providers who help us operate Foodio, such as cloud hosting and database services (Google Firebase), map and location services (Barikoi, OpenStreetMap/Leaflet) and payment providers when online payments are enabled. They may only use your data to provide their service to us.',
      'Authorities or other parties when required by law, court order or to protect the rights, safety and property of Foodio, our users or others.',
      'A buyer or successor if Foodio is part of a merger, acquisition or sale of assets. We will inform you if your information is affected.',
    ],
  },
  {
    title: 'Cookies and Local Storage',
    paragraphs: [
      'We use cookies and similar technologies, such as your browser\'s local storage, to keep you signed in, remember your selected district and cart, and make the site work properly. See our Cookie Policy for details and how to control them.',
    ],
  },
  {
    title: 'Data Storage and Security',
    paragraphs: [
      'Your information is stored on secure cloud infrastructure and on your own device (for example your cart and preferences). We use reasonable technical and organisational measures to protect it, including access controls, encrypted connections (HTTPS) and restricted staff access.',
      'No method of transmission or storage is completely secure, so we cannot guarantee absolute security. Please keep your password private and tell us immediately if you suspect unauthorised use of your account.',
      'Your information may be processed on servers located outside Bangladesh by our service providers. Where this happens we take steps to make sure it is protected appropriately.',
    ],
  },
  {
    title: 'How Long We Keep Your Information',
    paragraphs: [
      'We keep your information for as long as your account is active and as needed to provide the service, resolve disputes, prevent fraud and meet legal, tax and accounting requirements. When information is no longer needed, we delete it or anonymise it.',
    ],
  },
  {
    title: 'Your Choices and Rights',
    paragraphs: ['Subject to applicable law, you can:'],
    bullets: [
      'Access and update your profile, saved addresses and preferences from your account settings.',
      'Ask us to correct inaccurate information or to delete your account and associated personal data.',
      'Withdraw consent for optional uses of your data, such as promotional messages, at any time.',
      'Turn off location sharing in your device or browser settings.',
      'Ask us for a copy of the personal information we hold about you.',
    ],
  },
  {
    title: 'Children\'s Privacy',
    paragraphs: [
      'Foodio is not intended for children under 18 to use on their own. We do not knowingly collect personal information from children. If you believe a child has given us personal information, please contact us and we will delete it.',
    ],
  },
  {
    title: 'Third-Party Links',
    paragraphs: [
      'Foodio may link to third-party sites such as our Facebook and Instagram pages. We are not responsible for the privacy practices of those sites and encourage you to read their policies.',
    ],
  },
  {
    title: 'Changes to This Policy',
    paragraphs: [
      'We may update this policy from time to time. When we make important changes we will update the "Last updated" date above and, where appropriate, notify you in the app or by other means. Continued use of Foodio after an update means you accept the revised policy.',
    ],
  },
];

export const PrivacyPolicyPage: React.FC = () => (
  <LegalPage
    title="Privacy Policy"
    intro="Your privacy matters to us. This Privacy Policy describes how Foodio collects, uses, shares and protects your personal information when you order food, partner with us as a restaurant, or deliver with us as a rider."
    sections={sections}
  />
);
