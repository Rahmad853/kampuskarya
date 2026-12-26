import { cn } from "@/lib/utils";
import { ORDER_STATUS_META, type BadgeTone } from "@/lib/order-status";
import { COMMISSION_STATUS_META, PAYMENT_STATUS_META, VERIFICATION_META } from "@/lib/constants";
import type { CommissionStatus, OrderStatus, PaymentSimulationStatus, VerificationStatus } from "@/types";
import { CheckCircle2 } from "lucide-react";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  info: "bg-blue-50 text-blue-800 border-blue-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  success: "bg-emerald-50 text-emerald-800 border-emerald-200",
  danger: "bg-red-50 text-red-800 border-red-200",
  navy: "bg-navy-50 text-navy-800 border-navy-100",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const meta = VERIFICATION_META[status];
  return (
    <Badge tone={meta.tone}>
      {status === "verified" && <CheckCircle2 className="h-3.5 w-3.5" />}
      {meta.label}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentSimulationStatus }) {
  const meta = PAYMENT_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function CommissionStatusBadge({
  status,
  refunded = false,
}: {
  status: CommissionStatus;
  refunded?: boolean;
}) {
  if (refunded) {
    return <Badge tone="danger">Dikoreksi Refund</Badge>;
  }
  const meta = COMMISSION_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
