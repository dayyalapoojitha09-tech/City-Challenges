import { CheckCircle2, Clock, AlertTriangle, PlayCircle } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

const ICON_MAP = {
  Pending: { icon: Clock, color: 'bg-amber-100 text-amber-700 border-amber-300' },
  'In Progress': {
    icon: PlayCircle,
    color: 'bg-blue-100 text-blue-700 border-blue-300',
  },
  Resolved: {
    icon: CheckCircle2,
    color: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  },
  Escalated: {
    icon: AlertTriangle,
    color: 'bg-rose-100 text-rose-700 border-rose-300',
  },
};

export default function StatusTimeline({ history = [] }) {
  if (!history.length) {
    return <p className="text-sm text-slate-500">No status history recorded yet.</p>;
  }

  return (
    <ol className="relative space-y-6 border-l-2 border-slate-200 pl-6">
      {history.map((entry, idx) => {
        const meta = ICON_MAP[entry.status] || ICON_MAP.Pending;
        const Icon = meta.icon;
        return (
          <li key={`${entry.timestamp}-${idx}`} className="relative">
            <span
              className={`absolute -left-[35px] flex h-7 w-7 items-center justify-center rounded-full border ${meta.color}`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {entry.status}
                </span>
                <span className="text-xs text-slate-500">
                  {formatDateTime(entry.timestamp)}
                </span>
              </div>
              {entry.remark && (
                <p className="mt-1.5 text-sm text-slate-700">{entry.remark}</p>
              )}
              <p className="mt-1.5 text-xs text-slate-500">
                Updated by:{' '}
                <span className="font-medium text-slate-700">
                  {entry.changedBy?.name
                    ? `${entry.changedBy.name} (${entry.changedBy.role})`
                    : 'Automated SLA System'}
                </span>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

