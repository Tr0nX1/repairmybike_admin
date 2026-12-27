'use client';

import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSubscriptionDetail } from '@/hooks/useSubscriptionDetail';
import { useServices } from '@/hooks/useServices';
import { useShopInfo } from '@/hooks/useShopInfo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  buildSubscriptionWhatsAppText,
  buildWhatsAppUrl,
  formatSubscriptionConfirmationNumber,
  getSubscriptionIncludedItems,
  getSubscriptionVisitStats,
} from '@/lib/invoice-receipt';
import {
  ChevronLeft,
  Printer,
  MessageCircle,
  Copy,
  Loader2,
  CheckCircle2,
  Clock,
  Zap,
  Wrench,
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function SubscriptionConfirmationPage() {
  const { id } = useParams();
  const router = useRouter();
  const subId = parseInt(id as string, 10);

  const { data: sub, isLoading } = useSubscriptionDetail(subId);
  const { data: servicesData } = useServices({ page_size: 200 });
  const { shopInfo } = useShopInfo();

  const serviceNameById = useMemo(() => {
    const map: Record<number, string> = {};
    for (const svc of servicesData?.data || []) {
      map[svc.id] = svc.name;
    }
    return map;
  }, [servicesData]);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#378ADD]" />
      </div>
    );
  }

  if (!sub) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-sm font-bold text-muted-foreground">Subscription not found</p>
        <Button variant="link" onClick={() => router.push('/dashboard/subscriptions')}>
          Back to subscriptions
        </Button>
      </div>
    );
  }

  const confNo = formatSubscriptionConfirmationNumber(sub.id, sub.created_at);
  const isActive = sub.status === 'active';
  const { total, used, remaining } = getSubscriptionVisitStats(sub);
  const { benefits, services } = getSubscriptionIncludedItems(sub, serviceNameById);
  const planName = sub.plan_name || sub.plan_details?.name || 'Membership Plan';
  const planPrice = sub.plan_details?.price ? parseFloat(sub.plan_details.price) : 0;
  const billingPeriod = sub.plan_details?.billing_period
    ? String(sub.plan_details.billing_period).replace('_', ' ')
    : '';

  const receiptText = buildSubscriptionWhatsAppText(sub, shopInfo, serviceNameById);
  const phone = sub.user_phone || sub.contact_phone;
  const whatsappUrl = buildWhatsAppUrl(phone, receiptText);

  const handleCopy = () => {
    navigator.clipboard.writeText(receiptText);
    toast.success('Subscription confirmation copied to clipboard');
  };

  const handleWhatsApp = () => {
    if (!whatsappUrl) {
      toast.error('Subscriber phone number is missing');
      return;
    }
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  const shopName = shopInfo?.name || 'RepairMyBike';
  const shopAddress = shopInfo?.address || 'Near Railway Station, Auto Market, Rewari, Haryana';
  const shopPhone = shopInfo?.phone || '';
  const shopEmail = shopInfo?.email || '';

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12 print:max-w-none print:pb-0 print:space-y-0">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button
          variant="ghost"
          size="sm"
          className="h-9 text-xs gap-1"
          onClick={() => router.push('/dashboard/subscriptions')}
        >
          <ChevronLeft className="h-4 w-4" /> Back to Subscriptions
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="h-9 text-xs gap-1.5" onClick={handleCopy}>
            <Copy className="h-3.5 w-3.5" /> Copy Text
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-9 text-xs gap-1.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
            onClick={handleWhatsApp}
            disabled={!whatsappUrl}
          >
            <MessageCircle className="h-3.5 w-3.5" /> Send WhatsApp Confirmation
          </Button>
          <Button
            size="sm"
            className="h-9 text-xs gap-1.5 bg-[#378ADD] hover:bg-[#2D6FA3]"
            onClick={() => window.print()}
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </Button>
        </div>
      </div>

      {/* Printable Confirmation Card */}
      <div className="rounded-xl border bg-white p-6 sm:p-10 shadow-sm print:shadow-none print:border-none print:p-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b pb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-[#378ADD] text-white flex items-center justify-center">
                <Wrench className="h-4 w-4" />
              </div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">{shopName}</h1>
            </div>
            <p className="text-xs text-slate-500 mt-2 max-w-sm leading-relaxed">{shopAddress}</p>
            {(shopPhone || shopEmail) && (
              <p className="text-xs text-slate-500 mt-1">
                {[shopPhone, shopEmail].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>

          <div className="sm:text-right space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Membership Confirmation
            </div>
            <div className="text-lg font-extrabold text-slate-900">{confNo}</div>
            <div className="text-xs text-slate-500">
              Issued:{' '}
              {sub.approved_at
                ? format(new Date(sub.approved_at), 'dd MMM yyyy, hh:mm a')
                : format(new Date(sub.created_at), 'dd MMM yyyy, hh:mm a')}
            </div>
            <div className="pt-1">
              {isActive ? (
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-extrabold uppercase gap-1">
                  <CheckCircle2 className="h-3 w-3" /> APPROVED &amp; ACTIVE
                </Badge>
              ) : (
                <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-extrabold uppercase gap-1">
                  <Clock className="h-3 w-3" /> {String(sub.status || 'PENDING').toUpperCase()}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Subscriber & Plan Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b text-xs">
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Subscriber</div>
            <div className="text-sm font-bold text-slate-900">{sub.user_name || `User #${sub.user}`}</div>
            {phone && <div className="text-slate-600">{phone}</div>}
            {sub.contact_email && <div className="text-slate-600">{sub.contact_email}</div>}
            {sub.approved_by && (
              <div className="text-slate-500 pt-1 uppercase text-[10px] font-semibold">
                Approved By: {sub.approved_by}
              </div>
            )}
          </div>

          <div className="space-y-1.5 sm:text-right">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center sm:justify-end gap-1">
              <Zap className="h-3 w-3" /> Plan Details
            </div>
            <div className="text-sm font-bold text-slate-900">{planName}</div>
            {planPrice > 0 && (
              <div className="text-slate-700 font-semibold">
                ₹{planPrice.toLocaleString('en-IN')}
                {billingPeriod ? ` / ${billingPeriod}` : ''}
              </div>
            )}
            {(sub.start_date || sub.end_date) && (
              <div className="text-slate-500">
                Valid: {sub.start_date ? format(new Date(sub.start_date), 'dd MMM yyyy') : '—'} →{' '}
                {sub.end_date ? format(new Date(sub.end_date), 'dd MMM yyyy') : '—'}
              </div>
            )}
          </div>
        </div>

        {/* Visits Tracker */}
        <div className="py-6 border-b">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">
            Service Visits Summary
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg border bg-slate-50 p-4 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-500">Included Visits</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{total}</div>
            </div>
            <div className="rounded-lg border bg-slate-50 p-4 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-500">Visits Used</div>
              <div className="text-2xl font-black text-slate-700 mt-1">{used}</div>
            </div>
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-center">
              <div className="text-[10px] font-bold uppercase text-[#378ADD]">Services Left</div>
              <div className="text-2xl font-black text-[#378ADD] mt-1">{remaining}</div>
            </div>
          </div>
        </div>

        {/* Everything Included */}
        <div className="py-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">
              Included Services
            </div>
            {services.length > 0 ? (
              <ul className="space-y-2 text-xs text-slate-700">
                {services.map((svc, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#378ADD] shrink-0 mt-0.5" />
                    <span className="font-medium">{svc}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 italic">Standard periodic service visits per plan.</p>
            )}
          </div>

          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">
              Membership Benefits
            </div>
            {benefits.length > 0 ? (
              <ul className="space-y-2 text-xs text-slate-700">
                {benefits.map((ben, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="font-medium">{ben}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 italic">All standard plan benefits apply.</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 border-t pt-5 text-center text-[11px] text-slate-400 space-y-1">
          <p className="font-semibold text-slate-600">Thank you for subscribing to {shopName}!</p>
          <p>
            Confirmation #{confNo} · {remaining} of {total} service visits remaining.
          </p>
        </div>
      </div>
    </div>
  );
}
