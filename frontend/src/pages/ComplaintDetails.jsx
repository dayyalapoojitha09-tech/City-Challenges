import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Building2,
  Calendar,
  MapPin,
  Star,
  ThumbsUp,
  User as UserIcon,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import {
  getComplaintById,
  supportComplaint,
  submitFeedback,
  updateComplaintStatus,
} from '../api/complaintApi';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { COMPLAINT_STATUSES, STATUS_PIN_COLORS } from '../utils/constants';
import {
  formatDateTime,
  getSlaBadgeInfo,
  resolveImageUrl,
} from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import SlaBadge from '../components/SlaBadge';
import StatusTimeline from '../components/StatusTimeline';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ComplaintDetails() {
  const { id } = useParams();
  const { user, getHomeRoute } = useAuth();
  const { refreshNotifications } = useNotifications();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);

  // Official / Admin status update state
  const [nextStatus, setNextStatus] = useState('In Progress');
  const [remark, setRemark] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Citizen feedback state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [supporting, setSupporting] = useState(false);

  const loadComplaint = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getComplaintById(id);
      setComplaint(data.complaint);
      setNextStatus(data.complaint.status);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load complaint');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  const handleSupport = async () => {
    try {
      setSupporting(true);
      await supportComplaint(id);
      toast.success('Thank you for supporting this complaint!');
      await loadComplaint();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not support complaint');
    } finally {
      setSupporting(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    try {
      setUpdatingStatus(true);
      const res = await updateComplaintStatus(id, {
        status: nextStatus,
        remark: remark.trim(),
      });
      setComplaint(res.complaint);
      setRemark('');
      await refreshNotifications();
      toast.success(res.message || 'Status updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmittingFeedback(true);
      await submitFeedback(id, { rating, comment: comment.trim() });
      toast.success('Feedback submitted! Thank you.');
      await loadComplaint();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading complaint details..." />;
  }

  if (!complaint) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <h2 className="text-xl font-bold text-slate-900">Complaint not found</h2>
        <Link
          to={getHomeRoute(user?.role)}
          className="mt-4 inline-block text-sm font-semibold text-civic-700 hover:underline"
        >
          &larr; Back to Dashboard
        </Link>
      </div>
    );
  }

  const isCreator = String(complaint.createdBy?._id) === String(user?._id);
  const alreadySupported = complaint.supporters?.some(
    (s) => String(s._id || s) === String(user?._id)
  );
  const canUpdateStatus =
    user?.role === 'admin' ||
    (user?.role === 'official' && user?.department === complaint.department);
  const canSubmitFeedback =
    isCreator &&
    complaint.status === 'Resolved' &&
    !(complaint.feedback && complaint.feedback.rating);

  const imageSrc = resolveImageUrl(complaint.photoUrl);
  const coords = complaint.location?.coordinates;
  const hasCoords = Array.isArray(coords) && coords.length === 2;
  const sla = getSlaBadgeInfo(complaint);
  const pinColor = sla.isOverdue
    ? STATUS_PIN_COLORS.Overdue
    : STATUS_PIN_COLORS[complaint.status] || '#0284c7';
  const markerIcon = L.divIcon({
    className: 'detail-pin',
    html: `<div style="width:24px;height:24px;border-radius:50% 50% 50% 0;background:${pinColor};transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to={getHomeRoute(user?.role)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        {/* Left: Main Info + Timeline + Feedback */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-md bg-civic-50 px-3 py-1 text-xs font-semibold text-civic-700">
                {complaint.category}
              </span>
              <div className="flex items-center gap-2">
                <StatusBadge status={complaint.status} />
                <SlaBadge complaint={complaint} />
              </div>
            </div>

            <h1 className="mt-4 text-2xl font-bold text-slate-900">
              {complaint.title}
            </h1>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {complaint.description}
            </p>

            {imageSrc && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Submitted Photo Evidence
                </p>
                <img
                  src={imageSrc}
                  alt={complaint.title}
                  className="max-h-80 w-full rounded-xl border border-slate-200 object-cover"
                />
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <UserIcon className="h-4 w-4 text-slate-400" />
                  Reported by <strong>{complaint.createdBy?.name}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  {formatDateTime(complaint.createdAt)}
                </span>
              </div>

              {complaint.status !== 'Resolved' && (
                <button
                  type="button"
                  disabled={supporting || alreadySupported}
                  onClick={handleSupport}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    alreadySupported
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'border border-civic-200 bg-civic-50 text-civic-700 hover:bg-civic-100'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {alreadySupported ? 'Supported' : 'Support Issue'} (
                  {complaint.supportCount || 0})
                </button>
              )}
            </div>
          </div>

          {/* Official / Admin Status Update Form */}
          {canUpdateStatus && (
            <form
              onSubmit={handleStatusUpdate}
              className="rounded-2xl border border-civic-200 bg-civic-50/40 p-6 shadow-sm"
            >
              <h2 className="text-base font-bold text-slate-900">
                Update Complaint Status
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    New Status
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-civic-500 focus:outline-none"
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Official Remark / Action Taken
                  </label>
                  <input
                    type="text"
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                    placeholder="e.g. Repair team dispatched to site"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-civic-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={updatingStatus}
                  className="rounded-lg bg-civic-600 px-5 py-2 text-sm font-semibold text-white hover:bg-civic-700 disabled:opacity-60"
                >
                  {updatingStatus ? 'Updating...' : 'Save Status Update'}
                </button>
              </div>
            </form>
          )}

          {/* Status History Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-base font-bold text-slate-900">
              Resolution Timeline
            </h2>
            <StatusTimeline history={complaint.statusHistory} />
          </div>

          {/* Citizen Feedback Display or Form */}
          {complaint.feedback?.rating ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6">
              <h2 className="text-base font-bold text-slate-900">
                Citizen Feedback
              </h2>
              <div className="mt-2 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-5 w-5 ${
                      star <= complaint.feedback.rating
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
                <span className="ml-2 text-sm font-semibold text-slate-800">
                  {complaint.feedback.rating} / 5
                </span>
              </div>
              {complaint.feedback.comment && (
                <p className="mt-2 text-sm text-slate-700">
                  &ldquo;{complaint.feedback.comment}&rdquo;
                </p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                Submitted on {formatDateTime(complaint.feedback.submittedAt)}
              </p>
            </div>
          ) : (
            canSubmitFeedback && (
              <form
                onSubmit={handleFeedbackSubmit}
                className="rounded-2xl border border-amber-200 bg-amber-50/40 p-6 shadow-sm"
              >
                <h2 className="text-base font-bold text-slate-900">
                  Rate Resolution Quality
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Your complaint is resolved. Share a one-time rating (1–5 stars)
                  and comment to help Bengaluru improve civic response.
                </p>

                <div className="mt-4 flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="rounded-md p-1 transition hover:scale-110"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`h-7 w-7 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-semibold text-slate-700">
                    {rating} Star{rating > 1 ? 's' : ''}
                  </span>
                </div>

                <textarea
                  rows={3}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share optional comments about the resolution..."
                  className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-civic-500 focus:outline-none"
                />

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingFeedback}
                    className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                  >
                    {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                </div>
              </form>
            )
          )}
        </div>

        {/* Right: Routing, SLA & Location Map */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Routing &amp; SLA Details
            </h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Assigned Department</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-900">
                  <Building2 className="h-4 w-4 text-civic-600" />
                  {complaint.department}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Assigned Official</dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {complaint.assignedTo
                    ? `${complaint.assignedTo.name} (${complaint.assignedTo.email})`
                    : 'Department Queue (Unassigned)'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">SLA Deadline</dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {formatDateTime(complaint.slaDeadline)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Community Support</dt>
                <dd className="mt-0.5 font-semibold text-civic-700">
                  {complaint.supportCount || 0} citizen upvote(s)
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Location
            </h3>
            <p className="mt-2 flex items-start gap-1.5 text-sm font-medium text-slate-800">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-civic-600" />
              <span>
                {complaint.address} ({complaint.area})
              </span>
            </p>
            {hasCoords && (
              <div className="mt-3 h-52 w-full overflow-hidden rounded-xl border border-slate-200">
                <MapContainer
                  center={[coords[1], coords[0]]}
                  zoom={15}
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; OpenStreetMap'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Marker
                    position={[coords[1], coords[0]]}
                    icon={markerIcon}
                  />
                </MapContainer>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

