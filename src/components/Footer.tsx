import React from 'react';
import { TurkmenLogo } from './TurkmenLogo';
import { TurkmenOrnamentStrip } from './TurkmenBackdrop';
import { ShieldCheck, Award } from 'lucide-react';

interface FooterProps {
  onNavigateToSection: (sectionId: string) => void;
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateToSection, onOpenAdmin }) => {
  return (
    <footer className="relative z-10 mt-20 border-t border-emerald-900/10 dark:border-emerald-500/10 bg-white dark:bg-neutral-950 transition-colors">
      <TurkmenOrnamentStrip className="h-2 opacity-85" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand & Mission */}
          <div className="md:col-span-2 space-y-3">
            <TurkmenLogo size={74} showText={true} />
            <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm leading-relaxed">
              «Göreldeli» — Ýurdumyzyň ýokary okuw mekdepleriniň talyp ýaşlarynyň we mugallymlarynyň
              halkara hem-de döwlet derejesindäki olimpiadalarda, bäsleşiklerde gazanan baýraklarynyň,
              medallarynyň we umumy reýtinginiň döwrebap sanly binýady.
            </p>
            <div className="flex items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
              <span>«Bilimli nesil — kuwwatly Watan»</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-2 text-xs">
            <h4 className="font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider text-[11px]">
              Bölümler
            </h4>
            <ul className="space-y-2 text-neutral-600 dark:text-neutral-400">
              <li>
                <button
                  onClick={() => onNavigateToSection('bas-sahypa')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  Baş Sahypa
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateToSection('analitika')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  Görkezijiler & Analitika
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateToSection('talyplar')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  Talyplar & Mugallymlar
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateToSection('ylmy-isler')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  Ylmy Işler & Alymlar
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateToSection('diplom-yyllyk')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  Diplom & Ýyllyk İşleri
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateToSection('yaryslar')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  Ýaryşlar & Bäsleşikler
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateToSection('goreldeli-yarysh')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  Göreldeli Talyp & Topar
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateToSection('reyting')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  Umumy Reýting Ulgamy
                </button>
              </li>
            </ul>
          </div>

          {/* System & Administrative Access */}
          <div className="space-y-2 text-xs">
            <h4 className="font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider text-[11px]">
              Ulgam
            </h4>
            <div className="space-y-2 text-neutral-500 dark:text-neutral-400 text-xs">
              <p className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-emerald-600" />
                <span>Resmi Ýeňijiler Sanawy</span>
              </p>
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Ýokary Okuw Mekdepleri</span>
              </p>
              <div className="pt-2 space-y-1.5">
                <button
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Paneline girmek →</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-neutral-100 dark:border-neutral-900 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-400 gap-3">
          <p>© 2026 «Göreldeli» Bäsleşikler we Zehinli Ýaşlar Binýady. Ähli hukuklar goralan.</p>
          <p>
            <span>Türkmenistanyň zehinli ýaşlary üçin taýýarlandy</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
