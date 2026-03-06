import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 dark:bg-black">
      <main className="flex flex-col items-center gap-8 text-center px-4">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Cliponax
        </h1>
        <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
          Transformez vos vidéos longues en shorts viraux pour TikTok, Instagram et YouTube.
        </p>
        <div className="flex gap-4">
          <Link
            href="/register"
            className="rounded-full bg-zinc-900 px-6 py-3 text-white font-medium hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Commencer
          </Link>
          <Link
            href="/pricing"
            className="rounded-full border border-zinc-300 px-6 py-3 font-medium hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
          >
            Tarifs
          </Link>
        </div>
      </main>
    </div>
  )
}
