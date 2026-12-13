import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Send, X, MessageCircle, Lock } from 'lucide-react';
import {
  ChatMessage,
  ChatRole,
  CHAT_MAX_LENGTH,
  CUSTOMER_QUICK_REPLIES,
  RIDER_QUICK_REPLIES,
  ChatThread,
  sendChatMessage,
  chatErrorMessage,
} from '../../services/orderChat';

interface Props {
  open: boolean;
  onClose: () => void;
  orderId: string;
  /** who is using this screen */
  role: ChatRole;
  myName: string;
  otherName: string;
  /** line under the other person's name */
  otherSubtitle: string;
  messages: ChatMessage[];
  /** set when nobody can send any more (delivered / cancelled) */
  closedReason?: string;
  /** 'light' = customer site, 'dark' = rider app */
  theme: 'light' | 'dark';
  loadError?: string | null;
  /** which conversation this is (default: the rider chat) */
  thread?: ChatThread;
  /** quick-reply chips; default = the customer's / rider's usual ones */
  quickReplies?: string[];
}

const clock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export const OrderChatPanel: React.FC<Props> = ({
  open,
  onClose,
  orderId,
  role,
  myName,
  otherName,
  otherSubtitle,
  messages,
  closedReason,
  theme,
  loadError,
  thread = 'rider',
  quickReplies,
}) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const dark = theme === 'dark';
  const quick = quickReplies || (role === 'customer' ? CUSTOMER_QUICK_REPLIES : RIDER_QUICK_REPLIES);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [open, messages.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => inputRef.current?.focus(), 150);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(t);
    };
  }, [open, onClose]);

  if (!open) return null;

  const send = async (raw: string) => {
    const msg = raw.trim();
    if (!msg || sending || closedReason) return;
    setSending(true);
    setError(null);
    try {
      await sendChatMessage(orderId, role, myName, msg, thread);
      setText('');
    } catch (e: any) {
      setError(chatErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const c = dark
    ? {
        sheet: 'bg-neutral-900 border-neutral-800 text-white',
        head: 'border-neutral-800',
        sub: 'text-neutral-400',
        body: 'bg-neutral-950',
        mine: 'bg-[#FF3B14] text-white',
        theirs: 'bg-neutral-800 text-neutral-100',
        time: 'text-neutral-500',
        chip: 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border-neutral-700',
        input: 'bg-neutral-950 border-neutral-700 text-white placeholder-neutral-500',
        foot: 'border-neutral-800',
        close: 'text-neutral-400 hover:text-white hover:bg-neutral-800',
        empty: 'text-neutral-500',
      }
    : {
        sheet: 'bg-white border-neutral-200 text-neutral-900',
        head: 'border-neutral-100',
        sub: 'text-neutral-500',
        body: 'bg-neutral-50',
        mine: 'bg-[#FF3B14] text-white',
        theirs: 'bg-white text-neutral-800 border border-neutral-200',
        time: 'text-neutral-400',
        chip: 'bg-white hover:bg-orange-50 text-neutral-700 border-neutral-200',
        input: 'bg-neutral-50 border-neutral-200 text-neutral-900 placeholder-neutral-400',
        foot: 'border-neutral-100',
        close: 'text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100',
        empty: 'text-neutral-400',
      };

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-label={`Chat with ${otherName}`}
        onClick={e => e.stopPropagation()}
        className={`w-full sm:max-w-md h-[88vh] sm:h-[620px] sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden ${c.sheet}`}
      >
        {/* Header */}
        <div className={`flex items-center gap-3 px-4 py-3.5 border-b ${c.head}`}>
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FF3B14] to-[#FF7A00] text-white flex items-center justify-center font-black shrink-0">
            {(otherName || '?').trim().charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold text-sm truncate">{otherName}</div>
            <div className={`text-[11px] truncate ${c.sub}`}>{otherSubtitle}</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close chat" className={`p-2 rounded-xl transition-colors cursor-pointer ${c.close}`}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className={`flex-1 overflow-y-auto px-4 py-4 space-y-2.5 ${c.body}`}>
          {loadError === 'denied' && (
            <div className="text-center text-xs text-rose-500 py-2">Chat is not available for this order.</div>
          )}
          {messages.length === 0 && !loadError && (
            <div className={`h-full flex flex-col items-center justify-center text-center gap-2 ${c.empty}`}>
              <MessageCircle className="w-9 h-9" />
              <div className="text-xs font-semibold">No messages yet</div>
              <div className="text-[11px] max-w-[220px]">
                Say hello to {otherName.split(' ')[0] || 'them'} — it helps the delivery go smoothly.
              </div>
            </div>
          )}
          {messages.map((m, i) => {
            const mine = m.senderRole === role;
            const prev = messages[i - 1];
            const showTime = !prev || prev.senderRole !== m.senderRole || m.createdAt - prev.createdAt > 5 * 60 * 1000;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-[13px] leading-snug break-words whitespace-pre-wrap ${
                    mine ? `${c.mine} rounded-br-md` : `${c.theirs} rounded-bl-md`
                  }`}
                >
                  {m.text}
                </div>
                {showTime && <span className={`text-[10px] mt-1 px-1 ${c.time}`}>{clock(m.createdAt)}</span>}
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <div className={`border-t ${c.foot} p-3 space-y-2.5`}>
          {closedReason ? (
            <div className={`flex items-center justify-center gap-2 text-xs py-2 ${c.sub}`}>
              <Lock className="w-3.5 h-3.5" />
              <span>{closedReason}</span>
            </div>
          ) : (
            <>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                {quick.map(q => (
                  <button
                    key={q}
                    type="button"
                    disabled={sending}
                    onClick={() => send(q)}
                    className={`shrink-0 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${c.chip}`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              {error && <div className="text-[11px] text-rose-500 font-semibold">{error}</div>}
              <form
                onSubmit={e => {
                  e.preventDefault();
                  send(text);
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  value={text}
                  maxLength={CHAT_MAX_LENGTH}
                  onChange={e => setText(e.target.value)}
                  placeholder={`Message ${otherName.split(' ')[0] || ''}…`}
                  className={`flex-1 px-4 py-2.5 rounded-2xl border text-sm focus:outline-none focus:border-[#FF3B14] ${c.input}`}
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  aria-label="Send message"
                  className="w-11 h-11 rounded-2xl bg-[#FF3B14] hover:bg-[#e03410] text-white flex items-center justify-center shrink-0 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
