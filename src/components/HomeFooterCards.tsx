import React from 'react';

interface Props {
  onDownloadApp: () => void;
  onPartner: () => void;
  onRider: () => void;
}

/** Short app, partner and rider calls at the bottom of the home page. */
export const HomeFooterCards: React.FC<Props> = ({ onDownloadApp, onPartner, onRider }) => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-4">
    <div className="rounded-3xl bg-neutral-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="text-xl font-black">Get the Foodio app</h2>
        <p className="text-sm text-neutral-400 mt-1">Order faster and track your delivery.</p>
      </div>
      <button type="button" onClick={onDownloadApp} className="rounded-full bg-[#FF3B14] px-6 py-3 text-sm font-bold">
        Get the app
      </button>
    </div>
    <div className="grid sm:grid-cols-2 gap-4">
      {[
        { title: 'Own a restaurant?', text: 'Sell your food on Foodio.', action: 'Partner with us', onClick: onPartner },
        { title: 'Want to ride?', text: 'Deliver with Foodio.', action: 'Become a rider', onClick: onRider },
      ].map(c => (
        <div key={c.title} className="rounded-3xl border border-orange-100 bg-orange-50 p-6">
          <h3 className="text-lg font-black text-neutral-900">{c.title}</h3>
          <p className="text-sm text-neutral-600 mt-1 mb-4">{c.text}</p>
          <button type="button" onClick={c.onClick} className="rounded-full bg-neutral-900 text-white px-5 py-2.5 text-sm font-bold">
            {c.action}
          </button>
        </div>
      ))}
    </div>
  </div>
);
