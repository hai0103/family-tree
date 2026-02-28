'use client';

import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuthContext';
import { signOut } from '@/lib/auth';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  TreePine, Calendar, Users, Tag, UserCircle, LogOut,
  ChevronLeft, ChevronRight, Menu, X, Bell
} from 'lucide-react';

const navItems = [
  { href: '/tree', label: 'Sơ đồ gia phả', icon: TreePine },
  { href: '/calendar', label: 'Lịch biểu', icon: Calendar },
  { href: '/members', label: 'Thành viên', icon: Users },
  { href: '/titles', label: 'Danh xưng', icon: Tag },
  { href: '/profile', label: 'Cá nhân', icon: UserCircle },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { firebaseUser, userData, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  React.useEffect(() => {
    if (!loading && !firebaseUser) {
      router.replace('/login');
    }
  }, [firebaseUser, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full gradient-primary animate-pulse" />
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) return null;

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  const activeItem = navItems.find(item => pathname.startsWith(item.href));

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--color-bg)' }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex flex-col fixed left-0 top-0 h-full z-30 transition-all duration-300"
        style={{
          width: sidebarCollapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)',
          background: 'var(--color-bg-sidebar)',
          borderRight: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {/* Sidebar Header */}
        <div className="flex items-center gap-3 p-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
            <TreePine size={20} color="white" />
          </div>
          {!sidebarCollapsed && (
            <div className="animate-fade-in">
              <h2 className="text-base font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
                Gia Phả
              </h2>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Quản lý gia đình</p>
            </div>
          )}
        </div>

        {/* Nav Links */}
        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map(item => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group"
                style={{
                  background: isActive ? 'var(--color-primary-50)' : 'transparent',
                  color: isActive ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                  border: isActive ? '1px solid var(--color-border)' : '1px solid transparent',
                }}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <item.icon size={20} style={{ flexShrink: 0 }} />
                {!sidebarCollapsed && <span>{item.label}</span>}
                {isActive && !sidebarCollapsed && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: 'var(--color-primary)' }} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Info & Collapse */}
        <div className="px-3 pb-4 space-y-2" style={{ borderTop: '1px solid var(--color-border)' }}>
          <div className="flex items-center gap-3 px-3 py-3 mt-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
              style={{ background: 'var(--color-primary)' }}>
              {(userData?.displayName || firebaseUser.displayName || 'U')[0].toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0 animate-fade-in">
                <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>
                  {userData?.displayName || firebaseUser.displayName || 'Người dùng'}
                </p>
                <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>
                  {firebaseUser.email || userData?.phoneNumber || ''}
                </p>
              </div>
            )}
          </div>

          <button onClick={handleSignOut}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer"
            style={{ color: 'var(--color-danger)' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-danger-50)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
          >
            <LogOut size={20} />
            {!sidebarCollapsed && <span>Đăng xuất</span>}
          </button>

          <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="flex items-center justify-center w-full py-2 rounded-xl transition-all duration-200 cursor-pointer"
            style={{ color: 'var(--color-text-muted)' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-primary-50)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
          >
            {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-4"
        style={{
          height: 'var(--navbar-height)',
          background: 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--color-border)',
        }}>
        <div className="flex items-center gap-3">
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="cursor-pointer" style={{ color: 'var(--color-text-primary)' }}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <h2 className="text-lg font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
            {activeItem?.label || 'Gia Phả'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
            style={{ background: 'var(--color-primary)' }}>
            {(userData?.displayName || 'U')[0].toUpperCase()}
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobileMenuOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-72 animate-slide-left"
            style={{ background: 'var(--color-bg-sidebar)' }}>
            <div className="p-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                  <TreePine size={20} color="white" />
                </div>
                <div>
                  <h2 className="text-base font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
                    Gia Phả
                  </h2>
                </div>
              </div>
            </div>
            <nav className="py-4 px-3 space-y-1">
              {navItems.map(item => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link key={item.href} href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer"
                    style={{
                      background: isActive ? 'var(--color-primary-50)' : 'transparent',
                      color: isActive ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                    }}>
                    <item.icon size={20} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="absolute bottom-0 left-0 right-0 p-3" style={{ borderTop: '1px solid var(--color-border)' }}>
              <button onClick={handleSignOut}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
                style={{ color: 'var(--color-danger)' }}>
                <LogOut size={20} />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className="flex-1 min-h-screen transition-all duration-300"
        style={{
          marginLeft: 'var(--sidebar-width)',
          paddingTop: '0',
        }}
      >
        <style jsx>{`
          @media (max-width: 1023px) {
            main {
              margin-left: 0 !important;
              padding-top: var(--navbar-height) !important;
            }
          }
          ${sidebarCollapsed ? `
            main {
              margin-left: var(--sidebar-collapsed-width) !important;
            }
          ` : ''}
        `}</style>
        <div className="p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
