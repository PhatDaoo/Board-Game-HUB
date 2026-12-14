import React, { useEffect, useState } from 'react';
import { POWER_CARDS_META } from '@shared/powerCards';
import { PowerCardInstance } from '@shared/types';
import { PendingThrowInput } from './hooks/useBoardAnimation';
import { useGameController } from './hooks/useGameController';
import { useI18n } from './i18n/LanguageContext';
import { SoundIcon } from './components/Icons';
import { LanguageToggle } from './components/LanguageToggle';
import { LobbyScreen } from './components/LobbyScreen';
import {
  AuctionModal,
  BlindAuctionModal,
  CardRevealModal,
  GameOverModal,
  IncomingTradeModal,
  PowerCardTargetModal,
  PropertyDeedModal,
  TradeModal,
} from './components/Modals';
import { MonopolyBoard } from './components/MonopolyBoard';
import { PlayerSidebar } from './components/PlayerSidebar';
import { RoomWaiting } from './components/RoomWaiting';
import { RulesGuideModal } from './components/RulesGuideModal';
import { sound } from './services/sound';

export const App: React.FC = () => {
  const { t } = useI18n();
  const ctrl = useGameController();
  const [selectedTileId, setSelectedTileId] = useState<number | null>(null);
  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [targetPowerCard, setTargetPowerCard] = useState<PowerCardInstance | null>(null);
  const [muted, setMuted] = useState(sound.isMuted());
  const [view3D, setView3D] = useState(true);

  const isInGame = ctrl.mode === 'PLAYING_OFFLINE' || ctrl.mode === 'PLAYING_ONLINE';
  useEffect(() => {
    document.body.classList.toggle('viewport-locked', isInGame);
    return () => {
      document.body.classList.remove('viewport-locked');
    };
  }, [isInGame]);

  const handleToggleSound = () => {
    setMuted(sound.toggleMute());
  };

  if (ctrl.mode === 'LOBBY') {
    return (
      <LobbyScreen
        serverConnected={ctrl.serverConnected}
        lastError={ctrl.lastError}
        onStartOffline={ctrl.startOfflineGame}
        onCreateOnline={ctrl.createOnlineRoom}
        onJoinOnline={ctrl.joinOnlineRoom}
      />
    );
  }

  if (ctrl.mode === 'ONLINE_WAITING' && ctrl.onlineRoom) {
    return (
      <RoomWaiting
        room={ctrl.onlineRoom}
        myPlayerId={ctrl.myPlayerId}
        lastError={ctrl.lastError}
        onToggleReady={ctrl.toggleReady}
        onUpdateRules={ctrl.updateRoomRules}
        onAddBot={ctrl.addBotToRoom}
        onRemoveBot={ctrl.removeBotFromRoom}
        onStartMatch={ctrl.startOnlineMatch}
        onLeave={ctrl.leaveToLobby}
      />
    );
  }

  if (!ctrl.gameState) {
    return null;
  }

  const currentPlayer = ctrl.gameState.players[ctrl.gameState.currentPlayerIndex];
  const canRollNow =
    !!ctrl.myPlayerId &&
    currentPlayer?.id === ctrl.myPlayerId &&
    !currentPlayer.bankrupt &&
    ctrl.gameState.phase === 'WAITING_ROLL' &&
    !ctrl.gameState.pendingTrade &&
    !ctrl.animation.isAnimating;

  const handleThrowDice = (input: PendingThrowInput) => {
    if (!ctrl.myPlayerId || !canRollNow) return;
    ctrl.animation.setPendingThrow(input);
    ctrl.dispatchAction({ type: 'ROLL_DICE', playerId: ctrl.myPlayerId });
  };

  const handleUsePowerCard = (card: PowerCardInstance) => {
    if (!ctrl.myPlayerId) return;
    const meta = POWER_CARDS_META[card.kind];
    if (meta.needsTarget === 'none') {
      ctrl.dispatchAction({
        type: 'USE_POWER_CARD',
        playerId: ctrl.myPlayerId,
        cardId: card.id,
      });
    } else {
      setTargetPowerCard(card);
    }
  };

  return (
    <div className="game-shell">
      <header className="game-topbar">
        <div className="game-topbar-left">
          <span className="brand-badge sm">M</span>
          <strong>{t('appTitle')}</strong>
          {ctrl.onlineRoom && (
            <span className="room-pill">
              {t('roomCodeLabel')}: <strong>{ctrl.onlineRoom.code}</strong>
            </span>
          )}
        </div>

        <div className="topbar-actions">
          <div className="lang-toggle" role="group" aria-label="Camera perspective">
            <button
              type="button"
              className={`lang-toggle-btn ${view3D ? 'active' : ''}`}
              onClick={() => setView3D(true)}
            >
              3D
            </button>
            <button
              type="button"
              className={`lang-toggle-btn ${!view3D ? 'active' : ''}`}
              onClick={() => setView3D(false)}
            >
              2D
            </button>
          </div>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => setGuideOpen(true)}
            title={t('rulesGuideBtn')}
          >
            ?
          </button>
          <button
            type="button"
            className="btn-ghost btn-icon"
            onClick={handleToggleSound}
            title={muted ? t('soundOff') : t('soundOn')}
          >
            <SoundIcon muted={muted} size={18} />
          </button>
          <LanguageToggle />
          <button type="button" className="btn-ghost btn-sm" onClick={ctrl.leaveToLobby}>
            {t('exitGame')}
          </button>
        </div>
      </header>

      <main className="game-layout">
        <div className="board-stage">
          <MonopolyBoard
            game={ctrl.gameState}
            animation={ctrl.animation}
            activeEmotes={ctrl.activeEmotes}
            view3D={view3D}
            canRollNow={canRollNow}
            onThrowDice={handleThrowDice}
            onSelectTile={setSelectedTileId}
          />
        </div>

        <PlayerSidebar
          game={ctrl.gameState}
          myPlayerId={ctrl.myPlayerId}
          isOnline={ctrl.mode === 'PLAYING_ONLINE'}
          isPassAndPlay={ctrl.isPassAndPlay}
          isAnimating={ctrl.animation.isAnimating}
          chat={ctrl.onlineRoom?.chat ?? []}
          onAction={ctrl.dispatchAction}
          onOpenTrade={() => setTradeModalOpen(true)}
          onUsePowerCard={handleUsePowerCard}
          onSendEmote={(em) => ctrl.myPlayerId && ctrl.sendEmote(em, ctrl.myPlayerId)}
          onSendChat={ctrl.sendChat}
        />
      </main>

      {selectedTileId !== null && (
        <PropertyDeedModal
          tileId={selectedTileId}
          game={ctrl.gameState}
          myPlayerId={ctrl.myPlayerId}
          onAction={ctrl.dispatchAction}
          onClose={() => setSelectedTileId(null)}
        />
      )}

      {!ctrl.animation.isAnimating && ctrl.gameState.phase === 'AUCTION' && (
        <AuctionModal
          game={ctrl.gameState}
          myPlayerId={ctrl.myPlayerId}
          onAction={ctrl.dispatchAction}
        />
      )}

      {!ctrl.animation.isAnimating && ctrl.gameState.phase === 'BLIND_AUCTION' && (
        <BlindAuctionModal
          game={ctrl.gameState}
          myPlayerId={ctrl.myPlayerId}
          onAction={ctrl.dispatchAction}
        />
      )}

      {targetPowerCard && ctrl.myPlayerId && (
        <PowerCardTargetModal
          game={ctrl.gameState}
          myPlayerId={ctrl.myPlayerId}
          card={targetPowerCard}
          onAction={ctrl.dispatchAction}
          onClose={() => setTargetPowerCard(null)}
        />
      )}

      {guideOpen && (
        <RulesGuideModal rules={ctrl.gameState.rules} onClose={() => setGuideOpen(false)} />
      )}

      {!ctrl.animation.isAnimating && ctrl.gameState.phase === 'CARD_REVEAL' && (
        <CardRevealModal
          game={ctrl.gameState}
          myPlayerId={ctrl.myPlayerId}
          onAction={ctrl.dispatchAction}
        />
      )}

      {tradeModalOpen && ctrl.myPlayerId && (
        <TradeModal
          game={ctrl.gameState}
          myPlayerId={ctrl.myPlayerId}
          onAction={ctrl.dispatchAction}
          onClose={() => setTradeModalOpen(false)}
        />
      )}

      {ctrl.gameState.pendingTrade && (
        <IncomingTradeModal
          game={ctrl.gameState}
          myPlayerId={ctrl.myPlayerId}
          onAction={ctrl.dispatchAction}
        />
      )}

      {ctrl.gameState.phase === 'GAME_OVER' && (
        <GameOverModal game={ctrl.gameState} onBackToLobby={ctrl.leaveToLobby} />
      )}
    </div>
  );
};
