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

export function DashboardPage() {
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  // const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  // useEffect(() => {
  //   if (!accessToken) {
  //     setLoading(false);
  //     return;
  //   }

  //   let active = true;

  //   void apiJson<ConversationHistoryResponse>('/api/conversation/history', {
  //     headers: {
  //       Authorization: `Bearer ${accessToken}`,
  //     },
  //   })
  //     .then((data) => {
  //       if (active) {
  //         setConversations(data.conversations);
  //       }
  //     })
  //     .finally(() => {
  //       if (active) {
  //         setLoading(false);
  //       }
  //     });

  //   return () => {
  //     active = false;
  //   };
  // }, [accessToken]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(37,184,245,0.16),_transparent_34%),linear-gradient(180deg,_#07111f_0%,_#0c1729_100%)] text-white">
      <Navbar />
      {/* <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:px-8"> */}
        <section className="rounded-[2rem] border border-white/8 bg-ink-900/70 p-8 shadow-glow backdrop-blur m-10 ">
          <div className="max-w-3xl display-flex flex-col gap-4">
            <p className="text-xs uppercase tracking-[0.35em] text-accent-400">Operations dashboard</p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">Real-time voice conversations, one click away.</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
              Phase 1 includes authenticated Google sign-in, live transcripts, and persisted conversation history.
              The telephony layer stays outside this pipeline so Phase 2 can plug in cleanly.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <button
              type="button"
              onClick={async () => {
                setStarting(true);
                try {
                  const response = await apiJson<{ conversationId: string }>('/api/conversation/start', {
                    method: 'POST',
                    headers: {
                      Authorization: `Bearer ${accessToken}`,
                    },
                    body: JSON.stringify({}),
                  });
                  navigate(`/voice/${response.conversationId}`);
                } finally {
                  setStarting(false);
                }
              }}
              className="rounded-2xl bg-gradient-to-r from-accent-500 to-sun-400 px-5 py-3 text-sm font-semibold text-ink-950 transition hover:scale-[1.01] disabled:opacity-70"
              disabled={starting}
            >
              {starting ? 'Starting...' : 'Start Conversation'}
            </button>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm text-slate-300">
              Basic settings placeholder ready for future voice controls.
            </div>
          </div>
        </section>
      {/* </main> */}
    </div>
  );
}



// import { useEffect, useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { Navbar } from '../components/Navbar';
// import { ConversationCard } from '../components/ConversationCard';
// import { LoadingSpinner } from '../components/LoadingSpinner';
// import { useAuth } from '../hooks/useAuth';
// import { apiJson } from '../utils/api';
// import type { ConversationSummary } from '../types';

// interface ConversationHistoryResponse {
//   conversations: ConversationSummary[];
// }

// export function DashboardPage() {
//   const { accessToken } = useAuth();
//   const navigate = useNavigate();
//   const [conversations, setConversations] = useState<ConversationSummary[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [starting, setStarting] = useState(false);

//   useEffect(() => {
//     if (!accessToken) {
//       setLoading(false);
//       return;
//     }

//     let active = true;

//     void apiJson<ConversationHistoryResponse>('/api/conversation/history', {
//       headers: {
//         Authorization: `Bearer ${accessToken}`,
//       },
//     })
//       .then((data) => {
//         if (active) {
//           setConversations(data.conversations);
//         }
//       })
//       .finally(() => {
//         if (active) {
//           setLoading(false);
//         }
//       });

//     return () => {
//       active = false;
//     };
//   }, [accessToken]);

//   const activeCount = conversations.filter((item) => !item.endedAt).length;
//   const totalMessages = conversations.reduce((sum, item) => sum + item.messageCount, 0);

//   return (
//     <div className="min-h-screen bg-navy-950 text-white">
//       <Navbar />
//       <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:px-8">
//         <aside className="panel p-5">
//           <div className="flex items-center justify-between">
//             <h2 className="text-eyebrow">History</h2>
//             <span className="font-mono text-[11px] text-slate-600">{conversations.length} total</span>
//           </div>
//           <div className="mt-5 space-y-3">
//             {loading ? (
//               <LoadingSpinner />
//             ) : conversations.length === 0 ? (
//               <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-sm text-slate-500">
//                 No conversations yet. Start one from the panel.
//               </p>
//             ) : (
//               conversations.map((conversation) => (
//                 <ConversationCard
//                   key={conversation.id}
//                   conversation={conversation}
//                   onClick={() => navigate(`/voice/${conversation.id}`)}
//                 />
//               ))
//             )}
//           </div>
//         </aside>

//         <section className="panel p-8">
//           <div className="max-w-3xl">
//             <p className="text-eyebrow">Operations dashboard</p>
//             <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-white">
//               Real-time voice conversations, one click away.
//             </h1>
//             <p className="mt-4 max-w-2xl text-base leading-7 text-slate-400">
//               Authenticated Google sign-in, live transcripts, and persisted conversation history — ready for your
//               telephony layer to plug in next.
//             </p>
//           </div>

//           <div className="mt-8 grid gap-4 sm:grid-cols-3">
//             <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
//               <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">Conversations</p>
//               <p className="mt-2 font-display text-2xl text-white">{conversations.length}</p>
//             </div>
//             <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
//               <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">In progress</p>
//               <p className="mt-2 font-display text-2xl text-white">{activeCount}</p>
//             </div>
//             <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
//               <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">Total messages</p>
//               <p className="mt-2 font-display text-2xl text-white">{totalMessages}</p>
//             </div>
//           </div>

//           <div className="mt-8 flex flex-wrap gap-4">
//             <button
//               type="button"
//               onClick={async () => {
//                 setStarting(true);
//                 try {
//                   const response = await apiJson<{ conversationId: string }>('/api/conversation/start', {
//                     method: 'POST',
//                     headers: {
//                       Authorization: `Bearer ${accessToken}`,
//                     },
//                     body: JSON.stringify({}),
//                   });
//                   navigate(`/voice/${response.conversationId}`);
//                 } finally {
//                   setStarting(false);
//                 }
//               }}
//               className="rounded-xl bg-gradient-to-r from-brass-500 to-brass-400 px-5 py-3 text-sm font-semibold text-navy-950 transition hover:brightness-105 disabled:opacity-70"
//               disabled={starting}
//             >
//               {starting ? 'Starting...' : 'Start Conversation'}
//             </button>
//             <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-5 py-3 text-sm text-slate-400">
//               Voice settings — coming soon
//             </div>
//           </div>
//         </section>
//       </main>
//     </div>
//   );
// }