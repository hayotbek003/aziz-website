"use client";
import { CalendarClock, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { PanelShell } from "@/components/panel/Shell";
import { Button, Card, Spinner, StatusBadge, useUi } from "@/components/panel/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { ShopStatus } from "@/lib/types";

type Billing = { status: ShopStatus; trial_ends_at: string | null; paid_until: string | null; contact_url: string };

export default function BillingPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useUi();
  const [b, setB] = useState<Billing | null>(null);
  const load = useCallback(() => api<Billing>("/api/me/shops/" + id + "/billing").then(setB).catch((e) => toast(e.message, "err")), [id, toast]);
  useEffect(() => { load(); }, [load]);
  if (!b) return <PanelShell back={"/panel/shop/" + id} title="Аренда"><div className="grid place-items-center py-24"><Spinner className="text-gold" /></div></PanelShell>;
  return (
    <PanelShell back={"/panel/shop/" + id} title="Срок аренды">
      <div className="mx-auto max-w-2xl space-y-4">
        <Card className="flex items-center gap-4 p-5">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gold/10 text-gold"><CalendarClock className="h-7 w-7" /></span>
          <div className="flex-1">
            <StatusBadge status={b.status} />
            <div className="mt-1 text-lg font-bold">{b.status.expires_at ? "Работает до " + formatDate(b.status.expires_at) : "Срок не активирован"}</div>
            <div className="text-xs text-ink-400">Пробный период: {b.trial_ends_at ? "до " + formatDate(b.trial_ends_at) : "не применялся"} · Оплачено: {b.paid_until ? "до " + formatDate(b.paid_until) : "—"}</div>
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <h3 className="text-lg font-bold">Продление через владельца</h3>
          <p className="text-sm text-ink-300">Прямая оплата банковской картой и Telegram Stars отключена. Напишите владельцу AZIZ WEBSITE, согласуйте стоимость и срок. После получения оплаты владелец вручную продлит аренду, и магазин снова станет доступен покупателям.</p>
          <Link href={b.contact_url} target="_blank" rel="noopener noreferrer">
            <Button variant="gold" size="lg" className="w-full" icon={<MessageCircle className="h-5 w-5" />}>Связаться с владельцем @mirax_tools</Button>
          </Link>
        </Card>
        <p className="text-xs text-ink-500">За 3 дня до окончания аренды бот напомнит о продлении. В день окончания придёт повторное уведомление. После истечения срока сайт автоматически скрывается от покупателей.</p>
      </div>
    </PanelShell>
  );
}
