import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Bundle } from '@/components/store/admin/reviews';
import type { ReleaseDetails } from '@/lib/store/admin';

test('the review page renders bundle inspection values as text, not HTML or Markdown', () => {
	const inspectionText = '`[link](https://example.com/) <b>bold</b> <script>plain text</script>`';
	const entry: ReleaseDetails['entry'] = {
		schema_version: 1,
		free: true,
		approval: { decision: 'manually_approved', id: 'sample', version: '1.0.0', sha256: '00', size: 12 },
		name: inspectionText,
		summary: 'Inspection text',
		category: 'library',
		submission: 'manual',
		api_version: '1.0',
		targets: {},
		capabilities: [inspectionText as ReleaseDetails['entry']['capabilities'][number]],
		compatibility: [],
	};
	const html = renderToStaticMarkup(<Bundle r={{ ci: null, entry, route: 'manual', sha256: '00', size: 12 }} />);
	const escaped = '`[link](https://example.com/) &lt;b&gt;bold&lt;/b&gt; &lt;script&gt;plain text&lt;/script&gt;`';
	assert.ok(html.includes(`<code>${escaped}</code>`));
	assert.ok(html.includes(`&quot;name&quot;: &quot;${escaped}&quot;`));
	assert.doesNotMatch(html, /<(?:a|b|script)(?:\s|>)/);
	const unsafe = { ...entry, name: '§aSample\u202E', provenance_badge: 'CI\u200B' as ReleaseDetails['entry']['provenance_badge'] };
	const escapedHtml = renderToStaticMarkup(<Bundle r={{ ci: null, entry: unsafe, route: 'manual', sha256: '00', size: 12 }} />);
	assert.ok(escapedHtml.includes('<li>CI\\u{200B}</li>'));
	assert.ok(escapedHtml.includes('&quot;name&quot;: &quot;\\\\u{A7}aSample\\\\u{202E}&quot;'));
	assert.doesNotMatch(escapedHtml, /[§\u202E\u200B]/u);
});
