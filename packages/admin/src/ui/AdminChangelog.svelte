<script>
	// The changelog of #53: what changed on the site, from the merged pull
	// requests. The opening of each description is the text; the rest and a
	// link to GitHub only when the product asks, since a private repo is out of
	// reach for most of the people who read this.
	import AdminCard from './AdminCard.svelte';
	import AdminMessage from './AdminMessage.svelte';
	import { markdownToHtml } from '../changelog.js';
	import { CHANGELOG_TEXT, dayDate, fill, joinNames, withText } from './text.js';

	/**
	 * @type {{
	 *   data: import('../content-form-server.js').ChangelogData,
	 *   details?: boolean,
	 *   link?: boolean,
	 *   text?: Partial<typeof CHANGELOG_TEXT>
	 * }}
	 */
	let { data, details = false, link = false, text } = $props();

	const t = $derived(withText(CHANGELOG_TEXT, text));
</script>

<AdminCard title={t.title}>
	{#if data.outcome === 'no-key'}
		<AdminMessage tone="warning" text={fill(t.off, { missing: joinNames(data.missing) })} />
	{:else if data.outcome !== 'ok'}
		<AdminMessage tone="error" text={t.outcomes[data.outcome] ?? data.outcome} />
	{:else if data.entries.length === 0}
		<p class="none">{t.none}</p>
	{:else}
		<p class="intro">{t.intro}</p>
		<ol>
			{#each data.entries as entry (entry.number)}
				<li>
					<time datetime={entry.mergedAt}>{dayDate(entry.mergedAt)}</time>
					<h3>{entry.title}</h3>
					{#if entry.opening}
						<!-- markdownToHtml escapes all text first: HTML from a description is never run. -->
						<div class="text">{@html markdownToHtml(entry.opening)}</div>
					{/if}
					{#if details && entry.rest}
						<details>
							<summary>{t.more}</summary>
							<div class="text">{@html markdownToHtml(entry.rest)}</div>
						</details>
					{/if}
					{#if link}
						<a class="github" href={entry.url} target="_blank" rel="noopener">{t.open}</a>
					{/if}
				</li>
			{/each}
		</ol>
	{/if}
</AdminCard>

<style>
	.none,
	.intro {
		margin: 0;
		color: var(--ms-muted, #5c5c57);
	}

	ol {
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;
		display: grid;
	}

	li {
		padding: 1rem 0;
		border-top: 1px solid var(--ms-border, #dcdcd6);
		overflow-wrap: anywhere;
	}

	time {
		font-size: 0.9rem;
		color: var(--ms-muted, #5c5c57);
	}

	h3 {
		margin: 0.25rem 0 0;
		font-size: 1.05rem;
		font-weight: 600;
	}

	.text :global(p),
	.text :global(ul),
	.text :global(ol) {
		margin: 0.5rem 0 0;
	}

	.text :global(ul),
	.text :global(ol) {
		padding-left: 1.25rem;
		display: block;
	}

	.text :global(li) {
		padding: 0;
		border: 0;
	}

	.text :global(code) {
		font-size: 0.9em;
		padding: 0 0.2em;
		border-radius: 0.25em;
		background: var(--ms-border, #dcdcd6);
	}

	summary,
	.github {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		cursor: pointer;
	}

	details {
		margin-top: 0.25rem;
	}
</style>
