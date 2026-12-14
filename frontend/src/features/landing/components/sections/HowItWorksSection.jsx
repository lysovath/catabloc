const STEPS = [
  {
    badge: 'bg-black',
    title: 'Plan the route',
    body: 'Look at the board, find the mouse, and decide which way the cat should go. Thinking first is the skill.',
  },
  {
    badge: 'bg-[#1a1ad1]',
    title: 'Stack command blocks',
    body: (
      <>
        Drag blocks like{' '}
        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[0.85em] text-black">move right</code>{' '}
        into order. Later levels add loops and conditions.
      </>
    ),
  },
  {
    badge: 'bg-brand-orange',
    title: 'Run, watch, debug',
    body: 'Press Run and watch the cat follow your code. Missed? Fix one block and try again — that’s debugging.',
  },
]

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" aria-labelledby="how-it-works-title" className="scroll-mt-20 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <h2 id="how-it-works-title" className="font-retro text-2xl font-bold text-black sm:text-3xl">
          How a level works
        </h2>

        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-xl bg-[#efefef] p-5 transition motion-safe:hover:-translate-y-1 hover:shadow-[4px_4px_0_#000]"
            >
              <span
                aria-hidden="true"
                className={`flex h-10 w-10 items-center justify-center rounded-md font-retro text-lg font-bold text-white ${step.badge}`}
              >
                {index + 1}
              </span>
              <h3 className="mt-4 text-base font-bold text-black">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
