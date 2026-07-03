import { formatDateTime } from '../utils/date';

interface TranscriptEntry {
  id: string;
  title: string;
  transcript: string;
  timestamp: string;
  tone: 'user' | 'assistant';
}

interface TranscriptPanelProps {
  title: string;
  entries: TranscriptEntry[];
  emptyLabel: string;
}

export function TranscriptPanel({ title, entries, emptyLabel }: TranscriptPanelProps) {
  return (
    <section className="rounded-3xl border border-white/8 bg-ink-900/70 p-5 shadow-glow backdrop-blur">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">{title}</h3>
        <span className="text-xs text-slate-500">Live</span>
      </div>
      <div className="space-y-3">
        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 px-4 py-8 text-sm text-slate-400">
            {emptyLabel}
          </div>
        ) : (
          entries.map((entry) => (
            <article
              key={entry.id}
              className={`rounded-2xl border px-4 py-3 ${entry.tone === 'assistant' ? 'border-accent-400/20 bg-accent-400/10' : 'border-white/10 bg-white/5'}`}
            >
              <div className="mb-2 flex items-center justify-between gap-3 text-xs text-slate-400">
                <span className="font-medium text-slate-200">{entry.title}</span>
                <time>{formatDateTime(entry.timestamp)}</time>
              </div>
              <p className="text-sm leading-6 text-slate-100">{entry.transcript}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}