import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, MessageCircle, Send } from 'lucide-react';

const QUICK_PHRASES = [
  'Nice find!',
  'I’ll scan the bottom half',
  'Need a hint?',
  'Great teamwork!',
];

export default function CoopChat({
  messages,
  myPlayerId,
  onSend,
  defaultOpen = true,
  compact = false,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [text, setText] = useState('');
  const [seenCount, setSeenCount] = useState(messages.length);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      setSeenCount(messages.length);
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, open]);

  const unread = open ? 0 : Math.max(0, messages.length - seenCount);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    onSend(cleaned);
    setText('');
  };

  return (
    <section
      className="card-surface flex flex-col rounded-2xl p-4"
      aria-label="Team chat"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 font-display text-sm font-bold text-white">
          <MessageCircle className="h-4 w-4 text-[#39D5C8]" />
          Team Chat
          {unread > 0 && (
            <span className="rounded-full bg-[#39D5C8] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B1020]">
              {unread}
            </span>
          )}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-[#94A3B8]" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[#94A3B8]" />
        )}
      </button>

      {open && (
        <>
          <div
            className={`mt-3 flex-1 space-y-2 overflow-y-auto pr-1 ${
              compact ? 'max-h-48 min-h-[10rem]' : 'max-h-72 min-h-[14rem]'
            }`}
            aria-live="polite"
            data-testid="coop-chat-messages"
          >
            {messages.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#94A3B8]">
                Say hello to your teammate!
              </p>
            ) : (
              messages.map((msg) => {
                if (msg.type === 'system') {
                  return (
                    <div key={msg.id} className="py-0.5 text-center">
                      <span className="inline-block rounded-full bg-[#0B1020]/65 px-2.5 py-1 text-[11px] text-[#94A3B8]">
                        {msg.text}
                      </span>
                    </div>
                  );
                }
                const isMe = msg.playerId === myPlayerId;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <span className="mb-0.5 px-1 text-[10px] font-semibold text-[#94A3B8]">
                      {isMe ? 'You' : msg.senderName}
                    </span>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        isMe
                          ? 'rounded-br-sm bg-[#7C5CFC]/35 text-white border border-[#7C5CFC]/40'
                          : 'rounded-bl-sm bg-[#0B1020]/80 text-slate-100 border border-[#39D5C8]/30'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          {/* Quick friendly phrases */}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {QUICK_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => onSend(phrase)}
                className="rounded-full border border-slate-400/15 bg-[#0B1020]/55 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-[#39D5C8]/45 hover:text-white"
              >
                {phrase}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-2.5 flex items-center gap-2">
            <input
              type="text"
              value={text}
              maxLength={240}
              onChange={(e) => setText(e.target.value)}
              placeholder="Message teammate…"
              data-testid="coop-chat-input"
              aria-label="Chat message"
              className="min-w-0 flex-1 rounded-xl border border-slate-400/20 bg-[#0B1020]/75 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#39D5C8] focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              data-testid="coop-chat-send"
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#39D5C8] text-[#0B1020] transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </>
      )}
    </section>
  );
}
