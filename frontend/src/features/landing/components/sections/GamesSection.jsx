import { Link } from 'react-router-dom'
import { PixelCat } from '../home/PixelSprite'
import { primaryButton } from '../home/buttonStyles'

// Only one game exists today; add entries here and they render consistently.
const GAMES = [
  {
    id: 'purrfect-pathing',
    title: 'Purrfect Pathing',
    difficulty: 'Beginner',
    description: 'Program a cat to catch a mouse using movement commands. 12 levels.',
    href: '/levels',
  },
]

function GameCard({ game }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-black bg-white transition motion-safe:hover:-translate-y-1 hover:shadow-[5px_5px_0_#000]">
      <div className="flex h-44 items-center justify-center bg-[#f5d0f3]">
        <PixelCat label={`${game.title} cat`} className="h-24 w-24" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-black">{game.title}</h3>
          <span className="rounded-full bg-[#c9f7b8] px-2 py-0.5 text-[10px] font-semibold text-green-900">
            {game.difficulty}
          </span>
        </div>
        <p className="flex-1 text-xs leading-relaxed text-gray-700">{game.description}</p>
        <Link to={game.href} aria-label={`Play ${game.title}`} className={`${primaryButton} w-full`}>
          Play
        </Link>
      </div>
    </article>
  )
}

export default function GamesSection() {
  return (
    <section id="games" aria-labelledby="games-title" className="scroll-mt-16 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <h2 id="games-title" className="font-retro text-2xl font-bold text-black sm:text-3xl">
          Games
        </h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {GAMES.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </div>
    </section>
  )
}
