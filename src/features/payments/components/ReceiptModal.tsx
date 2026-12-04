import { Printer } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { formatDate, formatDateTime, formatINR } from '@/lib/formatters';

export interface ReceiptData {
  id: string;
  member_name: string;
  member_code?: string;
  plan_name: string;
  membership_start?: string;
  membership_end?: string;
  amount: number;
  method: string;
  reference_no: string | null;
  paid_at: string;
  status: string;
  void_reason?: string | null;
}

const methodLabel: Record<string, string> = {
  cash: 'Cash',
  upi: 'UPI',
  card: 'Card',
  bank_transfer: 'Bank Transfer',
};

export function ReceiptModal({
  open,
  onClose,
  receipt,
}: {
  open: boolean;
  onClose: () => void;
  receipt: ReceiptData | null;
}) {
  if (!receipt) return null;

  return (
    <Modal open={open} onClose={onClose} title="Payment Receipt" maxWidthClass="max-w-md">
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-start justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100">IronPulse Gym</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Official Payment Receipt</p>
            </div>
            <StatusBadge status={receipt.status} />
          </div>

          <dl className="mt-4 space-y-2.5">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Receipt No.</dt>
              <dd className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                {receipt.id.slice(0, 8).toUpperCase()}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Paid At (IST)</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                {formatDateTime(receipt.paid_at)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Member</dt>
              <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                {receipt.member_name}
                {receipt.member_code ? ` (${receipt.member_code})` : ''}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Plan</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">{receipt.plan_name}</dd>
            </div>
            {receipt.membership_start && receipt.membership_end && (
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Coverage</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {formatDate(receipt.membership_start)} – {formatDate(receipt.membership_end)}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Method</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                {methodLabel[receipt.method] ?? receipt.method}
              </dd>
            </div>
            {receipt.reference_no && (
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Reference</dt>
                <dd className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                  {receipt.reference_no}
                </dd>
              </div>
            )}
            {receipt.void_reason && (
              <div className="flex justify-between gap-4 text-rose-600 dark:text-rose-400">
                <dt>Void reason</dt>
                <dd className="text-right font-medium">{receipt.void_reason}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-base dark:border-slate-800">
              <dt className="font-semibold text-slate-900 dark:text-slate-100">Amount Paid</dt>
              <dd className="font-bold text-orange-600 dark:text-orange-400">
                {formatINR(receipt.amount)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="no-print flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print receipt
          </Button>
        </div>
      </div>
    </Modal>
  );
}
