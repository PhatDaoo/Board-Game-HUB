import React, { useState } from 'react';
import { ALL_TOKENS } from '@shared/boardData';
import { DEFAULT_RULES } from '@shared/engine';
import { GameRules, TokenId } from '@shared/types';
import { OfflineSetup } from '../hooks/useGameController';
import { useI18n } from '../i18n/LanguageContext';
import { TOKEN_LABELS } from '../i18n/translations';
import { ExpansionRulesPicker } from './ExpansionRulesPicker';
import { LanguageToggle } from './LanguageToggle';
import { RulesGuideModal } from './RulesGuideModal';
import { TokenFigurine3D } from './TokenFigurine3D';

interface LobbyScreenProps {
  serverConnected: boolean;
  lastError: string | null;
  onStartOffline: (setup: OfflineSetup) => void;
  onCreateOnline: (name: string, token: TokenId, rules: GameRules) => void;
  onJoinOnline: (code: string, name: string, token: TokenId) => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  serverConnected,
  lastError,
  onStartOffline,
  onCreateOnline,
  onJoinOnline,
}) => {
  const { t, locale } = useI18n();
  const [tab, setTab] = useState<'offline' | 'online'>('offline');
  const [playerName, setPlayerName] = useState('Player 1');
  const [token, setToken] = useState<TokenId>('tophat');
  const [humanCount, setHumanCount] = useState(1);
  const [botCount, setBotCount] = useState(3);
  const [rules, setRules] = useState<GameRules>({ ...DEFAULT_RULES });
  const [joinCode, setJoinCode] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);

  const patchRules = (patch: Partial<GameRules>) => {
    setRules((prev) => ({ ...prev, ...patch }));
  };

  const handleHumanChange = (val: number) => {
    setHumanCount(val);
    const maxBots = 6 - val;
    if (botCount > maxBots) setBotCount(maxBots);
    if (val + botCount < 2) setBotCount(2 - val);
  };

  const handleBotChange = (val: number) => {
    setBotCount(val);
    if (humanCount + val < 2) setHumanCount(2 - val);
  };

  const errorText = (() => {
    if (!lastError) return null;
    if (lastError === 'ROOM_NOT_FOUND') return t('errorRoomNotFound');
    if (lastError === 'ROOM_FULL') return t('errorRoomFull');
    if (lastError === 'GAME_ALREADY_STARTED') return t('errorGameStarted');
    return `${t('errorGeneric')} (${lastError})`;
  })();

  return (
    <div className="lobby-shell">
      <header className="lobby-topbar">
        <div className="brand-lockup">
          <div className="brand-badge">M</div>
          <div>
            <h1>{t('appTitle')}</h1>
            <p>{t('appSubtitle')}</p>
          </div>
        </div>
        <div className="topbar-actions">
          {typeof window !== 'undefined' && window.location.pathname.includes('/monopoly') && (
            <a href="../" className="btn-ghost btn-sm" style={{ textDecoration: 'none' }}>
              ← BoardGame HUB
            </a>
          )}
          <span className={`server-pill ${serverConnected ? 'online' : 'offline'}`}>
            <span className="status-dot" />
            {serverConnected ? t('serverConnected') : t('serverOfflineHint')}
          </span>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setGuideOpen(true)}>
            ? {t('rulesGuideBtn')}
          </button>
          <LanguageToggle />
        </div>
      </header>

      <main className="lobby-card">
        <div className="mode-tabs">
          <button
            type="button"
            className={`mode-tab ${tab === 'offline' ? 'active' : ''}`}
            onClick={() => setTab('offline')}
          >
            <strong>{t('modeOffline')}</strong>
            <span>{t('modeOfflineDesc')}</span>
          </button>
          <button
            type="button"
            className={`mode-tab ${tab === 'online' ? 'active' : ''}`}
            onClick={() => setTab('online')}
          >
            <strong>{t('modeOnline')}</strong>
            <span>{t('modeOnlineDesc')}</span>
          </button>
        </div>

        {errorText && <div className="error-banner">{errorText}</div>}

        <div className="lobby-grid">
          {/* Left Column: Player Setup & Start / Room Controls */}
          <section className="lobby-section">
            <label className="field-label">
              {t('yourName')}
              <input
                type="text"
                maxLength={20}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="text-input"
              />
            </label>

            <div className="field-block">
              <span className="field-label">{t('chooseToken')}</span>
              <div className="token-grid">
                {ALL_TOKENS.map((tk) => (
                  <button
                    key={tk}
                    type="button"
                    className={`token-choice ${token === tk ? 'selected' : ''}`}
                    onClick={() => setToken(tk)}
                  >
                    <TokenFigurine3D
                      token={tk}
                      color={token === tk ? '#D93829' : '#526071'}
                      uid={`lobby-${tk}`}
                      size={32}
                    />
                    <span>{TOKEN_LABELS[tk][locale]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rules-box compact-box">
              <label className="field-label inline-row">
                <span>{t('startingCash')}</span>
                <select
                  className="select-input"
                  value={rules.startingCash}
                  onChange={(e) => patchRules({ startingCash: Number(e.target.value) })}
                >
                  <option value={1000}>$1,000</option>
                  <option value={1500}>$1,500 (Classic)</option>
                  <option value={2000}>$2,000</option>
                </select>
              </label>

              {tab === 'offline' && (
                <>
                  <div className="counter-row">
                    <span>{t('humanCount')}</span>
                    <div className="pill-choices">
                      {[1, 2, 3, 4].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`pill-btn ${humanCount === n ? 'active' : ''}`}
                          onClick={() => handleHumanChange(n)}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="counter-row">
                    <span>{t('botCount')}</span>
                    <div className="pill-choices">
                      {[0, 1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          disabled={humanCount + n > 6 || humanCount + n < 2}
                          className={`pill-btn ${botCount === n ? 'active' : ''}`}
                          onClick={() => handleBotChange(n)}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {tab === 'offline' ? (
              <button
                type="button"
                className="btn-primary btn-lg full-width"
                onClick={() =>
                  onStartOffline({
                    playerName,
                    token,
                    humanCount,
                    botCount,
                    rules,
                  })
                }
              >
                {t('startOfflineGame')} ({humanCount + botCount})
              </button>
            ) : (
              <div className="online-actions">
                <button
                  type="button"
                  disabled={!serverConnected}
                  className="btn-primary btn-lg full-width"
                  onClick={() => onCreateOnline(playerName, token, rules)}
                >
                  {t('createRoom')}
                </button>

                <div className="join-row">
                  <input
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder={t('roomCodePlaceholder')}
                    className="text-input code-input"
                  />
                  <button
                    type="button"
                    disabled={!serverConnected || joinCode.trim().length < 4}
                    className="btn-secondary"
                    onClick={() => onJoinOnline(joinCode, playerName, token)}
                  >
                    {t('joinNow')}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Right Column: Map Theme & Optional Expansion Rules */}
          <section className="lobby-section">
            <ExpansionRulesPicker rules={rules} onChange={patchRules} />
          </section>
        </div>
      </main>

      {guideOpen && <RulesGuideModal rules={rules} onClose={() => setGuideOpen(false)} />}
    </div>
  );
};
