'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, useScroll } from 'framer-motion';
import { useRef } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Clock3, Landmark, LockKeyhole, MoveUpRight, ShieldCheck, WalletCards } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const SafeHouse3D = dynamic(
  () => import('@/components/3d/SafeHouse3D').then((module) => module.SafeHouse3D),
  { ssr: false, loading: () => <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_76%_46%,rgba(139,92,246,0.18),transparent_27%),linear-gradient(115deg,#12291D,#1F3D2B_58%,#12291D)]" /> },
);

const rise = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] } },
};

export default function LandingPage() {
  const journeyRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: journeyRef, offset: ['start start', 'end end'] });

  return (
    <div className="min-h-screen overflow-x-clip bg-[#12291D] text-[#F5F0E6] selection:bg-[#8B5CF6] selection:text-white">
      <Navbar />

      <main ref={journeyRef} className="relative isolate">
        <div className="pointer-events-none sticky top-0 z-0 h-[100svh] min-h-[560px] w-full" aria-hidden="true">
          <SafeHouse3D scrollProgress={scrollYProgress} className="h-full w-full" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#12291D_0%,rgba(18,41,29,0.96)_23%,rgba(18,41,29,0.75)_46%,rgba(18,41,29,0.12)_82%),linear-gradient(0deg,rgba(18,41,29,0.88)_0%,transparent_25%,rgba(18,41,29,0.14)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#12291D]/50" />
        </div>

        <div className="relative z-10 -mt-[100svh]">
          <section id="personal" className="relative flex min-h-[100svh] items-center overflow-hidden px-5 pb-16 pt-28 sm:px-8 lg:px-16 xl:px-20">
            <div className="mx-auto flex w-full max-w-[1440px] items-center">
              <motion.div variants={rise} initial="hidden" animate="visible" className="max-w-[700px]">
                <div className="mb-7 inline-flex items-center gap-2.5 border-b border-[#E8DCC4]/25 pb-3 text-xs font-medium tracking-wide text-[#D8C8A8]">
                  <Landmark size={15} className="text-[#E8DCC4]" strokeWidth={1.6} />
                  <span>SafePay&nbsp; / &nbsp;Personal banking</span>
                </div>
                <h1 className="max-w-[800px] font-display text-[clamp(3rem,3.7vw,3.4rem)] font-semibold leading-[0.98] tracking-[-0.055em] text-[#F5F0E6]">
                  A calmer way<br />to handle what <span className="text-[#E8DCC4]">matters.</span>
                </h1>
                <p className="mt-7 max-w-[520px] text-base leading-7 text-[#D8C8A8] sm:text-lg sm:leading-8">
                  A considered place to see your account, make a transfer, and keep up with what happens next.
                </p>
                <div className="mt-9 flex flex-wrap items-center gap-3">
                  <Link href="/register" className="group inline-flex h-12 items-center gap-3 rounded-full bg-[#E8DCC4] px-6 text-sm font-semibold text-[#12291D] transition duration-300 hover:-translate-y-0.5 hover:bg-[#F5F0E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12291D]">
                    Open an account <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                  <Link href="/login" className="inline-flex h-12 items-center gap-2 rounded-full border border-[#E8DCC4]/35 bg-[#12291D]/35 px-5 text-sm font-medium text-[#F5F0E6] backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#E8DCC4] hover:bg-[#1F3D2B]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4]">
                    <LockKeyhole size={15} className="text-[#E8DCC4]" strokeWidth={1.7} /> Sign in
                  </Link>
                </div>
              </motion.div>
            </div>
            <motion.a href="#account" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3, duration: 0.7 }} className="absolute bottom-8 left-5 inline-flex items-center gap-3 text-xs uppercase tracking-[0.15em] text-[#D8C8A8] sm:left-8 lg:left-16">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E8DCC4]/30"><ArrowDown size={15} /></span> Enter the atrium
            </motion.a>
            <div className="absolute bottom-9 right-8 hidden font-mono text-[10px] tracking-[0.16em] text-[#D8C8A8]/70 xl:block">01&nbsp; / &nbsp;A CLEARER VIEW</div>
          </section>

          <section id="account" className="relative flex min-h-[94svh] items-center overflow-hidden bg-gradient-to-b from-[#12291D]/35 via-[#12291D]/48 to-[#12291D]/62 px-5 py-24 sm:px-8 lg:px-16">
            <div className="mx-auto grid w-full max-w-[1280px] items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
              <motion.div initial={{ opacity: 0, x: -34 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="max-w-xl">
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.17em] text-[#D8C8A8]">02 &nbsp; / &nbsp; Your account</p>
                <h2 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.05em] sm:text-6xl">A clear view,<br />from the first step.</h2>
                <p className="mt-6 max-w-lg text-base leading-7 text-[#D8C8A8]">Bring account details, available balance, and recent activity into one steady view. Sign in to see your own information.</p>
                <Link href="/login" className="mt-8 inline-flex items-center gap-2 border-b border-[#E8DCC4]/50 pb-2 text-sm font-semibold text-[#F5F0E6] transition hover:border-[#8B5CF6]">View your account <ArrowUpRight size={16} className="text-[#E8DCC4]" /></Link>
              </motion.div>

              <motion.div initial={{ opacity: 0, scale: 0.96, rotateY: -8 }} whileInView={{ opacity: 1, scale: 1, rotateY: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto w-full max-w-[620px]">
                <div className="absolute -inset-8 rounded-[50%] bg-[#8B5CF6]/10 blur-3xl" />
                <div className="relative overflow-hidden rounded-[2rem] border border-[#E8DCC4]/20 bg-[#142B1E]/80 p-6 shadow-[0_30px_100px_rgba(0,0,0,0.32)] backdrop-blur-xl sm:p-9">
                  <div className="flex items-center justify-between border-b border-[#E8DCC4]/15 pb-5"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8DCC4]/20 bg-[#1F3D2B] text-[#E8DCC4]"><WalletCards size={19} strokeWidth={1.5} /></div><div><p className="text-sm font-semibold">Account overview</p><p className="mt-1 text-xs text-[#A9AA9D]">Your personal banking</p></div></div><span className="h-2 w-2 rounded-full bg-[#8B5CF6] shadow-[0_0_16px_#8B5CF6]" /></div>
                  <div className="py-8"><p className="text-xs uppercase tracking-[0.13em] text-[#A9AA9D]">Available balance</p><div className="mt-3 flex items-end gap-3"><span className="font-display text-4xl tracking-[-0.04em] sm:text-5xl">••••••</span><span className="mb-2 text-sm text-[#D8C8A8]">Sign in to view</span></div></div>
                  <div className="grid grid-cols-[1fr_auto] items-end gap-5 border-t border-[#E8DCC4]/15 pt-5">
                    <div><p className="text-xs uppercase tracking-[0.12em] text-[#A9AA9D]">Recent activity</p><div className="mt-5 flex h-20 items-end gap-2" aria-hidden="true">{[28, 48, 37, 62, 44, 73, 54, 82, 58, 70, 46, 66].map((height, index) => <motion.span key={index} initial={{ height: 4 }} whileInView={{ height }} viewport={{ once: true }} transition={{ duration: 0.5, delay: index * 0.025 }} className={`w-full rounded-t-sm ${index === 7 ? 'bg-[#8B5CF6]' : 'bg-[#D8C8A8]/45'}`} />)}</div></div>
                    <div className="pb-1 text-right"><p className="text-xs text-[#A9AA9D]">Transfers</p><MoveUpRight className="ml-auto mt-3 text-[#E8DCC4]" size={20} strokeWidth={1.5} /></div>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>

          <section id="payments" className="relative flex min-h-[100svh] items-center overflow-hidden bg-gradient-to-b from-[#12291D]/52 via-[#142B1E]/35 to-[#12291D]/42 px-5 py-24 sm:px-8 lg:px-16">
            <div className="mx-auto grid w-full max-w-[1280px] items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-24">
              <div className="order-2 lg:order-1">
                <motion.div initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="relative overflow-hidden rounded-[2rem] border border-[#E8DCC4]/20 bg-[#12291D]/72 p-7 backdrop-blur-md sm:p-10">
                  <div className="mb-12 flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D8C8A8]">A considered transfer</p><h3 className="mt-3 font-display text-2xl font-medium">One step at a time.</h3></div><MoveUpRight className="mt-1 text-[#E8DCC4]" size={23} strokeWidth={1.4} /></div>
                  <div className="relative grid grid-cols-3 gap-3 sm:gap-6">
                    <motion.div initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }} className="absolute left-[13%] right-[13%] top-6 h-px origin-left bg-gradient-to-r from-[#D8C8A8]/50 via-[#8B5CF6] to-[#D8C8A8]/50" />
                    {[{ icon: WalletCards, label: 'Enter details' }, { icon: Check, label: 'Review' }, { icon: ArrowRight, label: 'Submit' }].map(({ icon: Icon, label }, index) => (
                      <motion.div key={label} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.5, delay: 0.25 + index * 0.16, ease: [0.22, 1, 0.36, 1] }} className="relative z-10 flex flex-col items-center gap-3 text-center">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-full border ${index === 1 ? 'border-[#8B5CF6] bg-[#8B5CF6] text-white shadow-[0_0_24px_rgba(139,92,246,0.45)]' : 'border-[#E8DCC4]/45 bg-[#1F3D2B] text-[#E8DCC4]'}`}><Icon size={18} strokeWidth={1.5} /></div>
                        <span className="text-xs text-[#D8C8A8] sm:text-sm">{label}</span>
                      </motion.div>
                    ))}
                  </div>
                  <div className="mt-11 flex items-center gap-3 border-t border-[#E8DCC4]/15 pt-5 text-sm text-[#D8C8A8]"><ShieldCheck size={17} className="shrink-0 text-[#E8DCC4]" strokeWidth={1.6} /><span>Review the details before you submit.</span></div>
                </motion.div>
              </div>
              <motion.div initial={{ opacity: 0, x: 36 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="relative isolate order-1 max-w-xl lg:order-2">
                <div aria-hidden="true" className="pointer-events-none absolute -inset-x-8 -inset-y-8 -z-10 rounded-[2rem]" style={{ backgroundImage: 'linear-gradient(90deg, rgba(18,41,29,0.98), rgba(18,41,29,0.95) 48%, rgba(18,41,29,0.86))', backdropFilter: 'blur(6px)' }} />
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.17em] text-[#D8C8A8]">03 &nbsp; / &nbsp; Payments</p>
                <h2 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.05em] sm:text-6xl">A deliberate path<br />from here to there.</h2>
                <p className="mt-6 max-w-lg text-base leading-7 text-[#D8C8A8]">Choose a transfer type, add recipient and amount details, then review your information before you send.</p>
                <Link href="/transfer" className="mt-8 inline-flex h-12 items-center gap-3 rounded-full border border-[#E8DCC4]/40 px-5 text-sm font-medium text-[#F5F0E6] transition duration-300 hover:-translate-y-0.5 hover:border-[#E8DCC4] hover:bg-[#1F3D2B]">Go to transfers <ArrowRight size={16} className="text-[#E8DCC4]" /></Link>
              </motion.div>
            </div>
          </section>

          <section id="security" className="relative flex min-h-[94svh] items-center overflow-hidden bg-gradient-to-b from-sand-light/90 via-sand/92 to-sand/94 px-5 py-24 text-[#20231F] sm:px-8 lg:px-16">
            <div className="mx-auto grid w-full max-w-[1280px] items-center gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
              <motion.div initial={{ opacity: 0, x: -28 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}>
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.17em] text-[#526456]">04 &nbsp; / &nbsp; Security and visibility</p>
                <h2 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.05em] sm:text-6xl">A record you<br />can return to.</h2>
                <p className="mt-6 max-w-md text-base leading-7 text-[#526456]">Follow transaction status, revisit past activity, and keep your account details close at hand.</p>
                <Link href="/transactions" className="mt-8 inline-flex items-center gap-2 border-b border-[#526456]/50 pb-2 text-sm font-semibold text-[#1F3D2B] transition hover:border-[#8B5CF6]">View transaction history <ArrowUpRight size={16} /></Link>
              </motion.div>
              <motion.div initial={{ opacity: 0, scale: 0.92, rotate: 2 }} whileInView={{ opacity: 1, scale: 1, rotate: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto flex aspect-[1.18] w-full max-w-[650px] items-center justify-center overflow-hidden rounded-[2rem] border border-[#1F3D2B]/15 bg-[#1F3D2B]">
                <div className="absolute inset-0 architectural-grid opacity-25" />
                {[88, 68, 48, 28].map((size, index) => <motion.div key={size} animate={{ scale: [1, 1.035, 1], opacity: [0.45, 0.72, 0.45] }} transition={{ duration: 5 + index, repeat: Infinity, ease: 'easeInOut', delay: index * 0.25 }} style={{ width: `${size}%`, height: `${size}%` }} className={`absolute rounded-full border ${index === 1 ? 'border-[#8B5CF6]/75' : 'border-[#E8DCC4]/40'}`} />)}
                <div className="relative z-10 flex max-w-[240px] flex-col items-center text-center text-[#F5F0E6]"><div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#E8DCC4]/35 bg-[#12291D]/60 text-[#E8DCC4]"><LockKeyhole size={22} strokeWidth={1.4} /></div><p className="font-display text-2xl font-medium tracking-[-0.025em]">Know where things stand.</p><p className="mt-3 text-sm leading-6 text-[#D8C8A8]">Your activity, status, and account access in one place.</p></div>
                <div className="absolute bottom-6 left-7 text-[10px] uppercase tracking-[0.16em] text-[#D8C8A8]">Personal record&nbsp; / &nbsp;SafePay</div>
              </motion.div>
            </div>
          </section>

          <section id="help" className="relative flex min-h-[82svh] items-center overflow-hidden bg-gradient-to-b from-[#12291D]/94 via-[#12291D]/86 to-[#12291D]/98 px-5 py-24 sm:px-8 lg:px-16">
            <div className="pointer-events-none absolute inset-0 architectural-grid opacity-25" />
            <motion.div initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto flex w-full max-w-[1280px] flex-col items-start justify-between gap-10 md:flex-row md:items-end">
              <div className="max-w-3xl"><p className="mb-5 text-xs font-semibold uppercase tracking-[0.17em] text-[#D8C8A8]">05 &nbsp; / &nbsp; Begin when you’re ready</p><h2 className="font-display text-5xl font-semibold leading-[0.98] tracking-[-0.055em] sm:text-7xl">A steadier view<br />starts here.</h2><p className="mt-6 max-w-xl text-base leading-7 text-[#D8C8A8]">Bring your everyday banking into focus with SafePay.</p></div>
              <div className="flex flex-wrap gap-3"><Link href="/register" className="group inline-flex h-12 items-center gap-3 rounded-full bg-[#E8DCC4] px-6 text-sm font-semibold text-[#12291D] transition duration-300 hover:-translate-y-0.5 hover:bg-[#F5F0E6]">Open an account <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></Link><Link href="/login" className="inline-flex h-12 items-center gap-2 rounded-full border border-[#E8DCC4]/35 px-5 text-sm font-medium text-[#F5F0E6] transition hover:border-[#E8DCC4]">Sign in <LockKeyhole size={15} className="text-[#E8DCC4]" /></Link></div>
            </motion.div>
            <div className="absolute bottom-8 right-8 hidden items-center gap-2 text-xs text-[#D8C8A8] lg:flex"><Clock3 size={15} /> Take the next step at your pace</div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
