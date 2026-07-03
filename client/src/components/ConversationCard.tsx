import { formatDateTime } from '../utils/date';
import type { ConversationSummary } from '../types';

interface ConversationCardProps {
  conversation: ConversationSummary;
  active?: boolean;
  onClick?: () => void;
}

export function ConversationCard({ conversation, active = false, onClick }: ConversationCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-2xl border p-4 text-left transition ${active ? 'border-accent-400/60 bg-accent-400/10' : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-white">{conversation.title || `Conversation ${conversation.id.slice(0, 8)}`}</p>
          <p className="mt-1 text-xs text-slate-400">{formatDateTime(conversation.startedAt)}</p>
        </div>
        <span className="rounded-full bg-white/10 px-2 py-1 text-[11px] text-slate-300">
          {conversation.messageCount} msgs
        </span>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        {conversation.endedAt ? `Ended ${formatDateTime(conversation.endedAt)}` : 'In progress'}
      </p>
    </button>
  );
}