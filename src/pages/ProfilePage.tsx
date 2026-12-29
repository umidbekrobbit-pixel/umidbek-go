import React, { useState } from 'react';
import {
  Banknote,
  Bell,
  Briefcase,
  CreditCard,
  Globe,
  Heart,
  HelpCircle,
  Home,
  LogIn,
  LogOut,
  MapPin,
  Plus,
  RotateCcw,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LANGUAGE_LABELS } from '../i18n/translations';
import { FavoriteAddress, Language, PaymentMethod } from '../types';
import { validatePhoneUz } from '../utils/rideState';
import { formatDateShort, formatUzs } from '../utils/format';
import { StatusBadge } from '../components/StatusBadge';

export const ProfilePage: React.FC = () => {
  const {
    passengerProfile,
    updatePassengerProfile,
    language,
    setLanguage,
    favorites,
    addFavorite,
    removeFavorite,
    cities,
    cityId,
    rides,
    submitSupportRequest,
    loggedOut,
    logoutDemo,
    loginDemoPassenger,
    resetAllDemoData,
    t,
  } = useApp();

  const [fullName, setFullName] = useState(passengerProfile.fullName);
  const [phone, setPhone] = useState(passengerProfile.phone);
  const [email, setEmail] = useState(passengerProfile.email);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [favLabel, setFavLabel] = useState('');
  const [favIcon, setFavIcon] = useState<FavoriteAddress['icon']>('home');
  const currentCity = cities.find((c) => c.id === cityId) ?? cities[0];
  const [favPlaceId, setFavPlaceId] = useState(currentCity.landmarks[0]?.id ?? '');

  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportError, setSupportError] = useState<string | null>(null);

  if (loggedOut) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FFD600]">
          <User className="h-8 w-8 text-[#171717]" />
        </div>
        <h1 className="text-xl font-extrabold text-[#171717] dark:text-white">
          {t('profile.loggedOutNotice')}
        </h1>
        <button type="button" onClick={loginDemoPassenger} className="uz-btn-primary mt-6 text-sm">
          <LogIn className="h-4 w-4" />
          {t('profile.loginBack')}
        </button>
      </div>
    );
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setProfileError(t('profile.nameRequired'));
      return;
    }
    if (!validatePhoneUz(phone)) {
      setProfileError(t('profile.invalidPhone'));
      return;
    }
    setProfileError(null);
    updatePassengerProfile({ fullName: fullName.trim(), phone: phone.trim(), email: email.trim() });
  };

  const handleAddFavorite = (e: React.FormEvent) => {
    e.preventDefault();
    const place =
      currentCity.landmarks.find((l) => l.id === favPlaceId) ?? currentCity.landmarks[0];
    if (!favLabel.trim() || !place) return;
    addFavorite(favLabel.trim(), favIcon, place);
    setFavLabel('');
  };

  const handleSendSupport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportMessage.trim()) {
      setSupportError(t('profile.supportRequired'));
      return;
    }
    setSupportError(null);
    submitSupportRequest(supportSubject, supportMessage);
    setSupportSubject('');
    setSupportMessage('');
  };

  const passengerRides = rides.filter((r) => r.passengerId === passengerProfile.id).slice(0, 4);

  const favIconNode = (icon: FavoriteAddress['icon']) => {
    if (icon === 'home') return <Home className="h-4 w-4" />;
    if (icon === 'work') return <Briefcase className="h-4 w-4" />;
    if (icon === 'heart') return <Heart className="h-4 w-4" />;
    return <MapPin className="h-4 w-4" />;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 md:px-6 md:py-8">
      {/* Header Card */}
      <div className="uz-card flex flex-wrap items-center justify-between gap-4 p-5 md:p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FFD600] text-xl font-extrabold text-[#171717] shadow-sm">
            {passengerProfile.initials}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-[#171717] dark:text-white">
                {passengerProfile.fullName}
              </h1>
              <span className="rounded-full bg-[#FFD600]/25 px-2 py-0.5 text-[10px] font-bold text-[#171717] dark:text-[#FFD600]">
                {t('common.demoData')}
              </span>
            </div>
            <p className="text-sm text-neutral-500">{passengerProfile.phone}</p>
            <p className="text-xs text-neutral-400">{passengerProfile.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={resetAllDemoData}
            className="uz-btn-secondary text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('common.reset')}
          </button>
          <button
            type="button"
            onClick={logoutDemo}
            className="uz-btn-secondary text-xs text-rose-600 dark:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t('profile.logout')}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Personal Info */}
        <form onSubmit={handleSaveProfile} className="uz-card space-y-4 p-5">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#171717] dark:text-white">
            <User className="h-4 w-4 text-[#FFD600]" />
            {t('profile.personalInfo')}
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-500">
              {t('profile.fullName')}
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="uz-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-500">
              {t('profile.phone')}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="uz-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-500">
              {t('profile.email')}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="uz-input"
            />
          </div>
          {profileError && <p className="text-xs font-semibold text-rose-600">{profileError}</p>}
          <button type="submit" className="uz-btn-primary w-full text-sm">
            {t('profile.saveProfile')}
          </button>
        </form>

        {/* Language, Payment & Notification Settings */}
        <div className="space-y-6">
          <section className="uz-card space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#171717] dark:text-white">
              <Globe className="h-4 w-4 text-[#FFD600]" />
              {t('profile.languageSettings')}
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`rounded-2xl border px-3 py-2.5 text-xs font-bold transition-all ${
                    language === code
                      ? 'border-[#FFD600] bg-[#FFD600] text-[#171717]'
                      : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                  }`}
                >
                  {LANGUAGE_LABELS[code].label}
                </button>
              ))}
            </div>
          </section>

          <section className="uz-card space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#171717] dark:text-white">
              <CreditCard className="h-4 w-4 text-[#FFD600]" />
              {t('profile.paymentPrefs')}
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {(['cash', 'demo_card'] as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => updatePassengerProfile({ defaultPayment: method })}
                  className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition-all ${
                    passengerProfile.defaultPayment === method
                      ? 'border-[#171717] bg-[#171717] text-white dark:border-[#FFD600] dark:bg-[#FFD600] dark:text-[#171717]'
                      : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                  }`}
                >
                  {method === 'cash' ? <Banknote className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
                  {t(`payment.${method}`)}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-neutral-500">{t('payment.demoCardNote')}</p>
          </section>

          <section className="uz-card space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#171717] dark:text-white">
              <Bell className="h-4 w-4 text-[#FFD600]" />
              {t('profile.notifications')}
            </h2>
            {(
              [
                ['notificationsEnabled', 'profile.notifAll'],
                ['arrivalAlerts', 'profile.notifArrival'],
                ['promoAlerts', 'profile.notifPromo'],
              ] as const
            ).map(([key, labelKey]) => (
              <label key={key} className="flex cursor-pointer items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#171717] dark:text-neutral-200">
                  {t(labelKey)}
                </span>
                <input
                  type="checkbox"
                  checked={passengerProfile[key]}
                  onChange={(e) => updatePassengerProfile({ [key]: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#FFD600]"
                />
              </label>
            ))}
          </section>
        </div>
      </div>

      {/* Favorite Addresses */}
      <section className="uz-card space-y-4 p-5">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-[#171717] dark:text-white">
          <Heart className="h-4 w-4 text-[#FFD600]" />
          {t('profile.favorites')}
        </h2>

        <form onSubmit={handleAddFavorite} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
          <input
            type="text"
            value={favLabel}
            onChange={(e) => setFavLabel(e.target.value)}
            placeholder={t('profile.favLabel')}
            className="uz-input"
          />
          <select
            value={favPlaceId}
            onChange={(e) => setFavPlaceId(e.target.value)}
            className="uz-input"
          >
            {currentCity.landmarks.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <select
            value={favIcon}
            onChange={(e) => setFavIcon(e.target.value as FavoriteAddress['icon'])}
            className="uz-input sm:w-28"
          >
            <option value="home">Home</option>
            <option value="work">Work</option>
            <option value="heart">Heart</option>
            <option value="pin">Pin</option>
          </select>
          <button type="submit" disabled={!favLabel.trim()} className="uz-btn-primary text-xs">
            <Plus className="h-4 w-4" />
            {t('profile.addFavorite')}
          </button>
        </form>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map((fav) => (
            <div
              key={fav.id}
              className="flex items-center justify-between gap-2 rounded-2xl bg-[#F5F5F5] p-3 dark:bg-neutral-800/80"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFD600] text-[#171717]">
                  {favIconNode(fav.icon)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#171717] dark:text-white">
                    {fav.label}
                  </p>
                  <p className="truncate text-[11px] text-neutral-500">{fav.place.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeFavorite(fav.id)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/40"
                aria-label={t('common.delete')}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Order History */}
        <section className="uz-card space-y-3 p-5">
          <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
            {t('profile.orderHistory')}
          </h2>
          <div className="space-y-2">
            {passengerRides.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-[#F5F5F5] px-3.5 py-2.5 text-xs dark:bg-neutral-800/70"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#171717] dark:text-white">
                    {r.pickup.name} → {r.destination.name}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    {r.code} · {formatDateShort(r.createdAt, language)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="font-extrabold text-[#171717] dark:text-[#FFD600]">
                    {formatUzs(r.fareUzs, language)}
                  </span>
                  <StatusBadge status={r.status} className="text-[10px] px-2 py-0.5" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Help & Support */}
        <form onSubmit={handleSendSupport} className="uz-card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#171717] dark:text-white">
            <HelpCircle className="h-4 w-4 text-[#FFD600]" />
            {t('profile.helpSupport')}
          </h2>
          <input
            type="text"
            value={supportSubject}
            onChange={(e) => setSupportSubject(e.target.value)}
            placeholder={t('profile.supportSubject')}
            className="uz-input"
          />
          <textarea
            value={supportMessage}
            onChange={(e) => setSupportMessage(e.target.value)}
            placeholder={t('profile.supportMessage')}
            rows={4}
            className="uz-input resize-none"
          />
          {supportError && <p className="text-xs font-semibold text-rose-600">{supportError}</p>}
          <button type="submit" className="uz-btn-primary w-full text-sm">
            {t('profile.supportSend')}
          </button>
        </form>
      </div>
    </div>
  );
};
