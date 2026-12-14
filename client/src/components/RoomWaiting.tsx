import React, { useState } from 'react';
import { GameRules, RoomState } from '@shared/types';
import { useI18n } from '../i18n/LanguageContext';
import { ExpansionRulesPicker } from './ExpansionRulesPicker';
import { TokenIcon } from './Icons';
import { LanguageToggle } from './LanguageToggle';

interface RoomWaitingProps {
  room: RoomState;
  myPlayerId: string | null;
  lastError: string | null;
  onToggleReady: () => void;
  onUpdateRules: (rules: Partial<GameRules>) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onStartMatch: () => void;
  onLeave: () => void;
}

export const RoomWaiting: React.FC<RoomWaitingProps> = ({
  room,
  myPlayerId,
  lastError,
  onToggleReady,
  onUpdateRules,
  onAddBot,
  onRemoveBot,
  onStartMatch,
  onLeave,
}) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const isHost = room.hostId === myPlayerId;
  const me = room.players.find((p) => p.id === myPlayerId);
  const allReady = room.players.every((p) => p.isBot || p.ready);
  const canStart = isHost && room.players.length >= 2 && allReady;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="lobby-shell">
      <header className="lobby-topbar">
        <div className="brand-lockup">
          <div className="brand-badge">M</div>
          <div>
            <h1>{t('waitingRoomTitle')}</h1>
            <p>{t('appTitle')}</p>
          </div>
        </div>
        <div className="topbar-actions">
          <LanguageToggle />
          <button type="button" className="btn-ghost" onClick={onLeave}>
            {t('leaveRoom')}
          </button>
        </div>
      </header>

      <main className="lobby-card waiting-card">
        <div className="room-code-banner">
          <div>
            <span className="code-caption">{t('roomCodeLabel')}</span>
            <div className="room-code-value">{room.code}</div>
          </div>
          <button type="button" className="btn-secondary" onClick={copyCode}>
            {copied ? t('copied') : t('copyCode')}
          </button>
        </div>

        {lastError && <div className="error-banner">{lastError}</div>}

        <div className="waiting-players-header">
          <h3>
            {t('playersInRoom')} ({room.players.length}/6)
          </h3>
          {isHost && room.players.length < 6 && (
            <button type="button" className="btn-secondary btn-sm" onClick={onAddBot}>
              {t('addBot')}
            </button>
          )}
        </div>

        <div className="waiting-players-list">
          {room.players.map((p) => (
            <div key={p.id} className="waiting-player-row">
              <div className="waiting-player-left">
                <span className="token-circle" style={{ borderColor: p.color }}>
                  <TokenIcon token={p.token} size={22} color={p.color} />
                </span>
                <div>
                  <strong>{p.name}</strong>
                  <div className="badge-row">
                    {p.isHost && <span className="badge badge-gold">{t('hostBadge')}</span>}
                    {p.isBot && <span className="badge badge-blue">{t('botBadge')}</span>}
                    {!p.connected && !p.isBot && (
                      <span className="badge badge-red">{t('offlineBadge')}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="waiting-player-right">
                <span className={`badge ${p.ready ? 'badge-green' : 'badge-muted'}`}>
                  {p.ready ? t('readyBadge') : t('notReadyBadge')}
                </span>
                {isHost && p.isBot && (
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => onRemoveBot(p.id)}
                  >
                    {t('removeBot')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <ExpansionRulesPicker
          rules={room.rules}
          disabled={!isHost}
          onChange={onUpdateRules}
        />

        <div className="waiting-footer">
          {!isHost && me && (
            <button type="button" className="btn-primary btn-lg" onClick={onToggleReady}>
              {me.ready ? t('cancelReady') : t('toggleReady')}
            </button>
          )}

          {isHost && (
            <div className="host-start-area">
              {room.players.length < 2 && <p className="hint-text">{t('needTwoPlayers')}</p>}
              {room.players.length >= 2 && !allReady && (
                <p className="hint-text">{t('waitAllReady')}</p>
              )}
              <button
                type="button"
                disabled={!canStart}
                className="btn-primary btn-lg"
                onClick={onStartMatch}
              >
                {t('startMatch')}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
