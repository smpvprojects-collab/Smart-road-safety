import { useState } from 'react';

const CHALLENGES = [
  {
    number: '01',
    title: 'Late discovery',
    body: 'Standing rain water, dusk glare, and poor street lighting can hide deep road damage until riders have almost no time to brake safely.',
  },
  {
    number: '02',
    title: 'Slow reporting',
    body: 'Manual inspection and paper-based reporting loops delay maintenance crews from prioritizing the highest-risk stretches first.',
  },
  {
    number: '03',
    title: 'Limited awareness',
    body: 'Even after one rider spots a hazardous pothole, following commuters traveling the same lane receive no advance warning.',
  },
];

const OBJECTIVES = [
  { num: '01', title: 'Detect potholes', desc: 'Identify surface damage automatically from forward road-surface imagery.' },
  { num: '02', title: 'Record locations', desc: 'Attach verified GPS latitude and longitude coordinates to every detection.' },
  { num: '03', title: 'Share information', desc: 'Publish mapped hazard pins and supporting photos inside a shared web and mobile view.' },
  { num: '04', title: 'Warn riders', desc: 'Deliver concise spoken audio alerts so riders keep attention on the road ahead.' },
];

const STAGES = [
  {
    id: 'capture',
    step: '01',
    title: 'Capture',
    summary: 'Front camera records frames.',
    detail:
      'A vehicle-mounted front camera records continuous road-surface frames while stabilizing sensors mitigate vibration across uneven asphalt.',
  },
  {
    id: 'detect',
    step: '02',
    title: 'Detect',
    summary: 'AI flags possible potholes.',
    detail:
      'An onboard processing unit evaluates each frame locally to detect pothole geometry and assign a confidence score before uploading.',
  },
  {
    id: 'map',
    step: '03',
    title: 'Map',
    summary: 'GPS attaches coordinates.',
    detail:
      'The GPS module pairs each confirmed frame with exact coordinates, caching reports locally whenever cellular signal drops.',
  },
  {
    id: 'display',
    step: '04',
    title: 'Display',
    summary: 'App shows pins and photos.',
    detail:
      'Synced records appear on the shared corridor map with road photos, severity ratings, and maintenance status for review.',
  },
  {
    id: 'alert',
    step: '05',
    title: 'Alert',
    summary: 'Voice warns the rider.',
    detail:
      'Approaching riders hear concise spoken audio warnings ahead of mapped hazards without needing to glance down at a phone screen.',
  },
];

const HARDWARE = [
  { title: 'Front camera', desc: 'Captures a wide, unobstructed view of the lane surface ahead of the two-wheeler or vehicle.' },
  { title: 'Supporting sensors', desc: 'Assist with motion stability and capture timing across bumps and uneven urban paving.' },
  { title: 'GPS module', desc: 'Logs geographic coordinates for each detected hazard with repeatable test-road validation.' },
  { title: 'Processing unit', desc: 'Runs the pothole detection model onboard for fast local inference with minimal mobile data usage.' },
];

export function ProjectOverview() {
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const currentStage = STAGES[activeStageIndex];

  return (
    <>
      <section id="overview" className="border-b border-plum-950/10 bg-surface py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-accent">The challenge</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-plum-950 sm:text-4xl">
                Road damage is hard to spot in time.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-plum-700">
                Hidden potholes turn routine rides into sudden hazards, particularly during monsoon rains, low visibility, and unfamiliar junctions.
              </p>

              <div className="mt-10 space-y-5 border-t border-plum-950/10 pt-8">
                {CHALLENGES.map((item) => (
                  <div key={item.number} className="grid grid-cols-[2.25rem_1fr] gap-3">
                    <span className="font-mono text-sm font-medium text-accent tabular-nums">{item.number}</span>
                    <div>
                      <h3 className="text-base font-semibold text-plum-950">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-plum-700">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 lg:pl-8">
              <div className="rounded-2xl border border-plum-950/10 bg-canvas p-6 sm:p-8">
                <p className="text-xs font-semibold text-accent">Project objectives</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-plum-950 sm:text-3xl">
                  What the system aims to achieve
                </h2>
                <p className="mt-2 text-sm text-plum-700">
                  Connecting road-surface imagery, location records, and rider-facing audio alerts in one pipeline.
                </p>

                <div className="mt-8 divide-y divide-plum-950/10 border-t border-plum-950/10">
                  {OBJECTIVES.map((obj) => (
                    <div key={obj.num} className="grid grid-cols-[3rem_1fr] items-baseline gap-4 py-5">
                      <span className="font-mono text-lg font-semibold text-accent tabular-nums">{obj.num}</span>
                      <div>
                        <h3 className="text-base font-semibold text-plum-950">{obj.title}</h3>
                        <p className="mt-1 text-sm text-plum-700">{obj.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="workflow" className="border-b border-plum-950/10 bg-canvas py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-accent">Proposed solution</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-plum-950 sm:text-4xl">
              From road image to warning and map
            </h2>
            <p className="mt-3 text-base text-plum-700">
              Select any stage below to inspect how the onboard kit and mobile platform pass each observation through the pipeline.
            </p>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" role="tablist" aria-label="Five-stage safety pipeline">
            {STAGES.map((stage, idx) => {
              const isActive = idx === activeStageIndex;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveStageIndex(idx)}
                  className={`flex flex-col rounded-xl border p-5 text-left transition-colors ${
                    isActive
                      ? 'border-accent bg-plum-950 text-white'
                      : 'border-plum-950/10 bg-surface text-plum-950 hover:bg-surface-tint'
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-medium tabular-nums ${
                      isActive ? 'text-white/75' : 'text-accent'
                    }`}
                  >
                    Stage {stage.step}
                  </span>
                  <span className="mt-2 font-display text-lg font-semibold">{stage.title}</span>
                  <span className={`mt-1.5 text-sm ${isActive ? 'text-white/80' : 'text-plum-700'}`}>
                    {stage.summary}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl border border-plum-950/10 bg-surface p-6">
            <p className="text-sm leading-relaxed text-plum-700">
              <strong className="font-semibold text-plum-950">
                Stage {currentStage.step} — {currentStage.title}:{' '}
              </strong>
              {currentStage.detail}
            </p>
            <p className="mt-3 border-t border-plum-950/10 pt-3 text-xs text-plum-500">
              Note: Audio alerts serve as a rider aid. Detection range and GPS precision must be validated in real traffic and lighting conditions.
            </p>
          </div>

          <div className="mt-16 border-t border-plum-950/10 pt-14">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-accent">Hardware concept</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-plum-950 sm:text-3xl">
                A compact vehicle-mounted kit
              </h2>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {HARDWARE.map((item) => (
                <div key={item.title} className="rounded-xl border border-plum-950/10 bg-surface p-6">
                  <h3 className="text-base font-semibold text-plum-950">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-plum-700">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
