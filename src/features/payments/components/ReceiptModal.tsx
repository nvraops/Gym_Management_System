import { Printer } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { BrandMark } from '@/components/ui/BrandMark';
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
        <div className="receipt-printable rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-5 text-sm">
          <div className="flex items-start justify-between border-b border-dashed border-[var(--border-strong)] pb-4">
            <div className="flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <div>
                <p className="text-sm font-semibold tracking-wide text-[var(--text-primary)]">ULTRON GYM</p>
                <p className="text-[11px] text-[var(--text-muted)]">Official Payment Voucher</p>
              </div>
            </div>
            <StatusBadge status={receipt.status} />
          </div>

          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Receipt No.</dt>
              <dd className="font-mono-code font-medium text-[var(--text-primary)]">
                #{receipt.id.slice(0, 8).toUpperCase()}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Paid At (IST)</dt>
              <dd className="font-medium text-[var(--text-primary)] tabular-nums">
                {formatDateTime(receipt.paid_at)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Member</dt>
              <dd className="text-right font-medium text-[var(--text-primary)]">
                {receipt.member_name}
                {receipt.member_code ? ` (${receipt.member_code})` : ''}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Plan</dt>
              <dd className="font-medium text-[var(--text-primary)]">{receipt.plan_name}</dd>
            </div>
            {receipt.membership_start && receipt.membership_end && (
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--text-muted)]">Coverage</dt>
                <dd className="font-medium text-[var(--text-primary)] tabular-nums">
                  {formatDate(receipt.membership_start)} – {formatDate(receipt.membership_end)}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Method</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {methodLabel[receipt.method] ?? receipt.method}
              </dd>
            </div>
            {receipt.reference_no && (
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--text-muted)]">Reference</dt>
                <dd className="font-mono-code font-medium text-[var(--text-primary)]">
                  {receipt.reference_no}
                </dd>
              </div>
            )}
            {receipt.void_reason && (
              <div className="flex justify-between gap-4 text-[#B42318] dark:text-[#FDA29B]">
                <dt>Void reason</dt>
                <dd className="text-right font-medium">{receipt.void_reason}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4 border-t border-dashed border-[var(--border-strong)] pt-3.5 text-sm">
              <dt className="font-semibold text-[var(--text-primary)]">Amount Paid</dt>
              <dd className="text-base font-semibold text-[var(--accent)] tabular-nums">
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
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print receipt
          </Button>
        </div>
      </div>
    </Modal>
  );
}
