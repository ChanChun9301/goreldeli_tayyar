import React from 'react';
import { Trophy, Users, ArrowRight, TrendingUp } from 'lucide-react';
import { Person, Competition } from '../types';
import { TurkmenLogo } from './TurkmenLogo';

interface HeroSectionProps {
  people: Person[];
  competitions: Competition[];
  onNavigate: (tab: 'people' | 'competitions' | 'leaderboard' | 'admin' | 'analytics') => void;
  onSelectPerson: (person: Person) => void;
  onSelectCompetition: (comp: Competition) => void;
  mainHeroImage?: string;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  people,
  competitions,
  onNavigate,
  onSelectPerson,
  onSelectCompetition,
  mainHeroImage,
}) => {
  const students = people.filter((p) => p.type === 'talyp');
  const alumni = people.filter((p) => p.type === 'gutaran');
  const teachers = people.filter((p) => p.type === 'mugallym');

  const totalGold = people.reduce((acc, p) => acc + (p.goldMedals || 0), 0);
  const totalSilver = people.reduce((acc, p) => acc + (p.silverMedals || 0), 0);
  const totalBronze = people.reduce((acc, p) => acc + (p.bronzeMedals || 0), 0);

  // Top student and mentor for showcase
  const topStudent = students[0];
  const topMentor = teachers[0];
  const featuredComp = competitions[0];

  return (
    <div className="space-y-12 pb-8">
      {/* Split-Screen Hero */}
      <section id="bas-sahypa" className="relative overflow-hidden pt-6 lg:pt-10 scroll-mt-36">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Column: Typography & Intent */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            {/* Grand 8-Pointed Turkmen Star Logo Banner */}
            <div className="flex items-center gap-4 px-4 py-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 w-fit shadow-xs">
              <TurkmenLogo size={88} showText={false} />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-emerald-900 dark:text-emerald-400 font-display tracking-wider">
                    GÖRELDELI ÝAŞLAR BINÝADY
                  </span>
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 rounded">
                    TKM
                  </span>
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Döwlet we Halkara Bäsleşikleriň Resmi Arhiw Sanawy
                </p>
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-50 font-display text-balance leading-tight">
              Zehinli talyplaryň we göreldeli mugallymlaryň gazanan{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300">
                beýik üstünlikleri
              </span>
            </h1>

            <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-2xl">
              «Göreldeli» ulgamy — ýurdumyzyň ýokary okuw mekdepleriniň talyplarynyň hem-de ylmy ýolbaşçylarynyň
              halkara olimpiadalarda, bäsleşiklerde we ylmy taslamalarda gazanan baýrakly orunlaryny, medallaryny
              we şahsy reýtingini hasaba alýan döwrebap sanly platforma.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onNavigate('leaderboard')}
                className="px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
              >
                <Trophy className="w-4 h-4" />
                <span>Reýting sanawyny gör</span>
                <ArrowRight className="w-4 h-4 ml-0.5" />
              </button>

              <button
                onClick={() => onNavigate('people')}
                className="px-5 py-3 text-sm font-semibold text-neutral-700 dark:text-neutral-200 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 rounded-lg transition-colors flex items-center gap-2"
              >
                <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Talyplar & Mugallymlar</span>
              </button>

              <button
                onClick={() => onNavigate('analytics')}
                className="px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline transition-all flex items-center gap-1.5"
              >
                <TrendingUp className="w-4 h-4" />
                <span>Görkezijileri seljer</span>
              </button>
            </div>

            <div className="flex items-center gap-3 pt-2 text-xs text-neutral-500 dark:text-neutral-400 border-t border-neutral-200 dark:border-neutral-800">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">Reýting formulasy:</span>
              <span>Altyn / Gran-Pri (100 bal) · Kümüş (60 bal) · Bürünç (40 bal)</span>
            </div>
          </div>

          {/* Right Column: Hero Visual Container */}
          <div className="lg:col-span-5 relative">
            <div className="relative h-full min-h-[340px] sm:min-h-[400px] rounded-2xl overflow-hidden border border-emerald-900/10 dark:border-emerald-500/20 bg-emerald-950/5 shadow-md">
              <img
                src={mainHeroImage || "/src/assets/images/hero_students_award_1791991763853.jpg"}
                alt="Türkmenistanyň ýeňiji talyplary sylag gowşurylyş dabarasynda"
                className="w-full h-full object-cover object-center"
                referrerPolicy="no-referrer"
                loading="eager"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-neutral-950/20 to-transparent flex flex-col justify-end p-6 text-white">
                <span className="text-xs font-semibold text-emerald-300 uppercase tracking-widest mb-1">
                  Halkara we Döwlet Ýeňijileri
                </span>
                <p className="text-lg font-bold font-display leading-snug">
                  Ýokary abraýly olimpiadalarda ýurdumyzyň baýdagyny belende göterýän ýaşlar
                </p>
                <p className="text-xs text-neutral-300 mt-1">
                  Şahadatnamalar, diplomlar we altyn medallar bilen sylaglanyldy
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-Column KPI Strip */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-xl p-6 shadow-xs">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 divide-y md:divide-y-0 md:divide-x divide-neutral-100 dark:divide-neutral-800">
          <div className="flex flex-col space-y-1">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Talyplar & Uçurymlar</span>
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-50 tabular-nums font-mono">
              {students.length + alumni.length}
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {students.length} talyp · {alumni.length} uçurym
            </span>
          </div>

          <div className="flex flex-col space-y-1 md:pl-6 pt-4 md:pt-0">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Ýolbaşçy Mugallymlar</span>
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-50 tabular-nums font-mono">
              {teachers.length}
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Talyplary ýetişdirýän</span>
          </div>

          <div className="flex flex-col space-y-1 md:pl-6 pt-4 md:pt-0">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Geçirilen Ýaryşlar</span>
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-50 tabular-nums font-mono">
              {competitions.length}
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Halkara we Döwlet</span>
          </div>

          <div className="flex flex-col space-y-1 md:pl-6 pt-4 md:pt-0">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Gazanylan Medallar</span>
            <div className="flex items-center gap-3">
              <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-50 tabular-nums font-mono">
                {totalGold + totalSilver + totalBronze}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                <span className="text-amber-500 font-bold" title="Altyn">{totalGold}🥇</span>
                <span className="text-slate-400 font-bold" title="Kümüş">{totalSilver}🥈</span>
                <span className="text-amber-700 font-bold" title="Bürünç">{totalBronze}🥉</span>
              </div>
            </div>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">Jemi baýrak sany</span>
          </div>
        </div>
      </section>

      {/* Spotlight Bento Showcase: Top Student, Top Mentor, Latest Competition */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 font-display">
              Göreldeli Şahslar we Bäsleşikler
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Ulgamyň iň ýokary reýtingli agzalary we iň soňky möhüm çäreler
            </p>
          </div>
          <button
            onClick={() => onNavigate('people')}
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 flex items-center gap-1"
          >
            Hemmesini gör <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Spotlight Card 1: Top Student */}
          {topStudent && (
            <div
              onClick={() => onSelectPerson(topStudent)}
              className="group cursor-pointer bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 rounded-xl p-5 transition-all shadow-xs hover:shadow-md flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">1-nji Orun Talyby</span>
                  <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                    {topStudent.points} bal
                  </span>
                </div>

                <div className="flex items-center gap-3.5">
                  <img
                    src={topStudent.photoUrl}
                    alt={`${topStudent.firstName} ${topStudent.lastName}`}
                    className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500/30 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {topStudent.firstName} {topStudent.lastName}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {topStudent.course ? `${topStudent.course}-nji kurs · ` : ''}
                      {topStudent.groupName}
                    </p>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500 truncate max-w-[200px]">
                      {topStudent.university}
                    </p>
                  </div>
                </div>

                {topStudent.bio && (
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-relaxed">
                    {topStudent.bio}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-amber-500 font-semibold">{topStudent.goldMedals} altyn</span>
                  <span>·</span>
                  <span className="text-neutral-500">{topStudent.totalAwards} bäsleşik</span>
                </div>
                <span className="text-emerald-600 dark:text-emerald-400 font-medium group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                  Gör <ArrowRight className="w-3 h-3 ml-0.5" />
                </span>
              </div>
            </div>
          )}

          {/* Spotlight Card 2: Top Mentor */}
          {topMentor && (
            <div
              onClick={() => onSelectPerson(topMentor)}
              className="group cursor-pointer bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 rounded-xl p-5 transition-all shadow-xs hover:shadow-md flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">Göreldeli Mugallym</span>
                  <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                    {topMentor.points} bal
                  </span>
                </div>

                <div className="flex items-center gap-3.5">
                  <img
                    src={topMentor.photoUrl}
                    alt={`${topMentor.firstName} ${topMentor.lastName}`}
                    className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500/30 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {topMentor.firstName} {topMentor.lastName}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {topMentor.academicTitle || 'Ýolbaşçy Mugallym'}
                    </p>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500 truncate max-w-[200px]">
                      {topMentor.groupName}
                    </p>
                  </div>
                </div>

                {topMentor.bio && (
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-relaxed">
                    {topMentor.bio}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{topMentor.totalAwards} ýeňiji taýýarlan</span>
                </div>
                <span className="text-emerald-600 dark:text-emerald-400 font-medium group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                  Gör <ArrowRight className="w-3 h-3 ml-0.5" />
                </span>
              </div>
            </div>
          )}

          {/* Spotlight Card 3: Featured Competition */}
          {featuredComp && (
            <div
              onClick={() => onSelectCompetition(featuredComp)}
              className="group cursor-pointer bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 rounded-xl p-5 transition-all shadow-xs hover:shadow-md flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">Möhüm Bäsleşik</span>
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className="px-2 py-0.5 rounded text-[11px] bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      {featuredComp.level}
                    </span>
                    {featuredComp.format === 'Toparlaýyn' && (
                      <span className="px-2 py-0.5 rounded text-[11px] bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        Toparlaýyn
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
                    {featuredComp.title}
                  </h3>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
                    <span>{featuredComp.date}</span>
                    <span>·</span>
                    <span>{featuredComp.category}</span>
                  </div>
                </div>

                <div className="text-xs text-neutral-600 dark:text-neutral-300">
                  <span className="text-neutral-400">Ýolbaşçy:</span> {featuredComp.supervisorName}
                  <div className="mt-1 font-semibold text-emerald-700 dark:text-emerald-400">
                    Esasy sylag: {featuredComp.mainAward}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                <span className="text-neutral-500">{featuredComp.participants.length} talyp gatnaşdy</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-medium group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                  Gatnaşanlary gör <ArrowRight className="w-3 h-3 ml-0.5" />
                </span>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
