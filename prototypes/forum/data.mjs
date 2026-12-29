// Fictional users, conversations and plugin versions for the local demo.
export const users = {
	gustav: { name: 'Gustav', role: 'Medlem' },
	ada: { name: 'Ada', role: 'Medlem' },
	eik: { name: 'Eik', role: 'Utvikler' },
	liv: { name: 'Liv', role: 'Moderator' },
	sander: { name: 'Sander', role: 'Medlem' },
	mia: { name: 'Mia', role: 'Medlem' },
};
export const kinds = ['Spørsmål', 'Forslag', 'Diskusjon', 'Vis frem'];
export const areas = {
	calcentials: {
		group: 'Plugins', name: 'Calcentials', icon: 'home', owner: 'eik', versions: ['0.5.0', '0.4.0', '0.3.0'],
		description: 'Gi spillerne hjem, warper, startpakker og en egen økonomi. Styr teleportering og tilgang med rettigheter.',
	},
	justtpa: {
		group: 'Plugins', name: 'JustTPA', icon: 'teleport', owner: 'eik', versions: ['1.2.0', '1.1.0'],
		description: 'La spillere be om å teleportere til hverandre. Mottakeren kan godta eller avslå forespørselen.',
	},
	sethome: {
		group: 'Plugins', name: 'SetHome', icon: 'pin', owner: 'eik', versions: ['1.0.0', '0.9.0'],
		description: 'Lagre steder med /sethome og finn tilbake til dem med /home.',
	},
	drift: { group: 'Forum', name: 'Serverdrift', icon: 'server', description: 'Oppsett, ytelse og hjelp til å drive en server.' },
	utvikling: { group: 'Forum', name: 'Pluginutvikling', icon: 'code', description: 'Still spørsmål om Calx og del kode med andre utviklere.' },
	generelt: { group: 'Forum', name: 'Generelt', icon: 'chat', description: 'Diskuter Calcite, del prosjekter og foreslå forbedringer.' },
	installere: {
		group: 'Guider', name: 'Installere plugins', icon: 'book',
		description: 'Kjør /plugin search <navn> i serverkonsollen for å finne en plugin. Sjekk den med /plugin info <id> før du installerer den med /plugin install <id>. Bruk /plugin list for å se hva som er installert.',
	},
	oppdatere: {
		group: 'Guider', name: 'Oppdatere serveren', icon: 'book',
		description: 'Ta en sikkerhetskopi av verdenen og innstillingene før du oppdaterer. Prøv oppdateringen på en kopi av serveren i en egen mappe med en annen port.',
	},
	'1.1.0': {
		group: 'Utgivelser', name: 'Calcite 1.1.0', icon: 'release',
		description: 'Del erfaringene dine med oppdateringen. Ta gjerne med operativsystemet og hvilke plugins du bruker.',
	},
};

export function seed(now = Date.now()) {
	const threads = [];
	let serial = 0;
	const ago = minutes => now - minutes * 60000;
	function add(area, author, minutes, title, text, comments = [], options = {}) {
		const topic = {
			id: ++serial, area, author, title, text, time: ago(minutes), kind: 'Spørsmål',
			version: areas[area].versions?.[0] ?? '', followers: [author], votes: [],
			comments: comments.map(([user, age, body]) => ({ id: ++serial, author: user, time: ago(age), text: body })),
			...options,
		};
		threads.push(topic);
		return topic;
	}
	const homes = add('calcentials', 'ada', 55, 'Kan jeg slå av menyen for /homes?',
		'Etter at jeg oppdaterte Calcentials, åpnes en meny når jeg skriver /homes. Vi vil gjerne ha listen rett i chatten igjen. Er det mulig?', [
			['eik', 24, 'Ja, sett menus = false i innstillingene til Calcentials. Det slår også av menyene for /warps og /kits.'],
			['ada', 6, 'Det fungerte! Takk for hjelpen.'],
		]);
	homes.solution = homes.comments[0].id;
	add('drift', 'sander', 12, 'Hvor mye minne trenger vi til 20 spillere?',
		'Vi har en liten survivalserver med tre plugins. Hva ville dere startet med, og hva bør jeg følge med på?');
	add('calcentials', 'mia', 180, 'Søkefelt i /warps', 'Vi har over 80 steder på serveren. Det hadde vært fint å kunne søke på navn.', [
		['sander', 72, 'Gjerne et filter for hver verden også.'],
		['eik', 28, 'Hva bruker dere mest, navn på stedet eller navnet på den som opprettet det?'],
	], { kind: 'Forslag', votes: ['ada', 'sander', 'mia'] });
	add('justtpa', 'gustav', 160, 'Kan jeg begrense hvor ofte spillere bruker /tpa?',
		'Jeg vil at det skal gå litt tid mellom forespørslene. Kan det settes per spiller?', [
			['ada', 48, 'Vi er også på utkikk etter en slik innstilling.'],
		]);
	add('generelt', 'liv', 230, 'Slik bygget vi en felles spawn på serveren vår',
		'Vi delte området i fire soner og lot hvert lag få én sone. Til slutt bygget vi et torg i midten. Hvordan bygger dere spawn?', [
			['mia', 62, 'Vi startet med veiene og bygget hus langs dem etterpå.'],
		], { kind: 'Vis frem' });
	add('utvikling', 'ada', 120, 'Hvordan tester dere en plugin før publisering?',
		'Har dere en god rutine for å teste mot flere versjoner av Calcite?');
	add('1.1.0', 'mia', 260, 'Hvilke plugins har dere prøvd med 1.1.0?', 'Jeg lager en liste før vi oppdaterer. Del gjerne erfaringene deres.', [
		['sander', 172, 'Jeg har prøvd SetHome på testserveren vår.'],
	], { kind: 'Diskusjon' });
	const installation = add('installere', 'sander', 640, 'Hvordan sjekker jeg hvilke plugins som er installert?',
		'Jeg tok over en server. Kan jeg få opp en liste i konsollen?', [
			['liv', 227, 'Bruk /plugin list i serverkonsollen. Da ser du også versjonene.'],
		]);
	installation.solution = installation.comments[0].id;
	add('sethome', 'eik', 825, 'Hva kaller dere det første hjemmet?', 'Bruker dere et fast navn eller velger spillerne selv?', [
		['sander', 413, 'Vi bruker base.'],
	], { kind: 'Diskusjon' });
	add('oppdatere', 'mia', 900, 'Hva tar dere med i en sikkerhetskopi?', 'Jeg vil teste oppdateringen på en kopi av serveren. Hvilke mapper bør jeg ha med?');
	add('calcentials', 'sander', 1800, 'Kan man dele økonomi med en butikkplugin?', 'Vi ønsker én saldo for både kjøp i butikken og betalinger mellom spillere.', [], { version: '0.4.0' });
	return { serial, threads, notices: [], reports: [] };
}
