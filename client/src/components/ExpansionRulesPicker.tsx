import React from 'react';
import { GameRules, MapThemeId } from '@shared/types';
import { useI18n } from '../i18n/LanguageContext';

interface ExpansionRulesPickerProps {
  rules: GameRules;
  disabled?: boolean;
  onChange: (next: Partial<GameRules>) => void;
}

export const ExpansionRulesPicker: React.FC<ExpansionRulesPickerProps> = ({
  rules,
  disabled = false,
  onChange,
}) => {
  const { t } = useI18n();

  const toggleItems: Array<{
    key: 'freeParkingJackpot' | 'enablePowerCards' | 'enableMarketEvents' | 'enableBlindAuction';
    title: string;
    desc: string;
  }> = [
    {
      key: 'enablePowerCards',
      title: t('powerCardsTitle'),
      desc: t('powerCardsDesc'),
    },
    {
      key: 'enableMarketEvents',
      title: t('marketEventsTitle'),
      desc: t('marketEventsDesc'),
    },
    {
      key: 'enableBlindAuction',
      title: t('blindAuctionTitle'),
      desc: t('blindAuctionDesc'),
    },
    {
      key: 'freeParkingJackpot',
      title: t('freeParkingRule'),
      desc: t('freeParkingDesc'),
    },
  ];

  const setTheme = (mapTheme: MapThemeId) => {
    if (!disabled) onChange({ mapTheme });
  };

  return (
    <div className="expansion-picker">
      {/* Map Theme Selector */}
      <div className="field-block">
        <span className="field-label">{t('mapThemeLabel')}</span>
        <div className="map-theme-grid">
          <button
            type="button"
            disabled={disabled}
            className={`map-theme-card ${rules.mapTheme === 'classic' ? 'selected' : ''}`}
            onClick={() => setTheme('classic')}
          >
            <strong>{t('mapClassic')}</strong>
            <span>{t('mapClassicDesc')}</span>
          </button>
          <button
            type="button"
            disabled={disabled}
            className={`map-theme-card ${rules.mapTheme === 'vietnam' ? 'selected' : ''}`}
            onClick={() => setTheme('vietnam')}
          >
            <strong>{t('mapVietnam')}</strong>
            <span>{t('mapVietnamDesc')}</span>
          </button>
        </div>
      </div>

      {/* Optional Expansion Rules Section */}
      <div className="expansion-box">
        <div className="expansion-box-head">
          <strong>{t('expansionSectionTitle')}</strong>
          <p>{t('expansionSectionHint')}</p>
        </div>

        <div className="expansion-list">
          {toggleItems.map((item) => {
            const checked = Boolean(rules[item.key]);
            return (
              <label
                key={item.key}
                className={`expansion-item ${checked ? 'is-on' : ''} ${disabled ? 'is-disabled' : ''}`}
              >
                <div className="expansion-item-top">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={checked}
                    onChange={(e) => onChange({ [item.key]: e.target.checked })}
                  />
                  <span className="expansion-item-title">{item.title}</span>
                  <span className={`badge ${checked ? 'badge-gold' : 'badge-muted'}`}>
                    {checked ? t('expansionTag') : t('classicModeTag')}
                  </span>
                </div>
                <p className="expansion-item-desc">{item.desc}</p>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};
