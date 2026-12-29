import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, MessageSquare, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';
import { formatTime } from '../utils/format';

export const MessagesPage: React.FC = () => {
  const {
    rides,
    messages,
    role,
    passengerProfile,
    currentDriverId,
    activeChatRideId,
    setActiveChatRideId,
    sendMessage,
    markRideMessagesRead,
    t,
  } = useApp();

  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  // Only show conversations the current role/participant is authorized to access
  const conversations = useMemo(() => {
    return rides.filter((r) => {
      if (!r.driverId) return false;
      if (role === 'driver') return r.driverId === currentDriverId;
      if (role === 'passenger') return r.passengerId === passengerProfile.id;
      return false;
    });
  }, [rides, role, currentDriverId, passengerProfile.id]);

  const selectedRideId =
    activeChatRideId && conversations.some((c) => c.id === activeChatRideId)
      ? activeChatRideId
      : conversations[0]?.id ?? null;

  const selectedRide = conversations.find((c) => c.id === selectedRideId) ?? null;

  const threadMessages = useMemo(
    () => messages.filter((m) => m.rideId === selectedRideId),
    [messages, selectedRideId]
  );

  useEffect(() => {
    if (selectedRideId) {
      markRideMessagesRead(selectedRideId);
    }
  }, [selectedRideId, threadMessages.length, markRideMessagesRead]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, selectedRideId]);

  const quickMessages =
    role === 'driver'
      ? [t('messages.quick.drv1'), t('messages.quick.drv2'), t('messages.quick.drv3')]
      : [
          t('messages.quick.1'),
          t('messages.quick.2'),
          t('messages.quick.3'),
          t('messages.quick.4'),
        ];

  const handleSend = (textToSend?: string) => {
    if (!selectedRideId) return;
    const text = (textToSend ?? draft).trim();
    if (!text) return;
    const ok = sendMessage(selectedRideId, text);
    if (ok && !textToSend) setDraft('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#171717] dark:text-white">
          {t('messages.title')}
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          {t('messages.subtitle')}
        </p>
      </div>

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title={t('messages.noConversations')}
          description={t('messages.noConversationsHint')}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          {/* Conversations List */}
          <aside className="uz-card overflow-hidden">
            <div className="border-b border-neutral-100 px-4 py-3 dark:border-neutral-800">
              <p className="text-xs font-bold uppercase tracking-wide text-neutral-400">
                {t('messages.selectRide')}
              </p>
            </div>
            <div className="max-h-[460px] divide-y divide-neutral-100 overflow-y-auto dark:divide-neutral-800">
              {conversations.map((ride) => {
                const rideMsgs = messages.filter((m) => m.rideId === ride.id);
                const last = rideMsgs[rideMsgs.length - 1];
                const unread = rideMsgs.filter((m) => !m.read && m.senderRole !== role).length;
                const active = ride.id === selectedRideId;
                const peerName = role === 'driver' ? ride.passengerName : (ride.driverName ?? 'Driver');
                return (
                  <button
                    key={ride.id}
                    type="button"
                    onClick={() => setActiveChatRideId(ride.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      active
                        ? 'bg-[#FFD600]/20 dark:bg-[#FFD600]/10'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#171717] text-xs font-extrabold text-[#FFD600] dark:bg-[#FFD600] dark:text-[#171717]">
                      {peerName
                        .split(' ')
                        .map((w) => w[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[#171717] dark:text-white">
                          {peerName}
                        </p>
                        {unread > 0 && (
                          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                            {unread}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-neutral-500">
                        {ride.code} · {ride.destination.name}
                      </p>
                      {last && (
                        <p className="mt-0.5 truncate text-xs text-neutral-500 dark:text-neutral-400">
                          {last.text}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Chat Thread */}
          <section className="uz-card flex min-h-[500px] flex-col overflow-hidden">
            {selectedRide && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-5 py-3.5 dark:border-neutral-800">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#171717] dark:text-white">
                      {role === 'driver' ? selectedRide.passengerName : selectedRide.driverName}
                    </h2>
                    <p className="text-xs text-neutral-500">
                      {selectedRide.code} · {selectedRide.vehicleLabel ?? ''} {selectedRide.vehiclePlate ?? ''}
                    </p>
                  </div>
                  <StatusBadge status={selectedRide.status} />
                </div>

                {/* Security notice */}
                <div className="flex items-center gap-2 bg-[#F5F5F5] px-5 py-2 text-[11px] text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{t('messages.accessNotice')}</span>
                </div>

                {/* Messages Area */}
                <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                  {threadMessages.length === 0 ? (
                    <p className="py-12 text-center text-xs text-neutral-400">
                      {t('messages.placeholder')}
                    </p>
                  ) : (
                    threadMessages.map((msg) => {
                      const isMine = msg.senderRole === role;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                              isMine
                                ? 'rounded-br-sm bg-[#FFD600] text-[#171717] font-medium'
                                : 'rounded-bl-sm bg-[#F5F5F5] text-[#171717] dark:bg-neutral-800 dark:text-neutral-100'
                            }`}
                          >
                            {msg.text}
                          </div>
                          <span className="mt-1 px-1 text-[10px] text-neutral-400">
                            {msg.senderName} · {formatTime(msg.createdAt)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={endRef} />
                </div>

                {/* Quick Messages */}
                <div className="border-t border-neutral-100 px-4 pt-3 dark:border-neutral-800">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                    {t('messages.quickTitle')}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pb-2.5">
                    {quickMessages.map((qm) => (
                      <button
                        key={qm}
                        type="button"
                        onClick={() => handleSend(qm)}
                        className="rounded-full bg-[#F5F5F5] px-3 py-1.5 text-[11px] font-semibold text-[#171717] hover:bg-[#FFD600] dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-[#FFD600] dark:hover:text-[#171717] transition-colors"
                      >
                        {qm}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Input Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-center gap-2 border-t border-neutral-100 p-3 dark:border-neutral-800"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t('messages.placeholder')}
                    className="uz-input flex-1"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className="uz-btn-primary px-4 py-3 text-sm"
                    aria-label={t('messages.send')}
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
