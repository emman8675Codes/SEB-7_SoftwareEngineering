import { Shield } from 'lucide-react';

export function AppFooter() {
  return (
    <footer className="no-print border-t border-white/10 bg-slate-950 px-4 py-6 text-xs text-slate-300">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Shield className="size-5 shrink-0 text-amber-400" aria-hidden="true" />
          <div>
            <div className="font-semibold text-slate-100">
              BarangayConnect — City of Cabuyao (IHELP Protection Pillar)
            </div>
            <div className="text-slate-400">
              University of Cabuyao (Pamantasan ng Cabuyao) • College of Computing Studies
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div>
            <strong className="text-slate-100">Group SEB-7</strong> — Group Leader:{' '}
            <strong className="text-slate-100">Palattao, Jezekiel Simon A.</strong>
          </div>
          <div className="text-slate-400">
            Lead Programmer:{' '}
            <strong className="text-slate-200">Raton, Jose Emmanuel A.</strong>
          </div>
        </div>
      </div>
    </footer>
  );
}
