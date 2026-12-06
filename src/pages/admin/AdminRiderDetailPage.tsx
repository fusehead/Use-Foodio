import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { ConfirmModal, RejectReasonModal } from '../../components/admin/AdminModals';
import {
  ArrowLeft,
  Bike,
  MapPin,
  Phone,
  Mail,
  Star,
  ShieldCheck,
  DollarSign,
  AlertTriangle,
  History,
  CheckCircle2,
  FileText,
  FileCheck,
  X,
} from 'lucide-react';

export const AdminRiderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getRiderById, updateRiderStatus, deliveries, getRiderKyc, verifyRiderDocuments } = useAdmin();
  const navigate = useNavigate();

  const rider = id ? getRiderById(id) : undefined;

  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [reactivateModalOpen, setReactivateModalOpen] = useState(false);
  const [rejectDocsOpen, setRejectDocsOpen] = useState(false);
  const [verifyDocsOpen, setVerifyDocsOpen] = useState(false);
  const [zoomImage, setZoomImage] = useState<{ src: string; title: string } | null>(null);
  const [docError, setDocError] = useState('');

  if (!rider) {
    return (
      <AdminLayout>
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-10 text-center space-y-4">
          <Bike className="w-10 h-10 text-neutral-500 mx-auto" />
          <h2 className="text-lg font-bold text-white">Rider Not Found</h2>
          <p className="text-xs text-neutral-400">ID "{id}" does not exist in fleet registry.</p>
          <Link
            to="/admin/riders"
            className="inline-flex px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-bold"
          >
            &larr; Back to Fleet
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const riderDeliveries = deliveries.filter(d => d.riderId === rider.id);
  const kyc = getRiderKyc(rider.id);

  const runDocAction = async (status: 'verified' | 'rejected', reason?: string) => {
    setDocError('');
    try {
      await verifyRiderDocuments(rider.id, status, reason);
    } catch (e: any) {
      setDocError(e?.message || 'Could not save. Make sure you are signed in as admin and the Firestore rules are published.');
    }
  };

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
            <span>Back to All Fleet Riders</span>
          </Link>

          <div className="flex items-center gap-3">
            <AdminStatusBadge status={rider.status} size="md" />
            <AdminStatusBadge status={rider.verificationStatus} size="md" />
          </div>
        </div>

        {/* HERO CARD */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              {rider.avatar ? (
                <img
                  src={rider.avatar}
                  alt={rider.name}
                  className="w-20 h-20 rounded-3xl object-cover border border-neutral-700 shrink-0 cursor-zoom-in"
                  onClick={() => setZoomImage({ src: rider.avatar!, title: `${rider.name} — profile photo` })}
                />
              ) : (
                <div className="w-20 h-20 rounded-3xl bg-neutral-950 border border-neutral-800 flex items-center justify-center text-orange-400 shrink-0 text-3xl font-black">
                  {(rider.name || 'R').trim().charAt(0).toUpperCase()}
                </div>
              )}

              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-black text-white">{rider.name}</h1>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-neutral-800 text-neutral-400">
                    {rider.id}
                  </span>
                </div>
                <p className="text-xs text-neutral-400">
                  Phone: <strong className="text-white font-mono">{rider.phone}</strong> • Member since{' '}
                  {rider.joinedDate}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-300 pt-1">
                  <span className="flex items-center gap-1 font-bold text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{rider.rating > 0 ? rider.rating.toFixed(1) : 'New'}{rider.ratingCount ? ` (${rider.ratingCount})` : ''}</span>
                  </span>
                  <span>•</span>
                  <span>Completed: <strong className="text-white">{rider.completedDeliveries}</strong></span>
                  <span>•</span>
                  <span>Wallet: <strong className="text-emerald-400">৳{rider.walletBalance}</strong></span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {rider.status === 'Suspended' ? (
                <button
                  type="button"
                  onClick={() => setReactivateModalOpen(true)}
                  className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Reactivate Rider
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSuspendModalOpen(true)}
                  className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Suspend Fleet Rider
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2-COLUMN DETAILS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Vehicle Information */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
              <Bike className="w-4 h-4 text-orange-400" />
              <span>Registered Vehicle & BRTA Documentation</span>
            </h2>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Vehicle Type:</span>
                <span className="text-white font-bold capitalize">{rider.vehicleType}</span>
              </div>
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <span className="text-neutral-500">Vehicle Model:</span>
                <span className="text-white font-bold">{rider.vehicleModel}</span>
              </div>
              {(rider.vehicleType === 'motorcycle' || rider.vehicleType === 'scooter') && (
                <>
                  <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                    <span className="text-neutral-500">License Plate Number:</span>
                    <span className="text-white font-mono font-bold">{rider.vehicleNumber || '—'}</span>
                  </div>
                  <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                    <span className="text-neutral-500">BRTA Driving License:</span>
                    <span className="text-white font-mono font-bold">{rider.drivingLicenseNumber || '—'}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Service Zones & Emergency Contact */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>Assigned Delivery Service Zones</span>
            </h2>

            <div className="flex flex-wrap gap-2">
              {rider.serviceArea.map(a => (
                <span
                  key={a}
                  className="px-3 py-1 bg-neutral-950 border border-neutral-800 text-neutral-300 rounded-xl text-xs font-semibold"
                >
                  {a}
                </span>
              ))}
            </div>

            <div className="pt-2 border-t border-neutral-800 space-y-2 text-xs">
              <span className="font-bold text-neutral-400 block uppercase tracking-wider text-[10px]">
                Emergency Safety Contact
              </span>
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
                <div>
                  <p className="font-bold text-white">{rider.emergencyContact.name}</p>
                  <p className="text-[11px] text-neutral-500">{rider.emergencyContact.relationship}</p>
                </div>
                <span className="font-mono text-emerald-400 font-bold">
                  {rider.emergencyContact.phone}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* IDENTITY DOCUMENTS (uploaded by the rider on first login) */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Identity Documents</span>
            </h2>
            <AdminStatusBadge
              status={!kyc ? 'Not uploaded' : kyc.status === 'verified' ? 'Verified' : kyc.status === 'rejected' ? 'Rejected' : 'Under Review'}
              size="md"
            />
          </div>

          {!kyc ? (
            <p className="text-xs text-neutral-500 italic">
              This rider has not uploaded the documents yet (NID, plus driving licence for motorcycle/scooter riders). They are asked for them the first time they sign in to the Rider Portal.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-neutral-300">
                    <FileText className="w-4 h-4 text-neutral-500" /> NID — Front side
                  </div>
                  <img
                    src={kyc.nidImage}
                    alt="NID front"
                    onClick={() => setZoomImage({ src: kyc.nidImage, title: `${rider.name} — NID front` })}
                    className="w-full h-48 object-contain rounded-xl border border-neutral-800 bg-neutral-950 cursor-zoom-in"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-neutral-300">
                    <FileText className="w-4 h-4 text-neutral-500" /> NID — Back side
                  </div>
                  {kyc.nidBackImage ? (
                    <img
                      src={kyc.nidBackImage}
                      alt="NID back"
                      onClick={() => setZoomImage({ src: kyc.nidBackImage as string, title: `${rider.name} — NID back` })}
                      className="w-full h-48 object-contain rounded-xl border border-neutral-800 bg-neutral-950 cursor-zoom-in"
                    />
                  ) : (
                    <div className="w-full h-48 rounded-xl border border-dashed border-neutral-800 bg-neutral-950 flex items-center justify-center text-neutral-500 text-center px-4">
                      Back side not uploaded (documents were sent before the back side was required). Reject to ask the rider to upload both sides.
                    </div>
                  )}
                </div>
                {kyc.licenseImage && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-neutral-300">
                    <FileCheck className="w-4 h-4 text-neutral-500" /> Driving License
                  </div>
                  <img
                    src={kyc.licenseImage}
                    alt="Driving license"
                    onClick={() => setZoomImage({ src: kyc.licenseImage, title: `${rider.name} — Driving license` })}
                    className="w-full h-48 object-contain rounded-xl border border-neutral-800 bg-neutral-950 cursor-zoom-in"
                  />
                </div>
                )}
              </div>

              {kyc.licenseImage ? (
                <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between text-xs">
                  <span className="text-neutral-500">License number typed by rider:</span>
                  <span className="text-white font-mono font-bold">{kyc.drivingLicenseNumber}</span>
                </div>
              ) : (
                <p className="text-[11px] text-neutral-500">No driving licence uploaded (not required for this rider's vehicle).</p>
              )}
              <p className="text-[11px] text-neutral-500">
                Uploaded {new Date(kyc.submittedAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                {kyc.status === 'rejected' && kyc.rejectionReason ? ` • Rejected: ${kyc.rejectionReason}` : ''}
              </p>

              {docError && <p className="text-xs text-rose-400">{docError}</p>}

              <div className="flex flex-wrap items-center gap-3">
                {kyc.status !== 'verified' && (
                  <button
                    type="button"
                    onClick={() => setVerifyDocsOpen(true)}
                    className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Verify documents
                  </button>
                )}
                {kyc.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => setRejectDocsOpen(true)}
                    className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    {kyc.status === 'verified' ? 'Revoke verification' : 'Reject documents'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* RECENT DELIVERIES ASSIGNED TO THIS RIDER */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
          <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
            Assigned Delivery Trips History ({riderDeliveries.length})
          </h2>

          {riderDeliveries.length === 0 ? (
            <p className="text-xs text-neutral-500 italic">No live trips assigned currently.</p>
          ) : (
            <div className="divide-y divide-neutral-800 text-xs">
              {riderDeliveries.map(d => (
                <div key={d.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-white">
                      Trip {d.deliveryNumber} • Order #{d.orderId}
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      {d.restaurantName} &rarr; {d.customerArea} ({d.distanceKm} km)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-emerald-400">+৳{d.riderPayout}</span>
                    <AdminStatusBadge status={d.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Verify documents */}
      <ConfirmModal
        isOpen={verifyDocsOpen}
        title="Verify rider documents"
        message={`Have you checked ${rider.name}'s uploaded documents? The rider will see “Verified” on their profile.`}
        confirmLabel="Yes, verify"
        confirmVariant="primary"
        onConfirm={() => {
          setVerifyDocsOpen(false);
          runDocAction('verified');
        }}
        onCancel={() => setVerifyDocsOpen(false)}
      />

      {/* Reject documents */}
      <RejectReasonModal
        isOpen={rejectDocsOpen}
        title="Reject rider documents"
        entityName={rider.name}
        onReject={reason => {
          setRejectDocsOpen(false);
          runDocAction('rejected', reason);
        }}
        onCancel={() => setRejectDocsOpen(false)}
      />

      {/* Full-size photo viewer */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-neutral-800 text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <p className="text-xs text-neutral-300 mb-3">{zoomImage.title}</p>
          <img src={zoomImage.src} alt={zoomImage.title} className="max-w-full max-h-[85vh] object-contain rounded-xl" onClick={e => e.stopPropagation()} />
        </div>
      )}

      {/* Suspend Reason Modal */}
      <RejectReasonModal
        isOpen={suspendModalOpen}
        title="Suspend Fleet Rider"
        entityName={rider.name}
        onReject={reason => {
          updateRiderStatus(rider.id, 'Suspended', reason);
          setSuspendModalOpen(false);
        }}
        onCancel={() => setSuspendModalOpen(false)}
      />

      {/* Reactivate Confirm Modal */}
      <ConfirmModal
        isOpen={reactivateModalOpen}
        title="Reactivate Fleet Rider"
        message={`Are you sure you want to reactivate ${rider.name}? Rider will be eligible to accept delivery dispatches immediately.`}
        confirmLabel="Reactivate Rider"
        confirmVariant="primary"
        onConfirm={() => {
          updateRiderStatus(rider.id, 'Online');
          setReactivateModalOpen(false);
        }}
        onCancel={() => setReactivateModalOpen(false)}
      />
    </AdminLayout>
  );
};
