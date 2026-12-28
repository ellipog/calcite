'use client';

// Pieces the browse page and the project page share. What stands apart only by CSS has a space
// between it here and on every store page, for whoever reads the text without the styles.

import Link from 'next/link';
import { useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import type { Project } from '@/lib/store/catalogue';
import { projectPath, STORE_BASE } from '@/lib/store/config';
import { around, tagLabel } from '@/lib/store/format';
import { tagsOf } from '@/lib/store/search';
import { useStore } from './context';
import { Icon } from './icons';

export function Select({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: string;
	options: [string, string][];
	onChange: (value: string) => void;
}) {
	return (
		<label className="select">
			<select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
				{options.map(([v, text]) => (
					<option key={v} value={v}>
						{`${text} `}
					</option>
				))}
			</select>
			<Icon name="down" size={14} />{' '}
		</label>
	);
}

export function SaveButton({ project, saved, onToggle, text = false }: { project: Project; saved: boolean; onToggle: () => void; text?: boolean }) {
	const { d } = useStore();
	return (
		<button
			type="button"
			className={text ? 'save btn' : 'save'}
			aria-pressed={saved}
			title={saved ? d.card.unsave : d.card.save}
			aria-label={fill(d.card.saveNamed, { name: project.name })}
			onClick={onToggle}
		>
			<Icon name={saved ? 'saved' : 'save'} size={17} />
			{text && (saved ? d.card.saved : d.card.save)}
		</button>
	);
}

/** Shows only `shown` of a text, and gives screen readers and crawlers the rest of it too. */
export function Worded({ text, shown }: { text: string; shown: string }) {
	const [before, after] = around(text, shown);
	return (
		<>
			{before && <span className="sr-only">{before}</span>}
			{shown}
			{after && <span className="sr-only">{after}</span>}
		</>
	);
}

export function StatusText({ project }: { project: Project }) {
	const { d } = useStore();
	const port = project.releases[0].entry.port;
	if (!port) return null;
	return <>{port.status === 'confirmed_official' ? d.port.confirmed : d.port.unofficial}</>;
}

/** A project's tags, first `limit` of them, each one filtering the list. On the browse page they
 *  set the filter in place; elsewhere they link to the list with it. */
export function Tags({ project, limit, onTag }: { project: Project; limit: number; onTag?: (tag: string) => void }) {
	const { d, href } = useStore();
	const all = tagsOf(project);
	const tag = (t: string) =>
		onTag ? (
			<button key={t} type="button" onClick={() => onTag(t)}>
				{tagLabel(d, t)}{' '}
			</button>
		) : (
			<Link key={t} className="tag" href={`${href(STORE_BASE)}?tag=${encodeURIComponent(t)}`}>
				{tagLabel(d, t)}{' '}
			</Link>
		);
	const more = all.length > limit && (all.length !== limit + 1 || all[limit] !== 'client:vanilla');
	return (
		<div className="keywords">
			{all.slice(0, limit).map(tag)}
			{more && (
				<Link href={href(projectPath(project.id))} title={all.slice(limit).map((t) => tagLabel(d, t)).join(', ')}>
					+{all.length - limit}
				</Link>
			)}
		</div>
	);
}

/** Every tag, folded after five when there are more than six. */
export function AllTags({ project }: { project: Project }) {
	const { d, href } = useStore();
	const [open, setOpen] = useState(false);
	const all = tagsOf(project);
	const fold = all.length > 6;
	const shown = fold && !open ? all.slice(0, 5) : all;
	return (
		<div className="keywords">
			{shown.map((t) => (
				<Link key={t} className="tag" href={`${href(STORE_BASE)}?tag=${encodeURIComponent(t)}`}>
					{tagLabel(d, t)}{' '}
				</Link>
			))}
			{fold && (
				<button type="button" data-more aria-expanded={open} onClick={() => setOpen(!open)}>
					{open ? d.card.less : fill(d.card.more, { n: all.length - 5 })}
				</button>
			)}
		</div>
	);
}

/** A read-only value with a copy button. */
export function CopyField({ label, value }: { label: string; value: string }) {
	const { d } = useStore();
	const [copied, setCopied] = useState<boolean | null>(null);
	const copy = () =>
		navigator.clipboard.writeText(value).then(
			() => setCopied(true),
			() => setCopied(false),
		);
	return (
		<div className="secret">
			<label>
				{label}
				<input readOnly value={value} onFocus={(e) => e.currentTarget.select()} autoComplete="off" spellCheck={false} />
			</label>
			<button type="button" className="btn" onClick={copy}>
				{copied === null ? d.admin.copy : copied ? d.admin.copied : d.admin.copyFailed}
			</button>
		</div>
	);
}
