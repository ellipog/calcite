'use client';

// The publisher profile: the name, bio and links the store will show beside the account, kept in
// the directory. Nothing public shows it until CAL-1930. Every field is shown as text.

import { useState, type FormEvent } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { hostOf } from '@/lib/store/safe';
import { BIO_MAX, NAME_MAX, profileProblems, refusedProfileField, type Profile as ProfileValue, type ProfileField } from '@/lib/store/studio';
import { Problems, Requirement } from '../admin/shell';
import { Avatar } from '../avatar';
import { useStore } from '../context';
import { CreatorName } from '../creator-name';
import { WorkHead } from '../workspace';
import { because, useStudio } from './shell';

export function Profile() {
	const { d } = useStore();
	const s = d.studio;
	const f = s.profileFields;
	const { account, run, profile: saved, saveProfile, verified } = useStudio();
	const [draft, setDraft] = useState<ProfileValue | null>(null);
	const value = draft ?? saved;
	const [wrong, setWrong] = useState<Set<ProfileField>>(new Set());
	const set = (key: ProfileField, v: string) => setDraft({ ...value, [key]: v });
	const accountName = fill(d.admin.account, { provider: d.admin.providers[account.provider], id: account.account_id });

	async function submit(e: FormEvent) {
		e.preventDefault();
		const next = { ...value, name: value.name.trim(), bio: value.bio.trim(), website: value.website.trim(), discord: value.discord.trim(), x: value.x.trim().replace(/^@/, '') };
		const problems = profileProblems(next);
		setWrong(new Set(problems.map((p) => p.field)));
		await run(async () => {
			if (problems.length) throw new Problems(problems.map((p) => fill(s.problems[p.kind], { field: f[p.field], n: p.max ?? 0 })));
			await saveProfile(next).catch((refused: unknown) => {
				const at = refusedProfileField(refused);
				if (!at) throw refused;
				setWrong(new Set([at]));
				throw new Problems([because(fill(s.problems.format, { field: f[at] }), refused)]);
			});
			setDraft(null);
			return s.profileSaved;
		});
	}

	const field = (key: ProfileField, props: { placeholder?: string; maxLength?: number; type?: string } = {}) => (
		<label>
			{f[key]} <Requirement required={false} />
			<input name={key} value={value[key]} aria-invalid={wrong.has(key) || undefined} onChange={(e) => set(key, e.target.value)} {...props} />
		</label>
	);
	const links: [string, string | null][] = [
		[value.website, hostOf(value.website)],
		[value.discord, hostOf(value.discord)],
	];

	return (
		<>
			<WorkHead title={s.profile} />
			<div className="work-columns">
				<form onSubmit={submit} noValidate>
					{field('name', { placeholder: accountName, maxLength: NAME_MAX })}
					<label>
						{f.bio} <Requirement required={false} />
						<small className="count">
							{[...value.bio].length}/{BIO_MAX}
						</small>
						<textarea name="bio" value={value.bio} maxLength={BIO_MAX} aria-invalid={wrong.has('bio') || undefined} onChange={(e) => set('bio', e.target.value)} />
					</label>
					{field('website', { type: 'url', placeholder: 'https://' })}
					<div className="field-pair">
						{field('discord', { type: 'url', placeholder: 'https://discord.gg/...' })}
						{field('x', { placeholder: '@handle' })}
					</div>
					<div className="form-actions">
						<button className="action">{s.saveProfile}</button>
					</div>
				</form>
				<section className="profile-card">
					<Avatar account={account} />
					<h2><CreatorName name={value.name.trim() || accountName} verified={verified} /></h2>
					{value.name.trim() && <small>{accountName}</small>}
					{value.bio.trim() && <p>{value.bio.trim()}</p>}
					<ul>
						{links.map(([url, host]) =>
							host ? (
								<li key={url}>
									<a className="link" href={url} rel="noopener noreferrer nofollow ugc" target="_blank">
										{host}
									</a>
								</li>
							) : null,
						)}
						{value.x && /^@?[A-Za-z0-9_]{1,15}$/.test(value.x.trim()) && <li>@{value.x.trim().replace(/^@/, '')}</li>}
					</ul>
				</section>
			</div>
		</>
	);
}
