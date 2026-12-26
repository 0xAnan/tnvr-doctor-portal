import React from 'react';
import { ChartNoAxesColumn, ClipboardList, Menu, Plus } from 'lucide-react';

const TABS = [
  { id: 'committees', label: 'اللجان', icon: ClipboardList },
  { id: 'stats', label: 'الإحصائيات', icon: ChartNoAxesColumn },
  { id: 'more', label: 'المزيد', icon: Menu }
];

function Tab({ tab, active, onSelect }) {
  const Icon = tab.icon;
  return (
    <button
      type="button"
      onClick={() => onSelect(tab.id)}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-sm lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-4 lg:text-base ${
        active ? 'font-bold text-primary lg:bg-sunken' : 'font-medium text-muted'
      }`}
    >
      <Icon className="h-6 w-6" strokeWidth={active ? 2.5 : 2} />
      {tab.label}
    </button>
  );
}

/** Bottom bar on phones, side rail on wide screens. */
export default function AppNav({ active, onSelect, onAdd }) {
  return (
    <nav aria-label="التنقل الرئيسي" className="app-nav no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface lg:inset-y-0 lg:end-auto lg:start-0 lg:w-60 lg:border-e lg:border-t-0 lg:p-4">
      <div className="mx-auto flex max-w-lg items-center gap-1 px-2 lg:max-w-none lg:flex-col lg:items-stretch lg:gap-2 lg:px-0">
        <Tab tab={TABS[0]} active={active === TABS[0].id} onSelect={onSelect} />
        <Tab tab={TABS[1]} active={active === TABS[1].id} onSelect={onSelect} />
        <button type="button" onClick={onAdd} className="btn btn-primary px-3.5 lg:order-first lg:mb-4">
          <Plus className="h-5 w-5" strokeWidth={2.75} />
          <span>إضافة<span className="max-[379px]:sr-only"> لجنة</span></span>
        </button>
        <Tab tab={TABS[2]} active={active === TABS[2].id} onSelect={onSelect} />
      </div>
    </nav>
  );
}
