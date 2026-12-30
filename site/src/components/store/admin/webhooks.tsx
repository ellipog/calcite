'use client';

// Webhook destinations with their controls and the form that adds one, recent deliveries, and the
// directory's activity. A new or rotated secret shows once, in this page's memory only.

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { fill } from '@/lib/i18n/store-en';
import {
	addHook,
	deleteHook,
	deliveryStatus,
	DEFAULT_EVENTS,
	EVENT_TYPES,
	eventLabel,
	hookAction,
	retryDelivery,
	rotateHook,
	formatTimestamp,
	webhooks as loadWebhooks,
	type DirectoryEvent,
	type Hook,
	type Webhooks as Data,
} from '@/lib/store/admin';
import { postPath } from '@/lib/store/forum';
import { useStore } from '../context';
import { CopyField } from '../parts';
import { Problems, Requirement, useAdmin } from './shell';

function Destination({ hook, secret, reload, onSecret }: { hook: Hook; secret: string | null; reload: () => Promise<void>; onSecret: (value: string) => void }) {
	const store = useStore();
	const { token, run } = useAdmin();
	const [confirming, setConfirming] = useState(false);
	const a = store.d.admin;
	return (
		<div className="activity-row hook">
			<b>{hook.name}</b>
			{hook.paused && <small className="paused">{a.paused}</small>}
			<code>{hook.url}</code>
			{hook.events.length > 0 && <small>{hook.events.map((t) => eventLabel(store, t)).join(', ')}</small>}
			<div className="row-actions">
				<button
					type="button"
					className="link"
					onClick={() =>
						run(async () => {
							await hookAction(token, hook.id, hook.paused ? 'resume' : 'pause');
							await reload();
						})
					}
				>
					{hook.paused ? a.resume : a.pause}
				</button>
				<button
					type="button"
					className="link"
					onClick={() =>
						run(async () => {
							const { secret } = await rotateHook(token, hook.id);
							onSecret(secret);
							return a.secretRotated;
						})
					}
				>
					{a.rotate}
				</button>
				{confirming ? (
					<>
						<button
							type="button"
							className="btn danger"
							onClick={() =>
								run(async () => {
									await deleteHook(token, hook.id);
									await reload();
									return a.hookDeleted;
								})
							}
						>
							{a.confirmDelete}
						</button>
						<button type="button" className="link" onClick={() => setConfirming(false)}>
							{a.cancel}
						</button>
					</>
				) : (
					<button type="button" className="link" onClick={() => setConfirming(true)}>
						{a.delete}
					</button>
				)}
			</div>
			{secret && <CopyField label={a.secret} value={secret} />}
		</div>
	);
}

function WebhookActivity({ event }: { event: DirectoryEvent }) {
	const store = useStore();
	const { thread, post, count, plugin, version } = event.data;
	const report = event.type === 'forum.reported';
	const label = eventLabel(store, event.type) + (report && post ? ` #${post}` : '');
	const link = report && thread && post ? store.href(postPath(thread, post)) : null;
	return (
		<div className="activity-row">
			{link ? <Link className="link" href={link} prefetch={false}>{label}</Link> : <b>{label}</b>}{' '}
			{plugin} {report ? <>· {store.forum.reportCount} {count}</> : version && `v${version}`}
			<small>{formatTimestamp(store.intl, event.created)}</small>
		</div>
	);
}

export function Webhooks() {
	const { version, fail } = useAdmin();
	const [data, setData] = useState<Data | null>(null);

	useEffect(() => {
		let live = true;
		loadWebhooks().then(
			(x) => live && setData(x),
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [version, fail]);

	const reload = async () => setData(await loadWebhooks());
	return data && <WebhookSettings data={data} reload={reload} />;
}

export function WebhookSettings({ data, reload }: { data: Data; reload: () => Promise<void> }) {
	const store = useStore();
	const { token, run } = useAdmin();
	const [secret, setSecret] = useState<{ hook: number; value: string } | null>(null);
	const a = store.d.admin;
	const visible = (type: string) => type !== 'forum.reported' || store.forumMode !== 'off';
	const deliveries = data.deliveries.filter((x) => visible(x.type));
	const activity = data.events.filter((e) => visible(e.type));

	const add = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const form = e.currentTarget;
		const values = new FormData(form);
		const events = values.getAll('events').map(String);
		void run(async () => {
			if (!events.length) throw new Problems([a.pickEvent]);
			const r = await addHook(token, { name: String(values.get('name') ?? '').trim(), url: String(values.get('url') ?? '').trim(), events });
			setSecret({ hook: r.hook.id, value: r.secret });
			form.reset();
			await reload();
			return a.hookSaved;
		});
	};

	return (
		<div className="work-columns">
			<div>
				<section>
					<h2>{a.destinations}</h2>
					{data.hooks.length === 0 && <small>{a.noHooks}</small>}
					{data.hooks.map((h) => (
						<Destination
							key={h.id}
							hook={{ ...h, events: h.events.filter(visible) }}
							secret={secret?.hook === h.id ? secret.value : null}
							reload={reload}
							onSecret={(value) => setSecret({ hook: h.id, value })}
						/>
					))}
					<details className="add-hook" open={data.hooks.length === 0 || undefined}>
						<summary>{a.addHook}</summary>
						<form className="hook-form" onSubmit={add}>
							<label>
								{a.name} <Requirement required />
								<input name="name" required maxLength={80} placeholder={a.namePlaceholder} />
							</label>
							<label>
								{a.destination} <Requirement required />
								<input name="url" required type="url" pattern="https://.+" placeholder="https://example.org/notify" autoComplete="off" />
							</label>
							<fieldset>
								<legend>
									{a.events} <Requirement required />
								</legend>
								{EVENT_TYPES.filter(visible).map((t) => (
									<label key={t}>
										<input name="events" type="checkbox" value={t} defaultChecked={DEFAULT_EVENTS.includes(t)} /> {eventLabel(store, t)}
									</label>
								))}
							</fieldset>
							<button className="action">{a.saveHook}</button>
						</form>
					</details>
				</section>
				<section>
					<h2>{a.deliveries}</h2>
					{deliveries.length === 0 && <small>{a.noDeliveries}</small>}
					{deliveries.map((x) => (
						<div className="activity-row" key={`${x.hook}/${x.event}`}>
							<b>{x.hook_name}</b> {eventLabel(store, x.type)}
							{x.retry && (
								<button
									type="button"
									className="link"
									onClick={() =>
										run(async () => {
											await retryDelivery(token, x.hook, x.event);
											await reload();
											return a.retried;
										})
									}
								>
									{a.retry}
								</button>
							)}
							<small>
								<span>{deliveryStatus(x.status, { failed: a.connectionFailed, queued: a.queued })}</span> <span>{fill(x.attempts === 1 ? a.attempt : a.attempts, { n: x.attempts })}</span>
							</small>
						</div>
					))}
				</section>
			</div>
			<section>
				<h2>{a.activity}</h2>
				{activity.length === 0 && <small>{a.noEvents}</small>}
				{activity.map((e) => <WebhookActivity key={e.id} event={e} />)}
			</section>
		</div>
	);
}
