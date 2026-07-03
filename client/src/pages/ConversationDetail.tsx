import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { apiJson } from '../utils/api';
import { formatDateTime } from '../utils/date';
import type { ConversationMessage } from '../types';

export function ConversationDetailPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!accessToken || !conversationId) {
      setLoading(false);
      return;
    }

    let active = true;

    void apiJson<{ messages: ConversationMessage[] }>(`/api/conversation/${conversationId}/messages`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })
      .then((data) => {
        if (active) {
          setMessages((data.messages ?? []).slice().sort((a, b) => (a.timestamp < b.timestamp ? -1 : 1)));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, conversationId]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(37,184,245,0.16),_transparent_34%),linear-gradient(180deg,_#07111f_0%,_#0c1729_100%)] text-white">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-8">
        <button type="button" onClick={() => navigate('/history')} className="rounded-2xl bg-white/5 px-4 py-2 text-sm mb-4">Back to History</button>

        {loading ? (
          <LoadingSpinner />
        ) : messages.length === 0 ? (
          <p className="text-sm text-slate-400">No messages found.</p>
        ) : (
          <div className="space-y-4">
            {messages.map((m) => (
              <div key={m.id} className={`rounded-xl p-4 ${m.role === 'user' ? 'ml-auto bg-accent-500/20 text-right' : 'mr-auto bg-white/5 text-left'}`} style={{ maxWidth: '80%' }}>
                <div className="text-sm text-white">{m.content}</div>
                <div className="mt-2 text-xs text-slate-400">{formatDateTime(m.timestamp)}</div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
