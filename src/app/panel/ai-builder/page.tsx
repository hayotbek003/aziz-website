"use client";
import { ArrowLeft, CheckCircle2, Sparkles, Store } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PanelShell } from "@/components/panel/Shell";
import { Button, Card, Field, TextInput, useUi } from "@/components/panel/ui";
import { useAuth } from "@/components/panel/auth";
import { api } from "@/lib/api";
import { TEMPLATES, slugifyLatin } from "@/lib/templates";
import type { ShopSummary } from "@/lib/types";

const TYPES = [
  { key: "tools", label: "Инструменты и товары для мастеров" },
  { key: "fashion", label: "Одежда и аксессуары" },
  { key: "beauty", label: "Красота и косметика" },
  { key: "tech", label: "Техника и электроника" },
  { key: "home", label: "Дом и интерьер" },
  { key: "auto", label: "Авто и запчасти" },
  { key: "sport", label: "Спорт и активный отдых" },
  { key: "kids", label: "Детские товары" },
  { key: "gaming", label: "Игры и цифровые товары" },
  { key: "luxury", label: "Премиум-магазин" },
] as const;

export default function AiBuilderPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useUi();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [type, setType] = useState<string>("tools");
  const [description, setDescription] = useState("");
  const [style, setStyle] = useState("modern");
  const [primary, setPrimary] = useState("#F5A524");
  const [seller, setSeller] = useState(user.username ? "@" + user.username : "");
  const [busy, setBusy] = useState(false);
  const template = useMemo(() => TEMPLATES.find((item) => item.key === type), [type]);
  const slug = slugifyLatin(name);

  async function create() {
    if (name.trim().length < 2 || busy) return;
    setBusy(true);
    try {
      const result = await api<{ shop: ShopSummary }>("/api/me/shops", {
        body: { template: type, name: name.trim(), slug: null, seller: seller.trim() },
      });
      toast("Основа магазина создана. Заполните товары и проверьте дизайн.", "ok");
      router.push(`/panel/shop/${result.shop.id}/editor`);
    } catch (error) {
      toast((error as Error).message || "Не удалось создать магазин", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PanelShell back="/panel" title="Конструктор сайта" wide>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold/15 text-gold"><Sparkles className="h-6 w-6" /></span>
          <div><h2 className="text-2xl font-black">Создайте магазин по шагам</h2><p className="text-sm text-ink-400">Без OpenAI и внешних AI API. Подберём готовый шаблон по вашим ответам.</p></div>
        </div>
        <div className="mb-5 flex gap-2">{[1,2,3].map((n) => <div key={n} className={`h-1.5 flex-1 rounded-full ${step >= n ? "bg-gold" : "bg-white/10"}`} />)}</div>

        {step === 1 && <Card className="space-y-4 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-gold">Шаг 1 из 3 · Бизнес</p>
          <Field label="Название магазина"><TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Например, MIRAX Tools" maxLength={80} /></Field>
          <Field label="Чем вы занимаетесь?">
            <div className="grid gap-2 sm:grid-cols-2">{TYPES.map((item) => <button type="button" key={item.key} onClick={() => setType(item.key)} className={`rounded-xl border p-3 text-left text-sm ${type === item.key ? "border-gold bg-gold/10 text-white" : "border-white/10 text-ink-300 hover:border-white/20"}`}>{item.label}</button>)}</div>
          </Field>
          <Field label="Опишите товары (необязательно)"><textarea className="input min-h-24 w-full" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Какие товары будете продавать?" maxLength={1000} /></Field>
          <Button variant="gold" className="w-full" disabled={name.trim().length < 2} onClick={() => setStep(2)}>Далее</Button>
        </Card>}

        {step === 2 && <Card className="space-y-4 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-gold">Шаг 2 из 3 · Дизайн</p>
          <Field label="Стиль магазина"><div className="grid grid-cols-2 gap-2">{[["modern","Современный"],["minimal","Минимализм"],["bold","Яркий и смелый"],["classic","Классический"]].map(([v,l]) => <button type="button" key={v} onClick={() => setStyle(v)} className={`rounded-xl border p-3 text-sm ${style === v ? "border-gold bg-gold/10" : "border-white/10"}`}>{l}</button>)}</div></Field>
          <Field label="Основной цвет"><div className="flex flex-wrap gap-3">{["#F5A524","#111827","#2563EB","#16A34A","#DB2777","#7C3AED","#FFFFFF"].map((c) => <button type="button" key={c} onClick={() => setPrimary(c)} aria-label={c} className={`h-10 w-10 rounded-full border-2 ${primary === c ? "border-white ring-2 ring-gold" : "border-white/20"}`} style={{background:c}} />)}</div></Field>
          <p className="text-xs text-ink-400">Стиль и цвет — ваши пожелания для настройки редактора. Их можно поменять позже.</p>
          <div className="flex gap-2"><Button className="flex-1" onClick={() => setStep(1)}><ArrowLeft className="mr-1 h-4 w-4"/>Назад</Button><Button variant="gold" className="flex-1" onClick={() => setStep(3)}>Далее</Button></div>
        </Card>}

        {step === 3 && <Card className="space-y-4 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-gold">Шаг 3 из 3 · Контакты</p>
          <Field label="Telegram для заказов"><TextInput value={seller} onChange={(e) => setSeller(e.target.value)} placeholder="@username" /></Field>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="mb-2 flex items-center gap-2 font-bold"><Store className="h-4 w-4 text-gold"/>Ваш магазин</div>
            <p className="text-sm">Название: {name}</p><p className="text-sm">Тип: {TYPES.find((x) => x.key === type)?.label}</p><p className="text-sm">Шаблон: {template?.name || type}</p><p className="text-sm">Стиль: {style}; цвет: {primary}</p>
            {description && <p className="mt-2 text-sm text-ink-400">{description}</p>}
          </div>
          <p className="text-xs text-ink-400">Сейчас создаётся магазин на основе готового шаблона. Товары, фото и выбранные цвета нужно применить в редакторе вручную. Публикация и финальная проверка остаются под вашим контролем.</p>
          <div className="flex gap-2"><Button className="flex-1" onClick={() => setStep(2)}><ArrowLeft className="mr-1 h-4 w-4"/>Назад</Button><Button variant="gold" className="flex-1" loading={busy} onClick={create}><CheckCircle2 className="mr-1 h-4 w-4"/>Создать магазин</Button></div>
        </Card>}
        <p className="mt-4 text-center text-xs text-ink-500">Адрес будет сформирован автоматически: {slug || "после ввода названия"}</p>
      </div>
    </PanelShell>
  );
}
