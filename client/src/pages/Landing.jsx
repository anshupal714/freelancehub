import { Link } from 'react-router-dom';
import { Code2, Palette, PenLine, Table2, Clapperboard, Lock, Hammer, BadgeCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const CATS = [
  ['Web Dev', Code2, 'Bug fixes, landing pages, small features'],
  ['Design', Palette, 'Logos, social graphics, UI tweaks'],
  ['Writing', PenLine, 'Product copy, blog posts, edits'],
  ['Data Entry', Table2, 'Cleanup, research, spreadsheets'],
  ['Video Editing', Clapperboard, 'Reels, trims, captions'],
];

const STEPS = [
  [Lock, 'Client funds the task', 'Money moves from the client wallet into escrow before any freelancer starts. Nobody works for free.'],
  [Hammer, 'Freelancer delivers', 'Chat in a private workspace, upload files or links, and submit for review. Revisions are built in.'],
  [BadgeCheck, 'Client approves, payment releases', 'Approval pays the freelancer instantly, minus a 10% platform fee. Stuck? An admin steps in.'],
];

export default function Landing() {
  const { user } = useAuth();
  return (
    <div className="space-y-20">
      <section className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.05] md:text-6xl">Small jobs. Funds locked first. Paid on approval.</h1>
          <p className="mt-5 max-w-md text-lg text-ink-700">Post a micro-task and lock the budget in escrow, or pick up funded work knowing the money is already there.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to={user ? '/post-task' : '/register'} className="btn-seal px-5 py-3">Post a task</Link>
            <Link to="/marketplace" className="btn-ghost px-5 py-3">Browse funded tasks</Link>
          </div>
        </div>

        {/* Escrow ticket: the product's core object */}
        <div className="rounded-2xl border-2 border-ink bg-white p-5" aria-hidden="true">
          <div className="flex items-center justify-between border-b border-dashed border-ink-200 pb-3">
            <span className="font-display text-sm font-bold">Task #2041 - Fix navbar bug</span>
            <span className="rounded-full bg-seal-100 px-2.5 py-0.5 text-xs font-bold text-seal-600">Escrow Funded</span>
          </div>
          <div className="py-5 text-center">
            <div className="font-display text-5xl font-extrabold">$60.00</div>
            <div className="mt-1 text-sm text-ink-500">held until the client approves</div>
          </div>
          <div className="relative mt-2 flex justify-between text-xs font-bold">
            <div className="absolute left-3 right-3 top-3 h-0.5 bg-ink-100" />
            <div className="absolute left-3 top-3 h-0.5 w-1/2 bg-ink" />
            {['Funded', 'Working', 'Review', 'Released'].map((s, i) => (
              <div key={s} className="relative z-10 flex flex-col items-center gap-1.5">
                <span className={`h-6 w-6 rounded-full border-2 border-ink ${i < 2 ? 'bg-ink' : 'bg-white'}`} />
                {s}
              </div>
            ))}
          </div>
          <div className="mt-5 flex justify-between rounded-lg bg-ink-50 px-3 py-2 text-xs">
            <span>Freelancer receives <b>$54.00</b></span><span>Platform fee <b>$6.00</b></span>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-3xl font-extrabold">How escrow works</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map(([Icon, title, text], i) => (
            <div key={title} className="panel">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-white"><Icon className="h-5 w-5" /></span>
                <span className="text-sm text-ink-500">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 text-xl font-bold">{title}</h3>
              <p className="mt-2 text-sm text-ink-700">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-3xl font-extrabold">Find work by category</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CATS.map(([name, Icon, blurb]) => (
            <Link key={name} to={`/marketplace?category=${encodeURIComponent(name)}`} className="panel transition hover:border-ink-500">
              <Icon className="h-6 w-6 text-seal-600" />
              <div className="mt-3 font-display text-lg font-bold">{name}</div>
              <p className="mt-1 text-xs text-ink-700">{blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-ink p-8 text-center text-white md:p-12">
        <h2 className="text-3xl font-extrabold">Ready to get something done?</h2>
        <p className="mx-auto mt-2 max-w-md text-ink-200">One account works as both client and freelancer. Switch modes from the navbar.</p>
        <Link to={user ? '/marketplace' : '/register'} className="btn-seal mt-6 px-6 py-3">{user ? 'Open the marketplace' : 'Create a free account'}</Link>
      </section>
    </div>
  );
}
