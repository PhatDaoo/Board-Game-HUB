import React, { useState } from 'react';
import { getTile } from '@shared/boardData';
import { getPlayerNetWorth } from '@shared/engine';
import { getTileDisplayName } from '@shared/mapThemes';
import { POWER_CARDS_META } from '@shared/powerCards';
import { ChatMessage, EmoteId, GameAction, GameState, PowerCardInstance } from '@shared/types';
import { useI18n } from '../i18n/LanguageContext';
import { EmoteSvg } from './BoardFXLayer';
import { TokenIcon } from './Icons';

const EMOTE_LIST: EmoteId[] = ['clap', 'laugh', 'shock', 'crown', 'cool', 'fire'];

interface PlayerSidebarProps {
  game: GameState;
  myPlayerId: string | null;
  isOnline: boolean;
  isPassAndPlay: boolean;
  isAnimating: boolean;
  chat: ChatMessage[];
  onAction: (action: GameAction) => void;
  onOpenTrade: () => void;
  onUsePowerCard: (card: PowerCardInstance) => void;
  onSendEmote: (emoteId: EmoteId) => void;
  onSendChat: (text: string) => void;
}

export const PlayerSidebar: React.FC<PlayerSidebarProps> = ({
  game,
  myPlayerId,
  isOnline,
  isPassAndPlay,
  isAnimating,
  chat,
  onAction,
  onOpenTrade,
  onUsePowerCard,
  onSendEmote,
  onSendChat,
}) => {
  const { t, pick, locale, formatLog } = useI18n();
  const [feedTab, setFeedTab] = useState<'log' | 'chat'>('log');
  const [chatText, setChatText] = useState('');

  const currentPlayer = game.players[game.currentPlayerIndex];
  const me = game.players.find((p) => p.id === myPlayerId) ?? null;
  const isMyTurn = !!me && currentPlayer?.id === me.id && !me.bankrupt;
  const isMyDebt = game.phase === 'DEBT_RESOLUTION' && game.debt?.debtorId === me?.id;
  const currentTile = currentPlayer ? getTile(currentPlayer.position) : null;
  const canUsePowerCardNow =
    isMyTurn &&
    !isAnimating &&
    game.rules.enablePowerCards &&
    (game.phase === 'WAITING_ROLL' || game.phase === 'TURN_END');

  const canTradeNow =
    !!me &&
    !me.bankrupt &&
    !game.pendingTrade &&
    (game.phase === 'WAITING_ROLL' ||
      game.phase === 'TURN_END' ||
      game.phase === 'DEBT_RESOLUTION');

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText);
    setChatText('');
  };

  return (
    <aside className="game-sidebar">
      {/* Pass & Play indicator */}
      {isPassAndPlay && me && (
        <div className="pass-play-banner" style={{ borderLeftColor: me.color }}>
          {t('passAndPlayBanner')}: <strong>{me.name}</strong>
        </div>
      )}

      {/* Contextual Action Deck */}
      <section className="panel action-panel">
        <div className="panel-header">
          <span>
            {isMyTurn ? (
              <strong className="your-turn-text">{t('yourTurn')}</strong>
            ) : (
              <span>
                {t('currentTurn')}: <strong>{currentPlayer?.name}</strong>
              </span>
            )}
          </span>
          {currentPlayer?.inJail && (
            <span className="badge badge-red">{t('inJailStatus')}</span>
          )}
        </div>

        {/* Debt Resolution Banner */}
        {!isAnimating && isMyDebt && game.debt && me && (
          <div className="debt-box">
            <strong>
              {t('debtBanner')}: ${game.debt.amount}
            </strong>
            <p>{t('debtInstruction')}</p>
            <div className="action-btn-group">
              <button
                type="button"
                className="btn-primary"
                disabled={me.cash < game.debt.amount}
                onClick={() => onAction({ type: 'RESOLVE_DEBT', playerId: me.id })}
              >
                {t('resolveDebt')} (${game.debt.amount})
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => onAction({ type: 'DECLARE_BANKRUPTCY', playerId: me.id })}
              >
                {t('declareBankruptcy')}
              </button>
            </div>
          </div>
        )}

        {/* Waiting Roll */}
        {!isAnimating && isMyTurn && game.phase === 'WAITING_ROLL' && me && (
          <div className="action-btn-group">
            {me.inJail ? (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onAction({ type: 'ROLL_DICE', playerId: me.id })}
                >
                  {t('tryRollDoubles')}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={me.cash < 50}
                  onClick={() => onAction({ type: 'PAY_JAIL_FINE', playerId: me.id })}
                >
                  {t('payJailFine')}
                </button>
                {me.getOutOfJailCards.length > 0 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onAction({ type: 'USE_JAIL_CARD', playerId: me.id })}
                  >
                    {t('useJailCard')}
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                className="btn-primary btn-lg"
                onClick={() => onAction({ type: 'ROLL_DICE', playerId: me.id })}
              >
                {game.canRollAgain ? t('rollAgain') : t('rollDice')}
              </button>
            )}
          </div>
        )}

        {/* Landed on unowned property */}
        {!isAnimating && isMyTurn && game.phase === 'LANDED_DECISION' && me && currentTile && (
          <div className="buy-decision-box">
            <div className="buy-tile-title">
              <strong>{getTileDisplayName(currentTile.id, game.rules.mapTheme, locale)}</strong>
              <span className="price-tag">${currentTile.price}</span>
            </div>
            <div className="action-btn-group">
              <button
                type="button"
                className="btn-primary"
                disabled={me.cash < (currentTile.price ?? 0)}
                onClick={() => onAction({ type: 'BUY_PROPERTY', playerId: me.id })}
              >
                {t('buyProperty')} (${currentTile.price})
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onAction({ type: 'START_AUCTION', playerId: me.id })}
              >
                {t('startAuction')}
              </button>
            </div>
          </div>
        )}

        {/* Turn End */}
        {!isAnimating && isMyTurn && game.phase === 'TURN_END' && me && (
          <div className="action-btn-group">
            <button
              type="button"
              className="btn-primary btn-lg"
              disabled={!!game.pendingTrade}
              onClick={() => onAction({ type: 'END_TURN', playerId: me.id })}
            >
              {t('endTurn')}
            </button>
          </div>
        )}

        {/* Secondary Actions Row */}
        <div className="secondary-actions-row">
          <button
            type="button"
            className="btn-secondary btn-sm"
            disabled={!canTradeNow}
            onClick={onOpenTrade}
          >
            {t('proposeTrade')}
          </button>
          {isMyTurn && (game.phase === 'WAITING_ROLL' || game.phase === 'TURN_END') && me && (
            <button
              type="button"
              className="btn-ghost btn-sm danger-text"
              onClick={() => onAction({ type: 'DECLARE_BANKRUPTCY', playerId: me.id })}
            >
              {t('declareBankruptcy')}
            </button>
          )}
        </div>

        {/* Quick Emotes Bar */}
        {me && !me.bankrupt && (
          <div className="emotes-bar" aria-label={t('emotesLabel')}>
            {EMOTE_LIST.map((em) => (
              <button
                key={em}
                type="button"
                className="emote-btn"
                onClick={() => onSendEmote(em)}
                title={em}
              >
                <EmoteSvg emoteId={em} size={20} />
              </button>
            ))}
          </div>
        )}

        <p className="hint-text">{t('clickTileHint')}</p>
      </section>

      {/* Secret Power Cards Tray (when expansion enabled) */}
      {game.rules.enablePowerCards && me && !me.bankrupt && (
        <section className="panel power-tray-panel">
          <div className="panel-header">
            <strong>
              {t('powerCardsTray')} ({me.powerCards.length}/3)
            </strong>
            {me.halfBuildActive && (
              <span className="badge badge-green">{t('halfBuildActiveBadge')}</span>
            )}
          </div>
          {me.powerCards.length === 0 ? (
            <p className="hint-text">—</p>
          ) : (
            <div className="power-cards-list">
              {me.powerCards.map((card) => {
                const meta = POWER_CARDS_META[card.kind];
                const isPassive = card.kind === 'RENT_SHIELD';
                return (
                  <div
                    key={card.id}
                    className="power-card-row"
                    style={{ borderLeftColor: meta.accent }}
                  >
                    <div className="power-card-info">
                      <strong>{pick(meta.name)}</strong>
                      <span>{pick(meta.description)}</span>
                    </div>
                    {isPassive ? (
                      <span className="badge badge-blue">{t('passiveCard')}</span>
                    ) : (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        disabled={!canUsePowerCardNow}
                        onClick={() => onUsePowerCard(card)}
                      >
                        {t('useCard')}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Players List */}
      <section className="panel players-panel">
        <div className="players-list">
          {game.players.map((p, idx) => {
            const propCount = Object.values(game.properties).filter(
              (pr) => pr.ownerId === p.id,
            ).length;
            const netWorth = getPlayerNetWorth(game, p.id);
            const isCurrent = idx === game.currentPlayerIndex && !p.bankrupt;

            return (
              <div
                key={p.id}
                className={`player-card ${isCurrent ? 'is-active' : ''} ${
                  p.bankrupt ? 'is-bankrupt' : ''
                }`}
                style={{ borderLeftColor: p.color }}
              >
                <div className="player-card-top">
                  <div className="player-ident">
                    <TokenIcon token={p.token} size={20} color={p.color} />
                    <strong>{p.name}</strong>
                    {p.isBot && <span className="badge badge-blue">{t('botBadge')}</span>}
                    {p.inJail && !p.bankrupt && (
                      <span className="badge badge-red">{t('inJailStatus')}</span>
                    )}
                    {p.bankrupt && (
                      <span className="badge badge-muted">{t('bankruptLabel')}</span>
                    )}
                  </div>
                  <div className="player-cash">${p.cash.toLocaleString()}</div>
                </div>
                <div className="player-card-stats">
                  <span>
                    {t('netWorth')}: <strong>${netWorth.toLocaleString()}</strong>
                  </span>
                  <span>
                    {t('propertiesOwned')}: <strong>{propCount}</strong>
                  </span>
                  {p.getOutOfJailCards.length > 0 && (
                    <span>
                      {t('jailCards')}: <strong>{p.getOutOfJailCards.length}</strong>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Activity Log & Online Chat */}
      <section className="panel feed-panel">
        <div className="feed-tabs">
          <button
            type="button"
            className={`feed-tab ${feedTab === 'log' ? 'active' : ''}`}
            onClick={() => setFeedTab('log')}
          >
            {t('tabLog')}
          </button>
          {isOnline && (
            <button
              type="button"
              className={`feed-tab ${feedTab === 'chat' ? 'active' : ''}`}
              onClick={() => setFeedTab('chat')}
            >
              {t('tabChat')} ({chat.length})
            </button>
          )}
        </div>

        {feedTab === 'log' ? (
          <div className="log-list">
            {game.logs.map((entry) => (
              <div key={entry.id} className="log-item">
                {formatLog(entry, game.rules.mapTheme)}
              </div>
            ))}
          </div>
        ) : (
          <div className="chat-box">
            <div className="chat-messages">
              {chat.map((msg) => (
                <div key={msg.id} className="chat-msg">
                  <strong style={{ color: msg.senderColor }}>{msg.senderName}:</strong>{' '}
                  <span>{msg.text}</span>
                </div>
              ))}
            </div>
            <form className="chat-form" onSubmit={handleChatSubmit}>
              <input
                type="text"
                className="text-input"
                placeholder={t('chatPlaceholder')}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
              />
              <button type="submit" className="btn-secondary btn-sm">
                {t('send')}
              </button>
            </form>
          </div>
        )}
      </section>
    </aside>
  );
};
