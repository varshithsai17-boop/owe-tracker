'use client';

import { useState } from 'react';
import HistoryView from './HistoryView';
import MonthlySummary from './MonthlySummary';

export default function HistoryScreen({ txns, settlements }) {
  const [view, setView] = useState('activity');
  return (
    <>
      <div className="filters no-print">
        <button className={'filter-tab' + (view === 'activity' ? ' active' : '')} onClick={() => setView('activity')}>
          Activity
        </button>
        <button className={'filter-tab' + (view === 'monthly' ? ' active' : '')} onClick={() => setView('monthly')}>
          Monthly
        </button>
      </div>

      {view === 'activity' ? <HistoryView txns={txns} /> : <MonthlySummary txns={txns} settlements={settlements} />}

      <div className="export-links no-print">
        <a href="/export" download>
          Download all as CSV
        </a>
        <span aria-hidden>·</span>
        <button type="button" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
      </div>
    </>
  );
}
