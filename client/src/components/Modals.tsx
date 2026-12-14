import React, { useEffect, useState } from 'react';
import {
  BOARD_TILES,
  COLOR_GROUP_HEX,
  COLOR_GROUP_TILES,
  getTile,
  isOwnableTile,
} from '@shared/boardData';
import {
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  getEffectiveBuildCost,
  getPlayerNetWorth,
  getUnmortgageCost,
} from '@shared/engine';
import { getTileDisplayName, getTileShortName } from '@shared/mapThemes';
import { POWER_CARDS_META } from '@shared/powerCards';
import { GameAction, GameState, PowerCardInstance } from '@shared/types';
import { useI18n } from '../i18n/LanguageContext';
import { ChanceIcon, ChestIcon, TokenIcon } from './Icons';

/* ---------------- PROPERTY TITLE DEED MODAL ---------------- */
export const PropertyDeedModal: React.FC<{
  tileId: number;
  game: GameState;
  myPlayerId: string | null;
  onAction: (action: GameAction) => void;
  onClose: () => void;
}> = ({ tileId, game, myPlayerId, onAction, onClose }) => {
  const { t, locale } = useI18n();
  const tile = getTile(tileId);
  const prop = game.properties[tileId];
  const mapTheme = game.rules.mapTheme;
  const owner = prop?.ownerId ? game.players.find((p) => p.id === prop.ownerId) : null;
  const isOwner = !!myPlayerId && prop?.ownerId === myPlayerId;
  const effectiveBuildCost =
    isOwner && myPlayerId ? getEffectiveBuildCost(game, myPlayerId, tileId) : (tile.houseCost ?? 0);
  const canManageNow =
    isOwner &&
    ((game.phase === 'WAITING_ROLL' || game.phase === 'TURN_END') &&
      game.players[game.currentPlayerIndex]?.id === myPlayerId ||
      (game.phase === 'DEBT_RESOLUTION' && game.debt?.debtorId === myPlayerId));

  const buildCheck = isOwner ? canBuildHouse(game, myPlayerId, tileId) : { ok: false };
  const sellCheck = isOwner ? canSellHouse(game, myPlayerId, tileId) : { ok: false };
  const mortgageCheck = isOwner ? canMortgage(game, myPlayerId, tileId) : { ok: false };
  const unmortgageCheck = isOwner ? canUnmortgage(game, myPlayerId, tileId) : { ok: false };
  const headerBg = tile.colorGroup ? COLOR_GROUP_HEX[tile.colorGroup] : '#2B313E';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card deed-card" onClick={(e) => e.stopPropagation()}>
        <div className="deed-header" style={{ backgroundColor: headerBg }}>
          <h3>{getTileDisplayName(tile.id, mapTheme, locale)}</h3>
          {tile.price && <span className="deed-price">${tile.price}</span>}
        </div>

        <div className="deed-body">
          {prop?.mortgaged && <div className="mortgaged-stamp">{t('deedMortgagedTag')}</div>}
          {prop && prop.frozenRounds > 0 && (
            <div className="frozen-stamp">
              {t('frozenBadge')} ({prop.frozenRounds})
            </div>
          )}

          {isOwnableTile(tile) && (
            <div className="deed-owner-row">
              <span>{t('deedOwner')}:</span>
              <strong style={{ color: owner?.color }}>
                {owner ? owner.name : t('deedUnowned')}
              </strong>
            </div>
          )}

          {tile.type === 'PROPERTY' && tile.rents && (
            <table className="deed-rent-table">
              <tbody>
                <tr>
                  <td>{t('deedRent')}</td>
                  <td>${tile.rents[0]}</td>
                </tr>
                <tr>
                  <td>{t('deedFullSet')}</td>
                  <td>${tile.rents[0] * 2}</td>
                </tr>
                <tr className={prop?.houses === 1 ? 'current-level' : ''}>
                  <td>{t('deed1House')}</td>
                  <td>${tile.rents[1]}</td>
                </tr>
                <tr className={prop?.houses === 2 ? 'current-level' : ''}>
                  <td>{t('deed2Houses')}</td>
                  <td>${tile.rents[2]}</td>
                </tr>
                <tr className={prop?.houses === 3 ? 'current-level' : ''}>
                  <td>{t('deed3Houses')}</td>
                  <td>${tile.rents[3]}</td>
                </tr>
                <tr className={prop?.houses === 4 ? 'current-level' : ''}>
                  <td>{t('deed4Houses')}</td>
                  <td>${tile.rents[4]}</td>
                </tr>
                <tr className={prop?.houses === 5 ? 'current-level' : ''}>
                  <td>{t('deedHotel')}</td>
                  <td>${tile.rents[5]}</td>
                </tr>
              </tbody>
            </table>
          )}

          {tile.type === 'RAILROAD' && <p className="deed-special-desc">{t('railroadRentDesc')}</p>}
          {tile.type === 'UTILITY' && <p className="deed-special-desc">{t('utilityRentDesc')}</p>}

          {isOwnableTile(tile) && (
            <div className="deed-meta">
              {tile.houseCost && (
                <div>
                  <span>{t('deedHouseCost')}</span>
                  <strong>${tile.houseCost}</strong>
                </div>
              )}
              <div>
                <span>{t('deedMortgageValue')}</span>
                <strong>${tile.mortgageValue}</strong>
              </div>
              <div>
                <span>{t('deedUnmortgageCost')}</span>
                <strong>${getUnmortgageCost(tileId)}</strong>
              </div>
            </div>
          )}

          {canManageNow && myPlayerId && (
            <div className="deed-actions">
              {tile.type === 'PROPERTY' && game.phase !== 'DEBT_RESOLUTION' && (
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={!buildCheck.ok}
                  onClick={() => onAction({ type: 'BUILD_HOUSE', playerId: myPlayerId, tileId })}
                >
                  {prop.houses === 4 ? t('buildHotel') : t('buildHouse')} (${effectiveBuildCost})
                </button>
              )}
              {tile.type === 'PROPERTY' && prop.houses > 0 && (
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={!sellCheck.ok}
                  onClick={() => onAction({ type: 'SELL_HOUSE', playerId: myPlayerId, tileId })}
                >
                  {prop.houses === 5 ? t('sellHotel') : t('sellHouse')} (+$
                  {Math.floor((tile.houseCost ?? 0) / 2)})
                </button>
              )}
              {!prop.mortgaged ? (
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={!mortgageCheck.ok}
                  onClick={() =>
                    onAction({ type: 'MORTGAGE_PROPERTY', playerId: myPlayerId, tileId })
                  }
                >
                  {t('mortgage')} (+${tile.mortgageValue})
                </button>
              ) : (
                game.phase !== 'DEBT_RESOLUTION' && (
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    disabled={!unmortgageCheck.ok}
                    onClick={() =>
                      onAction({ type: 'UNMORTGAGE_PROPERTY', playerId: myPlayerId, tileId })
                    }
                  >
                    {t('unmortgage')} (-${getUnmortgageCost(tileId)})
                  </button>
                )
              )}
            </div>
          )}

          <button type="button" className="btn-ghost full-width" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- AUCTION MODAL ---------------- */
export const AuctionModal: React.FC<{
  game: GameState;
  myPlayerId: string | null;
  onAction: (action: GameAction) => void;
}> = ({ game, myPlayerId, onAction }) => {
  const { t, locale } = useI18n();
  const auction = game.auction;
  if (!auction) return null;

  const tile = getTile(auction.tileId);
  const currentBidderId = auction.activeBidderIds[auction.currentBidderIndex];
  const currentBidder = game.players.find((p) => p.id === currentBidderId);
  const highestBidder = auction.highestBidderId
    ? game.players.find((p) => p.id === auction.highestBidderId)
    : null;
  const isMyBidTurn = !!myPlayerId && currentBidderId === myPlayerId;
  const me = myPlayerId ? game.players.find((p) => p.id === myPlayerId) : null;
  const minBid = auction.currentBid === 0 ? 10 : auction.currentBid + 10;

  return (
    <div className="modal-backdrop">
      <div className="modal-card auction-card">
        <div
          className="deed-header"
          style={{
            backgroundColor: tile.colorGroup ? COLOR_GROUP_HEX[tile.colorGroup] : '#2B313E',
          }}
        >
          <span className="modal-kicker">{t('auctionTitle')}</span>
          <h3>{getTileDisplayName(tile.id, game.rules.mapTheme, locale)}</h3>
        </div>

        <div className="modal-body">
          <div className="auction-summary">
            <div>
              <span>{t('currentHighestBid')}</span>
              <strong className="big-money">${auction.currentBid}</strong>
            </div>
            <div>
              <span>{t('leadingBidder')}</span>
              <strong style={{ color: highestBidder?.color }}>
                {highestBidder ? highestBidder.name : t('noBidsYet')}
              </strong>
            </div>
          </div>

          <div className="auction-turn-banner">
            {t('currentBidderTurn')}:{' '}
            <strong style={{ color: currentBidder?.color }}>{currentBidder?.name}</strong>
          </div>

          {isMyBidTurn && me && (
            <div className="auction-controls">
              <div className="bid-quick-row">
                {[minBid, minBid + 20, minBid + 50, minBid + 100].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="btn-primary btn-sm"
                    disabled={me.cash < amt}
                    onClick={() => onAction({ type: 'PLACE_BID', playerId: me.id, amount: amt })}
                  >
                    {t('bidButton')} ${amt}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn-danger full-width"
                onClick={() => onAction({ type: 'PASS_AUCTION', playerId: me.id })}
              >
                {t('passAuction')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- CARD REVEAL MODAL ---------------- */
export const CardRevealModal: React.FC<{
  game: GameState;
  myPlayerId: string | null;
  onAction: (action: GameAction) => void;
}> = ({ game, myPlayerId, onAction }) => {
  const { t, pick } = useI18n();
  const pending = game.pendingCard;
  if (!pending) return null;

  const isChance = pending.card.deck === 'CHANCE';
  const canConfirm = pending.playerId === myPlayerId;

  return (
    <div className="modal-backdrop">
      <div className={`modal-card card-reveal ${isChance ? 'card-chance' : 'card-chest'}`}>
        <div className="card-reveal-badge">
          {isChance ? <ChanceIcon size={28} /> : <ChestIcon size={28} />}
          <span>{isChance ? t('chanceCard') : t('chestCard')}</span>
        </div>
        <h3>{pick(pending.card.title)}</h3>
        <p className="card-reveal-desc">{pick(pending.card.description)}</p>
        {canConfirm && myPlayerId && (
          <button
            type="button"
            className="btn-primary btn-lg full-width"
            onClick={() => onAction({ type: 'ACKNOWLEDGE_CARD', playerId: myPlayerId })}
          >
            {t('confirmCard')}
          </button>
        )}
      </div>
    </div>
  );
};

/* ---------------- TRADE MODAL (CREATE & RESPOND) ---------------- */
export const TradeModal: React.FC<{
  game: GameState;
  myPlayerId: string;
  onAction: (action: GameAction) => void;
  onClose: () => void;
}> = ({ game, myPlayerId, onAction, onClose }) => {
  const { t, locale } = useI18n();
  const me = game.players.find((p) => p.id === myPlayerId)!;
  const partners = game.players.filter((p) => p.id !== myPlayerId && !p.bankrupt);

  const [partnerId, setPartnerId] = useState(partners[0]?.id ?? '');
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerTileIds, setOfferTileIds] = useState<number[]>([]);
  const [requestTileIds, setRequestTileIds] = useState<number[]>([]);
  const [offerJailCards, setOfferJailCards] = useState(0);
  const [requestJailCards, setRequestJailCards] = useState(0);

  const partner = partners.find((p) => p.id === partnerId) ?? partners[0];

  const getTradableTiles = (ownerId: string) =>
    Object.values(game.properties)
      .filter((p) => {
        if (p.ownerId !== ownerId) return false;
        const tile = BOARD_TILES[p.tileId];
        if (tile.colorGroup) {
          return !COLOR_GROUP_TILES[tile.colorGroup].some(
            (gid) => game.properties[gid].houses > 0,
          );
        }
        return true;
      })
      .map((p) => BOARD_TILES[p.tileId]);

  const myTiles = getTradableTiles(me.id);
  const partnerTiles = partner ? getTradableTiles(partner.id) : [];

  const toggleId = (list: number[], setList: (v: number[]) => void, id: number) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = () => {
    if (!partner) return;
    onAction({
      type: 'PROPOSE_TRADE',
      playerId: me.id,
      toPlayerId: partner.id,
      offerCash: Math.max(0, Math.min(me.cash, offerCash)),
      requestCash: Math.max(0, Math.min(partner.cash, requestCash)),
      offerTileIds,
      requestTileIds,
      offerJailCards,
      requestJailCards,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card trade-card" onClick={(e) => e.stopPropagation()}>
        <div className="deed-header" style={{ backgroundColor: '#2B313E' }}>
          <h3>{t('tradeTitle')}</h3>
        </div>
        <div className="modal-body">
          <label className="field-label inline-row">
            <span>{t('selectPartner')}</span>
            <select
              className="select-input"
              value={partner?.id ?? ''}
              onChange={(e) => {
                setPartnerId(e.target.value);
                setRequestTileIds([]);
                setRequestCash(0);
                setRequestJailCards(0);
              }}
            >
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (${p.cash})
                </option>
              ))}
            </select>
          </label>

          <div className="trade-columns">
            <div className="trade-col">
              <h4>
                {t('youOffer')} ({me.name})
              </h4>
              <label className="field-label">
                {t('cashAmount')} (max ${me.cash})
                <input
                  type="number"
                  min={0}
                  max={me.cash}
                  step={10}
                  className="text-input"
                  value={offerCash}
                  onChange={(e) => setOfferCash(Number(e.target.value) || 0)}
                />
              </label>
              {me.getOutOfJailCards.length > 0 && (
                <label className="field-label">
                  {t('jailCardsCount')}
                  <input
                    type="number"
                    min={0}
                    max={me.getOutOfJailCards.length}
                    className="text-input"
                    value={offerJailCards}
                    onChange={(e) => setOfferJailCards(Number(e.target.value) || 0)}
                  />
                </label>
              )}
              <div className="trade-tile-list">
                {myTiles.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    className={`trade-tile-chip ${offerTileIds.includes(tile.id) ? 'selected' : ''}`}
                    onClick={() => toggleId(offerTileIds, setOfferTileIds, tile.id)}
                  >
                    {tile.colorGroup && (
                      <span
                        className="chip-dot"
                        style={{ backgroundColor: COLOR_GROUP_HEX[tile.colorGroup] }}
                      />
                    )}
                    <span>{getTileShortName(tile.id, game.rules.mapTheme, locale)}</span>
                  </button>
                ))}
              </div>
            </div>

            {partner && (
              <div className="trade-col">
                <h4>
                  {t('youRequest')} ({partner.name})
                </h4>
                <label className="field-label">
                  {t('cashAmount')} (max ${partner.cash})
                  <input
                    type="number"
                    min={0}
                    max={partner.cash}
                    step={10}
                    className="text-input"
                    value={requestCash}
                    onChange={(e) => setRequestCash(Number(e.target.value) || 0)}
                  />
                </label>
                {partner.getOutOfJailCards.length > 0 && (
                  <label className="field-label">
                    {t('jailCardsCount')}
                    <input
                      type="number"
                      min={0}
                      max={partner.getOutOfJailCards.length}
                      className="text-input"
                      value={requestJailCards}
                      onChange={(e) => setRequestJailCards(Number(e.target.value) || 0)}
                    />
                  </label>
                )}
                <div className="trade-tile-list">
                  {partnerTiles.map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      className={`trade-tile-chip ${
                        requestTileIds.includes(tile.id) ? 'selected' : ''
                      }`}
                      onClick={() => toggleId(requestTileIds, setRequestTileIds, tile.id)}
                    >
                      {tile.colorGroup && (
                        <span
                          className="chip-dot"
                          style={{ backgroundColor: COLOR_GROUP_HEX[tile.colorGroup] }}
                        />
                      )}
                      <span>{getTileShortName(tile.id, game.rules.mapTheme, locale)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer-row">
            <button type="button" className="btn-ghost" onClick={onClose}>
              {t('close')}
            </button>
            <button type="button" className="btn-primary" onClick={handleSubmit}>
              {t('sendOffer')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- INCOMING TRADE POPUP ---------------- */
export const IncomingTradeModal: React.FC<{
  game: GameState;
  myPlayerId: string | null;
  onAction: (action: GameAction) => void;
}> = ({ game, myPlayerId, onAction }) => {
  const { t, locale } = useI18n();
  const trade = game.pendingTrade;
  if (!trade) return null;

  const from = game.players.find((p) => p.id === trade.fromPlayerId)!;
  const to = game.players.find((p) => p.id === trade.toPlayerId)!;
  const isRecipient = myPlayerId === trade.toPlayerId;
  const isSender = myPlayerId === trade.fromPlayerId;
  if (!isRecipient && !isSender) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card trade-card">
        <div className="deed-header" style={{ backgroundColor: '#1E4E8C' }}>
          <h3>{t('incomingTradeTitle')}</h3>
        </div>
        <div className="modal-body">
          <div className="trade-columns">
            <div className="trade-col">
              <h4>{from.name}</h4>
              {trade.offerCash > 0 && <p>+ ${trade.offerCash}</p>}
              {trade.offerJailCards > 0 && (
                <p>
                  + {trade.offerJailCards} {t('jailCards')}
                </p>
              )}
              {trade.offerTileIds.map((id) => (
                <div key={id} className="trade-review-item">
                  {getTileDisplayName(id, game.rules.mapTheme, locale)}
                </div>
              ))}
            </div>
            <div className="trade-col">
              <h4>{to.name}</h4>
              {trade.requestCash > 0 && <p>+ ${trade.requestCash}</p>}
              {trade.requestJailCards > 0 && (
                <p>
                  + {trade.requestJailCards} {t('jailCards')}
                </p>
              )}
              {trade.requestTileIds.map((id) => (
                <div key={id} className="trade-review-item">
                  {getTileDisplayName(id, game.rules.mapTheme, locale)}
                </div>
              ))}
            </div>
          </div>

          {isRecipient && myPlayerId ? (
            <div className="modal-footer-row">
              <button
                type="button"
                className="btn-danger"
                onClick={() => onAction({ type: 'RESPOND_TRADE', playerId: myPlayerId, accept: false })}
              >
                {t('rejectTrade')}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => onAction({ type: 'RESPOND_TRADE', playerId: myPlayerId, accept: true })}
              >
                {t('acceptTrade')}
              </button>
            </div>
          ) : (
            <div className="modal-footer-row">
              <span className="hint-text">{t('waitingTradeReply')}</span>
              {myPlayerId && (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => onAction({ type: 'CANCEL_TRADE', playerId: myPlayerId })}
                >
                  {t('cancelTrade')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- GAME OVER MODAL ---------------- */
export const GameOverModal: React.FC<{
  game: GameState;
  onBackToLobby: () => void;
}> = ({ game, onBackToLobby }) => {
  const { t } = useI18n();
  if (game.phase !== 'GAME_OVER') return null;

  const winner = game.players.find((p) => p.id === game.winnerId);
  const ranked = [...game.players].sort(
    (a, b) => getPlayerNetWorth(game, b.id) - getPlayerNetWorth(game, a.id),
  );

  return (
    <div className="modal-backdrop">
      <div className="modal-card gameover-card">
        <span className="modal-kicker">{t('gameOverTitle')}</span>
        <h2>{t('winnerBanner')}</h2>
        {winner && (
          <div className="winner-highlight" style={{ borderColor: winner.color }}>
            <TokenIcon token={winner.token} size={36} color={winner.color} />
            <strong>{winner.name}</strong>
            <span>${getPlayerNetWorth(game, winner.id).toLocaleString()}</span>
          </div>
        )}

        <div className="gameover-ranking">
          {ranked.map((p, i) => (
            <div key={p.id} className="rank-row">
              <span>
                #{i + 1} {p.name}
              </span>
              <strong>${getPlayerNetWorth(game, p.id).toLocaleString()}</strong>
            </div>
          ))}
        </div>

        <button type="button" className="btn-primary btn-lg full-width" onClick={onBackToLobby}>
          {t('backToLobby')}
        </button>
      </div>
    </div>
  );
};

/* ---------------- 10s BLIND AUCTION MODAL ---------------- */
export const BlindAuctionModal: React.FC<{
  game: GameState;
  myPlayerId: string | null;
  onAction: (action: GameAction) => void;
}> = ({ game, myPlayerId, onAction }) => {
  const { t, locale } = useI18n();
  const ba = game.blindAuction;
  const me = myPlayerId ? game.players.find((p) => p.id === myPlayerId) : null;
  const [bidInput, setBidInput] = useState(50);
  const [secsLeft, setSecsLeft] = useState(10);

  useEffect(() => {
    if (!ba) return;
    setBidInput(Math.max(10, Math.min(50, me?.cash ?? 50)));
  }, [ba?.tileId, ba?.endsAt]);

  useEffect(() => {
    if (!ba) return;
    const update = () => {
      setSecsLeft(Math.max(0, Math.ceil((ba.endsAt - Date.now()) / 1000)));
    };
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [ba?.endsAt]);

  if (!ba) return null;
  const tile = getTile(ba.tileId);
  const isEligible = !!me && ba.eligibleBidderIds.includes(me.id);
  const myBid = me ? ba.bids[me.id] : null;
  const hasSubmitted = myBid !== null && myBid !== undefined;

  return (
    <div className="modal-backdrop">
      <div className="modal-card auction-card">
        <div
          className="deed-header"
          style={{
            backgroundColor: tile.colorGroup ? COLOR_GROUP_HEX[tile.colorGroup] : '#2B313E',
          }}
        >
          <div>
            <span className="modal-kicker">{t('blindAuctionTitleModal')}</span>
            <h3>{getTileDisplayName(tile.id, game.rules.mapTheme, locale)}</h3>
          </div>
          <span className="deed-price">{secsLeft}s</span>
        </div>

        <div className="modal-body">
          <p className="deed-special-desc">{t('blindAuctionSubtitle')}</p>

          <div className="blind-status-list">
            {ba.eligibleBidderIds.map((bidderId) => {
              const p = game.players.find((x) => x.id === bidderId);
              if (!p) return null;
              const locked = ba.bids[bidderId] !== null;
              return (
                <div key={bidderId} className="blind-status-row">
                  <strong style={{ color: p.color }}>{p.name}</strong>
                  <span className={`badge ${locked ? 'badge-green' : 'badge-muted'}`}>
                    {locked ? t('bidSubmittedStatus') : t('bidWaitingStatus')}
                  </span>
                </div>
              );
            })}
          </div>

          {isEligible && me && !hasSubmitted ? (
            <div className="auction-controls">
              <label className="field-label">
                {t('cashAmount')} (10 – ${me.cash})
                <input
                  type="number"
                  min={10}
                  max={me.cash}
                  step={10}
                  className="text-input"
                  value={bidInput}
                  onChange={(e) => setBidInput(Number(e.target.value) || 10)}
                />
              </label>
              <div className="bid-quick-row">
                {[20, 50, 100, 150].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={me.cash < amt}
                    onClick={() => setBidInput(amt)}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
              <div className="modal-footer-row">
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => onAction({ type: 'SUBMIT_BLIND_BID', playerId: me.id, amount: 0 })}
                >
                  {t('passAuction')}
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={bidInput < 10 || bidInput > me.cash}
                  onClick={() =>
                    onAction({
                      type: 'SUBMIT_BLIND_BID',
                      playerId: me.id,
                      amount: Math.floor(bidInput),
                    })
                  }
                >
                  {t('lockBid')} (${Math.floor(bidInput)})
                </button>
              </div>
            </div>
          ) : (
            <p className="hint-text" style={{ color: '#374151', textAlign: 'center' }}>
              {t('bidLockedWaiting')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- POWER CARD TARGET MODAL ---------------- */
export const PowerCardTargetModal: React.FC<{
  game: GameState;
  myPlayerId: string;
  card: PowerCardInstance;
  onAction: (action: GameAction) => void;
  onClose: () => void;
}> = ({ game, myPlayerId, card, onAction, onClose }) => {
  const { t, pick, locale } = useI18n();
  const meta = POWER_CARDS_META[card.kind];

  const opponentTiles =
    card.kind === 'FREEZE_TILE'
      ? Object.values(game.properties).filter(
          (p) => p.ownerId && p.ownerId !== myPlayerId && !p.mortgaged && p.frozenRounds === 0,
        )
      : [];

  const opponentPlayers =
    card.kind === 'SWAP_POSITION'
      ? game.players.filter((p) => p.id !== myPlayerId && !p.bankrupt && !p.inJail)
      : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="deed-header" style={{ backgroundColor: meta.accent }}>
          <h3>{pick(meta.name)}</h3>
        </div>
        <div className="modal-body">
          <p className="deed-special-desc">
            {card.kind === 'FREEZE_TILE' ? t('selectTargetTile') : t('selectTargetPlayer')}
          </p>

          {card.kind === 'FREEZE_TILE' && (
            <div className="target-list">
              {opponentTiles.length === 0 ? (
                <p className="hint-text" style={{ color: '#4b5563' }}>
                  {t('noValidTargets')}
                </p>
              ) : (
                opponentTiles.map((p) => {
                  const owner = game.players.find((x) => x.id === p.ownerId);
                  return (
                    <button
                      key={p.tileId}
                      type="button"
                      className="btn-secondary full-width target-btn"
                      onClick={() => {
                        onAction({
                          type: 'USE_POWER_CARD',
                          playerId: myPlayerId,
                          cardId: card.id,
                          targetTileId: p.tileId,
                        });
                        onClose();
                      }}
                    >
                      <span>{getTileDisplayName(p.tileId, game.rules.mapTheme, locale)}</span>
                      <strong style={{ color: owner?.color }}>{owner?.name}</strong>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {card.kind === 'SWAP_POSITION' && (
            <div className="target-list">
              {opponentPlayers.length === 0 ? (
                <p className="hint-text" style={{ color: '#4b5563' }}>
                  {t('noValidTargets')}
                </p>
              ) : (
                opponentPlayers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="btn-secondary full-width target-btn"
                    onClick={() => {
                      onAction({
                        type: 'USE_POWER_CARD',
                        playerId: myPlayerId,
                        cardId: card.id,
                        targetPlayerId: p.id,
                      });
                      onClose();
                    }}
                  >
                    <strong style={{ color: p.color }}>{p.name}</strong>
                    <span>{getTileShortName(p.position, game.rules.mapTheme, locale)}</span>
                  </button>
                ))
              )}
            </div>
          )}

          <button type="button" className="btn-ghost full-width" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};
