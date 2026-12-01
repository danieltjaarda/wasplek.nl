'use client';

import React, { useEffect, useState } from 'react';
import { useCookieConsent } from '@/contexts/CookieConsentContext';
import { X, Settings, Shield, BarChart3, Target } from 'lucide-react';
import { Translations, Locale, useTranslation } from '@/lib/i18n-shared';

interface CookieBannerProps {
  translations: Translations;
  locale: Locale;
}

export default function CookieBanner({ translations, locale }: CookieBannerProps) {
  const { t } = useTranslation(translations);
  const { hasConsent, isLoading, acceptAll, acceptNecessaryOnly, updateConsent, consent } = useCookieConsent();
  const [showSettings, setShowSettings] = useState(false);
  const [tempConsent, setTempConsent] = useState({
    statistics: consent?.statistics ?? false,
    marketing: consent?.marketing ?? false,
  });

  // De melding schuift van onderen in beeld en bij wegklikken weer naar beneden
  // (de beweging staat in globals.css onder "Cookiemelding").
  //   'verborgen' : staat niet in de pagina (ook voor wie al gekozen heeft)
  //   'in'        : in beeld
  //   'uit'       : schuift weg, daarna 'verborgen'
  const [fase, setFase] = useState<'verborgen' | 'in' | 'uit'>('verborgen');
  useEffect(() => {
    // Pas tonen als bekend is dat er nog geen keuze is gemaakt, en even nadat de pagina er staat.
    if (isLoading || hasConsent) return;
    const timer = window.setTimeout(() => setFase(huidig => (huidig === 'verborgen' ? 'in' : huidig)), 600);
    return () => window.clearTimeout(timer);
  }, [isLoading, hasConsent]);

  /** Slaat de keuze op en laat de melding naar beneden wegschuiven. */
  const sluitMet = (keuze: () => void) => {
    setFase('uit');
    keuze();
    window.setTimeout(() => setFase('verborgen'), 420);
  };

  const handleSaveSettings = () => {
    updateConsent(tempConsent);
    setShowSettings(false);
    setFase('verborgen');
  };

  const handleToggleStatistics = () => {
    setTempConsent(prev => ({ ...prev, statistics: !prev.statistics }));
  };

  const handleToggleMarketing = () => {
    setTempConsent(prev => ({ ...prev, marketing: !prev.marketing }));
  };

  if (showSettings) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">{t('cookies.settings.title')}</h2>
            <button
              onClick={() => setShowSettings(false)}
              className="text-gray-900 hover:opacity-70 transition-colors"
              aria-label={t('cookies.settings.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            <p className="text-gray-900">
              {t('cookies.settings.description')}
            </p>

            {/* Necessary Cookies */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Shield className="w-5 h-5 text-green-600" />
                  <h3 className="font-medium text-gray-900">{t('cookies.settings.necessary.title')}</h3>
                </div>
                <div className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full font-medium">
                  {t('cookies.settings.necessary.status')}
                </div>
              </div>
              <p className="text-sm text-gray-900">
                {t('cookies.settings.necessary.description')}
              </p>
            </div>

            {/* Statistics Cookies */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  <h3 className="font-medium text-gray-900">{t('cookies.settings.statistics.title')}</h3>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tempConsent.statistics}
                    onChange={handleToggleStatistics}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
              <p className="text-sm text-gray-900">
                {t('cookies.settings.statistics.description')}
              </p>
            </div>

            {/* Marketing Cookies */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Target className="w-5 h-5 text-purple-600" />
                  <h3 className="font-medium text-gray-900">{t('cookies.settings.marketing.title')}</h3>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tempConsent.marketing}
                    onChange={handleToggleMarketing}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>
              <p className="text-sm text-gray-900">
                {t('cookies.settings.marketing.description')}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-col sm:flex-row gap-3 p-6 border-t border-gray-200">
            <button
              onClick={handleSaveSettings}
              className="flex-1 bg-gray-900 text-white px-6 py-3 rounded-full font-medium hover:bg-gray-800 transition-colors"
            >
              {t('cookies.settings.save')}
            </button>
            <button
              onClick={() => setShowSettings(false)}
              className="flex-1 bg-gray-200 text-gray-900 px-6 py-3 rounded-full font-medium hover:bg-gray-300 transition-colors"
            >
              {t('cookies.settings.cancel')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (fase === 'verborgen') {
    return null;
  }

  return (
    <div
      className="cookiebalk fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-2xl z-40 rounded-t-3xl"
      data-uit={fase === 'uit' ? '' : undefined}
    >
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Content */}
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {t('cookies.banner.title')}
            </h3>
            <p className="text-gray-900 text-sm lg:text-base">
              {t('cookies.banner.description')}{' '}
              <a 
                href="/privacy" 
                className="text-blue-600 hover:text-blue-800 underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('cookies.banner.moreInfo')}
              </a>
            </p>
          </div>

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 lg:ml-6">
            <button
              onClick={() => setShowSettings(true)}
              className="flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 text-gray-900 rounded-full hover:bg-gray-50 transition-colors font-medium"
            >
              <Settings className="w-4 h-4" />
              <span>{t('cookies.banner.settings')}</span>
            </button>
            <button
              onClick={() => sluitMet(acceptNecessaryOnly)}
              className="px-6 py-2 bg-gray-200 text-gray-900 rounded-full hover:bg-gray-300 transition-colors font-medium"
            >
              {t('cookies.banner.acceptNecessary')}
            </button>
            <button
              onClick={() => sluitMet(acceptAll)}
              className="px-6 py-2 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors font-medium"
            >
              {t('cookies.banner.acceptAll')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
