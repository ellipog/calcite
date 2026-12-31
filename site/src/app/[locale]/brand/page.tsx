import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CopyColor } from '@/components/site/copy-color';
import { buttonClass } from '@/components/ui/button';
import { BRAND_FILES, KIT, logoFile, LOGOS, logoSVG, TONES } from '@/lib/brand/logo';
import { cn } from '@/lib/cn';
import { DARK_INK, DARK_PAPER, INK, PAPER } from '@/lib/dither/math';
import { BRAND, getBrandDict } from '@/lib/i18n/brand';
import { isLocale } from '@/lib/i18n/config';
import { JsonLd, trail } from '@/lib/ld';
import { meta } from '@/lib/meta';

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const { full, description } = getBrandDict(locale);
	return meta({ full, description, path: BRAND, locale });
}

// How wide each is shown: the symbol at 2 px a dot, alone and beside the name.
const SHOWN = { logo: 464, symbol: 128, wordmark: 384 };

const H2 = 'mb-6 font-display text-[clamp(28px,3vw,44px)] leading-none font-extrabold tracking-title';

export default async function Page({ params }: Params) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const d = getBrandDict(locale);
	const colors = [
		[d.blue, INK],
		[d.paper, PAPER],
		[d.paleBlue, DARK_INK],
		[d.navy, DARK_PAPER],
	];
	return (
		<>
			<JsonLd things={[trail([[d.title, BRAND]], locale)]} />
			<div className="wrap">
				<div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pt-10 pb-10 lg:pt-16">
					<h1 className="font-display text-[clamp(40px,6vw,96px)] leading-none font-extrabold tracking-display">{d.title}</h1>
					<a href={`${BRAND_FILES}/${KIT}`} download className={buttonClass()}>
						{d.all}
					</a>
				</div>
				<div className="grid gap-14">
					{LOGOS.map((id) => (
						<section key={id}>
							<h2 className={H2}>{d[id]}</h2>
							<div className="grid gap-5 md:grid-cols-2">
								{TONES.map((tone) => (
									<div key={tone} className="light">
										<div className={cn('grid h-[220px] place-items-center px-8 md:h-[280px]', tone === 'blue' ? 'rule bg-paper' : 'border border-ink bg-ink')}>
											{/* eslint-disable-next-line @next/next/no-img-element */}
											<img src={`data:image/svg+xml,${encodeURIComponent(logoSVG(id, tone, SHOWN[id]))}`} alt={`${d[id]}, ${d[tone]}`} width={SHOWN[id]} className="h-auto max-w-full" />
										</div>
									</div>
								))}
								{TONES.map((tone) => (
									<div key={tone} className={cn('-mt-1 flex flex-wrap items-center gap-2 max-md:-mt-2', tone === 'blue' && 'max-md:row-start-2')}>
										<span className="mr-auto text-[15px]">{d[tone]}</span>
										{(['svg', 'png'] as const).map((type) => (
											<a key={type} href={`${BRAND_FILES}/${logoFile(id, tone, type)}`} download aria-label={`${d[id]}, ${d[tone]}, ${type.toUpperCase()}`} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
												{type.toUpperCase()}
											</a>
										))}
									</div>
								))}
							</div>
						</section>
					))}
					<section>
						<h2 className={H2}>{d.colors}</h2>
						<ul className="grid grid-cols-2 gap-5 lg:grid-cols-4">
							{colors.map(([name, hex]) => (
								<li key={hex}>
									<div className="h-24 rule" style={{ background: hex }} />
									<p className="mt-3 text-[15px]">{name}</p>
									<CopyColor hex={hex} copy={d.copy} copied={d.copied} />
								</li>
							))}
						</ul>
					</section>
					<section>
						<h2 className={H2}>{d.fonts}</h2>
						<p className="flex flex-wrap gap-x-8 gap-y-2 text-lg">
							<a href="https://fonts.google.com/specimen/Bricolage+Grotesque" className="link">
								Bricolage Grotesque
							</a>
							<a href="https://fonts.google.com/specimen/DM+Mono" className="link">
								DM Mono
							</a>
						</p>
					</section>
					<section>
						<h2 className={H2}>{d.use}</h2>
						<div className="grid max-w-[68ch] gap-3 text-lg leading-normal">
							<p>{d.may}</p>
							<p>{d.mayNot}</p>
						</div>
					</section>
				</div>
			</div>
		</>
	);
}
