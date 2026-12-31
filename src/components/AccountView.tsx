import { useState } from 'react';
import {
  ArrowLeft,
  LayoutDashboard,
  LogIn,
  LogOut,
  Package,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { OrderRecord } from '../types/store';
import { formatINR } from '../utils/storeLogic';
import { useFirebase } from '../context/FirebaseProvider';

interface AccountViewProps {
  orders: OrderRecord[];
  productCount: number;
  onBackToStore: () => void;
  onOpenAdmin: () => void;
}

export function AccountView({
  orders,
  productCount,
  onBackToStore,
  onOpenAdmin,
}: AccountViewProps) {
  const { user, isAdmin, authReady, authBusy, authError, signIn, logout } =
    useFirebase();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  const myOrders = orders.filter((ord) => {
    if (!user) return ord.source === 'local';
    if (isAdmin) return true;
    return ord.userId === user.uid || ord.source === 'local';
  });

  if (!authReady) {
    return (
      <div className="mx-auto max-w-[960px] px-4 py-16 text-center text-sm text-slate-500">
        Checking account status...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={onBackToStore}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Store
      </button>

      {!user ? (
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex rounded-lg bg-slate-100 p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              onClick={() => setAuthMode('login')}
              className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                authMode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'signup'}
              onClick={() => setAuthMode('signup')}
              className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                authMode === 'signup'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign Up
            </button>
          </div>

          <h1 className="mt-6 text-2xl font-bold text-slate-900">
            {authMode === 'login'
              ? 'Sign in to Perfect Computer'
              : 'Create your customer account'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {authMode === 'login'
              ? 'Track orders, manage warranty details, or access authorized store management securely with Google.'
              : 'Register in seconds with your Google account for synced orders, faster COD checkout, and warranty tracking.'}
          </p>

          <button
            type="button"
            onClick={signIn}
            disabled={authBusy}
            className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#2874F0] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {authBusy
              ? 'Connecting to Google...'
              : authMode === 'login'
                ? 'Continue with Google'
                : 'Sign Up with Google'}
          </button>

          {authError && (
            <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {authError}
            </p>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5 space-y-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Protected sign-in · Verified Google accounts only</span>
            </div>
            <p>
              Store administrator access is unlocked automatically inside your account after signing in with an authorized email.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Account Header Card */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'User avatar'}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2874F0] text-lg font-bold text-white">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-bold text-slate-900">
                    {user.displayName || 'Customer Account'}
                  </h1>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <UserCheck className="h-3.5 w-3.5" />
                    {isAdmin ? 'Store Admin' : 'Verified Buyer'}
                  </span>
                </div>
                <p className="text-sm text-slate-500">{user.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              disabled={authBusy}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>

          {/* Protected Admin Panel Entry — ONLY rendered for verified store admin */}
          {isAdmin && (
            <div className="flex flex-col gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-indigo-700">
                  Authorized Administrator Access
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  Store Management Admin Panel
                </h2>
                <p className="mt-1 text-sm text-slate-600 tabular-nums">
                  Manage {productCount} listed products, live pricing, stock counts, customer orders, and competitor data.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#2874F0] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
              >
                <LayoutDashboard className="h-4 w-4" />
                Open Admin Panel
              </button>
            </div>
          )}

          {/* Customer Orders Section */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-[#2874F0]" />
                <h2 className="text-base font-bold text-slate-900">
                  {isAdmin ? 'Recent Store Orders' : 'My Orders'} ({myOrders.length})
                </h2>
              </div>
            </div>

            {myOrders.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  No orders yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Your confirmed Cash on Delivery and store pickup orders will appear here.
                </p>
                <button
                  type="button"
                  onClick={onBackToStore}
                  className="mt-4 rounded-lg bg-[#2874F0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Browse Store
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-5 py-3">Order ID</th>
                      <th className="px-4 py-3">Items</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-5 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">
                          {ord.orderCode}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700 max-w-[240px] truncate">
                          {ord.itemsSummary}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {ord.paymentMethod.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums">
                          {formatINR(ord.totalAmount)}
                        </td>
                        <td className="px-5 py-3 text-right text-xs font-semibold capitalize text-[#2874F0]">
                          {ord.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
