import React, { useState, useMemo } from 'react';
import { JAVA_CHAPTERS } from '../data/javaChapters';
import { useJavaStore } from '../store/useJavaStore';
import {
  CHAPTER_GROUPS,
  ChapterGroupId,
  filterChapters,
  getAdjacentChapterId,
  getGroupForChapterId
} from '../utils/navigationEngine';
import { buildCompactChapterIndex } from '../utils/compactEngine';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  BookOpen,
  Search,
  X,
  CheckCircle2,
  Bookmark,
  Layers,
  FlaskConical,
  Minimize2,
  Maximize2,
  ChevronsDownUp,
  ChevronsUpDown
} from 'lucide-react';

interface ChapterNavigatorBarProps {
  onChapterSelect?: (chapterId: string) => void;
  contextLabel?: { fr: string; en: string };
}

/**
 * Compact single-row Chapter Context Bar + Searchable Grouped Chapter Sheet/Modal.
 * Organizes all 19 lessons cleanly into 5 structured Chapters (I -> V) with Compact Mode & Accordions.
 */
export const ChapterNavigatorBar: React.FC<ChapterNavigatorBarProps> = ({
  onChapterSelect,
  contextLabel
}) => {
  const {
    selectedChapterId,
    setSelectedChapterId,
    completedChapters,
    bookmarkedChapters,
    isCompactMode,
    toggleCompactMode,
    collapsedChapterGroups,
    toggleCollapsedGroup,
    setAllGroupsCollapsed,
    language
  } = useJavaStore();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'All' | ChapterGroupId>('All');

  const currentIndex = Math.max(
    0,
    JAVA_CHAPTERS.findIndex((c) => c.id === selectedChapterId)
  );
  const currentChapter = JAVA_CHAPTERS[currentIndex] || JAVA_CHAPTERS[0];
  const currentGroup = getGroupForChapterId(currentChapter.id);

  const selectChapter = (chapterId: string) => {
    setSelectedChapterId(chapterId);
    onChapterSelect?.(chapterId);
    setIsDrawerOpen(false);
  };

  const handlePrev = () => {
    selectChapter(getAdjacentChapterId(JAVA_CHAPTERS, currentChapter.id, 'prev'));
  };

  const handleNext = () => {
    selectChapter(getAdjacentChapterId(JAVA_CHAPTERS, currentChapter.id, 'next'));
  };

  const filteredChapters = useMemo(
    () => filterChapters(JAVA_CHAPTERS, searchQuery, 'All', language, groupFilter),
    [searchQuery, groupFilter, language]
  );

  const visibleGroups = useMemo(
    () =>
      CHAPTER_GROUPS.map((group) => ({
        group,
        items: filteredChapters.filter((ch) => group.chapterIds.includes(ch.id))
      })).filter((entry) => entry.items.length > 0),
    [filteredChapters]
  );

  const areAllCollapsed = collapsedChapterGroups.length >= CHAPTER_GROUPS.length;

  return (
    <>
      {/* Chapter Bar (adapts padding when Compact Mode is active) */}
      <div
        className={`bg-[#0F1623] border border-slate-800/90 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
          isCompactMode ? 'p-2.5 sm:px-3.5 sm:py-2' : 'p-3 sm:px-4 sm:py-3'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-amber-400 flex items-center gap-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            aria-label={language === 'fr' ? 'Ouvrir le sommaire par chapitre' : 'Open chapter index'}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              {currentGroup.roman} · {String(currentIndex + 1).padStart(2, '0')}/{JAVA_CHAPTERS.length}
            </span>
          </button>

          <div className="min-w-0">
            {!isCompactMode && (
              <div className="flex items-center gap-2 text-[12px] text-slate-400 truncate">
                {contextLabel && (
                  <>
                    <span className="text-amber-400 font-medium">{contextLabel[language]}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span className="truncate">{currentGroup.title[language]}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">{currentChapter.estimatedTime}</span>
              </div>
            )}
            <div
              className={`font-semibold text-white truncate ${
                isCompactMode ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
              }`}
            >
              {currentChapter.title[language]}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
          <button
            onClick={toggleCompactMode}
            aria-pressed={isCompactMode}
            className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              isCompactMode
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-white'
            }`}
            title={
              language === 'fr'
                ? 'Basculer en mode d’affichage compact'
                : 'Toggle compact layout density'
            }
          >
            {isCompactMode ? (
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{isCompactMode ? (language === 'fr' ? 'Compact' : 'Compact') : (language === 'fr' ? 'Compact' : 'Compact')}</span>
          </button>

          <button
            onClick={handlePrev}
            className="min-h-[44px] sm:min-h-[38px] min-w-[44px] sm:min-w-[38px] px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            title={language === 'fr' ? 'Leçon précédente' : 'Previous lesson'}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsDrawerOpen(true)}
            className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{language === 'fr' ? 'Chapitres (5)' : 'Chapters (5)'}</span>
          </button>

          <button
            onClick={handleNext}
            className="min-h-[44px] sm:min-h-[38px] min-w-[44px] sm:min-w-[38px] px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            title={language === 'fr' ? 'Leçon suivante' : 'Next lesson'}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grouped Chapter Drawer Modal */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
          onClick={() => setIsDrawerOpen(false)}
        >
          <div
            className="w-full sm:max-w-4xl bg-[#0F1623] border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1 bg-slate-700 rounded-full mx-auto mt-3" />

            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">
                  {language === 'fr'
                    ? 'Programme regroupé par Chapitre'
                    : 'Curriculum Grouped by Chapter'}
                </h2>
                <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                  {completedChapters.length} / {JAVA_CHAPTERS.length}{' '}
                  {language === 'fr' ? 'leçons complétées sur 5 chapitres' : 'lessons completed across 5 chapters'}
                </p>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search, Chapter Tabs, Compact & Collapse Controls */}
            <div className="p-4 border-b border-slate-800/80 space-y-3 bg-[#0B101B]">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      language === 'fr'
                        ? 'Rechercher une leçon (Spring, Kotlin, JUnit, Javadoc, VTable, GC...)'
                        : 'Search lessons (Spring, Kotlin, JUnit, Javadoc, VTable, GC...)'
                    }
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-amber-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                    autoFocus
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={toggleCompactMode}
                    aria-pressed={isCompactMode}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      isCompactMode
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                    }`}
                  >
                    {isCompactMode ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                    <span>{isCompactMode ? (language === 'fr' ? 'Vue dense' : 'Dense') : 'Compact'}</span>
                  </button>

                  <button
                    onClick={() => setAllGroupsCollapsed(!areAllCollapsed)}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    {areAllCollapsed ? (
                      <ChevronsUpDown className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <ChevronsDownUp className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    <span>
                      {areAllCollapsed
                        ? language === 'fr'
                          ? 'Tout déplier'
                          : 'Expand all'
                        : language === 'fr'
                        ? 'Tout réduire'
                        : 'Collapse all'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setGroupFilter('All')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    groupFilter === 'All'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {language === 'fr' ? 'Tous (5)' : 'All (5)'}
                </button>
                {CHAPTER_GROUPS.map((grp) => {
                  const active = groupFilter === grp.id;
                  return (
                    <button
                      key={grp.id}
                      onClick={() => setGroupFilter(grp.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      Ch. {grp.roman}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grouped Chapter Accordion Sections */}
            <div className={`overflow-y-auto ${isCompactMode ? 'p-3.5 space-y-2.5' : 'p-5 space-y-5'}`}>
              {visibleGroups.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  {language === 'fr'
                    ? 'Aucune leçon ne correspond à votre recherche.'
                    : 'No lessons match your search.'}
                </div>
              ) : (
                visibleGroups.map(({ group, items }) => {
                  const doneInGroup = items.filter((ch) => completedChapters.includes(ch.id)).length;
                  const isCollapsed = collapsedChapterGroups.includes(group.id) && !searchQuery.trim();
                  const compactEntries = buildCompactChapterIndex(
                    items,
                    completedChapters,
                    bookmarkedChapters,
                    language,
                    JAVA_CHAPTERS
                  );

                  return (
                    <div key={group.id} className={isCompactMode ? 'space-y-1.5' : 'space-y-2.5'}>
                      <button
                        type="button"
                        onClick={() => toggleCollapsedGroup(group.id)}
                        className="w-full min-h-[44px] flex items-center justify-between gap-3 border-b border-slate-800/80 pb-2 text-left group hover:border-slate-700 transition-colors"
                      >
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors truncate">
                            {group.title[language]}
                          </h3>
                          {!isCompactMode && (
                            <p className="text-xs text-slate-400 truncate">{group.subtitle[language]}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="text-xs font-mono text-amber-400 tabular-nums">
                            {doneInGroup}/{group.chapterIds.length}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 transition-transform ${
                              isCollapsed ? '-rotate-90' : 'rotate-0'
                            }`}
                          />
                        </div>
                      </button>

                      {!isCollapsed && (
                        <div
                          className={`grid ${
                            isCompactMode
                              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5'
                              : 'grid-cols-1 sm:grid-cols-2 gap-2.5'
                          }`}
                        >
                          {compactEntries.map((entry) => {
                            const isActive = entry.id === currentChapter.id;

                            return (
                              <button
                                key={entry.id}
                                onClick={() => selectChapter(entry.id)}
                                className={`text-left rounded-xl border transition-colors flex items-center justify-between gap-2.5 ${
                                  isCompactMode
                                    ? 'min-h-[44px] px-3 py-2'
                                    : 'min-h-[62px] p-3.5 items-start'
                                } ${
                                  isActive
                                    ? 'bg-amber-500/12 border-amber-500/50 text-white'
                                    : 'bg-slate-900/70 border-slate-800/80 text-slate-200 hover:border-slate-700 hover:bg-slate-900'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  {isCompactMode ? (
                                    <div className="flex items-center gap-2 text-xs">
                                      <span className="font-mono text-amber-400 font-semibold tabular-nums shrink-0">
                                        {entry.indexNumber}
                                      </span>
                                      <span className="font-medium truncate">{entry.shortTitle}</span>
                                    </div>
                                  ) : (
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-2 text-[11px] text-slate-400 tabular-nums">
                                        <span className="font-mono text-amber-400 font-semibold">
                                          {entry.indexNumber}
                                        </span>
                                        <span aria-hidden="true">·</span>
                                        <span>{entry.estimatedTime}</span>
                                        {entry.hasLab && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className="text-sky-400 inline-flex items-center gap-1">
                                              <FlaskConical className="w-3 h-3" />
                                              <span>Atelier</span>
                                            </span>
                                          </>
                                        )}
                                      </div>
                                      <div className="text-xs sm:text-sm font-semibold leading-snug line-clamp-2">
                                        {entry.shortTitle}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {entry.hasLab && isCompactMode && (
                                    <FlaskConical className="w-3.5 h-3.5 text-sky-400" />
                                  )}
                                  {entry.isBookmarked && (
                                    <Bookmark className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                                  )}
                                  {entry.isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

