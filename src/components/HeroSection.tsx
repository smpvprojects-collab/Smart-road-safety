import { ArrowDownRight } from 'lucide-react';
import { HealthSummary } from '../types';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  health: HealthSummary | null;
  offlineCount: number;
}

export function HeroSection({ health, offlineCount }: HeroSectionProps) {
  const stats = [
    {
      label: 'Stored hazard reports',
      value: health ? String(health.counts.hazards) : '—',
      detail: 'Persisted in database',
    },
    {
      label: 'Active road hazards',
      value: health ? String(health.counts.openOrVerified) : '—',
      detail: 'Open or verified',
    },
    {
      label: 'Verified field runs',
      value: health ? String(health.counts.validations) : '—',
      detail: 'End-to-end tests logged',
    },
    {
      label: 'Cached offline',
      value: String(offlineCount),
      detail: 'Pending reconnect sync',
    },
  ];

  return (
    <section id="top" className="border-b border-plum-950/10 bg-canvas py-14 lg:py-20">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="mb-4 text-sm font-medium text-plum-500">
              <span>Team Alpha Gen</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>GIET Polytechnic, Rajahmundry</span>
            </p>

            <h1 className="max-w-xl text-4xl font-bold leading-[1.08] tracking-tight text-plum-950 sm:text-5xl lg:text-[3.45rem]">
              Detect road hazards earlier. Keep riders alert.
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-plum-700 sm:text-lg">
              A connected workflow pairing onboard AI pothole detection, GPS coordinate mapping, road photo verification, and hands-free spoken warnings.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#console"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
              >
                Open Live Console
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#workflow"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-plum-950/15 bg-surface px-5 py-2.5 text-sm font-semibold text-plum-950 transition-colors hover:bg-surface-tint whitespace-nowrap shrink-0"
              >
                Inspect 5-Stage Workflow
              </a>
            </div>
          </div>

          <div className="relative min-h-[280px] overflow-hidden rounded-2xl border border-plum-950/10 bg-plum-950 lg:col-span-6 lg:min-h-[380px]">
            <SafeImage
              src="/src/assets/images/hero_road_scanner_1798540446286.jpg"
              alt="Front-bumper scooter perspective scanning an urban road surface at dusk"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-plum-950/85 via-plum-950/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <p className="text-xs font-medium text-white/80">
                <span>Optical road scan</span>
                <span aria-hidden="true" className="mx-2">·</span>
                <span>GPS tagging</span>
                <span aria-hidden="true" className="mx-2">·</span>
                <span>Spoken alerts</span>
              </p>
              <p className="mt-1 font-display text-lg font-semibold leading-snug">
                Turning everyday rider routes into shared maintenance intelligence.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-2 divide-y divide-plum-950/10 rounded-xl border border-plum-950/10 bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {stats.map((stat) => (
            <div key={stat.label} className="p-5 sm:p-6">
              <p className="font-mono text-2xl font-semibold tracking-tight text-plum-950 tabular-nums sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-medium text-plum-900">{stat.label}</p>
              <p className="mt-0.5 text-xs text-plum-500">{stat.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
