import type { MergedChange } from './github.js';

/** The label that leaves a pull request out by default: `geen-changelog`. */
export const SKIP_LABEL: string;

export interface ChangelogEntry {
	number: number;
	title: string;
	/** ISO moment of the merge. */
	mergedAt: string;
	/** The description before its first heading, or its first paragraph: Markdown. */
	opening: string;
	/** The rest, without the test sections and the footer: Markdown. Empty without `details`. */
	rest: string;
	url: string;
}

/** Everything from the footer (robot line, commit trailers, session link) on. */
export function removeFooter(text: string): string;
/** The sections under "Gecontroleerd", "Getest", "Checked", "Tested" and the like. */
export function removeReviewSections(text: string): string;
/** The opening (before the first heading, or the first paragraph) and the rest. */
export function splitOpening(text: string): { opening: string; rest: string };
export function changelogEntry(pull: MergedChange, options?: { skipLabel?: string }): ChangelogEntry | null;
export function changelog(pulls: MergedChange[], options?: { skipLabel?: string; max?: number }): ChangelogEntry[];
/** Markdown as HTML that is safe to render: every bit of text is escaped first. */
export function markdownToHtml(markdown: string): string;
