import type { GroupStatus } from '../../types/database';
import { formatStatusBadgeClasses, formatStatusLabel } from '../../lib/utils';

export function StatusBadge({ status }: { status: GroupStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${formatStatusBadgeClasses(
        status
      )}`}
    >
      {formatStatusLabel(status)}
    </span>
  );
}
