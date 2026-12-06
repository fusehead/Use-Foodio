import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { RejectReasonModal } from '../../components/admin/AdminModals';
import {
  FileCheck2,
  Bike,
  Phone,
  MapPin,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
} from 'lucide-react';

export const AdminRiderApplicationsPage: React.FC = () => {
  const {
    riderApplications,
    approveRiderApplication,
    rejectRiderApplication,
  } = useAdmin();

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
            to="/admin/riders"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Fleet</span>
          </Link>

          <span className="px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
            {riderApplications.filter(a => a.status === 'Pending').length} Pending Reviews
          </span>
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            Rider Partner Applications
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Review incoming driver applications, verify BRTA licenses, and onboard delivery riders for Bangladesh zones.
          </p>
        </div>

        {/* Applications List */}
        <div className="space-y-4">
          {riderApplications.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-10 text-center space-y-3">
              <FileCheck2 className="w-8 h-8 text-neutral-500 mx-auto" />
              <h3 className="text-sm font-bold text-white">No pending rider applications</h3>
              <p className="text-xs text-neutral-400">All driver submissions have been processed.</p>
            </div>
          ) : (
            riderApplications.map(app => (
              <div
                key={app.id}
                className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-3xl p-5 sm:p-6 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-center justify-center text-emerald-400 font-bold shrink-0">
                      <Bike className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">{app.name}</h3>
                      <p className="text-xs text-neutral-400">
                        Phone: <span className="font-mono text-white font-bold">{app.phone}</span> •{' '}
                        Email: <span className="font-mono text-neutral-300">{app.email}</span>
                        {app.nidNumber ? (
                          <>
                            {' '}• NID: <span className="font-mono text-neutral-300">{app.nidNumber}</span>
                          </>
                        ) : null}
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
                    <span className="text-neutral-500 block">Vehicle Specification:</span>
                    <span className="text-white font-bold capitalize">
                      {app.vehicleType} • {app.vehicleModel}
                    </span>
                    <span className="text-neutral-500 block mt-1">Plate Number:</span>
                    <span className="font-mono text-neutral-300">{app.vehicleNumber}</span>
                  </div>

                  <div>
                    <span className="text-neutral-500 block">BRTA Driving License:</span>
                    <span className="font-mono text-white font-bold">{app.drivingLicenseNumber}</span>
                    <span className="text-neutral-500 block mt-1">Requested Service Area:</span>
                    <span className="text-neutral-300">{app.serviceArea.join(', ')}</span>
                  </div>

                  <div>
                    <span className="text-neutral-500 block mb-1">Submitted Documents:</span>
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${app.documents.nid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                        NID Card {app.documents.nid ? '✓' : '✗'}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${app.documents.license ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                        Driving License {app.documents.license ? '✓' : '✗'}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${app.documents.vehicleRegistration ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                        Bluebook / Tax {app.documents.vehicleRegistration ? '✓' : '✗'}
                      </span>
                    </div>
                  </div>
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
                      onClick={() => setRejectModal({ open: true, id: app.id, name: app.name })}
                      className="px-4 py-2 bg-neutral-800 hover:bg-neutral-750 text-rose-400 hover:text-rose-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      Reject Application
                    </button>
                    <button
                      type="button"
                      onClick={() => approveRiderApplication(app.id)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-md"
                    >
                      Approve & Onboard Rider
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Reject Reason Modal */}
      <RejectReasonModal
        isOpen={rejectModal.open}
        title="Reject Rider Application"
        entityName={rejectModal.name}
        onReject={reason => {
          rejectRiderApplication(rejectModal.id, reason);
          setRejectModal({ open: false, id: '', name: '' });
        }}
        onCancel={() => setRejectModal({ open: false, id: '', name: '' })}
      />
    </AdminLayout>
  );
};
