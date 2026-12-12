import { Link } from 'react-router-dom'
import { HomeNavbar, HomeFooter, HeroGamePreview } from '../features/landing'
import { PixelCat } from '../features/landing/components/home/PixelSprite'
import { primaryButton } from '../features/landing/components/home/buttonStyles'
import puzzleAdventure from '../assets/Puzzle_Adventure.png'
import member01Avatar from '../assets/team-cats/team-cat-member-01.svg'
import member02Avatar from '../assets/team-cats/team-cat-member-02.svg'
import member03Avatar from '../assets/team-cats/team-cat-member-03.svg'
import member04Avatar from '../assets/team-cats/team-cat-member-04.svg'
import member05Avatar from '../assets/team-cats/team-cat-member-05.svg'
import member06Avatar from '../assets/team-cats/team-cat-member-06.svg'

const FEATURES = [
  {
    number: '01',
    title: 'Learn by Doing',
    description:
      "Arrange coding blocks, run programs, and see how each instruction changes the cat's path.",
    label: 'RUN',
    color: 'bg-brand-peach',
  },
  {
    number: '02',
    title: 'Build Problem-Solving Skills',
    description:
      'Learn sequencing, loops, conditions, and debugging through playful puzzles.',
    label: 'LOOP',
    color: 'bg-brand-pink',
  },
  {
    number: '03',
    title: 'Make Practice Teachable',
    description:
      'Help teachers create levels and give students structured coding practice.',
    label: 'CLASS',
    color: 'bg-[#dcdcff]',
  },
]

// Edit these placeholders when the team's names, roles, and introductions are ready.
const TEAM_MEMBERS = [
  {
    name: 'Member 01',
    role: 'Backend Developer',
    description: "Placeholder intro: building and maintaining Catabloc's server-side features.",
    avatar: member01Avatar,
    accent: 'bg-[#fff0df]',
  },
  {
    name: 'Member 02',
    role: 'Backend Developer',
    description: "Placeholder intro: helping power Catabloc's APIs and data services.",
    avatar: member06Avatar,
    accent: 'bg-[#ffe8ee]',
  },
  {
    name: 'Member 03',
    role: 'UX/UI Designer',
    description: 'Placeholder intro: shaping clear, playful screens and user flows.',
    avatar: member03Avatar,
    accent: 'bg-[#eee8ff]',
  },
  {
    name: 'Member 04',
    role: 'UX/UI Designer',
    description: 'Placeholder intro: making the Catabloc experience intuitive and polished.',
    avatar: member04Avatar,
    accent: 'bg-[#e7efff]',
  },
  {
    name: 'Member 05',
    role: 'AI Engineer',
    description: 'Placeholder intro: exploring AI features that support learning in Catabloc.',
    avatar: member05Avatar,
    accent: 'bg-[#fff5cb]',
  },
  {
    name: 'Member 06',
    role: 'Frontend Developer',
    description: 'Placeholder intro: building responsive, interactive experiences for players.',
    avatar: member05Avatar,
    accent: 'bg-[#dcf7f4]',
  },
]

function TeamMemberCard({ member, index }) {
  return (
    <article className="group rounded-2xl border-2 border-black bg-white p-4 shadow-[4px_4px_0_#000] transition motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-[7px_7px_0_#000] sm:p-5">
      <div className={`relative flex aspect-[1.5/1] items-center justify-center overflow-hidden rounded-xl border-2 border-black ${member.accent}`}>
        <div
          className="absolute inset-0 opacity-40 [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:12px_12px]"
          aria-hidden="true"
        />
        <span className="absolute left-3 top-3 rounded border border-black bg-white/90 px-2 py-1 font-retro text-[8px] text-black">
          CAT-{String(index + 1).padStart(2, '0')}
        </span>
        <img
          src={member.avatar}
          alt={`Pixel-art cat avatar for ${member.name}`}
          className="relative h-32 w-32 object-contain transition-transform duration-200 motion-safe:group-hover:scale-105 sm:h-36 sm:w-36"
          draggable="false"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-3 h-3 w-3 border border-black bg-green-400"
        />
      </div>
      <div className="mt-5 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-retro text-sm font-bold text-black">{member.name}</h3>
          <p className="mt-2 text-xs font-bold uppercase tracking-wide text-brand-blue">
            {member.role}
          </p>
        </div>
        <span className="rounded border-2 border-black bg-[#f3f3f3] px-2 py-1 font-retro text-[9px] text-gray-600">
          PLAYER {index + 1}
        </span>
      </div>
      <p className="mt-3 min-h-10 text-sm leading-relaxed text-gray-700">{member.description}</p>
    </article>
  )
}

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-gray-900">
      <HomeNavbar />
      <main className="flex-1">
        <section className="bg-pixel-grid">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:px-8 lg:py-24">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-md border border-brand-blue/20 bg-white px-3 py-1.5 text-xs font-bold tracking-wider text-brand-blue shadow-[2px_2px_0_#000]">
                <span aria-hidden="true" className="h-2 w-2 bg-brand-orange" />
                ABOUT US
              </p>
              <h1 className="mt-6 font-retro text-3xl font-bold uppercase leading-tight text-black sm:text-4xl lg:text-5xl">
                Learning to code should feel like play.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-gray-700 sm:text-lg">
                Catabloc is a block-based coding game for beginners. Arrange commands, guide a
                curious cat through puzzles, then run and debug your program to reach the goal.
              </p>
              <Link to="/levels" className={`${primaryButton} mt-8`}>
                Explore the Games
              </Link>
            </div>
            <div className="mx-auto w-full max-w-[480px] px-2 py-3 sm:px-5 lg:mx-0 lg:ml-auto">
              <HeroGamePreview className="rotate-1" />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="mission-heading"
          className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:px-8"
        >
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-orange">
              Our Mission
            </p>
            <h2
              id="mission-heading"
              className="mt-3 font-retro text-2xl font-bold uppercase leading-tight text-black sm:text-3xl"
            >
              Why We Built Catabloc
            </h2>
            <p className="mt-5 text-base leading-relaxed text-gray-700">
              Programming can feel abstract when you are just starting out. We built Catabloc to
              make its ideas easier to understand: beginners can experiment with commands, watch
              the results on screen, and learn from each try.
            </p>
            <p className="mt-4 text-base leading-relaxed text-gray-700">
              Interactive puzzles turn hands-on practice into a playful path toward understanding
              how programs work.
            </p>
          </div>
          <img
            src={puzzleAdventure}
            alt="Pixel-art cat solving a puzzle by following movement commands to the goal"
            className="mx-auto block w-full max-w-[440px] object-contain drop-shadow-[6px_6px_0_#000]"
            loading="lazy"
          />
        </section>

        <section aria-labelledby="features-heading" className="bg-[#f7f7fa]">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-orange">
                The Catabloc way
              </p>
              <h2
                id="features-heading"
                className="mt-3 font-retro text-2xl font-bold text-black sm:text-3xl"
              >
                What We're Here to Do
              </h2>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {FEATURES.map((feature) => (
                <article
                  key={feature.number}
                  className="rounded-2xl border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000] transition motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-[6px_6px_0_#000] sm:p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className={`rounded-md border-2 border-black ${feature.color} px-3 py-2 font-retro text-xs text-black`}>
                      {feature.label}
                    </span>
                    <span className="font-retro text-xs text-gray-400">{feature.number}</span>
                  </div>
                  <h3 className="mt-6 font-retro text-sm font-bold leading-relaxed text-black">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-gray-700">
                    {feature.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="team-heading" className="bg-pixel-grid">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-orange">
                Six players, one team
              </p>
              <h2
                id="team-heading"
                className="mt-3 font-retro text-2xl font-bold text-black sm:text-3xl"
              >
                Meet Our Team
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-gray-700 sm:text-base">
                Meet the six cat characters representing the people behind Catabloc. Names, roles,
                and introductions are placeholders ready for your team details.
              </p>
            </div>
            <div className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {TEAM_MEMBERS.map((member, index) => (
                <TeamMemberCard key={member.name} member={member} index={index} />
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="cta-heading" className="overflow-hidden bg-brand-navy text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_auto] lg:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow-300">
                Your next level is waiting
              </p>
              <h2
                id="cta-heading"
                className="mt-3 font-retro text-xl font-bold uppercase leading-relaxed sm:text-2xl lg:text-3xl"
              >
                Ready to Start Your Coding Adventure?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/85 sm:text-base">
                Join Catabloc and discover how fun learning to code can be.
              </p>
              <Link
                to="/levels"
                className="mt-7 inline-flex items-center justify-center rounded-lg border-2 border-black bg-yellow-300 px-5 py-3 text-sm font-bold text-black shadow-[4px_4px_0_#000] transition motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-[6px_6px_0_#000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Play Catabloc
              </Link>
            </div>
            <div className="flex items-center justify-center gap-3 rounded-2xl border-2 border-white/30 bg-white/10 p-3 sm:justify-self-center sm:p-4 lg:justify-self-end">
              <PixelCat
                label="Catabloc cat ready for a coding adventure"
                className="h-20 w-20 sm:h-28 sm:w-28"
              />
              <div aria-hidden="true" className="flex flex-col gap-2">
                <span className="h-3 w-12 border border-black bg-brand-orange" />
                <span className="h-3 w-16 border border-black bg-brand-blue" />
                <span className="h-3 w-9 border border-black bg-yellow-300" />
              </div>
            </div>
          </div>
        </section>
      </main>
      <HomeFooter />
    </div>
  )
}
