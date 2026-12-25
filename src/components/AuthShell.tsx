import { Bell, SlidersHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'

const FEATURES = [
  {
    icon: Bell,
    title: 'Alertes en temps réel',
    text: 'Recevez les publications qui correspondent à vos critères.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Critères précis',
    text: 'Mots-clés, exclusions, lieux et fourchette de prix.',
  },
]

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-[#F7F8FA] lg:grid-cols-[1fr_1.05fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-white lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, white 0, transparent 38%), radial-gradient(circle at 85% 75%, white 0, transparent 32%)',
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-extrabold tracking-tight">FB-Alert</p>
              <p className="text-xs font-semibold tracking-wide text-white/70 uppercase">
                Veille FB
              </p>
            </div>
          </div>

          <h1 className="mt-16 max-w-xl text-4xl leading-tight font-extrabold tracking-tight xl:text-5xl">
            Ne ratez plus les bonnes opportunités sur FB.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-white/80">
            Surveillez groupes, pages et Marketplace, puis retrouvez les
            résultats pertinents au même endroit.
          </p>
        </div>

        <div className="relative grid gap-4 xl:grid-cols-2">
          {FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"
              >
                <div className="flex items-center gap-2">
                  <Icon className="h-5 w-5 shrink-0" />
                  <p className="text-sm font-bold">{feature.title}</p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  {feature.text}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="p-6 sm:p-8">{children}</div>
        </div>
      </section>
    </div>
  )
}
