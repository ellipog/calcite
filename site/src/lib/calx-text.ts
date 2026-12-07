// Calcite's default calcite.properties, as default_text() in src/server/config.calx writes it. The
// download page's setup ships it (by way of scripts/data.ts) and the configuration page lists its
// settings (calciteSettings() in repo.ts), so both read it through here.

/** A Calx string literal's text as the program sees it: escapes undone, and each `{NAME}` filled in
 *  from a `const NAME: str = "..."` in the same file. Any other `{...}` stops with an error, rather
 *  than ship the placeholder. */
function literals(src: string) {
	const consts = new Map<string, string>();
	for (const m of src.matchAll(/^(?:pub )?const ([A-Z][A-Z0-9_]*): str = "((?:[^"\\]|\\.)*)"$/gm)) consts.set(m[1], m[2]);
	const text = (raw: string, depth = 0): string =>
		raw.replace(/\\(.)|\{([^}]*)\}/g, (_, esc: string | undefined, name: string | undefined) => {
			if (esc !== undefined) return esc === 'n' ? '\n' : esc === 't' ? '\t' : esc;
			const v = consts.get(name!);
			if (v === undefined || depth > 4) throw new Error(`src/server/config.calx: default_text() fills in {${name}}, which isn't a str constant in the file; fix literals() in site/src/lib/calx-text.ts`);
			return text(v, depth + 1);
		});
	return text;
}

/** The whole file a new server writes, from the source of src/server/config.calx. */
export function defaultCalciteProperties(src: string): string {
	src = src.replace(/\r\n/g, '\n');
	const at = src.indexOf('pub fn default_text()');
	if (at < 0) throw new Error('src/server/config.calx: default_text() moved; fix defaultCalciteProperties in site/src/lib/calx-text.ts');
	const body = src.slice(at, src.indexOf('\n}', at));
	const text = literals(src);
	const out = [...body.matchAll(/push_str\("((?:[^"\\]|\\.)*)"\)|String\("((?:[^"\\]|\\.)*)"\)/g)].map((m) => text(m[1] ?? m[2])).join('');
	if (!/^login-throttle=/m.test(out) || out.split('\n').length < 20) throw new Error('src/server/config.calx: default_text() changed shape; fix defaultCalciteProperties in site/src/lib/calx-text.ts');
	return out;
}
