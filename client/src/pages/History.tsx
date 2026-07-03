import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { ConversationCard } from '../components/ConversationCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { apiJson } from '../utils/api';
import type { ConversationSummary } from '../types';

interface ConversationHistoryResponse {
  conversations: ConversationSummary[];
}

export function HistoryPage() {
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    let active = true;

    void apiJson<ConversationHistoryResponse>('/api/conversation/history', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })
      .then((data) => {
        if (active) {
          setConversations(data.conversations);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(37,184,245,0.16),_transparent_34%),linear-gradient(180deg,_#07111f_0%,_#0c1729_100%)] text-white">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        <h1 className="text-3xl font-semibold">Conversation History</h1>
        <div className="mt-6">
          {loading ? (
            <LoadingSpinner />
          ) : conversations.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-4 text-sm text-slate-400">No saved history yet.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {conversations.map((item) => (
                <div key={item.id} onClick={() => navigate(`/history/${item.id}`)}>
                  <ConversationCard conversation={item} />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
