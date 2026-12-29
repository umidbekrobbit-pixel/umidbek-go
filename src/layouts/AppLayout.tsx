import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Car,
  CheckCheck,
  Clock,
  Globe,
  MapPin,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  User,
  CarFront,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LANGUAGE_LABELS } from '../i18n/translations';
import { AppRoute, Language, UserRole } from '../types';
import { Logo } from '../components/Logo';
import { formatTime } from '../utils/format';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    setRoute,
    language,
    setLanguage,
    darkMode,
    toggleDarkMode,
    cityId,
    setCityId,
    cities,
    role,
    switchRole,
    unreadMessagesCount,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    t,
  } = useApp();

  const [langOpen, setLangOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setLangOpen(false);
        setCityOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const currentCity = cities.find((c) => c.id === cityId) ?? cities[0];
  const visibleNotifications = notifications.filter(
    (n) => n.role === role || role === 'admin'
  );

  const navItems: Array<{ id: AppRoute; label: string; icon: React.ReactNode; badge?: number }> =
    role === 'driver'
      ? [
          { id: 'driver', label: t('nav.driver'), icon: <CarFront className="h-4 w-4" /> },
          {
            id: 'messages',
            label: t('nav.messages'),
            icon: <MessageSquare className="h-4 w-4" />,
            badge: unreadMessagesCount,
          },
          { id: 'home', label: t('nav.home'), icon: <MapPin className="h-4 w-4" /> },
        ]
      : role === 'admin'
      ? [
          { id: 'admin', label: t('nav.admin'), icon: <ShieldCheck className="h-4 w-4" /> },
          { id: 'home', label: t('nav.home'), icon: <MapPin className="h-4 w-4" /> },
          { id: 'rides', label: t('nav.rides'), icon: <Clock className="h-4 w-4" /> },
        ]
      : [
          { id: 'home', label: t('nav.home'), icon: <MapPin className="h-4 w-4" /> },
          { id: 'rides', label: t('nav.rides'), icon: <Clock className="h-4 w-4" /> },
          {
            id: 'messages',
            label: t('nav.messages'),
            icon: <MessageSquare className="h-4 w-4" />,
            badge: unreadMessagesCount,
          },
          { id: 'profile', label: t('nav.profile'), icon: <User className="h-4 w-4" /> },
        ];

  const isMapFullScreen = route === 'home';

  return (
    <div className="flex h-full flex-col bg-white text-[#171717] dark:bg-[#111111] dark:text-neutral-100">
      {/* Top Header */}
      <header
        ref={headerRef}
        className="relative z-[500] flex h-16 shrink-0 items-center justify-between gap-2 border-b border-neutral-200/80 bg-white/95 px-3 backdrop-blur dark:border-neutral-800 dark:bg-[#111111]/95 md:px-5"
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRoute(role === 'driver' ? 'driver' : role === 'admin' ? 'admin' : 'home')}
            className="focus:outline-none focus:ring-2 focus:ring-[#FFD600] rounded-xl"
            aria-label="UZ GO Home"
          >
            <Logo />
          </button>

          {/* Demo badge */}
          <span className="hidden items-center gap-1 rounded-full bg-[#FFD600]/25 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-[#171717] dark:bg-[#FFD600]/20 dark:text-[#FFD600] sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FFD600]" />
            {t('demo.badge')}
          </span>

          {/* City Selector */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setCityOpen((v) => !v);
                setLangOpen(false);
                setNotifOpen(false);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-[#F5F5F5] px-3 py-1.5 text-xs font-semibold text-[#171717] hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700 transition-colors"
            >
              <MapPin className="h-3.5 w-3.5 text-[#171717] dark:text-[#FFD600]" />
              <span>{currentCity.names[language]}</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {cityOpen && (
              <div className="absolute left-0 top-full mt-2 w-48 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-float dark:border-neutral-700 dark:bg-[#1B1B1B]">
                {cities.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCityId(c.id);
                      setCityOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                      c.id === cityId
                        ? 'bg-[#FFD600] text-[#171717] font-bold'
                        : 'text-[#171717] hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span>{c.names[language]}</span>
                    {!c.active && (
                      <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] dark:bg-neutral-700">
                        {t('admin.cityPaused')}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center Desktop Navigation */}
        <nav className="hidden items-center gap-1 rounded-2xl bg-[#F5F5F5] p-1 dark:bg-neutral-900 lg:flex">
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`relative flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-white text-[#171717] shadow-sm dark:bg-[#FFD600] dark:text-[#171717]'
                    : 'text-neutral-600 hover:text-[#171717] dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 md:gap-2">
          {/* Role Switcher (Demo mode) */}
          <div
            className="flex items-center rounded-xl bg-[#F5F5F5] p-0.5 dark:bg-neutral-800"
            title={t('demo.switchRole')}
          >
            {(['passenger', 'driver', 'admin'] as UserRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => switchRole(r)}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-all md:px-2.5 ${
                  role === r
                    ? 'bg-[#FFD600] text-[#171717] shadow-sm'
                    : 'text-neutral-600 hover:text-[#171717] dark:text-neutral-400 dark:hover:text-white'
                }`}
                aria-label={t(`role.${r}`)}
              >
                <span className="hidden md:inline">{t(`role.${r}`)}</span>
                <span className="md:hidden">
                  {r === 'passenger' ? (
                    <User className="h-3.5 w-3.5" />
                  ) : r === 'driver' ? (
                    <Car className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                </span>
              </button>
            ))}
          </div>

          {/* Language Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setLangOpen((v) => !v);
                setCityOpen(false);
                setNotifOpen(false);
              }}
              className="flex h-9 items-center gap-1 rounded-xl bg-[#F5F5F5] px-2.5 text-xs font-bold text-[#171717] hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700 transition-colors"
              aria-label={t('profile.languageSettings')}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{LANGUAGE_LABELS[language].short}</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 top-full mt-2 w-36 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-float dark:border-neutral-700 dark:bg-[#1B1B1B]">
                {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setLanguage(code);
                      setLangOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      code === language
                        ? 'bg-[#FFD600] text-[#171717]'
                        : 'text-[#171717] hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span>{LANGUAGE_LABELS[code].label}</span>
                    <span className="opacity-60">{LANGUAGE_LABELS[code].short}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setLangOpen(false);
                setCityOpen(false);
              }}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F5F5] text-[#171717] hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700 transition-colors"
              aria-label={t('nav.notifications')}
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FFD600] px-1 text-[10px] font-extrabold text-[#171717] ring-2 ring-white dark:ring-[#111111]">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-neutral-200 bg-white p-3 shadow-float dark:border-neutral-700 dark:bg-[#1B1B1B]">
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#171717] dark:text-white">
                    {t('nav.notifications')}
                  </h4>
                  {visibleNotifications.length > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="flex items-center gap-1 text-[11px] font-semibold text-neutral-500 hover:text-[#171717] dark:hover:text-[#FFD600]"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      {t('nav.markAllRead')}
                    </button>
                  )}
                </div>
                {visibleNotifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-neutral-500">
                    {t('nav.noNotifications')}
                  </p>
                ) : (
                  <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                    {visibleNotifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className={`w-full rounded-xl p-2.5 text-left transition-colors ${
                          n.read
                            ? 'bg-neutral-50 dark:bg-neutral-800/50'
                            : 'bg-[#FFD600]/15 dark:bg-[#FFD600]/10 ring-1 ring-[#FFD600]/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-[#171717] dark:text-white">
                            {t(n.titleKey, n.params)}
                          </span>
                          <span className="shrink-0 text-[10px] text-neutral-400">
                            {formatTime(n.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-neutral-600 dark:text-neutral-300">
                          {t(n.bodyKey, n.params)}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={toggleDarkMode}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F5F5] text-[#171717] hover:bg-neutral-200 dark:bg-neutral-800 dark:text-[#FFD600] dark:hover:bg-neutral-700 transition-colors"
            aria-label={darkMode ? t('nav.lightMode') : t('nav.darkMode')}
            title={darkMode ? t('nav.lightMode') : t('nav.darkMode')}
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`relative flex-1 min-h-0 ${
          isMapFullScreen ? 'overflow-hidden' : 'overflow-y-auto'
        } pb-16 lg:pb-0`}
      >
        {children}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-[500] flex h-16 items-center justify-around border-t border-neutral-200 bg-white/95 px-2 backdrop-blur dark:border-neutral-800 dark:bg-[#111111]/95 lg:hidden">
        {navItems.map((item) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl px-4 py-1.5 text-[11px] font-semibold transition-colors ${
                active
                  ? 'text-[#171717] dark:text-[#FFD600]'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? 'bg-[#FFD600] text-[#171717]' : ''
                }`}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="absolute right-3 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
