"use client";
import { ExternalLink, Plus, Search, Sparkles, Store, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/panel/auth";
import { PanelShell } from "@/components/panel/Shell";
import { Button, Card, Empty, Spinner, StatusBadge, TextInput } from "@/components/panel/ui";
import { api } from "@/lib/api";
import { formatDate, mediaUrl } from "@/lib/format";
import { TEMPLATES } from "@/lib/templates";
import type { ShopSummary } from "@/lib/types";

type StatusFilter = "all" | ShopSummary["status"]["state"];

export default function PanelHome() {
  const { user } = useAuth();
  const [shops, setShops] = useState<ShopSummary[] | null>(null);
  const [err, setErr] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<"newest" | "oldest" | "name">("newest");
  const [selected, setSelected] = useState<number[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [deleteProgress, setDeleteProgress] = useState<{ done: number; total: number } | null>(null);

  useEffect(() => {
    api<{ shops: ShopSummary[] }>("/api/me/shops")
      .then((r) => setShops(r.shops))
      .catch((e) => setErr(e.message));
  }, []);

  const visibleShops = useMemo(() => {
    if (!shops) return [];
    const q = query.trim().toLocaleLowerCase();
    return shops
      .filter((s) => {
        const matchesQuery = !q || [s.name, s.slug, s.template].some((v) => (v || "").toLocaleLowerCase().includes(q));
        return matchesQuery && (status === "all" || s.status.state === status);
      })
      .sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name, "ru");
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return sort === "newest" ? bTime - aTime : aTime - bTime;
      });
  }, [shops, query, status, sort]);

  const allVisibleSelected = visibleShops.length > 0 && visibleShops.every((s) => selected.includes(s.id));

  function toggleOne(id: number) {
    setSelected((old) => old.includes(id) ? old.filter((x) => x !== id) : [...old, id]);
  }

  function toggleVisible() {
    const ids = visibleShops.map((s) => s.id);
    setSelected((old) => allVisibleSelected ? old.filter((id) => !ids.includes(id)) : Array.from(new Set([...old, ...ids])));
  }

  async function deleteSelected() {
    if (!selected.length || deleting) return;
    const ids = [...new Set(selected)];
    const ok = window.confirm(`Удалить выбранные сайты: ${ids.length}? Магазины, товары, категории и связанные изображения будут удалены. Это действие нельзя отменить.`);
    if (!ok) return;

    // Backend validates a maximum of 100 IDs per request. Process larger
    // selections sequentially so even hundreds of shops can be deleted.
    const batchSize = 100;
    let deletedIds: number[] = [];
    setDeleting(true);
    setDeleteProgress({ done: 0, total: ids.length });
    setErr("");

    try {
      for (let i = 0; i < ids.length; i += batchSize) {
        const batch = ids.slice(i, i + batchSize);
        const result = await api<{ ok: boolean; deleted: number }>("/api/me/shops/bulk-delete", {
          method: "POST",
          body: { ids: batch },
        });
        if (!result.ok || result.deleted !== batch.length) {
          throw new Error(`Сервер удалил не все сайты в партии ${Math.floor(i / batchSize) + 1}. Обновите страницу и проверьте список.`);
        }
        deletedIds = [...deletedIds, ...batch];
        setDeleteProgress({ done: deletedIds.length, total: ids.length });
        setShops((old) => old ? old.filter((s) => !deletedIds.includes(s.id)) : old);
        setSelected((old) => old.filter((id) => !deletedIds.includes(id)));
      }
      setSelected([]);
    } catch (e) {
      const reason = (e as Error).message || "Не удалось удалить сайты";
      if (deletedIds.length > 0) {
        setErr(`Удалено ${deletedIds.length} из ${ids.length}. Остальные сайты не удалены. ${reason}`);
      } else {
        setErr(reason);
      }
    } finally {
      setDeleting(false);
      setDeleteProgress(null);
    }
  }

  return (
    <PanelShell wide>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink-400">Привет, {user.first_name || user.username} 👋</p>
          <h1 className="text-2xl font-black sm:text-3xl">Мои сайты</h1>
          {shops && <p className="mt-1 text-xs text-ink-400">Всего сайтов: {shops.length}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/panel/ai-builder">
            <Button icon={<Sparkles className="h-4 w-4" />}>Конструктор по шагам</Button>
          </Link>
          <Link href="/panel/new">
            <Button variant="gold" icon={<Plus className="h-4 w-4" />}>Создать сайт</Button>
          </Link>
        </div>
      </div>

      {err && <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}

      {shops && shops.length > 0 && (
        <div className="mb-5 space-y-3 rounded-2xl border border-white/10 bg-ink-900/70 p-3 sm:p-4">
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px_160px]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по названию или адресу..." className="pl-9" />
            </label>
            <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className="input">
              <option value="all">Все статусы</option>
              <option value="trial">Пробный период</option>
              <option value="active">Оплачен</option>
              <option value="expired">Срок истёк</option>
              <option value="unpaid">Ожидает оплаты</option>
              <option value="blocked">Заблокирован</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="input">
              <option value="newest">Сначала новые</option>
              <option value="oldest">Сначала старые</option>
              <option value="name">По названию</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-200">
              <input type="checkbox" checked={allVisibleSelected} onChange={toggleVisible} className="h-4 w-4 accent-amber-400" />
              Выбрать все показанные ({visibleShops.length})
            </label>
            <div className="flex items-center gap-2">
              <span className="text-xs text-ink-400">Выбрано: {selected.length}</span>
              <Button size="sm" variant="danger" loading={deleting} disabled={!selected.length || deleting} onClick={deleteSelected} icon={<Trash2 className="h-3.5 w-3.5" />}>
                {deleting && deleteProgress ? `Удаление ${deleteProgress.done}/${deleteProgress.total}` : "Удалить выбранные"}
              </Button>
            </div>
          </div>
          {selected.length > 0 && (
            <button type="button" onClick={() => setSelected([])} className="text-xs text-ink-400 underline underline-offset-2 hover:text-white">
              Снять выделение
            </button>
          )}
        </div>
      )}

      {!shops && !err && <div className="grid place-items-center py-20"><Spinner className="text-gold" /></div>}

      {shops && shops.length === 0 && (
        <Empty
          icon={<Store className="h-7 w-7" />}
          title="У вас пока нет магазина"
          text={user.trial_used ? "Выберите шаблон и оформите аренду." : "Создайте первый магазин — 7 дней бесплатно, без привязки карты."}
          action={<Link href="/panel/new"><Button variant="gold" icon={<Sparkles className="h-4 w-4" />}>Создать магазин</Button></Link>}
        />
      )}

      {shops && shops.length > 0 && visibleShops.length === 0 && (
        <Empty icon={<Search className="h-7 w-7" />} title="Ничего не найдено" text="Измените поисковый запрос или фильтр." />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleShops.map((s) => {
          const tpl = TEMPLATES.find((t) => t.key === s.template);
          return (
            <Card key={s.id} className={`overflow-hidden transition ${selected.includes(s.id) ? "border-gold/50" : ""}`}>
              <div className="flex items-center justify-between border-b border-white/5 px-4 py-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-300">
                  <input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggleOne(s.id)} className="h-4 w-4 accent-amber-400" />
                  Выбрать
                </label>
                <span className="text-[11px] text-ink-500">ID #{s.id}</span>
              </div>
              <Link href={`/panel/shop/${s.id}`} className="block">
                <div className="relative h-24 overflow-hidden" style={{ background: `radial-gradient(circle at 80% 0%, ${s.primary || "#F5A524"}66, transparent 60%), #0B0B0E` }}>
                  <div className="absolute bottom-3 left-4 flex items-center gap-3">
                    {s.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mediaUrl(s.logo)} alt="" className="h-11 w-11 rounded-xl bg-black/40 object-contain" />
                    ) : (
                      <span className="grid h-11 w-11 place-items-center rounded-xl text-lg font-black text-black" style={{ background: s.primary || "#F5A524" }}>
                        {s.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <div className="text-lg font-bold leading-tight">{s.name}</div>
                      <div className="text-xs text-ink-300">{tpl?.emoji} {tpl?.name} · /shop/{s.slug}</div>
                    </div>
                  </div>
                </div>
              </Link>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="flex flex-col gap-1">
                  <StatusBadge status={s.status} />
                  <span className="text-xs text-ink-400">до {formatDate(s.status.expires_at)}</span>
                </div>
                <div className="flex gap-2">
                  <a href={`/shop/${s.slug}`} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" icon={<ExternalLink className="h-3.5 w-3.5" />}>Сайт</Button>
                  </a>
                  <Link href={`/panel/shop/${s.id}`}>
                    <Button size="sm" variant="gold">Управлять</Button>
                  </Link>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {shops && shops.length > 0 && (
        <p className="mt-8 text-center text-xs text-ink-500">
          Доступно шаблонов: {TEMPLATES.length}. Каждый магазин редактируется независимо.
        </p>
      )}
    </PanelShell>
  );
}
