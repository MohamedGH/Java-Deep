import { Chapter, Language } from '../types';
import { CHAPTER_GROUPS, CHAPTER_TO_LAB_ROUTE, ChapterGroupId } from './navigationEngine';

export interface CompactLayoutMetrics {
  pageSpacing: string;
  sectionPadding: string;
  cardPadding: string;
  gridGap: string;
  codeRowPadding: string;
  itemMinHeight: string;
  showSubtitles: boolean;
}

export interface CompactChapterEntry {
  id: string;
  indexNumber: string;
  shortTitle: string;
  estimatedTime: string;
  hasLab: boolean;
  isDone: boolean;
  isBookmarked: boolean;
}

/**
 * Pure functional helper: removes null, undefined, false, and empty strings
 * from an array without mutating the input (preserves 0 and valid items).
 */
export const compactArray = <T>(
  items: ReadonlyArray<T | null | undefined | false | ''>
): T[] =>
  items.filter(
    (item): item is T =>
      item !== null && item !== undefined && item !== false && item !== ''
  );

/**
 * Pure text condenser for Compact Mode: normalizes spaces and truncates cleanly
 * on a word boundary when compact mode is active.
 */
export const compactText = (
  text: string,
  isCompact: boolean,
  maxChars = 135
): string => {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!isCompact || normalized.length <= maxChars) return normalized;
  const slice = normalized.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(' ');
  const cutoff = lastSpace > Math.floor(maxChars * 0.6) ? lastSpace : maxChars;
  return `${slice.slice(0, cutoff).trimEnd()}…`;
};

/**
 * Pure layout density preset calculator based on isCompactMode.
 */
export const getCompactMetrics = (isCompact: boolean): CompactLayoutMetrics =>
  isCompact
    ? {
        pageSpacing: 'py-4 space-y-3',
        sectionPadding: 'p-3.5 sm:p-4',
        cardPadding: 'p-3 sm:p-3.5',
        gridGap: 'gap-2.5',
        codeRowPadding: 'px-2.5 py-1',
        itemMinHeight: 'min-h-[44px]',
        showSubtitles: false
      }
    : {
        pageSpacing: 'py-6 sm:py-8 space-y-6',
        sectionPadding: 'p-6 sm:p-8',
        cardPadding: 'p-5 sm:p-6',
        gridGap: 'gap-4 sm:gap-6',
        codeRowPadding: 'px-3 py-2',
        itemMinHeight: 'min-h-[62px]',
        showSubtitles: true
      };

/**
 * Pure immutable toggle for collapsible chapter group accordions.
 */
export const toggleGroupCollapsed = (
  collapsed: ReadonlyArray<ChapterGroupId>,
  groupId: ChapterGroupId
): ChapterGroupId[] =>
  collapsed.includes(groupId)
    ? collapsed.filter((id) => id !== groupId)
    : [...collapsed, groupId];

/**
 * Pure helper returning all group IDs collapsed.
 */
export const collapseAllGroups = (
  groups: ReadonlyArray<{ id: ChapterGroupId }> = CHAPTER_GROUPS
): ChapterGroupId[] => groups.map((g) => g.id);

/**
 * Pure helper returning empty collapsed list (all expanded).
 */
export const expandAllGroups = (): ChapterGroupId[] => [];

/**
 * Pure projection mapping chapters into compact single-line index rows.
 */
export const buildCompactChapterIndex = (
  chapters: ReadonlyArray<Chapter>,
  completedIds: ReadonlyArray<string>,
  bookmarkedIds: ReadonlyArray<string>,
  language: Language,
  allChaptersOrder: ReadonlyArray<Chapter> = chapters
): CompactChapterEntry[] =>
  chapters.map((ch) => {
    const globalIdx = Math.max(
      0,
      allChaptersOrder.findIndex((item) => item.id === ch.id)
    );
    return {
      id: ch.id,
      indexNumber: String(globalIdx + 1).padStart(2, '0'),
      shortTitle: ch.title[language].replace(/^\d+\.\s*/, ''),
      estimatedTime: ch.estimatedTime,
      hasLab: Boolean(CHAPTER_TO_LAB_ROUTE[ch.id]),
      isDone: completedIds.includes(ch.id),
      isBookmarked: bookmarkedIds.includes(ch.id)
    };
  });
