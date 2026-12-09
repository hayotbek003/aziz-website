"use client";

import { ArrowLeft, CheckCircle2, FileUp, Sparkles, WandSparkles } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PanelShell } from "@/components/panel/Shell";
import { Button, Card, Field, TextInput, useUi } from "@/components/panel/ui";
import { api } from "@/lib/api";

type BuilderPlan = {
  template: string;
  name: string;
  tagline?: string;
  description?: string;
  currency?: string;
  hero?: { title?: string; subtitle?: string; tags?: string; button?: string };
  categories?: { name: string; description?: string }[];
  products?: { name: string; price: number; price_from?: boolean; description?: string; category_index?: number }[];
  questions?: string[];
  notes?: string[];
};

export default function AiSiteBuilderPage() {
  const router = useRouter();
  const { toast } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);
  const [businessType, setBusinessType] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [description, setDescription] = useState("");
  const [style, setStyle] = useState("Современный, аккуратный, удобный на телефоне");
  const [currency, setCurrency] = useState("сум");
  const [telegram, setTelegram] = useState("");
  const [phone, setPhone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [productsText, setProductsText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [plan, setPlan] = useState<BuilderPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);

  async function generate() {
    if (!businessType.trim() || businessName.trim().length < 2) {
      toast("Укажите тип бизнеса и название");
      return;
    }
    const data = new FormData();
    data.set("business_type", businessType);
    data.set("business_name", businessName);
    data.set("description", description);
    data.set("style", style);
    data.set("currency", currency);
    data.set("telegram", telegram);
    data.set("phone", phone);
    data.set("instagram", instagram);
    data.set("products_text", productsText);
    files.forEach((file) => data.append("files", file));
    setBusy(true);
    setPlan(null);
    try {
      const result = await api<{ plan: BuilderPlan }>("/api/me/ai-builder/generate", { method: "POST", form: data });
      setPlan(result.plan);
      toast("Черновик сайта подготовлен. Проверьте данные ниже.");
    } catch (e) {
      toast((e as Error).message || "Не удалось создать проект");
    } finally {
      setBusy(false);
    }
  }

  async function createSite() {
    if (!plan || creating) return;
    setCreating(true);
    try {
      const result = await api<{ shop: { id: number } }>("/api/me/ai-builder/create", {
        method: "POST",
        body: { plan, seller: telegram },
      });
      toast("Сайт создан");
      router.push(`/panel/shop/${result.shop.id}`);
    } catch (e) {
      toast((e as Error).message || "Не удалось создать сайт");
    } finally {
      setCreating(false);
    }
  }

  return (
    <PanelShell back="/panel" title="AI-конструктор сайта">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-gold">
            <WandSparkles className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-black sm:text-3xl">Создайте сайт с AI</h1>
          <p className="mt-2 text-sm leading-6 text-ink-300">
            Ответьте на вопросы и загрузите каталог. AI подготовит структуру магазина и товары.
            Перед созданием вы сможете проверить результат.
          </p>
        </div>

        <Card className="space-y-4 p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Тип бизнеса *">
              <TextInput value={businessType} onChange={(e) => setBusinessType(e.target.value)} placeholder="Например: магазин инструментов" />
            </Field>
            <Field label="Название бизнеса *">
              <TextInput value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Например: MIRAX Tools" />
            </Field>
            <Field label="Стиль сайта">
              <TextInput value={style} onChange={(e) => setStyle(e.target.value)} placeholder="Минимализм, премиум, яркий..." />
            </Field>
            <Field label="Валюта">
              <TextInput value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="сум" />
            </Field>
          </div>
          <Field label="Расскажите о бизнесе">
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4}
              placeholder="Что продаёте, кто ваши клиенты, доставка, преимущества. Не указывайте то, чего нет."
              className="w-full rounded-xl border border-white/10 bg-ink-950 px-3 py-3 text-sm text-white outline-none focus:border-gold/60" />
          </Field>
          <Field label="Товары и цены (если есть)">
            <textarea value={productsText} onChange={(e) => setProductsText(e.target.value)} rows={4}
              placeholder={"Например:\nДиск пильный — 150 000 сум\nФреза — 80 000 сум"}
              className="w-full rounded-xl border border-white/10 bg-ink-950 px-3 py-3 text-sm text-white outline-none focus:border-gold/60" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Telegram">
              <TextInput value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="@username" />
            </Field>
            <Field label="Телефон">
              <TextInput value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998..." />
            </Field>
            <Field label="Instagram">
              <TextInput value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@username" />
            </Field>
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold">Файлы с товарами и примерами</div>
            <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf,.xlsx,.csv,.txt"
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 8))}
              className="block w-full text-sm text-ink-300 file:mr-3 file:rounded-lg file:border-0 file:bg-gold/15 file:px-3 file:py-2 file:font-semibold file:text-gold" />
            <p className="mt-2 text-xs text-ink-500">До 5 файлов, максимум 3 МБ каждый: фото, PDF, XLSX, CSV или TXT.</p>
            {files.length > 0 && <div className="mt-2 space-y-1">{files.map((f) =>
              <div key={f.name} className="flex items-center gap-2 text-xs text-ink-300"><FileUp className="h-3.5 w-3.5 text-gold" />{f.name}</div>
            )}</div>}
          </div>
          <Button variant="gold" size="lg" className="w-full" loading={busy} disabled={busy || creating} onClick={generate} icon={<Sparkles className="h-4 w-4" />}>
            {busy ? "AI анализирует данные..." : "Сгенерировать проект сайта"}
          </Button>
        </Card>

        {plan && (
          <Card className="mt-5 space-y-4 p-4 sm:p-6">
            <div className="flex items-center gap-2 text-emerald-300"><CheckCircle2 className="h-5 w-5" /><span className="font-bold">Черновик готов — проверьте перед созданием</span></div>
            <div>
              <h2 className="text-xl font-black">{plan.name}</h2>
              <p className="mt-1 text-sm text-ink-300">{plan.tagline || plan.description}</p>
              <p className="mt-2 text-xs text-ink-500">Подходящий шаблон: {plan.template}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-white/5 p-3">
                <div className="text-xs text-ink-400">Категории</div>
                <div className="mt-1 font-semibold">{plan.categories?.length || 0}</div>
                <div className="mt-2 text-xs text-ink-300">{plan.categories?.map((x) => x.name).join(" · ") || "Не указаны"}</div>
              </div>
              <div className="rounded-xl bg-white/5 p-3">
                <div className="text-xs text-ink-400">Товары</div>
                <div className="mt-1 font-semibold">{plan.products?.length || 0}</div>
                <div className="mt-2 text-xs text-ink-300">{plan.products?.slice(0, 8).map((x) => x.name).join(" · ") || "Не указаны — добавьте их позже"}</div>
              </div>
            </div>
            {plan.products?.some((p) => !p.price || p.price_from) &&
              <p className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">У некоторых товаров нет подтверждённой цены. Они будут помечены как «цена по запросу».</p>}
            {plan.questions?.length ? <div><div className="mb-1 text-sm font-semibold">Нужно уточнить</div><ul className="list-disc space-y-1 pl-5 text-sm text-ink-300">{plan.questions.map((q, i) => <li key={i}>{q}</li>)}</ul></div> : null}
            {plan.notes?.length ? <div><div className="mb-1 text-sm font-semibold">Примечания AI</div><ul className="list-disc space-y-1 pl-5 text-sm text-ink-300">{plan.notes.map((q, i) => <li key={i}>{q}</li>)}</ul></div> : null}
            <p className="text-xs text-ink-500">Создание сайта опубликует его по действующим правилам платформы. После этого вы сможете редактировать сайт в кабинете.</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="gold" size="lg" className="w-full" loading={creating} disabled={creating || busy} onClick={createSite}>Подтвердить и создать сайт</Button>
              <Button size="lg" className="w-full" variant="ghost" disabled={creating || busy} onClick={() => setPlan(null)}>Изменить ответы</Button>
            </div>
          </Card>
        )}
        <Link href="/panel" className="mt-5 inline-flex items-center gap-2 text-sm text-ink-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> Вернуться в кабинет</Link>
      </div>
    </PanelShell>
  );
}
