import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { RejectReasonModal } from '../../components/admin/AdminModals';
import {
  getRestaurantApplicationDocs,
  APPLICATION_DOC_LABELS,
  ApplicationDocKind,
} from '../../services/restaurantApplications';
import {
  FileCheck2,
  Store,
  Phone,
  MapPin,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  FileText,
} from 'lucide-react';

export const AdminRestaurantApplicationsPage: React.FC = () => {
  const {
    restaurantApplications,
    approveRestaurantApplication,
    rejectRestaurantApplication,
  } = useAdmin();

  // Document photos are loaded only when the admin asks (they are big).
  const [docs, setDocs] = useState<Record<string, Partial<Record<ApplicationDocKind, string>>>>({});
  const [loadingDocs, setLoadingDocs] = useState<string>('');
  const [viewer, setViewer] = useState<{ src: string; title: string } | null>(null);

  const loadDocs = async (appId: string) => {
    setLoadingDocs(appId);
    try {
      const d = await getRestaurantApplicationDocs(appId);
      setDocs(prev => ({ ...prev, [appId]: d }));
    } finally {
      setLoadingDocs('');
    }
  };

  const [rejectModal, setRejectModal] = useState<{ open: boolean; id: string; name: string }>({
    open: false,
    id: '',
    name: '',
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Back link & Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <Link
            to="/admin/restaurants"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Restaurants</span>
          </Link>

          <span className="px-3 py-1 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-bold">
            {restaurantApplications.filter(a => a.status === 'Pending').length} Pending Reviews
          </span>
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            Merchant Onboarding Applications
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Review incoming trade licenses, owner NID documents, and approve new restaurant branches for Bangladesh.
          </p>
        </div>

        {/* Applications List */}
        <div className="space-y-4">
          {restaurantApplications.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-10 text-center space-y-3">
              <FileCheck2 className="w-8 h-8 text-neutral-500 mx-auto" />
              <h3 className="text-sm font-bold text-white">No pending restaurant applications</h3>
              <p className="text-xs text-neutral-400">All submissions have been reviewed.</p>
            </div>
          ) : (
            restaurantApplications.map(app => (
              <div
                key={app.id}
                className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-3xl p-5 sm:p-6 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-center justify-center text-orange-400 font-bold shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">{app.restaurantName}</h3>
                      <p className="text-xs text-neutral-400">
                        Owner: <strong className="text-white">{app.ownerName}</strong> • Phone:{' '}
                        <span className="font-mono text-white">{app.phone}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <AdminStatusBadge status={app.status} />
                    <span className="text-[11px] text-neutral-500">{app.submittedAt}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-neutral-500 block">Service Area:</span>
                    <span className="text-white font-medium">{app.area}</span>
                    <span className="text-neutral-500 block mt-1">Address:</span>
                    <span className="text-neutral-300">{app.address}</span>
                  </div>

                  <div>
                    <span className="text-neutral-500 block">Trade License:</span>
                    <span className="font-mono text-white font-bold">{app.tradeLicenseNumber}</span>
                    <span className="text-neutral-500 block mt-1">NID:</span>
                    <span className="font-mono text-neutral-300">{app.nidNumber}</span>
                  </div>

                  <div>
                    <span className="text-neutral-500 block">Payout:</span>
                    <span className="text-white font-medium">
                      {app.payoutMethod ? app.payoutMethod.toUpperCase() : '-'} {app.payoutAccount}
                    </span>
                    {app.payoutHolder && <span className="text-neutral-400 block">Holder: {app.payoutHolder}</span>}
                    {app.payoutMethod === 'bank' && (app.payoutBankName || app.payoutBranch) && (
                      <span className="text-neutral-400 block">{[app.payoutBankName, app.payoutBranch].filter(Boolean).join(', ')}</span>
                    )}
                    <span className="text-neutral-500 block mt-1">E-mail (login is sent here):</span>
                    <span className="text-neutral-300 break-all">{app.email || '-'}</span>
                  </div>
                </div>

                {/* Documents */}
                <div className="rounded-2xl bg-neutral-950 border border-neutral-800 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-white">
                      Documents sent: {app.docsCount ? `${app.docsCount} photo${app.docsCount > 1 ? 's' : ''}` : 'none'}
                    </span>
                    {!!app.docsCount && !docs[app.id] && (
                      <button
                        type="button"
                        onClick={() => loadDocs(app.id)}
                        disabled={loadingDocs === app.id}
                        className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {loadingDocs === app.id ? 'Loading...' : 'View documents'}
                      </button>
                    )}
                  </div>
                  {docs[app.id] && (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      {(['tradeLicense', 'nidFront', 'nidBack', 'menu', 'logo'] as ApplicationDocKind[]).map(kind => {
                        const src = docs[app.id]?.[kind];
                        return (
                          <div key={kind} className="space-y-1">
                            <div className="text-[10px] font-bold text-neutral-400">{APPLICATION_DOC_LABELS[kind]}</div>
                            {src ? (
                              <button
                                type="button"
                                onClick={() => setViewer({ src, title: `${app.restaurantName} - ${APPLICATION_DOC_LABELS[kind]}` })}
                                className="block w-full cursor-zoom-in"
                              >
                                <img src={src} alt={APPLICATION_DOC_LABELS[kind]} className="w-full h-24 object-cover rounded-xl border border-neutral-700" />
                              </button>
                            ) : (
                              <div className="w-full h-24 rounded-xl border border-dashed border-neutral-700 flex items-center justify-center text-[10px] text-neutral-500">
                                Not sent
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {app.rejectionReason && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400">
                    <span className="font-bold mr-1">Rejection Reason:</span>
                    <span>{app.rejectionReason}</span>
                  </div>
                )}

                {app.status === 'Pending' && (
                  <div className="pt-2 flex items-center justify-end gap-3 border-t border-neutral-800">
                    <button
                      type="button"
                      onClick={() => setRejectModal({ open: true, id: app.id, name: app.restaurantName })}
                      className="px-4 py-2 bg-neutral-800 hover:bg-neutral-750 text-rose-400 hover:text-rose-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      Reject Application
                    </button>
                    <button
                      type="button"
                      onClick={() => approveRestaurantApplication(app.id)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-md"
                    >
                      Approve & Launch Kitchen
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {viewer && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4" onClick={() => setViewer(null)}>
          <div className="text-xs font-bold text-white mb-3">{viewer.title} (click anywhere to close)</div>
          <img src={viewer.src} alt={viewer.title} className="max-w-full max-h-[85vh] object-contain rounded-xl" />
        </div>
      )}

      {/* Reject Reason Modal */}
      <RejectReasonModal
        isOpen={rejectModal.open}
        title="Reject Restaurant Application"
        entityName={rejectModal.name}
        onReject={reason => {
          rejectRestaurantApplication(rejectModal.id, reason);
          setRejectModal({ open: false, id: '', name: '' });
        }}
        onCancel={() => setRejectModal({ open: false, id: '', name: '' })}
      />
    </AdminLayout>
  );
};
