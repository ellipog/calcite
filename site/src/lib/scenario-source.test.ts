import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { SESSION_SOURCE, scenarioDetails, scenarioNames } from './scenario-source';

const source = readFileSync(new URL(`../../../${SESSION_SOURCE}`, import.meta.url), 'utf8');

describe('protocol scenario details', () => {
	test('includes rig notes, steps in order, and the matching source line', () => {
		const details = scenarioDetails(source);
		assert.deepEqual([...details.keys()], scenarioNames(source));
		const talk = details.get('talk')!;
		assert.match(talk.notes, /The commands the bot types in/);
		assert.deepEqual(talk.steps.split('\n').slice(0, 2), ['("/t", "suggest-commands"),', '("/trigger ", "suggest-triggers"),']);
		assert.match(source.split('\n')[talk.line - 1], /^fn talk_steps\(/);
		assert.match(details.get('watched-swings-mate')!.steps, /^talk_marks\(watched_swings_steps\(\), 40\)/);
		assert.match(details.get('dig')!.steps, /starting\(2, -61, 0, 2\)/);
		assert.match(details.get('status')!.steps, /ping with value 1234/);
	});

	test('keeps steps when there is no source note', () => {
		const detail = scenarioDetails(source).get('status')!;
		assert.equal(detail.notes, '');
		assert.ok(detail.steps);
	});

	test('rejects catalog entries without steps', () => {
		const unknown = source.replace('let names: List<str> = ["status",', 'let names: List<str> = ["not-a-scenario", "status",');
		assert.throws(() => scenarioDetails(unknown), /missing steps for not-a-scenario/);
	});
});
