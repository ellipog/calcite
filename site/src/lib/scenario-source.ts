export const SESSION_SOURCE = 'src/rig/session.calx';
export const SCENARIO_DATA = '/generated/scenarios';

export type ScenarioDetail = {
	notes: string;
	steps: string;
	line: number;
};

export function scenarioNames(source: string): string[] {
	const list = /\nfn known_scenario\([^\n]*\n[\s\S]*?let names: List<str> = \[([^\]]*)\]/.exec(source);
	if (!list) throw new Error(`${SESSION_SOURCE}: missing known_scenario catalog`);
	return [...list[1].matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
}

export function scenarioDetails(source: string): Map<string, ScenarioDetail> {
	const lines = source.replace(/\r\n/g, '\n').split('\n');
	const functions = new Map<string, ScenarioDetail>();
	for (let i = 0; i < lines.length; i++) {
		const header = /^( {0,4})(?:pub )?fn (\w+)\(/.exec(lines[i]);
		if (!header) continue;
		const [, indent, name] = header;
		let start = i;
		while (start > 0 && lines[start - 1].startsWith(`${indent}//`)) start--;
		const notes = lines.slice(start, i).map((line) => line.trimStart().replace(/^\/{2,3} ?/, '')).join('\n');
		const end = lines.indexOf(`${indent}}`, i + 1);
		if (end < 0) continue;
		const body = lines.slice(i + 1, end).join('\n');
		const offset = indent.length + 4;
		functions.set(name, { notes, steps: body.replace(new RegExp(`^ {${offset}}`, 'gm'), ''), line: i + 1 });
	}
	const dispatch = functions.get('steps_of');
	if (!dispatch) throw new Error(`${SESSION_SOURCE}: missing steps_of dispatch`);
	const details = new Map<string, ScenarioDetail>();
	for (const branch of dispatch.steps.matchAll(/^if (scenario == .+) \{\n    return (.+)\n\}/gm)) {
		const call = branch[2];
		const root = /^(?:(?:talks|talks_named|talk_marks)\()?(\w+)\(/.exec(call)?.[1];
		const implementation = root && functions.get(root);
		if (!implementation) throw new Error(`${SESSION_SOURCE}: missing implementation for ${call}`);
		const steps = /^return \[\n([\s\S]*?)\n\]$/.exec(implementation.steps)?.[1];
		const detail = {
			notes: implementation.notes,
			steps: steps && /^talks\(\w+\(\)\)$/.test(call) ? steps.replace(/^    /gm, '') : `${call}\n\n${implementation.steps}`,
			line: implementation.line,
		};
		for (const [, name] of branch[1].matchAll(/scenario == "([^"]+)"/g)) {
			if (!details.has(name)) details.set(name, detail);
		}
	}
	return new Map(scenarioNames(source).map((name) => {
		const detail = details.get(name) ?? protocolStep(name, functions);
		if (!detail) throw new Error(`${SESSION_SOURCE}: missing steps for ${name}`);
		return [name, detail];
	}));
}

function protocolStep(name: string, functions: Map<string, ScenarioDetail>): ScenarioDetail | undefined {
	if (name === 'clicks' || name === 'creative') {
		const entry = functions.get(name === 'clicks' ? 'clicks' : 'creative_slots');
		if (entry) return entry;
	}
	const builtIn = {
		status: 'Request the server status. Send a ping with value 1234 and disconnect after the pong.',
		outdated: 'Send a login handshake using the previous protocol version, then send the login hello.',
		'bad-name': 'Send a login handshake, then send the name “bad name!” in the login hello.',
		stranger: 'Send a login handshake, then send the name “Stranger” in the login hello.',
		join: 'Log in and load the spawn chunks. Walk east one block per tick, send the chat message “hello”, run “nonexistent”, then disconnect.',
		ticked: 'Log in and start loading the world. Disconnect at the configured game tick, even if the chunks have not all arrived.',
		watch: 'Log in, load the chunks, report that the client is loaded, and watch without walking or chatting.',
		'watch-late': 'Log in and watch without sending the player-loaded packet. The server marks the player loaded after 60 ticks.',
	};
	if (Object.hasOwn(builtIn, name)) {
		const phase = name === 'join' || name.startsWith('watch') ? 'tick' : name === 'ticked' ? 'handle' : 'start';
		const entry = functions.get(phase);
		if (entry) return { notes: '', steps: builtIn[name as keyof typeof builtIn], line: entry.line };
	}
	return undefined;
}
