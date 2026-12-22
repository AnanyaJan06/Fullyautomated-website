'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ApiError } from '@/lib/api';
import { AUTH_CHANGE_EVENT, authService } from '@/services/auth.service';
import { adminService } from '@/services/admin.service';
import { partService } from '@/services/part.service';
import { AdminPartForm } from '@/components/admin/AdminPartForm';
import {
  IconAnalytics,
  IconCatalogue,
  IconCheckCircle,
  IconChevronLeft,
  IconChevronRight,
  IconClockAlert,
  IconCustomers,
  IconDashboard,
  IconDiscounts,
  IconDollar,
  IconEdit,
  IconExternalLink,
  IconImage,
  IconInventory,
  IconLogOut,
  IconMail,
  IconOrders,
  IconPayments,
  IconPlus,
  IconRefresh,
  IconReturns,
  IconSearch,
  IconSettings,
  IconShield,
} from '@/components/admin/AdminIcons';
import type {
  AdminOrderFilters,
  AdminOrderStatus,
  AdminOverview,
  AdminRecentOrder,
  DatabasePart,
  PartCondition,
  User,
} from '@/types';

type AccessState = 'loading' | 'allowed' | 'forbidden' | 'error';

const STATUS_META: Record<
  AdminOrderStatus,
  { label: string; badge: string; dot: string; bar: string; activePill: string }
> = {
  confirmed: {
    label: 'Confirmed',
    badge: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    dot: 'bg-sky-500',
    bar: 'bg-sky-500',
    activePill: 'border-sky-500 bg-sky-50 text-sky-900',
  },
  processing: {
    label: 'Processing',
    badge: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    dot: 'bg-[#eab308]',
    bar: 'bg-[#facc15]',
    activePill: 'border-[#eab308] bg-amber-50 text-amber-950',
  },
  shipped: {
    label: 'Shipped',
    badge: 'bg-violet-50 text-violet-700 ring-violet-600/20',
    dot: 'bg-violet-500',
    bar: 'bg-violet-500',
    activePill: 'border-violet-500 bg-violet-50 text-violet-900',
  },
  delivered: {
    label: 'Delivered',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-500',
    activePill: 'border-emerald-500 bg-emerald-50 text-emerald-900',
  },
  cancelled: {
    label: 'Cancelled',
    badge: 'bg-neutral-100 text-neutral-600 ring-neutral-500/20',
    dot: 'bg-neutral-400',
    bar: 'bg-neutral-400',
    activePill: 'border-neutral-500 bg-neutral-100 text-neutral-900',
  },
};

const CONDITION_CLASSES: Record<PartCondition, string> = {
  new: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  refurbished: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  used: 'bg-neutral-100 text-neutral-700 ring-neutral-500/20',
};

const EASE_CURVE: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

export default function DashboardPage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [access, setAccess] = useState<AccessState>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [orders, setOrders] = useState<AdminRecentOrder[]>([]);
  const [orderFilters, setOrderFilters] = useState<AdminOrderFilters>({
    search: '',
    status: '',
    from: '',
    to: '',
  });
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
  const [isRefreshing, setIsRefreshing] = useState(false);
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

  async function handleRefreshWorkspace() {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const overviewResponse = await adminService.getOverview();
      setOverview(overviewResponse.data);
      if (activeSection === 'orders') {
        await loadOrders(orderPage, orderFilters);
      } else {
        catalogueLoaded.current = false;
        await loadCataloguePage(cataloguePage);
      }
    } catch {
      // Errors are surfaced by individual loaders when applicable
    } finally {
      setIsRefreshing(false);
    }
  }

  function handleQuickStatusFilter(status: AdminOrderStatus | '') {
    const nextStatus = orderFilters.status === status ? '' : status;
    const nextFilters: AdminOrderFilters = { ...orderFilters, status: nextStatus };
    setOrderFilters(nextFilters);
    setActiveSection('orders');
    void loadOrders(1, nextFilters);
  }

  function handleSignOut() {
    authService.clearSession();
    router.replace('/login');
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
      <main className="min-h-screen bg-[#f5f5f4]">
        <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[272px] lg:flex-col lg:bg-neutral-950 lg:p-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/10 animate-pulse" />
            <div className="space-y-2">
              <div className="h-3.5 w-28 rounded bg-white/15 animate-pulse" />
              <div className="h-2.5 w-20 rounded bg-white/10 animate-pulse" />
            </div>
          </div>
          <div className="mt-10 space-y-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="h-10 rounded-xl bg-white/[0.06] animate-pulse" />
            ))}
          </div>
        </div>
        <div role="status" className="lg:ml-[272px]">
          <div className="h-[72px] border-b border-neutral-200 bg-white px-6" />
          <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-8 sm:px-6 xl:px-10">
            <div className="h-10 w-64 rounded-xl skeleton-shimmer" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="h-36 rounded-2xl border border-neutral-200 bg-white p-5">
                  <div className="h-4 w-24 rounded skeleton-shimmer" />
                  <div className="mt-5 h-8 w-32 rounded skeleton-shimmer" />
                  <div className="mt-4 h-3 w-40 rounded skeleton-shimmer" />
                </div>
              ))}
            </div>
            <div className="h-28 rounded-2xl border border-neutral-200 bg-white p-5">
              <div className="h-full w-full rounded-xl skeleton-shimmer" />
            </div>
            <div className="h-96 rounded-2xl border border-neutral-200 bg-white p-6">
              <div className="h-full w-full rounded-xl skeleton-shimmer" />
            </div>
          </div>
          <span className="sr-only">Loading administrator workspace…</span>
        </div>
      </main>
    );
  }

  if (access === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f4] px-4 py-12">
        <section className="w-full max-w-md overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-xl">
          <div className="bg-neutral-950 px-6 py-5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#facc15] text-base font-black text-neutral-950">
                A
              </span>
              <span className="text-lg font-extrabold tracking-tight">
                Automobilic<span className="text-[#facc15]">.</span>
              </span>
            </div>
          </div>
          <div className="p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-200">
              <IconClockAlert className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-black tracking-tight text-neutral-950">
              Could not verify access
            </h1>
            <p role="alert" className="mt-2 text-sm leading-6 text-neutral-600">
              {error}
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => void verifyAccess()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#facc15] px-5 py-2.5 text-sm font-extrabold text-neutral-950 shadow-sm transition hover:bg-[#eab308]"
              >
                <IconRefresh className="h-4 w-4" />
                Try again
              </button>
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-sm font-bold text-neutral-700 transition hover:bg-neutral-50"
              >
                Back to store
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (access === 'forbidden') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f4] px-4 py-12">
        <section className="w-full max-w-md overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-xl">
          <div className="bg-neutral-950 px-6 py-5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#facc15] text-base font-black text-neutral-950">
                A
              </span>
              <span className="text-lg font-extrabold tracking-tight">
                Automobilic<span className="text-[#facc15]">.</span>
              </span>
            </div>
          </div>
          <div className="p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-[#a88100] ring-1 ring-amber-200">
              <IconShield className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-black tracking-tight text-neutral-950">
              Administrator access required
            </h1>
            <p className="mt-2 text-sm leading-6 text-neutral-600">
              {user?.fullName ? `You’re signed in as ${user.fullName}. ` : ''}
              This workspace is reserved for authorized Automobilic store administrators.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-neutral-800"
            >
              Return to store
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!overview) return null;

  const metrics = overview.metrics;
  const activeOrdersCount = Math.max(0, metrics.totalOrders - metrics.cancelledOrders);
  const averageOrderValue =
    activeOrdersCount > 0 ? metrics.orderValueExcludingCancelled / activeOrdersCount : 0;
  const deliveryRate =
    activeOrdersCount > 0 ? Math.round((metrics.deliveredOrders / activeOrdersCount) * 100) : 0;

  const hasActiveFilters = Boolean(
    orderFilters.search?.trim() || orderFilters.status || orderFilters.from || orderFilters.to
  );

  const kpiCards = [
    {
      label: 'Total Orders',
      value: metrics.totalOrders.toLocaleString(),
      sublabel: `${activeOrdersCount.toLocaleString()} active · ${metrics.cancelledOrders.toLocaleString()} cancelled`,
      icon: <IconOrders className="h-5 w-5" />,
      iconStyle: 'bg-neutral-950 text-[#facc15]',
      accentBar: 'from-neutral-900 to-neutral-700',
    },
    {
      label: 'Needs Attention',
      value: metrics.ordersNeedingProcessing.toLocaleString(),
      sublabel: `${metrics.confirmedOrders.toLocaleString()} confirmed · ${metrics.processingOrders.toLocaleString()} processing`,
      icon: <IconClockAlert className="h-5 w-5" />,
      iconStyle: 'bg-amber-100 text-[#8a6500] ring-1 ring-amber-300/70',
      accentBar: 'from-[#facc15] to-[#eab308]',
    },
    {
      label: 'Delivered Orders',
      value: metrics.deliveredOrders.toLocaleString(),
      sublabel: activeOrdersCount > 0 ? `${deliveryRate}% fulfillment completion rate` : 'Successfully completed orders',
      icon: <IconCheckCircle className="h-5 w-5" />,
      iconStyle: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
      accentBar: 'from-emerald-500 to-emerald-400',
    },
    {
      label: 'Order Value',
      value: formatCurrency(metrics.orderValueExcludingCancelled),
      sublabel: activeOrdersCount > 0 ? `Avg. ${formatCurrency(averageOrderValue)} per active order` : 'Excludes cancelled orders',
      icon: <IconDollar className="h-5 w-5" />,
      iconStyle: 'bg-[#facc15] text-neutral-950 shadow-sm shadow-amber-200/80',
      accentBar: 'from-[#eab308] to-[#facc15]',
    },
  ];

  const pipelineSegments: { status: AdminOrderStatus; count: number }[] = [
    { status: 'confirmed', count: metrics.confirmedOrders },
    { status: 'processing', count: metrics.processingOrders },
    { status: 'shipped', count: metrics.shippedOrders },
    { status: 'delivered', count: metrics.deliveredOrders },
    { status: 'cancelled', count: metrics.cancelledOrders },
  ];

  const userInitials = getInitials(user?.fullName || 'Admin');

  return (
    <main className="min-h-screen bg-[#f5f5f4] text-neutral-900">
      {/* Desktop Obsidian Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-white/10 bg-neutral-950 text-white lg:flex">
        <div className="relative flex h-[76px] items-center justify-between border-b border-white/10 px-5">
          <Link
            href="/"
            aria-label="Automobilic storefront"
            className="group flex min-w-0 items-center gap-3 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#facc15] text-lg font-black text-neutral-950 shadow-sm transition group-hover:bg-[#eab308]">
              A
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold leading-none tracking-tight text-white">
                Automobilic<span className="text-[#facc15]">.</span>
              </p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                Admin Console
              </p>
            </div>
          </Link>
        </div>

        <nav aria-label="Admin navigation" className="no-scrollbar flex-1 space-y-6 overflow-y-auto px-3.5 py-5">
          <SidebarGroup title="Workspace">
            <SidebarItem
              icon={<IconDashboard className="h-[18px] w-[18px]" />}
              label="Orders Overview"
              count={orderTotal || metrics.totalOrders}
              active={activeSection === 'orders'}
              onClick={() => setActiveSection('orders')}
            />
            <SidebarItem
              icon={<IconCatalogue className="h-[18px] w-[18px]" />}
              label="Parts Catalogue"
              count={catalogueCount ?? undefined}
              active={activeSection === 'catalogue'}
              onClick={() => void showCatalogue()}
            />
          </SidebarGroup>

          <SidebarGroup title="Store Insights">
            <SidebarItem icon={<IconAnalytics className="h-[18px] w-[18px]" />} label="Analytics" comingSoon />
            <SidebarItem icon={<IconCustomers className="h-[18px] w-[18px]" />} label="Customers" comingSoon />
          </SidebarGroup>

          <SidebarGroup title="Operations">
            <SidebarItem icon={<IconInventory className="h-[18px] w-[18px]" />} label="Inventory" comingSoon />
            <SidebarItem icon={<IconPayments className="h-[18px] w-[18px]" />} label="Payments" comingSoon />
            <SidebarItem icon={<IconReturns className="h-[18px] w-[18px]" />} label="Returns" comingSoon />
            <SidebarItem icon={<IconDiscounts className="h-[18px] w-[18px]" />} label="Discounts" comingSoon />
          </SidebarGroup>

          <SidebarGroup title="Configuration">
            <SidebarItem icon={<IconSettings className="h-[18px] w-[18px]" />} label="Store settings" comingSoon />
            <SidebarItem icon={<IconMail className="h-[18px] w-[18px]" />} label="Email templates" comingSoon />
            <SidebarItem icon={<IconShield className="h-[18px] w-[18px]" />} label="Access & security" comingSoon />
          </SidebarGroup>
        </nav>

        <div className="border-t border-white/10 p-4">
          <Link
            href="/"
            className="mb-3 flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-bold text-neutral-200 transition hover:border-[#facc15]/40 hover:bg-white/[0.08] hover:text-white"
          >
            <span>Open live storefront</span>
            <IconExternalLink className="h-3.5 w-3.5 text-[#facc15]" />
          </Link>
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#facc15] text-xs font-black text-neutral-950">
              {userInitials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">{user?.fullName || 'Administrator'}</p>
              <p className="mt-0.5 truncate text-[11px] text-neutral-400">
                {user?.email || 'Store administrator'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
            >
              <IconLogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="lg:ml-[272px]">
        {/* Mobile & Tablet Dark Top Navigation */}
        <div className="border-b border-white/10 bg-neutral-950 px-4 py-3.5 text-white lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              aria-label="Automobilic home"
              className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#facc15] text-sm font-black text-neutral-950">
                A
              </span>
              <div>
                <span className="block text-sm font-extrabold leading-none tracking-tight text-white">
                  Automobilic<span className="text-[#facc15]">.</span>
                </span>
                <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                  Admin Console
                </span>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingPart(null);
                  setPartFormOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#facc15] px-3 py-1.5 text-xs font-extrabold text-neutral-950 transition hover:bg-[#eab308]"
              >
                <IconPlus className="h-3.5 w-3.5" />
                Add part
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-neutral-300 transition hover:bg-white/10 hover:text-white"
              >
                <IconLogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          <nav aria-label="Admin navigation" className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-0.5">
            <SidebarItem
              icon={<IconOrders className="h-4 w-4" />}
              label="Orders"
              count={orderTotal || metrics.totalOrders}
              active={activeSection === 'orders'}
              onClick={() => setActiveSection('orders')}
              compact
            />
            <SidebarItem
              icon={<IconCatalogue className="h-4 w-4" />}
              label="Catalogue"
              count={catalogueCount ?? undefined}
              active={activeSection === 'catalogue'}
              onClick={() => void showCatalogue()}
              compact
            />
            <SidebarItem icon={<IconAnalytics className="h-4 w-4" />} label="Analytics" comingSoon compact />
            <SidebarItem icon={<IconPayments className="h-4 w-4" />} label="Payments" comingSoon compact />
            <SidebarItem icon={<IconSettings className="h-4 w-4" />} label="Settings" comingSoon compact />
          </nav>
        </div>

        {/* Sticky Desktop Top Bar */}
        <header className="sticky top-0 z-20 hidden h-[76px] items-center justify-between border-b border-neutral-200/80 bg-white/90 px-6 backdrop-blur-md lg:flex xl:px-10">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.14)]" />
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500">
              <span>Automobilic Admin</span>
              <span aria-hidden="true" className="text-neutral-300">/</span>
              <span className="font-bold text-neutral-900">
                {activeSection === 'orders' ? 'Orders Overview' : 'Parts Catalogue'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleRefreshWorkspace()}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-700 shadow-sm transition hover:border-neutral-300 hover:bg-neutral-50 disabled:cursor-wait disabled:opacity-60"
            >
              <IconRefresh className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing…' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingPart(null);
                setPartFormOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#facc15] px-4 py-2 text-xs font-extrabold text-neutral-950 shadow-sm transition hover:bg-[#eab308] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
            >
              <IconPlus className="h-4 w-4" />
              Add New Part
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 xl:px-10">
          {/* Executive Hero Banner */}
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.4, ease: EASE_CURVE }}
            className="relative overflow-hidden rounded-3xl bg-neutral-950 px-6 py-6 text-white shadow-lg sm:px-8 sm:py-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.65) 1px, transparent 0)',
                backgroundSize: '22px 22px',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#facc15]/15 blur-3xl"
            />
            <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#facc15]">
                  <span className="h-1.5 w-6 rounded-full bg-[#facc15]" />
                  Store Command Center
                </div>
                <h1 className="mt-2.5 text-2xl font-black tracking-tight text-white sm:text-3xl">
                  Welcome back{user?.fullName ? `, ${user.fullName.split(' ')[0]}` : ''}
                </h1>
                <p className="mt-1.5 text-sm leading-6 text-neutral-300">
                  Track order fulfillment, inspect revenue totals, and keep your engine &amp; transmission catalogue accurate.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.06] p-1">
                  <button
                    type="button"
                    onClick={() => setActiveSection('orders')}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                      activeSection === 'orders'
                        ? 'bg-[#facc15] text-neutral-950 shadow-sm'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    <IconOrders className="h-3.5 w-3.5" />
                    Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => void showCatalogue()}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                      activeSection === 'catalogue'
                        ? 'bg-[#facc15] text-neutral-950 shadow-sm'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    <IconCatalogue className="h-3.5 w-3.5" />
                    Catalogue
                  </button>
                </div>

                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-bold text-white transition hover:border-[#facc15]/50 hover:bg-white/10 lg:hidden"
                >
                  Storefront
                  <IconExternalLink className="h-3.5 w-3.5 text-[#facc15]" />
                </Link>
              </div>
            </div>
          </motion.section>

          {/* KPI Metric Cards */}
          <section
            aria-label="Store overview metrics"
            className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {kpiCards.map((card, index) => (
              <motion.article
                key={card.label}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.35,
                  delay: reduceMotion ? 0 : index * 0.05,
                  ease: EASE_CURVE,
                }}
                className="group relative overflow-hidden rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md"
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${card.accentBar}`}
                />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-neutral-500">
                      {card.label}
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-neutral-950 tabular-nums">
                      {card.value}
                    </p>
                  </div>
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${card.iconStyle}`}
                    aria-hidden="true"
                  >
                    {card.icon}
                  </span>
                </div>
                <p className="mt-4 border-t border-neutral-100 pt-3 text-xs font-medium text-neutral-500">
                  {card.sublabel}
                </p>
              </motion.article>
            ))}
          </section>

          {/* Interactive Order Fulfillment Pipeline Breakdown */}
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.4, delay: reduceMotion ? 0 : 0.16, ease: EASE_CURVE }}
            aria-label="Order fulfillment breakdown"
            className="mt-5 rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-black tracking-tight text-neutral-950">
                  Order Fulfillment Pipeline
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Distribution across all {metrics.totalOrders.toLocaleString()} orders — click any stage to filter the orders table.
                </p>
              </div>
              {orderFilters.status && (
                <button
                  type="button"
                  onClick={() => handleQuickStatusFilter('')}
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-bold text-neutral-700 transition hover:bg-neutral-100"
                >
                  Showing: <span className="capitalize text-neutral-950">{orderFilters.status}</span> ×
                </button>
              )}
            </div>

            {/* Segmented Progress Bar */}
            <div
              className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-100"
              role="img"
              aria-label="Order status distribution bar"
            >
              {metrics.totalOrders > 0 ? (
                pipelineSegments.map((segment) => {
                  const pct = (segment.count / metrics.totalOrders) * 100;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={segment.status}
                      style={{ width: `${pct}%` }}
                      title={`${STATUS_META[segment.status].label}: ${segment.count}`}
                      className={`${STATUS_META[segment.status].bar} transition-all duration-500 first:rounded-l-full last:rounded-r-full`}
                    />
                  );
                })
              ) : (
                <div className="h-full w-full bg-neutral-200" />
              )}
            </div>

            {/* Clickable Status Breakdown Chips */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {pipelineSegments.map((segment) => {
                const meta = STATUS_META[segment.status];
                const isSelected = activeSection === 'orders' && orderFilters.status === segment.status;
                const share =
                  metrics.totalOrders > 0
                    ? Math.round((segment.count / metrics.totalOrders) * 100)
                    : 0;
                return (
                  <button
                    key={segment.status}
                    type="button"
                    onClick={() => handleQuickStatusFilter(segment.status)}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? `${meta.activePill} shadow-sm`
                        : 'border-neutral-200/80 bg-neutral-50/70 text-neutral-700 hover:border-neutral-300 hover:bg-white'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="truncate text-xs font-bold">{meta.label}</span>
                    </div>
                    <div className="ml-2 flex shrink-0 items-baseline gap-1.5 tabular-nums">
                      <span className="text-sm font-black text-neutral-950">
                        {segment.count.toLocaleString()}
                      </span>
                      <span className="text-[10px] font-semibold text-neutral-400">{share}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.section>

          {/* Primary Workspace Panel (Orders or Catalogue) */}
          {activeSection === 'orders' ? (
            <section
              className="mt-6 overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-sm"
              aria-labelledby="recent-orders-heading"
            >
              <header className="border-b border-neutral-200/80 bg-neutral-50/70 px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-4 rounded-full bg-[#eab308]" />
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8a6500]">
                        Order Management
                      </p>
                    </div>
                    <h2
                      id="recent-orders-heading"
                      className="mt-1 text-xl font-black tracking-tight text-neutral-950"
                    >
                      Customer Orders
                    </h2>
                  </div>

                  <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-bold text-neutral-700 shadow-sm tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#eab308]" />
                    {orderTotal.toLocaleString()} {orderTotal === 1 ? 'order' : 'orders'}
                  </span>
                </div>

                {/* Filter Bar */}
                <form
                  aria-label="Filter orders"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void loadOrders(1);
                  }}
                  className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(240px,1.6fr)_minmax(150px,0.85fr)_minmax(145px,0.75fr)_minmax(145px,0.75fr)_auto]"
                >
                  <label className="block text-[11px] font-extrabold uppercase tracking-wide text-neutral-600">
                    Search orders
                    <div className="relative mt-1.5">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                      >
                        <IconSearch className="h-4 w-4" />
                      </span>
                      <input
                        type="search"
                        maxLength={100}
                        value={orderFilters.search}
                        onChange={(event) =>
                          setOrderFilters((current) => ({ ...current, search: event.target.value }))
                        }
                        placeholder="Order #, customer name, or email"
                        className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-10 pr-3.5 text-sm font-normal normal-case tracking-normal text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-4 focus:ring-[#facc15]/25"
                      />
                    </div>
                  </label>

                  <label className="block text-[11px] font-extrabold uppercase tracking-wide text-neutral-600">
                    Status
                    <select
                      value={orderFilters.status || ''}
                      onChange={(event) =>
                        setOrderFilters((current) => ({
                          ...current,
                          status: event.target.value as AdminOrderStatus | '',
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-medium normal-case tracking-normal text-neutral-900 outline-none transition focus:border-neutral-900 focus:ring-4 focus:ring-[#facc15]/25"
                    >
                      <option value="">All statuses</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </label>

                  <label className="block text-[11px] font-extrabold uppercase tracking-wide text-neutral-600">
                    From (UTC)
                    <input
                      type="date"
                      value={orderFilters.from}
                      onChange={(event) =>
                        setOrderFilters((current) => ({ ...current, from: event.target.value }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-xs font-medium normal-case tracking-normal text-neutral-900 outline-none transition focus:border-neutral-900 focus:ring-4 focus:ring-[#facc15]/25"
                    />
                  </label>

                  <label className="block text-[11px] font-extrabold uppercase tracking-wide text-neutral-600">
                    To (UTC)
                    <input
                      type="date"
                      value={orderFilters.to}
                      onChange={(event) =>
                        setOrderFilters((current) => ({ ...current, to: event.target.value }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-xs font-medium normal-case tracking-normal text-neutral-900 outline-none transition focus:border-neutral-900 focus:ring-4 focus:ring-[#facc15]/25"
                    />
                  </label>

                  <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-1">
                    <button
                      type="submit"
                      disabled={ordersLoading}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 xl:flex-none"
                    >
                      {ordersLoading && (
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-[#facc15]"
                        />
                      )}
                      {ordersLoading ? 'Filtering' : 'Apply'}
                    </button>
                    <button
                      type="button"
                      disabled={ordersLoading || !hasActiveFilters}
                      onClick={() => {
                        const cleared: AdminOrderFilters = {
                          search: '',
                          status: '',
                          from: '',
                          to: '',
                        };
                        setOrderFilters(cleared);
                        void loadOrders(1, cleared);
                      }}
                      className="min-h-[42px] rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-bold text-neutral-700 transition hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              </header>

              {ordersError ? (
                <div className="px-6 py-14 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-200">
                    <IconClockAlert className="h-5 w-5" />
                  </div>
                  <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
                    {ordersError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadOrders(orderPage)}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-4 py-2 text-xs font-bold text-white transition hover:bg-neutral-800"
                  >
                    <IconRefresh className="h-3.5 w-3.5" />
                    Try again
                  </button>
                </div>
              ) : ordersLoading ? (
                <TableSkeletonRows columns={5} rows={6} label="Loading orders…" />
              ) : orders.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
                    <IconOrders className="h-6 w-6" />
                  </div>
                  <p className="mt-4 text-base font-extrabold text-neutral-900">
                    No matching orders found
                  </p>
                  <p className="mt-1 text-sm text-neutral-500">
                    {hasActiveFilters
                      ? 'Try broadening your search, status filter, or date range.'
                      : 'Orders placed on your storefront will appear here automatically.'}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        const cleared: AdminOrderFilters = {
                          search: '',
                          status: '',
                          from: '',
                          to: '',
                        };
                        setOrderFilters(cleared);
                        void loadOrders(1, cleared);
                      }}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#facc15] px-4 py-2 text-xs font-extrabold text-neutral-950 transition hover:bg-[#eab308]"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[740px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-neutral-200/80 bg-neutral-50/90 text-[11px] font-extrabold uppercase tracking-[0.1em] text-neutral-500">
                        <th scope="col" className="px-6 py-3.5">
                          Order #
                        </th>
                        <th scope="col" className="px-6 py-3.5">
                          Customer
                        </th>
                        <th scope="col" className="px-6 py-3.5">
                          Order Date
                        </th>
                        <th scope="col" className="px-6 py-3.5">
                          Status
                        </th>
                        <th scope="col" className="px-6 py-3.5 text-right">
                          Order Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {orders.map((order) => (
                        <tr
                          key={order.orderNumber}
                          className="group transition-colors hover:bg-amber-50/40"
                        >
                          <td className="whitespace-nowrap px-6 py-4">
                            <span className="inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 font-mono text-xs font-bold text-neutral-900 group-hover:border-amber-300 group-hover:bg-white">
                              {order.orderNumber}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <span
                                aria-hidden="true"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-black text-[#facc15]"
                              >
                                {getInitials(order.customerName)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-neutral-900">
                                  {order.customerName}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-neutral-500">
                                  {order.customerEmail}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-neutral-600">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            <OrderStatusBadge status={order.status} />
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-black text-neutral-950 tabular-nums">
                            {formatCurrency(order.orderValue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {!ordersLoading && !ordersError && orderTotalPages > 1 && (
                <div className="flex flex-col gap-3 border-t border-neutral-200/80 bg-neutral-50/50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <span className="text-xs font-medium text-neutral-600 tabular-nums">
                    Showing{' '}
                    <strong className="font-bold text-neutral-900">
                      {(orderPage - 1) * 20 + 1}–{Math.min(orderPage * 20, orderTotal)}
                    </strong>{' '}
                    of <strong className="font-bold text-neutral-900">{orderTotal.toLocaleString()}</strong> orders
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={orderPage <= 1}
                      onClick={() => void loadOrders(orderPage - 1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-bold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <IconChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </button>
                    <span className="px-2 text-xs font-bold text-neutral-600 tabular-nums">
                      Page {orderPage} / {orderTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={!orderHasNextPage}
                      onClick={() => void loadOrders(orderPage + 1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-bold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <IconChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-neutral-100 bg-white px-5 py-3 text-[11px] text-neutral-500 sm:px-6">
                <span>Order total reflects the stored checkout amount and does not indicate payment settlement.</span>
              </div>
            </section>
          ) : (
            <section
              className="mt-6 overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-sm"
              aria-labelledby="catalogue-heading"
            >
              <header className="flex flex-col gap-4 border-b border-neutral-200/80 bg-neutral-50/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-4 rounded-full bg-[#eab308]" />
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8a6500]">
                      Inventory &amp; Fitment
                    </p>
                  </div>
                  <h2
                    id="catalogue-heading"
                    className="mt-1 text-xl font-black tracking-tight text-neutral-950"
                  >
                    Parts Catalogue
                  </h2>
                  <p className="mt-1 text-xs text-neutral-500">
                    {catalogueCount === null
                      ? 'Engines and transmissions available in your store.'
                      : `${catalogueCount.toLocaleString()} total parts listed across your storefront.`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {catalogueCount !== null && (
                    <span className="inline-flex items-center rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-bold text-neutral-700 shadow-sm tabular-nums">
                      Showing {catalogue.length} · Page {cataloguePage}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPart(null);
                      setPartFormOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#facc15] px-4 py-2.5 text-xs font-extrabold text-neutral-950 shadow-sm transition hover:bg-[#eab308] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                  >
                    <IconPlus className="h-4 w-4" />
                    Add part
                  </button>
                </div>
              </header>

              {catalogueLoading ? (
                <TableSkeletonRows columns={6} rows={6} label="Loading catalogue…" />
              ) : catalogueError ? (
                <div className="px-6 py-14 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-200">
                    <IconClockAlert className="h-5 w-5" />
                  </div>
                  <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
                    {catalogueError}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      catalogueLoaded.current = false;
                      void showCatalogue();
                    }}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-4 py-2 text-xs font-bold text-white transition hover:bg-neutral-800"
                  >
                    <IconRefresh className="h-3.5 w-3.5" />
                    Try again
                  </button>
                </div>
              ) : catalogue.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
                    <IconCatalogue className="h-6 w-6" />
                  </div>
                  <p className="mt-4 text-base font-extrabold text-neutral-900">
                    No catalogue parts yet
                  </p>
                  <p className="mt-1 text-sm text-neutral-500">
                    Add your first engine or transmission assembly to publish it on the storefront.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPart(null);
                      setPartFormOpen(true);
                    }}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#facc15] px-4 py-2.5 text-xs font-extrabold text-neutral-950 transition hover:bg-[#eab308]"
                  >
                    <IconPlus className="h-4 w-4" />
                    Add your first part
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[840px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-neutral-200/80 bg-neutral-50/90 text-[11px] font-extrabold uppercase tracking-[0.1em] text-neutral-500">
                        <th scope="col" className="px-6 py-3.5">
                          Part
                        </th>
                        <th scope="col" className="px-6 py-3.5">
                          Vehicle Fitment
                        </th>
                        <th scope="col" className="px-6 py-3.5">
                          Year
                        </th>
                        <th scope="col" className="px-6 py-3.5">
                          Condition
                        </th>
                        <th scope="col" className="px-6 py-3.5 text-right">
                          Price
                        </th>
                        <th scope="col" className="px-6 py-3.5 text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {catalogue.map((part) => {
                        const previewImage = part.images?.[0];
                        return (
                          <tr
                            key={part.id}
                            className="group transition-colors hover:bg-amber-50/40"
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3.5">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
                                  {previewImage ? (
                                    <img
                                      src={previewImage}
                                      alt={part.part}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <IconImage className="h-5 w-5 text-neutral-400" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold text-neutral-900">
                                    {part.part}
                                  </p>
                                  <span className="mt-1 inline-flex items-center rounded-md bg-neutral-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-neutral-600">
                                    {part.partType || 'Part'}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-sm font-semibold text-neutral-800">
                                {part.make} {part.model}
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-6 py-4">
                              <span className="rounded-lg bg-neutral-100 px-2.5 py-1 text-xs font-bold text-neutral-800 tabular-nums">
                                {part.year}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-6 py-4">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ring-inset ${
                                  CONDITION_CLASSES[part.condition]
                                }`}
                              >
                                {part.condition}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-black text-neutral-950 tabular-nums">
                              {formatCurrency(part.price)}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPart(part);
                                  setPartFormOpen(true);
                                }}
                                aria-label={`Edit ${part.part}`}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-xs font-bold text-neutral-800 transition hover:border-neutral-900 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
                              >
                                <IconEdit className="h-3.5 w-3.5" />
                                Edit
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {!catalogueLoading && !catalogueError && catalogueCount !== null && catalogueCount > 24 && (
                <div className="flex flex-col gap-3 border-t border-neutral-200/80 bg-neutral-50/50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <span className="text-xs font-medium text-neutral-600 tabular-nums">
                    Page <strong className="font-bold text-neutral-900">{cataloguePage}</strong> of{' '}
                    <strong className="font-bold text-neutral-900">
                      {Math.ceil(catalogueCount / 24)}
                    </strong>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cataloguePage === 1}
                      onClick={() => void loadCataloguePage(cataloguePage - 1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-bold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <IconChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={!catalogueHasNextPage}
                      onClick={() => void loadCataloguePage(cataloguePage + 1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-bold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <IconChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {partFormOpen && (
          <AdminPartForm
            key="admin-part-form"
            part={editingPart}
            onClose={() => setPartFormOpen(false)}
            onSaved={handlePartSaved}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function OrderStatusBadge({ status }: { status: AdminOrderStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function TableSkeletonRows({
  columns,
  rows,
  label,
}: {
  columns: number;
  rows: number;
  label: string;
}) {
  return (
    <div role="status" className="divide-y divide-neutral-100 px-6 py-3">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="grid items-center gap-4 py-4"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }).map((__, colIndex) => (
            <div
              key={colIndex}
              className={`h-4 rounded-md skeleton-shimmer ${
                colIndex === columns - 1 ? 'ml-auto w-20' : colIndex === 0 ? 'w-28' : 'w-3/4'
              }`}
            />
          ))}
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

function SidebarGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-neutral-500">
        {title}
      </h2>
      <div className="space-y-1">{children}</div>
    </section>
  );
}

function SidebarItem({
  icon,
  label,
  active = false,
  onClick,
  comingSoon = false,
  count,
  compact = false,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
  comingSoon?: boolean;
  count?: number;
  compact?: boolean;
}) {
  const className = compact
    ? `inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
        active
          ? 'bg-[#facc15] text-neutral-950 shadow-sm'
          : 'border border-white/10 bg-white/[0.06] text-neutral-200 hover:bg-white/10'
      } ${comingSoon ? 'opacity-45' : ''}`
    : `group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] ${
        active
          ? 'bg-[#facc15] text-neutral-950 font-extrabold shadow-sm'
          : 'text-neutral-300 hover:bg-white/[0.07] hover:text-white'
      } ${comingSoon ? 'cursor-default opacity-45 hover:bg-transparent hover:text-neutral-300' : ''}`;

  const content = (
    <>
      <span
        className={`flex shrink-0 items-center justify-center rounded-lg ${
          compact ? 'h-4 w-4' : 'h-8 w-8'
        } ${
          active
            ? compact
              ? 'text-neutral-950'
              : 'bg-black/10 text-neutral-950'
            : compact
            ? 'text-neutral-400'
            : 'bg-white/[0.06] text-neutral-400 group-hover:text-white'
        }`}
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {comingSoon ? (
        <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-neutral-400">
          Soon
        </span>
      ) : count !== undefined ? (
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
            active ? 'bg-neutral-950/15 text-neutral-950' : 'bg-white/10 text-neutral-200'
          }`}
        >
          {count.toLocaleString()}
        </span>
      ) : null}
    </>
  );

  if (comingSoon) {
    return (
      <div className={className} aria-disabled="true" title={`${label} is coming soon`}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
    >
      {content}
    </button>
  );
}
