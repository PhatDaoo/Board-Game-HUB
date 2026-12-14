import React from 'react';
import { useI18n } from '../i18n/LanguageContext';

export const LanguageToggle: React.FC = () => {
  const { locale, setLocale } = useI18n();

  return (
    <div className="lang-toggle" role="group" aria-label="Language switch">
      <button
        type="button"
        className={`lang-toggle-btn ${locale === 'vi' ? 'active' : ''}`}
        onClick={() => setLocale('vi')}
      >
        VI
      </button>
      <button
        type="button"
        className={`lang-toggle-btn ${locale === 'en' ? 'active' : ''}`}
        onClick={() => setLocale('en')}
      >
        EN
      </button>
    </div>
  );
};
