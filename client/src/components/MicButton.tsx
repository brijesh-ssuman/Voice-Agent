import type { ConversationViewState } from '../types';

interface MicButtonProps {
  state: ConversationViewState;
  onClick: () => void;
  disabled?: boolean;
}

export function MicButton({ state, onClick, disabled = false }: MicButtonProps) {
  const baseLabel = state === 'listening' ? 'Listening' : state === 'speaking' ? 'Speaking' : 'Ready';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="relative mx-auto flex h-36 w-36 items-center justify-center rounded-full border border-white/10 bg-white/5 shadow-glow transition hover:border-accent-400/40 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
      aria-label={`Microphone button, ${baseLabel}`}
    >
      {state !== 'idle' ? (
        <span className="absolute inset-0 rounded-full border border-accent-400/40 animate-pulseRing" />
      ) : null}
      <span className="absolute inset-4 rounded-full bg-gradient-to-br from-accent-500 via-cyan-500 to-sun-400 opacity-90" />
      <span className="relative z-10 text-4xl font-semibold text-white">{state === 'speaking' ? '◐' : '◉'}</span>
    </button>
  );
}