'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const PaymentRibbon = dynamic(() => import('@/components/3d/PaymentRibbon'), { ssr: false });

const STEPS = [
  ['You send', 'Choose who to pay and how much, then check the details.', 'bg-[#FF7A1A]'],
  ['SafePay checks', 'A trained model and behaviour rules look for unusual activity.', 'bg-[#A98BFF]'],
  ['You know', 'See whether it was approved, is waiting for review or was blocked.', 'bg-[#FFD23F]'],
];
const RESULTS = [
  ['Approved', 'The payment goes through.', 'bg-[#00B978] text-[#08150F]'],
  ['In review', 'It waits until someone has checked it.', 'bg-[#FFC21A] text-[#14141C]'],
  ['Blocked', 'It is stopped before the money moves.', 'bg-[#FF3D7F] text-[#14141C]'],
];
const button = 'inline-flex h-14 items-center rounded-full px-8 text-base font-bold';
const heading = 'font-display text-4xl font-extrabold tracking-tight sm:text-6xl';

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-page text-ink">
      <Navbar />
      <main>
        <section id="personal" className="relative h-[190svh]">
          <div className="vivid sticky top-0 h-[100svh] min-h-[640px] overflow-hidden">
            <PaymentRibbon className="absolute inset-x-0 bottom-0 h-[46%] lg:left-[42%] lg:h-full" />
            <div className="relative px-5 pt-28 sm:px-10 lg:flex lg:h-full lg:max-w-[52%] lg:flex-col lg:justify-center lg:pt-0">
              <h1 className="font-display text-[clamp(2.8rem,6.2vw,6.5rem)] font-extrabold leading-[0.95] tracking-tight">
                Every payment<br />gets a second<br />look.
              </h1>
              <p className="mt-6 max-w-md text-lg text-soft">SafePay screens your transfers for fraud and tells you plainly what happened.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className={`${button} bg-accent text-page`}>Open an account</Link>
                <Link href="/login" className={`${button} border-2 border-ink`}>Sign in</Link>
              </div>
            </div>
          </div>
        </section>

        <section id="account" className="mx-auto max-w-6xl px-5 py-28">
          <h2 className={heading}>Three steps. No guessing.</h2>
          <ol id="payments" className="mt-14 grid gap-5 md:grid-cols-3">
            {STEPS.map(([title, text, colour], i) => (
              <li key={title} className={`rounded-3xl p-8 text-[#14141C] ${colour}`}>
                <span className="font-display text-6xl font-extrabold">{i + 1}</span>
                <h3 className="mt-10 text-2xl font-bold">{title}</h3>
                <p className="mt-2 text-base">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="security" className="mx-auto max-w-6xl px-5 pb-28">
          <h2 className={heading}>Always one of three answers.</h2>
          <div className="mt-14">
            {RESULTS.map(([name, text, colour]) => (
              <div key={name} className={`mb-3 flex flex-col justify-between gap-2 rounded-3xl p-8 sm:flex-row sm:items-center ${colour}`}>
                <h3 className="font-display text-4xl font-extrabold">{name}</h3>
                <p className="text-lg font-medium">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="help" className="bg-[#FF3D7F] px-5 py-28 text-center text-[#14141C]">
          <h2 className={heading}>Ready when you are.</h2>
          <Link href="/register" className={`${button} mt-10 bg-[#14141C] text-[#FFFFFF]`}>Open an account</Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
