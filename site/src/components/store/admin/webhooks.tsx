'use client';

// Webhook destinations with their controls and the form that adds one, recent deliveries, and the
// directory's activity. A new or rotated secret shows once, in this page's memory only.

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
	utc,
	webhooks as loadWebhooks,
	type Hook,
	type Webhooks as Data,
} from '@/lib/store/admin';
import { useStore } from '../context';
import { Problems, Requirement, useAdmin } from './shell';

function Secret({ value }: { value: string }) {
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
				{d.admin.secret}
				<input readOnly value={value} onFocus={(e) => e.currentTarget.select()} autoComplete="off" spellCheck={false} />
			</label>
			<button type="button" className="btn" onClick={copy}>
				{copied === null ? d.admin.copy : copied ? d.admin.copied : d.admin.copyFailed}
			</button>
		</div>
	);
}

function Destination({ hook, secret, reload, onSecret }: { hook: Hook; secret: string | null; reload: () => Promise<void>; onSecret: (value: string) => void }) {
	const { d } = useStore();
	const { token, run } = useAdmin();
	const [confirming, setConfirming] = useState(false);
	const a = d.admin;
	return (
		<div className="activity-row hook">
			<b>{hook.name}</b>
			{hook.paused && <small className="paused">{a.paused}</small>}
			<code>{hook.url}</code>
			<small>{hook.events.map((t) => eventLabel(a.types, t)).join(', ')}</small>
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
			{secret && <Secret value={secret} />}
		</div>
	);
}

export function Webhooks() {
	const { d, intl } = useStore();
	const { token, run, version, fail } = useAdmin();
	const [data, setData] = useState<Data | null>(null);
	const [secret, setSecret] = useState<{ hook: number; value: string } | null>(null);
	const a = d.admin;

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

	if (!data) return null;
	return (
		<div className="admin-columns">
			<div>
				<section>
					<h2>{a.destinations}</h2>
					{data.hooks.length === 0 && <small>{a.noHooks}</small>}
					{data.hooks.map((h) => (
						<Destination
							key={h.id}
							hook={h}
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
								{EVENT_TYPES.map((t) => (
									<label key={t}>
										<input name="events" type="checkbox" value={t} defaultChecked={DEFAULT_EVENTS.includes(t)} /> {a.types[t]}
									</label>
								))}
							</fieldset>
							<button className="action">{a.saveHook}</button>
						</form>
					</details>
				</section>
				<section>
					<h2>{a.deliveries}</h2>
					{data.deliveries.length === 0 && <small>{a.noDeliveries}</small>}
					{data.deliveries.map((x) => (
						<div className="activity-row" key={`${x.hook}/${x.event}`}>
							<b>{x.hook_name}</b> {eventLabel(a.types, x.type)}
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
								{deliveryStatus(x.status, { failed: a.connectionFailed, queued: a.queued })} / {fill(x.attempts === 1 ? a.attempt : a.attempts, { n: x.attempts })}
							</small>
						</div>
					))}
				</section>
			</div>
			<section>
				<h2>{a.activity}</h2>
				{data.events.length === 0 && <small>{a.noEvents}</small>}
				{data.events.map((e) => (
					<div className="activity-row" key={e.id}>
						<b>{eventLabel(a.types, e.type)}</b> {e.data.plugin} {e.data.version && `v${e.data.version}`}
						<small>{utc(intl, e.created)}</small>
					</div>
				))}
			</section>
		</div>
	);
}
