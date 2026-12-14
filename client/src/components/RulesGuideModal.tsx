import React from 'react';
import { MARKET_EVENTS_META, POWER_CARDS_META } from '@shared/powerCards';
import { GameRules } from '@shared/types';
import { useI18n } from '../i18n/LanguageContext';

interface RulesGuideModalProps {
  rules?: GameRules;
  onClose: () => void;
}

export const RulesGuideModal: React.FC<RulesGuideModalProps> = ({ rules, onClose }) => {
  const { t, pick } = useI18n();

  const items = [
    {
      title: t('powerCardsTitle'),
      desc: t('powerCardsDesc'),
      enabled: rules?.enablePowerCards,
    },
    {
      title: t('marketEventsTitle'),
      desc: t('marketEventsDesc'),
      enabled: rules?.enableMarketEvents,
    },
    {
      title: t('blindAuctionTitle'),
      desc: t('blindAuctionDesc'),
      enabled: rules?.enableBlindAuction,
    },
    {
      title: t('freeParkingRule'),
      desc: t('freeParkingDesc'),
      enabled: rules?.freeParkingJackpot,
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card guide-modal" onClick={(e) => e.stopPropagation()}>
        <div className="deed-header" style={{ backgroundColor: '#1F242D' }}>
          <h3>{t('rulesGuideTitle')}</h3>
        </div>
        <div className="modal-body guide-body">
          <div className="guide-section">
            <h4>{t('classicModeTag')}</h4>
            <p>{t('rulesClassicSummary')}</p>
          </div>

          <div className="guide-section">
            <h4>{t('expansionSectionTitle')}</h4>
            <div className="guide-list">
              {items.map((item, idx) => (
                <div key={idx} className="guide-rule-row">
                  <div className="guide-rule-head">
                    <strong>{item.title}</strong>
                    {rules && (
                      <span className={`badge ${item.enabled ? 'badge-green' : 'badge-muted'}`}>
                        {item.enabled ? t('rulesStatusOn') : t('rulesStatusOff')}
                      </span>
                    )}
                  </div>
                  <p>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="guide-section">
            <h4>{t('powerCardsTitle')} (5)</h4>
            <div className="guide-mini-grid">
              {Object.values(POWER_CARDS_META).map((c) => (
                <div key={c.kind} className="guide-mini-card" style={{ borderLeftColor: c.accent }}>
                  <strong>{pick(c.name)}</strong>
                  <span>{pick(c.description)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="guide-section">
            <h4>{t('marketEventsTitle')} (4)</h4>
            <div className="guide-mini-grid">
              {Object.values(MARKET_EVENTS_META).map((ev) => (
                <div key={ev.kind} className="guide-mini-card" style={{ borderLeftColor: ev.accent }}>
                  <strong>{pick(ev.name)}</strong>
                  <span>{pick(ev.description)}</span>
                </div>
              ))}
            </div>
          </div>

          <button type="button" className="btn-primary full-width" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};
