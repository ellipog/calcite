const Analytics = (() => {
	const metrics = { downloads:'Downloads', views:'Page views', saves:'Saves', rate:'Conversion' };
	const sources = ['Search','Browse','Featured','Direct links'];
	const periods = [7,14,28];
	let period = 14, metric = 'downloads', compare = true;
	const day = 86400000;
	const dates = Array.from({length:56}, (_,i) => new Date(Date.parse(STORE.today) - (55-i)*day).toISOString().slice(0,10));
	const label = iso => new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
	const format = (n,k) => k === 'rate' ? `${n.toFixed(1)}%` : n.toLocaleString('en-US');
	const ratio = (n,d) => d ? n*100/d : 0;
	const sum = numbers => numbers.reduce((a,b) => a+b,0);

	// Extend the discovery fixtures with repeatable daily samples. The last two
	// weeks reconcile with Trending, including the unusually busy Pulseplum day.
	const samples = new Map();
	function series(p) {
		if (samples.has(p.id)) return samples.get(p.id);
		const [previous,...week] = Discovery.activity[p.id];
		const launched = p.releases.at(-1).date;
		let seed = [...p.id].reduce((v,c) => v*11+c.charCodeAt(0), 1);
		const random = () => (seed = seed*16807 % 2147483647) / 2147483647;
		const days = dates.map((date,i) => {
			const release = p.releases.find(r => r.date === date);
			const factor = (i%7 === 4 || i%7 === 5 ? 1.2 : .86) * (.7+random()*.55);
			return {date, release, downloads:date < launched ? 0 : Math.round(previous/7 * factor * (release ? 2 : 1))};
		});
		const prior = days.slice(-14,-7);
		const base = sum(prior.map(d => d.downloads));
		if (base) {
			prior.forEach(d => d.downloads = Math.round(d.downloads*previous/base));
			prior[6].downloads += previous - sum(prior.map(d => d.downloads));
		}
		week.forEach((n,i) => days[49+i].downloads = n);
		for (const d of days) {
			const views = Math.round(d.downloads*(2.8+random()*2.1));
			const search = Math.round(views*(.31+random()*.18));
			const browse = Math.round(views*(.22+random()*.09));
			const featured = Math.round(views*(.09+random()*.1));
			d.sources = [search,browse,featured,views-search-browse-featured];
			d.views = views;
			d.saves = Math.round(views*(.02+random()*.04));
			d.rate = ratio(d.downloads,d.views);
		}
		samples.set(p.id,days);
		return days;
	}
	function aggregate(days) {
		const downloads = sum(days.map(d => d.downloads)), views = sum(days.map(d => d.views));
		return {downloads,views,saves:sum(days.map(d => d.saves)),rate:ratio(downloads,views)};
	}
	function totals(list) {
		return dates.map((date,i) => {
			const rows = list.map(p => series(p)[i]);
			const events = list.flatMap((p,j) => rows[j].release ? [`${p.name} v${rows[j].release.version}`] : []);
			return {...aggregate(rows), date, events, sources:sources.map((_,k) => sum(rows.map(d => d.sources[k])))};
		});
	}
	function change(now,before,k) {
		if (!before) return '';
		const delta = k === 'rate' ? now-before : ratio(now-before,before);
		return `<span class="delta ${delta < 0 ? 'down' : ''}">${delta > 0 ? '+' : ''}${delta.toFixed(1)}${k === 'rate' ? ' pp' : '%'}</span>`;
	}
	function graph(rows) {
		const current = rows.slice(-period), previous = rows.slice(-2*period,-period);
		const peak = Math.max(...(compare ? [...current,...previous] : current).map(d => d[metric]),1);
		const unit = 10**Math.floor(Math.log10(peak/4));
		const top = Math.ceil(peak/4/unit)*unit*4;
		const x = i => i*100/(period-1), y = d => 100-100*d[metric]/top;
		const line = list => list.map((d,i) => `${x(i)},${y(d)}`).join(' ');
		return `<div class="plot" aria-label="Daily ${metrics[metric].toLowerCase()}">
			${[0,1,2,3,4].map(n => `<div class="grid-line" style="bottom:${n*25}%"><span>${format(top*n/4,metric)}</span></div>`).join('')}
			<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
				<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".27"/><stop offset="1" stop-color="currentColor" stop-opacity=".025"/></linearGradient></defs>
				<polygon fill="url(#wash)" points="0,100 ${line(current)} 100,100"/>
				${compare ? `<polyline class="prior" points="${line(previous)}"/>` : ''}
				<polyline points="${line(current)}"/>
			</svg>
			${current.map((d,i) => `<button type="button" class="point" aria-label="${label(d.date)}: ${format(d[metric],metric)} ${metrics[metric]} ${esc(d.events.join(', '))}"
				style="left:${x(i)}%;width:${100/(period-1)}%;--y:${y(d)}%" ${d.events.length ? 'data-event' : ''}>
				<span class="readout ${i>=(period/2) ? 'from-right' : ''}">${label(d.date)} <b>${format(d[metric],metric)}</b>
					${compare ? `<br>${label(previous[i].date)} <b>${format(previous[i][metric],metric)}</b>` : ''}
					${d.events.map(name => `<br>${esc(name)}`).join('')}</span>
			</button>`).join('')}
			${Array.from({length:7},(_,i) => Math.round(i*(period-1)/6)).map(i =>
				`<span class="tick" style="left:${x(i)}%">${label(current[i].date)}</span>`).join('')}
		</div>`;
	}
	function breakdown(rows) {
		const recent = rows.slice(-period);
		const counts = sources.map((name,i) => ({ name, views:sum(recent.map(d => d.sources[i])) }));
		const total = sum(counts.map(c => c.views));
		return `<section class="traffic"><h2>Traffic sources</h2>
			<div class="traffic-caption"><small>Source</small><small>Page views</small></div>
			${counts.sort((a,b) => b.views-a.views).map(({name,views}) => `<div class="source">
				<span>${name}</span><small>${format(views)} &nbsp; ${Math.round(ratio(views,total))}%</small>
				<div><i style="width:${ratio(views,total)}%"></i></div></div>`).join('')}</section>`;
	}
	function panel(list) {
		const rows = totals(list), now = aggregate(rows.slice(-period)), before = aggregate(rows.slice(-2*period,-period));
		return `<section class="insights" aria-label="Project analytics">
			<div class="analytics-bar"><h2>Performance</h2><small>Sample data</small>
				<label class="btn"><select aria-label="Date range" data-period>${periods.map(n =>
					`<option value="${n}" ${n === period ? 'selected' : ''}>Last ${n} days</option>`).join('')}</select></label>
				<button type="button" class="btn" data-export title="Export daily data" aria-label="Download CSV">${icon('download',15)}<span>CSV</span></button></div>
			<div class="chart-layout"><div class="chart">
				<div class="metrics">${Object.entries(metrics).map(([key,title]) => `<button aria-pressed="${key===metric}" data-metric="${key}"
					${key==='rate' ? 'title="Downloads divided by page views"' : ''}><span>${title}</span>
					<strong>${format(now[key],key)}</strong>${change(now[key],before[key],key)}</button>`).join('')}</div>
				${graph(rows)}
				<div class="chart-key"><span>${label(rows.at(-period).date)} - ${label(rows.at(-1).date)}</span>
					<label><input type="checkbox" data-compare ${compare ? 'checked' : ''}>Previous ${period} days</label>
					${rows.slice(-period).some(d => d.events.length) ? '<span class="release-key">Release</span>' : ''}</div>
			</div>${breakdown(rows)}</div>
			<button class="link" data-traffic aria-expanded="false">Show traffic sources</button>
		</section>`;
	}
	function row(p) {
		if (!p.releases) return '<span class="draft-cell">Not published</span>';
		const rows = series(p), recent = rows.slice(-period), now = aggregate(recent), before = aggregate(rows.slice(-2*period,-period));
		const values = recent.map(d => d[metric]), max = Math.max(...values,1);
		return `<div class="row-metric" data-label="${metrics[metric]}"><b>${format(now[metric],metric)}</b>${change(now[metric],before[metric],metric)}</div>
			<svg class="spark" viewBox="0 0 110 32" aria-hidden="true"><polyline points="${values.map((v,i) => `${i*110/(period-1)},${31-30*v/max}`).join(' ')}"/></svg>`;
	}
	function download(list) {
		const csv = ['date,project,downloads,views,saves,conversion_percent,search,browse,featured,direct',
			...list.flatMap(p => series(p).slice(-period).map(d =>
				[d.date,p.id,d.downloads,d.views,d.saves,d.rate.toFixed(2),...d.sources].join(',')))];
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([csv.join('\r\n')],{type:'text/csv'}));
		a.download = `calcite-${list.length === 1 ? list[0].id : 'projects'}-${period}d.csv`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href),1000);
	}
	function bind(list,refreshRows) {
		const root = main.querySelector('.insights');
		if (!root) return;
		function update(selector) {
			const expanded = root.classList.contains('show-traffic');
			root.outerHTML = panel(list);
			bind(list,refreshRows);
			if (expanded) main.querySelector('[data-traffic]').click();
			refreshRows();
			main.querySelector(selector).focus({preventScroll:true});
		}
		root.querySelector('[data-period]').onchange = e => { period = +e.target.value; update('[data-period]'); };
		root.querySelector('[data-compare]').onchange = e => { compare = e.target.checked; update('[data-compare]'); };
		root.querySelector('[data-export]').onclick = () => download(list);
		root.querySelector('[data-traffic]').onclick = e => {
			const show = root.classList.toggle('show-traffic');
			e.target.setAttribute('aria-expanded',show);
			e.target.textContent = show ? 'Hide traffic sources' : 'Show traffic sources';
		};
		for (const point of root.querySelectorAll('.point')) point.onclick = () => point.focus({preventScroll:true});
		for (const b of root.querySelectorAll('[data-metric]')) b.onclick = () => {
			metric = b.dataset.metric;
			update('[data-metric][aria-pressed=true]');
		};
	}
	return {panel,bind,row,heading:() => `${metrics[metric]} / ${period}d`};
})();
