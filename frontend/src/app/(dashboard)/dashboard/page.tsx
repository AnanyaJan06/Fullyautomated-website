'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence } from 'motion/react';
import { ApiError } from '@/lib/api';
import { AUTH_CHANGE_EVENT, authService } from '@/services/auth.service';
import { adminService } from '@/services/admin.service';
import { partService } from '@/services/part.service';
import { AdminPartForm } from '@/components/admin/AdminPartForm';
import type { AdminOrderFilters, AdminOverview, AdminOrderStatus, AdminRecentOrder, DatabasePart, User } from '@/types';

type AccessState = 'loading' | 'allowed' | 'forbidden' | 'error';

export default function DashboardPage() {
  const router = useRouter();
  const [access, setAccess] = useState<AccessState>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [orders, setOrders] = useState<AdminRecentOrder[]>([]);
  const [orderFilters, setOrderFilters] = useState<AdminOrderFilters>({ search: '', status: '', from: '', to: '' });
  const [orderPage, setOrderPage] = useState(1);
  const [orderTotal, setOrderTotal] = useState(0);
  const [orderTotalPages, setOrderTotalPages] = useState(0);
  const [orderHasNextPage, setOrderHasNextPage] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [activeSection, setActiveSection] = useState<'orders' | 'catalogue'>('orders');
  const [catalogue, setCatalogue] = useState<DatabasePart[]>([]);
  const [catalogueCount, setCatalogueCount] = useState<number | null>(null);
  const [cataloguePage, setCataloguePage] = useState(1);
  const [catalogueHasNextPage, setCatalogueHasNextPage] = useState(false);
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [catalogueError, setCatalogueError] = useState('');
  const [partFormOpen, setPartFormOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<DatabasePart | null>(null);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const orderRequestId = useRef(0);
  const catalogueLoaded = useRef(false);
  const catalogueRequestInFlight = useRef(false);

  const loadCataloguePage = useCallback(async (page: number) => {
    if (catalogueRequestInFlight.current) return;
    catalogueRequestInFlight.current = true;
    setCatalogueLoading(true);
    setCatalogueError('');
    try {
      const response = await partService.searchParts({ page, limit: 24, sort: 'newest' });
      setCatalogue(response.data.parts);
      setCatalogueCount(response.data.totalInCollection);
      setCataloguePage(page);
      setCatalogueHasNextPage(response.data.pagination.hasNextPage);
      if (page === 1) catalogueLoaded.current = true;
    } catch (cause) {
      setCatalogueError(cause instanceof Error ? cause.message : 'Unable to load catalogue.');
    } finally {
      catalogueRequestInFlight.current = false;
      setCatalogueLoading(false);
    }
  }, []);

  const showCatalogue = useCallback(() => {
    setActiveSection('catalogue');
    if (!catalogueLoaded.current) void loadCataloguePage(1);
  }, [loadCataloguePage]);

  async function handlePartSaved() {
    setPartFormOpen(false);
    setEditingPart(null);
    setActiveSection('catalogue');
    catalogueLoaded.current = false;
    await loadCataloguePage(1);
  }

  async function loadOrders(page = 1, filters: AdminOrderFilters = orderFilters) {
    const currentRequest = ++orderRequestId.current;
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const response = await adminService.getOrders({ ...filters, page, limit: 20 });
      if (currentRequest !== orderRequestId.current) return;
      setOrders(response.data.orders);
      setOrderPage(response.data.pagination.page);
      setOrderTotal(response.data.pagination.total);
      setOrderTotalPages(response.data.pagination.totalPages);
      setOrderHasNextPage(response.data.pagination.hasNextPage);
    } catch (cause) {
      if (currentRequest !== orderRequestId.current) return;
      setOrdersError(cause instanceof Error ? cause.message : 'Unable to load orders.');
    } finally {
      if (currentRequest === orderRequestId.current) setOrdersLoading(false);
    }
  }

  const verifyAccess = useCallback(async () => {
    const currentRequest = ++requestId.current;
    const token = authService.getToken();
    if (!token) {
      router.replace('/login?next=%2Fdashboard');
      return;
    }

    setAccess('loading');
    setError('');
    setOverview(null);
    try {
      const response = await authService.getMe();
      if (currentRequest !== requestId.current) return;
      setUser(response.data.user);
      if (response.data.user.role !== 'admin') {
        setAccess('forbidden');
        return;
      }

      const [overviewResponse, ordersResponse] = await Promise.all([
        adminService.getOverview(),
        adminService.getOrders({ page: 1, limit: 20 }),
      ]);
      if (currentRequest !== requestId.current) return;
      setOverview(overviewResponse.data);
      setOrders(ordersResponse.data.orders);
      setOrderPage(ordersResponse.data.pagination.page);
      setOrderTotal(ordersResponse.data.pagination.total);
      setOrderTotalPages(ordersResponse.data.pagination.totalPages);
      setOrderHasNextPage(ordersResponse.data.pagination.hasNextPage);
      setAccess('allowed');
    } catch (cause) {
      if (currentRequest !== requestId.current) return;
      if (cause instanceof ApiError && cause.status === 401) {
        authService.clearSession();
        router.replace('/login?next=%2Fdashboard');
        return;
      }
      if (cause instanceof ApiError && cause.status === 403) {
        setAccess('forbidden');
        return;
      }
      setError(cause instanceof Error ? cause.message : 'Unable to verify your account access.');
      setAccess('error');
    }
  }, [router]);

  useEffect(() => {
    void verifyAccess();
    const handleSessionChange = () => void verifyAccess();
    window.addEventListener(AUTH_CHANGE_EVENT, handleSessionChange);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, handleSessionChange);
  }, [verifyAccess]);

  if (access === 'loading') {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-[1440px] items-center justify-center px-4 py-12">
        <div role="status" className="w-full max-w-5xl animate-pulse space-y-5">
          <div className="h-8 w-64 rounded-lg bg-neutral-200" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-28 rounded-2xl bg-neutral-200" />)}</div>
          <div className="h-72 rounded-2xl bg-neutral-200" />
          <span className="sr-only">Loading administrator overview…</span>
        </div>
      </main>
    );
  }

  if (access === 'error') {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-[1440px] items-center justify-center px-4 py-12">
        <section className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <h1 className="text-xl font-black text-neutral-950">Could not verify access</h1>
          <p role="alert" className="mt-2 text-sm leading-6 text-neutral-600">{error}</p>
          <button type="button" onClick={() => void verifyAccess()} className="mt-5 rounded-lg bg-[#facc15] px-5 py-2.5 text-sm font-extrabold text-neutral-950 hover:bg-[#eab308]">Try again</button>
        </section>
      </main>
    );
  }

  if (access === 'forbidden') {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-[1440px] items-center justify-center px-4 py-12">
        <section className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-xl" aria-hidden="true">!</div>
          <h1 className="mt-4 text-xl font-black text-neutral-950">Administrator access required</h1>
          <p className="mt-2 text-sm leading-6 text-neutral-600">{user?.fullName ? `You’re signed in as ${user.fullName}. ` : ''}This area is only available to authorized administrators.</p>
          <Link href="/" className="mt-5 inline-flex rounded-lg bg-neutral-950 px-5 py-2.5 text-sm font-bold text-white hover:bg-neutral-800">Return to store</Link>
        </section>
      </main>
    );
  }

  if (!overview) return null;

  const metrics = overview.metrics;
  const cards = [
    { id: 'orders' as const, label: 'Orders', value: metrics.totalOrders.toLocaleString(), detail: `${metrics.ordersNeedingProcessing.toLocaleString()} need processing`, mark: 'ORD', color: 'bg-[#fff4bd] text-[#725800]' },
    { id: 'catalogue' as const, label: 'Catalogue', value: catalogueCount === null ? 'View' : catalogueCount.toLocaleString(), detail: 'Parts listed in your store', mark: 'CAT', color: 'bg-neutral-100 text-neutral-700' },
  ];

  return (
    <main className="min-h-[75vh] bg-neutral-50">
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <header className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-neutral-500">Administrator workspace</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-950 sm:text-3xl">Overview</h1>
            <p className="mt-2 text-sm text-neutral-600">Welcome back{user?.fullName ? `, ${user.fullName.split(' ')[0]}` : ''}. Here’s what’s happening with your store.</p>
          </div>
          <p className="text-xs font-medium text-neutral-500">Updated just now</p>
        </header>

        <section aria-label="Dashboard sections" className="grid gap-4 sm:grid-cols-2">
          {cards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => card.id === 'orders' ? setActiveSection('orders') : void showCatalogue()}
              aria-pressed={activeSection === card.id}
              className={`relative overflow-hidden rounded-2xl border bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${activeSection === card.id ? 'border-[#eab308] ring-1 ring-[#eab308] shadow-amber-100' : 'border-neutral-200'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-neutral-600">{card.label}</p>
                  <p className="mt-3 text-2xl font-black tracking-tight text-neutral-950">{card.value}</p>
                </div>
                <span className={`flex h-10 min-w-10 items-center justify-center rounded-xl px-2 text-[10px] font-black tracking-wide ${card.color}`} aria-hidden="true">{card.mark}</span>
              </div>
              <p className="mt-3 text-xs text-neutral-500">{card.detail}</p>
            </button>
          ))}
        </section>

        {activeSection === 'orders' ? <section className="mt-7 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm" aria-labelledby="recent-orders-heading">
          <header className="border-b border-neutral-200 bg-gradient-to-br from-white via-white to-amber-50/60 px-5 py-5 sm:px-6 sm:py-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8a6b00]">Order management</p>
                <h2 id="recent-orders-heading" className="mt-1 text-lg font-black tracking-tight text-neutral-950">Orders</h2>
              </div>
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 shadow-sm">
                {orderTotal.toLocaleString()} {orderTotal === 1 ? 'match' : 'matches'}
              </span>
            </div>
          <form
            aria-label="Filter orders"
            onSubmit={(event) => { event.preventDefault(); void loadOrders(1); }}
            className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_minmax(140px,0.8fr)_minmax(135px,0.75fr)_minmax(135px,0.75fr)_auto]"
          >
            <label className="text-[11px] font-extrabold uppercase tracking-wide text-neutral-500">
              Search orders
              <input
                type="search"
                maxLength={100}
                value={orderFilters.search}
                onChange={(event) => setOrderFilters((current) => ({ ...current, search: event.target.value }))}
                placeholder="Order number, customer, or email"
                className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-normal normal-case tracking-normal text-neutral-900 shadow-sm outline-none transition placeholder:text-neutral-400 focus:border-[#eab308] focus:ring-4 focus:ring-amber-100"
              />
            </label>
            <label className="text-[11px] font-extrabold uppercase tracking-wide text-neutral-500">
              Status
              <select
                value={orderFilters.status || ''}
                onChange={(event) => setOrderFilters((current) => ({ ...current, status: event.target.value as AdminOrderStatus | '' }))}
                className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-neutral-900 shadow-sm outline-none transition focus:border-[#eab308] focus:ring-4 focus:ring-amber-100"
              >
                <option value="">All statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </label>
            <label className="text-[11px] font-extrabold uppercase tracking-wide text-neutral-500">From (UTC)<input type="date" value={orderFilters.from} onChange={(event) => setOrderFilters((current) => ({ ...current, from: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-2.5 py-2.5 text-xs font-medium normal-case tracking-normal text-neutral-900 shadow-sm outline-none transition focus:border-[#eab308] focus:ring-4 focus:ring-amber-100" /></label>
            <label className="text-[11px] font-extrabold uppercase tracking-wide text-neutral-500">To (UTC)<input type="date" value={orderFilters.to} onChange={(event) => setOrderFilters((current) => ({ ...current, to: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-2.5 py-2.5 text-xs font-medium normal-case tracking-normal text-neutral-900 shadow-sm outline-none transition focus:border-[#eab308] focus:ring-4 focus:ring-amber-100" /></label>
            <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-1">
              <button type="submit" disabled={ordersLoading} className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#facc15] px-4 py-2.5 text-xs font-extrabold text-neutral-950 shadow-sm transition hover:bg-[#eab308] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 xl:flex-none">{ordersLoading && <span aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-950/30 border-t-neutral-950" />}{ordersLoading ? 'Loading' : 'Apply'}</button>
              <button type="button" disabled={ordersLoading} onClick={() => { const cleared: AdminOrderFilters = { search: '', status: '', from: '', to: '' }; setOrderFilters(cleared); void loadOrders(1, cleared); }} className="min-h-[42px] rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-bold text-neutral-700 shadow-sm transition hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-60">Clear</button>
            </div>
          </form>
          </header>
          {ordersError ? (
            <div className="px-5 py-12 text-center">
              <p role="alert" className="text-sm text-red-700">{ordersError}</p>
              <button type="button" onClick={() => void loadOrders(orderPage)} className="mt-3 text-sm font-bold text-neutral-900 underline">Try again</button>
            </div>
          ) : ordersLoading ? (
            <div role="status" className="px-5 py-14 text-center text-sm text-neutral-500">Loading orders…</div>
          ) : orders.length === 0 ? (
            <div className="px-5 py-14 text-center sm:px-6">
              <p className="text-sm font-bold text-neutral-800">No matching orders</p>
              <p className="mt-1 text-sm text-neutral-500">Try adjusting the search, status, or date range.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left">
                <thead className="bg-[#fff9db] text-[11px] font-bold uppercase tracking-wider text-neutral-600">
                  <tr>
                    <th scope="col" className="px-6 py-3">Order</th>
                    <th scope="col" className="px-6 py-3">Customer</th>
                    <th scope="col" className="px-6 py-3">Date</th>
                    <th scope="col" className="px-6 py-3">Status</th>
                    <th scope="col" className="px-6 py-3 text-right">Order value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {orders.map((order) => (
                    <tr key={order.orderNumber} className="transition-colors hover:bg-amber-50/50">
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-extrabold text-neutral-900">{order.orderNumber}</td>
                      <td className="px-6 py-4">
                        <p className="whitespace-nowrap text-sm font-semibold text-neutral-800">{order.customerName}</p>
                        <p className="mt-0.5 whitespace-nowrap text-xs text-neutral-500">{order.customerEmail}</p>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-neutral-600">{formatDate(order.createdAt)}</td>
                      <td className="whitespace-nowrap px-6 py-4"><OrderStatusBadge status={order.status} /></td>
                      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-bold text-neutral-900">{formatCurrency(order.orderValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!ordersLoading && !ordersError && orderTotalPages > 1 && (
            <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <span className="text-xs text-neutral-500">Showing {(orderPage - 1) * 20 + 1}–{Math.min(orderPage * 20, orderTotal)} of {orderTotal.toLocaleString()} orders</span>
              <div className="flex gap-2">
                <button type="button" disabled={orderPage <= 1} onClick={() => void loadOrders(orderPage - 1)} className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-bold text-neutral-700 transition hover:border-amber-300 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
                <span className="px-2 py-2 text-xs font-semibold text-neutral-600">Page {orderPage} of {orderTotalPages}</span>
                <button type="button" disabled={!orderHasNextPage} onClick={() => void loadOrders(orderPage + 1)} className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-bold text-neutral-700 transition hover:border-amber-300 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
          <p className="border-t border-neutral-100 px-5 py-3 text-[11px] leading-5 text-neutral-500 sm:px-6">Order value is the stored order total and does not indicate payment settlement.</p>
        </section> : <section className="mt-7 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm" aria-labelledby="catalogue-heading">
          <div className="flex flex-col gap-3 border-b border-neutral-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 id="catalogue-heading" className="text-base font-extrabold text-neutral-950">Catalogue</h2>
              <p className="mt-1 text-xs text-neutral-500">{catalogueCount === null ? 'Parts available in your store.' : `${catalogueCount.toLocaleString()} parts in your store.`}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {catalogueCount !== null && <span className="text-xs font-semibold text-neutral-500">Showing {catalogue.length} · Page {cataloguePage}</span>}
              <button type="button" onClick={() => { setEditingPart(null); setPartFormOpen(true); }} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#facc15] px-4 py-2.5 text-xs font-extrabold text-neutral-950 transition hover:bg-[#eab308] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2">
                <span aria-hidden="true" className="text-base leading-none">+</span> Add part
              </button>
            </div>
          </div>
          {catalogueLoading ? (
            <div role="status" className="px-5 py-14 text-center text-sm text-neutral-500">Loading catalogue…</div>
          ) : catalogueError ? (
            <div className="px-5 py-12 text-center">
              <p role="alert" className="text-sm text-red-700">{catalogueError}</p>
              <button type="button" onClick={() => { catalogueLoaded.current = false; void showCatalogue(); }} className="mt-3 text-sm font-bold text-neutral-900 underline">Try again</button>
            </div>
          ) : catalogue.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <p className="text-sm font-bold text-neutral-800">No catalogue items yet</p>
              <p className="mt-1 text-sm text-neutral-500">Parts added to your store will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left">
                <thead className="bg-neutral-50 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th scope="col" className="px-6 py-3">Part</th>
                    <th scope="col" className="px-6 py-3">Vehicle</th>
                    <th scope="col" className="px-6 py-3">Year</th>
                    <th scope="col" className="px-6 py-3">Condition</th>
                    <th scope="col" className="px-6 py-3 text-right">Price</th>
                    <th scope="col" className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {catalogue.map((part) => (
                    <tr key={part.id} className="transition hover:bg-neutral-50">
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-neutral-900">{part.part}</p>
                        <p className="mt-0.5 text-xs capitalize text-neutral-500">{part.partType || 'Part'}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-neutral-700">{part.make} {part.model}</td>
                      <td className="px-6 py-4 text-sm text-neutral-700">{part.year}</td>
                      <td className="px-6 py-4 text-sm capitalize text-neutral-700">{part.condition}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-bold text-neutral-900">{formatCurrency(part.price)}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-right"><button type="button" onClick={() => { setEditingPart(part); setPartFormOpen(true); }} aria-label={`Edit ${part.part}`} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">Edit</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!catalogueLoading && !catalogueError && catalogueCount !== null && catalogueCount > 24 && (
            <div className="flex items-center justify-between border-t border-neutral-100 px-5 py-3 sm:px-6">
              <span className="text-xs text-neutral-500">Page {cataloguePage} of {Math.ceil(catalogueCount / 24)}</span>
              <div className="flex gap-2">
                <button type="button" disabled={cataloguePage === 1} onClick={() => void loadCataloguePage(cataloguePage - 1)} className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
                <button type="button" disabled={!catalogueHasNextPage} onClick={() => void loadCataloguePage(cataloguePage + 1)} className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </section>}
      </div>
      <AnimatePresence initial={false}>
        {partFormOpen && <AdminPartForm key="admin-part-form" part={editingPart} onClose={() => setPartFormOpen(false)} onSaved={handlePartSaved} />}
      </AnimatePresence>
    </main>
  );
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(amount);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

const STATUS_CLASSES: Record<AdminOrderStatus, string> = {
  confirmed: 'bg-blue-50 text-blue-700 ring-blue-600/10',
  processing: 'bg-amber-50 text-amber-800 ring-amber-600/10',
  shipped: 'bg-violet-50 text-violet-700 ring-violet-600/10',
  delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
  cancelled: 'bg-neutral-100 text-neutral-600 ring-neutral-500/10',
};

function OrderStatusBadge({ status }: { status: AdminOrderStatus }) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${STATUS_CLASSES[status]}`}>{label}</span>;
}
