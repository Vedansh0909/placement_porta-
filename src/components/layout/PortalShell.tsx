import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Headset,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useToast } from '@/context/ToastContext';
import { ROLE_DASHBOARD_PATH } from '@/services/mockAuthService';
import { formatDateTime } from '@/utils/formatters';
import {
  FieldErrors,
  hasErrors,
  validateFreeText,
  validateTitleText,
} from '@/utils/validation';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { FieldError, inputBorderClass } from '@/components/common/FieldError';
import { Modal } from '@/components/common/Modal';
import {
  clearLoginTransitionPending,
  isLoginTransitionPending,
  PageTransition,
  PortalEntrance,
  WarmAmbientBackdrop,
} from '@/components/common/MotionPrimitives';
import Preloader from '@/components/ui/preloader';

export interface SidebarNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
}

interface PortalShellProps {
  navItems: SidebarNavItem[];
  rightPanel?: React.ReactNode;
  brandSubtitle?: string;
  headerVariant?: 'student' | 'faculty' | 'recruiter' | 'tpo' | 'admin';
  notificationsPath: string;
  children: React.ReactNode;
}

const ROLE_DISPLAY_LABEL: Record<string, string> = {
  STUDENT: 'Student',
  FACULTY: 'Faculty Coordinator',
  RECRUITER: 'Corporate Recruiter',
  TPO: 'Training & Placement Officer',
  SUPER_ADMIN: 'Super Admin',
};

const ROLE_PRELOADER_TITLE: Record<string, string> = {
  STUDENT: 'Student',
  FACULTY: 'Faculty',
  RECRUITER: 'Recruiter',
  TPO: 'TPO',
  SUPER_ADMIN: 'Super Admin',
};

export const PortalShell: React.FC<PortalShellProps> = ({
  navItems,
  rightPanel,
  brandSubtitle = 'MITAOE Placement Portal',
  headerVariant = 'student',
  notificationsPath,
  children,
}) => {
  const { currentUser, logout } = useAuth();
  const { dataset, markNotificationRead, markAllNotificationsRead, sendMessage, markMessageRead } =
    useDemoData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [animatePortalEntrance] = useState(() => isLoginTransitionPending());
  const [showLoginPreloader, setShowLoginPreloader] = useState(animatePortalEntrance);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const [msgRecipientId, setMsgRecipientId] = useState('');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgErrors, setMsgErrors] = useState<FieldErrors<'subject' | 'body'>>({});

  const homeDashboardPath = currentUser ? ROLE_DASHBOARD_PATH[currentUser.role] : '/login';

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return dataset.notifications
      .filter((n) => n.recipientUserId === currentUser.id || n.recipientUserId === 'ALL')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [dataset.notifications, currentUser]);

  const unreadCount = userNotifications.filter((n) => !n.isRead).length;

  const myMessages = useMemo(() => {
    if (!currentUser) return [];
    return dataset.messages
      .filter(
        (m) => m.recipientUserId === currentUser.id || m.senderUserId === currentUser.id
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [dataset.messages, currentUser]);

  const unreadMessagesCount = currentUser
    ? myMessages.filter((m) => m.recipientUserId === currentUser.id && !m.isRead).length
    : 0;

  const messageRecipients = useMemo(() => {
    if (!currentUser) return [];
    return dataset.users.filter((u) => u.id !== currentUser.id && u.status === 'Active');
  }, [dataset.users, currentUser]);

  const currentCompany = useMemo(() => {
    if (!currentUser?.companyId) return null;
    return dataset.companies.find((c) => c.id === currentUser.companyId) ?? null;
  }, [dataset.companies, currentUser]);

  const handleLogout = () => {
    logout();
    showToast('Signed out successfully', 'info');
    navigate('/login');
  };

  const isAdminPortal = headerVariant === 'admin' || currentUser?.role === 'SUPER_ADMIN';
  const isTpoPortal = headerVariant === 'tpo' || currentUser?.role === 'TPO';

  const supportConfig = isAdminPortal
    ? null
    : isTpoPortal
    ? {
        targetRole: 'SUPER_ADMIN' as const,
        buttonLabel: 'Contact Super Admin',
        title: 'Need Assistance? Contact Super Admin',
        description:
          'Having trouble with the portal or system settings? Get help from the Super Admin.',
      }
    : {
        targetRole: 'TPO' as const,
        buttonLabel: 'Contact TPO',
        title: 'Need Assistance? Contact TPO',
        description:
          'Having trouble with placements or your account? Get help from the Training & Placement Office.',
      };

  const handleOpenSupport = () => {
    if (!supportConfig) return;
    const recipient = messageRecipients.find((u) => u.role === supportConfig.targetRole);
    if (recipient) {
      setMsgRecipientId(recipient.id);
    }
    setNotifOpen(false);
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    setMessagesOpen(true);
  };

  const renderSupportCard = (isCompact: boolean) => {
    if (!supportConfig) return null;

    return isCompact ? (
      <div className="mt-auto px-2.5 pb-3 pt-2">
        <button
          type="button"
          onClick={handleOpenSupport}
          title={supportConfig.title}
          aria-label={supportConfig.title}
          className="flex w-full cursor-pointer items-center justify-center rounded-xl border border-[#D8D2C7] bg-white/95 p-2.5 text-[#172B4D] shadow-sm transition-colors duration-200 hover:border-[#0891B2]/40 hover:bg-[#F7F5F0]"
        >
          <Headset className="h-4 w-4 text-[#172B4D]" />
        </button>
      </div>
    ) : (
      <div className="mt-auto px-3 pb-3.5 pt-2">
        <div className="rounded-xl border border-[#D8D2C7] bg-white/95 p-3.5 shadow-[0_4px_16px_-6px_rgba(23,43,77,0.1)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A68B65]/80 hover:shadow-panel">
          <div className="flex items-center justify-between gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#0891B2]/20 bg-[#172B4D]/[0.06] text-[#172B4D]">
              <Headset className="h-4 w-4" />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0891B2]/20 bg-[#ECFEFF]/80 px-2 py-0.5 text-[10px] font-semibold text-[#0E7490]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Support Available
            </span>
          </div>

          <div className="mt-2.5">
            <h4 className="text-[13px] font-bold leading-tight text-[#172B4D]">
              Need Assistance?
            </h4>
            <p className="mt-0.5 text-[11px] font-medium text-[#52677F]">
              We&apos;re here to help.
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-[#52677F]">
              {supportConfig.description}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenSupport}
            className="group mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#172B4D] px-3 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#1E3A68] focus:outline-none focus:ring-2 focus:ring-[#0891B2]/40"
          >
            <span>{supportConfig.buttonLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    );
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = msgRecipientId || messageRecipients[0]?.id;
    const nextErrors: FieldErrors<'subject' | 'body'> = {
      subject: validateTitleText(msgSubject, 'Subject', { minLength: 2, maxLength: 120 }),
      body: validateFreeText(msgBody, 'Message', { minLength: 2, maxLength: 1500 }),
    };
    setMsgErrors(nextErrors);
    if (!targetId || hasErrors(nextErrors)) {
      showToast('Please fix message fields', 'warning', nextErrors.subject || nextErrors.body);
      return;
    }
    try {
      sendMessage({ recipientUserId: targetId, subject: msgSubject.trim(), body: msgBody.trim() });
      setMsgSubject('');
      setMsgBody('');
      setMsgErrors({});
      showToast('Message sent', 'success');
    } catch (err) {
      showToast('Error', 'error', err instanceof Error ? err.message : 'Unable to send');
    }
  };

  const renderNavLinks = (isCompact: boolean, scope: 'desktop' | 'mobile', onNavigate?: () => void) => (
    <nav className="space-y-1 px-2.5 py-3" aria-label="Portal navigation">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          title={isCompact ? item.label : undefined}
          className={({ isActive }) =>
            `relative flex cursor-pointer items-center ${isCompact ? 'justify-center px-2' : 'justify-between px-3'} gap-2.5 rounded-xl py-2.5 text-[13px] font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20 ${
              isActive
                ? 'font-semibold text-[#172B4D]'
                : 'text-[#52677F] hover:bg-[#F7F5F0]/80 hover:text-[#172B4D]'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  layoutId={`sidebar-active-pill-${scope}`}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#172B4D]/[0.07] ring-1 ring-[#D8D2C7]"
                >
                  <span className="absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full bg-[#A68B65]" />
                </motion.span>
              )}
              <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                <span className="shrink-0">{item.icon}</span>
                {!isCompact && <span className="truncate">{item.label}</span>}
              </span>
              {!isCompact && item.badge !== undefined && Number(item.badge) > 0 && (
                <span className="relative z-10 rounded-full bg-[#172B4D] px-2 py-0.5 text-[11px] font-bold text-white shadow-sm tabular-nums">
                  {item.badge}
                </span>
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <>
      {showLoginPreloader && (
        <Preloader
          title={currentUser ? ROLE_PRELOADER_TITLE[currentUser.role] : 'Placement Portal'}
          subtitle="Preparing your MITAOE Placement Workspace..."
          onComplete={() => {
            clearLoginTransitionPending();
            setShowLoginPreloader(false);
          }}
        />
      )}
      <PortalEntrance animateOnMount={animatePortalEntrance}>
      <div className="warm-page-bg relative min-h-screen flex flex-col text-[#343A40]">
        <WarmAmbientBackdrop />
        {/* Warm Minimal Institutional Header */}
        <header className="sticky top-0 z-30 border-b border-[#D8D2C7]/90 bg-white/92 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-5">
            {/* Left: Mobile Drawer + Desktop Collapse + MITAOE Branding */}
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="cursor-pointer rounded-xl border border-[#D8D2C7] bg-white p-2 text-[#52677F] transition-colors hover:bg-[#F7F5F0] hover:text-[#172B4D] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                className="hidden cursor-pointer rounded-xl border border-[#D8D2C7] bg-white p-1.5 text-[#52677F] transition-colors hover:bg-[#F7F5F0] hover:text-[#172B4D] lg:inline-flex"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>

              <Link to={homeDashboardPath} className="flex min-w-0 items-center gap-3">
                <img
                  src="/img/branding/mitaoe-logo.png"
                  alt="MIT Academy of Engineering"
                  className="h-8 w-auto shrink-0 object-contain sm:h-9"
                />
                <div className="hidden min-w-0 border-l border-[#D8D2C7] pl-3 sm:block">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-[#172B4D]">
                      MITAOE Placement Portal
                    </span>
                    {headerVariant === 'recruiter' && currentCompany && (
                      <Badge status={currentCompany.verificationStatus}>
                        {currentCompany.name}
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-[11px] font-medium text-[#858585]">{brandSubtitle}</p>
                </div>
              </Link>
            </div>

            {/* Right: Messages + Notifications + Profile & Logout */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Messages */}
              {headerVariant !== 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setMessagesOpen(true);
                    setNotifOpen(false);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Messages"
                  className="relative cursor-pointer rounded-xl border border-[#D8D2C7] bg-white p-2 text-[#52677F] transition-all duration-200 hover:bg-[#F7F5F0] hover:text-[#172B4D]"
                >
                  <MessageSquare className="h-4 w-4" />
                  {unreadMessagesCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#172B4D] px-1 text-[10px] font-bold text-white tabular-nums shadow-sm">
                      {unreadMessagesCount}
                    </span>
                  )}
                </button>
              )}

              {/* Notifications Dropdown */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative cursor-pointer rounded-xl border border-[#D8D2C7] bg-white p-2 text-[#52677F] transition-all duration-200 hover:bg-[#F7F5F0] hover:text-[#172B4D]"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums shadow-sm">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.16 }}
                      className="glass-elevated absolute -right-12 mt-2 w-[min(21rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl sm:right-0 sm:w-96 z-40"
                    >
                      <div className="flex items-center justify-between border-b border-[#D8D2C7]/80 px-4 py-2.5">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#172B4D]">
                          Notifications ({unreadCount} unread)
                        </span>
                        {currentUser && unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => markAllNotificationsRead(currentUser.id)}
                            className="cursor-pointer text-xs font-semibold text-[#52677F] hover:text-[#172B4D] hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 divide-y divide-[#D8D2C7]/50 overflow-y-auto">
                        {userNotifications.slice(0, 5).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.relatedPath) navigate(n.relatedPath);
                            }}
                            className={`block w-full cursor-pointer px-4 py-3 text-left transition-colors hover:bg-[#F7F5F0] ${
                              !n.isRead ? 'bg-[#F7F5F0]/70' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-[#172B4D]">{n.title}</p>
                              {!n.isRead && (
                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#A68B65]" />
                              )}
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs text-[#52677F]">{n.message}</p>
                            <p className="mt-1 text-[10px] text-[#858585]">
                              {formatDateTime(n.createdAt)}
                            </p>
                          </button>
                        ))}
                        {userNotifications.length === 0 && (
                          <p className="px-4 py-6 text-center text-xs text-[#858585]">
                            No notifications right now.
                          </p>
                        )}
                      </div>
                      <div className="border-t border-[#D8D2C7]/80 bg-[#F7F5F0]/70 px-4 py-2 text-center">
                        <Link
                          to={notificationsPath}
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-semibold text-[#172B4D] hover:underline"
                        >
                          View All Notifications →
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* User Profile & Logout Menu */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#D8D2C7] bg-white px-2.5 py-1.5 text-left transition-all duration-200 hover:bg-[#F7F5F0]"
                >
                  <img
                    src={currentUser?.avatarUrl || '/img/ui/default-avatar.png'}
                    alt={currentUser?.name || 'User'}
                    className="h-7 w-7 rounded-full border border-[#D8D2C7] object-cover"
                  />
                  <div className="hidden text-left sm:block">
                    <p className="max-w-[140px] truncate text-xs font-bold text-[#172B4D]">
                      {currentUser?.name}
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#A68B65]">
                      {currentUser ? ROLE_DISPLAY_LABEL[currentUser.role] : ''}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#52677F] transition-transform duration-200 ${
                      profileMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {profileMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.16 }}
                      className="glass-elevated absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl z-40"
                    >
                      <div className="border-b border-[#D8D2C7]/80 bg-[#F7F5F0]/90 px-4 py-3">
                        <p className="truncate text-sm font-bold text-[#172B4D]">{currentUser?.name}</p>
                        <p className="truncate text-xs text-[#52677F]">{currentUser?.email}</p>
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#A68B65]">
                          {currentUser ? ROLE_DISPLAY_LABEL[currentUser.role] : ''}
                        </p>
                      </div>
                      <div className="p-1.5">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Logout
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
          <div className="h-[2px] w-full bg-gradient-to-r from-[#172B4D]/15 via-[#A68B65]/40 to-[#172B4D]/15" />
        </header>

        {/* Body Workspace */}
        <div className="mx-auto flex w-full max-w-[1600px] flex-1">
          {/* Collapsible Desktop Warm Minimal Sidebar */}
          <motion.aside
            initial={false}
            animate={{ width: collapsed ? 72 : 256 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:flex lg:shrink-0 lg:flex-col border-r border-[#D8D2C7]/90 bg-white/90 backdrop-blur-sm"
          >
            <div className="sticky top-16 flex min-h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] flex-col overflow-y-auto overflow-x-hidden">
              {renderNavLinks(collapsed, 'desktop')}
              {renderSupportCard(collapsed)}
            </div>
          </motion.aside>

          {/* Responsive Animated Mobile Drawer */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <div className="fixed inset-0 z-50 flex lg:hidden">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="fixed inset-0 bg-[#172B4D]/40 backdrop-blur-sm"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <motion.aside
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[#D8D2C7] bg-white/95 backdrop-blur-md shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-[#D8D2C7]/80 px-4 py-3">
                    <img
                      src="/img/branding/mitaoe-logo.png"
                      alt="MITAOE"
                      className="h-7 w-auto object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="Close menu"
                      className="cursor-pointer rounded-xl p-1.5 text-[#52677F] hover:bg-[#F7F5F0]"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col overflow-y-auto">
                    {renderNavLinks(false, 'mobile', () => setMobileMenuOpen(false))}
                    {renderSupportCard(false)}
                  </div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>

        {/* Main Content Area with Smooth Page Transition */}
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <PageTransition key={location.pathname}>
            {rightPanel ? (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="min-w-0 xl:col-span-8 2xl:col-span-9">{children}</div>
                <aside className="min-w-0 space-y-5 xl:col-span-4 2xl:col-span-3">{rightPanel}</aside>
              </div>
            ) : (
              <div className="mx-auto max-w-7xl">{children}</div>
            )}
          </PageTransition>
        </main>
      </div>

      {/* Institutional Messaging Modal */}
      <Modal
        open={messagesOpen}
        onClose={() => setMessagesOpen(false)}
        title="Portal Messages"
        subtitle="Direct placement communication between students, faculty, recruiters, and TPO"
        size="lg"
      >
        <div className="space-y-5">
          <form
            onSubmit={handleSendMessage}
            noValidate
            className="space-y-3 rounded-xl border border-[#D8D2C7] bg-[#F7F5F0] p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#172B4D]">
              Send New Message
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#343A40]">Recipient</label>
                <select
                  value={msgRecipientId || messageRecipients[0]?.id || ''}
                  onChange={(e) => setMsgRecipientId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8D2C7] bg-white px-3 py-2 text-xs text-[#343A40]"
                >
                  {messageRecipients.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({ROLE_DISPLAY_LABEL[u.role]})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#343A40]">Subject</label>
                <input
                  type="text"
                  required
                  value={msgSubject}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMsgSubject(val);
                    setMsgErrors((prev) => ({
                      ...prev,
                      subject: val
                        ? validateTitleText(val, 'Subject', { minLength: 2, maxLength: 120 })
                        : undefined,
                    }));
                  }}
                  placeholder="Subject line..."
                  className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-xs focus:outline-none ${inputBorderClass(
                    msgErrors.subject
                  )}`}
                />
                <FieldError message={msgErrors.subject} />
              </div>
            </div>
            <div>
              <textarea
                rows={2}
                required
                value={msgBody}
                onChange={(e) => {
                  const val = e.target.value;
                  setMsgBody(val);
                  setMsgErrors((prev) => ({
                    ...prev,
                    body: val
                      ? validateFreeText(val, 'Message', { minLength: 2, maxLength: 1500 })
                      : undefined,
                  }));
                }}
                placeholder="Write message..."
                className={`w-full rounded-lg border bg-white px-3 py-2 text-xs focus:outline-none ${inputBorderClass(
                  msgErrors.body
                )}`}
              />
              <FieldError message={msgErrors.body} />
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="xs">
                <Send className="h-3.5 w-3.5" /> Send Message
              </Button>
            </div>
          </form>

          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {myMessages.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#858585]">No messages yet.</p>
            ) : (
              myMessages.map((m) => {
                const isIncoming = m.recipientUserId === currentUser?.id;
                return (
                  <div
                    key={m.id}
                    onClick={() => {
                      if (isIncoming && !m.isRead) markMessageRead(m.id);
                    }}
                    className={`rounded-xl border p-3 text-xs ${
                      isIncoming && !m.isRead
                        ? 'border-[#A68B65] bg-[#F7F5F0] cursor-pointer'
                        : 'border-[#D8D2C7] bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-[#172B4D]">
                        {m.subject}{' '}
                        <span className="font-normal text-[#858585]">
                          ({isIncoming ? `From ${m.senderName}` : `To ${m.recipientName}`})
                        </span>
                      </p>
                      <span className="text-[11px] text-[#858585]">
                        {formatDateTime(m.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#343A40]">{m.body}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>
      </div>
    </PortalEntrance>
    </>
  );
};
