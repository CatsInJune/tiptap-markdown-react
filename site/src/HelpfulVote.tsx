import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { useLang, useTx } from './lang';

type Vote = 'yes' | 'no';
type Feedback = { vote: Vote; reason: string };

const sessionIds = new Map<string, string>();
const confirmedVotes = new Map<string, Feedback>();
const voteUpdates = new EventTarget();
const maxReasonLength = 500;
const receiptPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

function receiptId(key: string) {
  let saved: string | null = null;
  try { saved = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
  const id = saved && receiptPattern.test(saved) ? saved : sessionIds.get(key) ?? crypto.randomUUID();
  sessionIds.set(key, id);
  if (id !== saved) {
    try { localStorage.setItem(key, id); } catch { /* Keep the ID in memory for retries. */ }
  }
  return id;
}

function rememberVote(key: string, feedback: Feedback) {
  confirmedVotes.set(key, feedback);
  voteUpdates.dispatchEvent(new Event(key));
}

export function HelpfulVote({ endpoint, pageKey }: { endpoint: string; pageKey: string }) {
  const { lang } = useLang();
  const tx = useTx();
  const storageKey = 'mdkit:doc-feedback:' + lang + ':' + pageKey;
  const channel = useRef<BroadcastChannel | null>(null);
  const subscribe = useCallback((notify: () => void) => {
    voteUpdates.addEventListener(storageKey, notify);
    try {
      channel.current = new BroadcastChannel(storageKey);
      channel.current.onmessage = ({ data }) => {
        const incoming = data?.feedback;
        if ((incoming?.vote === 'yes' || incoming?.vote === 'no') &&
            typeof incoming.reason === 'string' && data.id === receiptId(storageKey)) {
          rememberVote(storageKey, incoming);
        }
      };
    } catch { /* Cross-tab updates are optional in restricted browsing contexts. */ }
    return () => {
      voteUpdates.removeEventListener(storageKey, notify);
      channel.current?.close();
      channel.current = null;
    };
  }, [storageKey]);
  const confirmed = useSyncExternalStore(subscribe, () => confirmedVotes.get(storageKey));
  const [editedReason, setEditedReason] = useState<string | null>(null);
  const draft = editedReason ?? confirmed?.reason ?? '';
  const [failed, setFailed] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const sending = useRef(false);
  const countId = useId();

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 2500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function submit(feedback: Feedback) {
    if (sending.current) return;
    sending.current = true;
    setPending(true);
    setFailed(null);
    setNotice('');
    try {
      const write = async () => {
        const id = receiptId(storageKey);
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({ id, page: pageKey, lang, ...feedback }),
        });
        if (!response.ok || (await response.json())?.ok !== true) throw new Error('Feedback was not saved');
        rememberVote(storageKey, feedback);
        channel.current?.postMessage({ id, feedback });
      };
      // A second tab can update the same vote while this tab is waiting for its reply.
      if (navigator.locks) await navigator.locks.request(storageKey, write);
      else await write();
      setEditedReason(null);
      setNotice(feedback.reason ? tx('意见已收到，谢谢！', 'Thanks for your comment!')
        : tx('评价已收到，谢谢！', 'Thanks for your rating!'));
    } catch {
      setFailed(feedback);
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  function rate(vote: Vote) {
    if (confirmed?.vote === vote) return;
    void submit({ vote, reason: '' });
  }

  return (
    <div className="articleFeedback">
      <div className="articleRating" role="group" aria-busy={pending} aria-label={tx('匿名文档评价', 'Anonymous page rating')}>
        <span>{tx('这篇文档对你有帮助吗？', 'Was this page helpful?')}</span>
        <button type="button" disabled={pending} aria-pressed={confirmed?.vote === 'yes'}
          onClick={() => rate('yes')}>{tx('有帮助', 'Yes')}</button>
        <button type="button" disabled={pending} aria-pressed={confirmed?.vote === 'no'}
          onClick={() => rate('no')}>{tx('需改进', 'Needs work')}</button>
        {failed && <>
          <span role="alert">{tx('提交失败，请重试。', 'Could not send your feedback.')}</span>
          <button type="button" onClick={() => submit(failed)}>{tx('重试', 'Retry')}</button>
        </>}
      </div>
      {confirmed?.vote === 'no' && (
        <form className="articleFeedbackReason" onSubmit={(event) => {
          event.preventDefault();
          void submit({ vote: 'no', reason: draft.trim() });
        }}>
          <label>{tx('哪里可以改进？（选填）', 'What could we improve? (optional)')}
            <textarea rows={2} value={draft} disabled={pending} aria-describedby={countId}
              onChange={(event) => {
                setEditedReason(Array.from(event.target.value).slice(0, maxReasonLength).join(''));
                setFailed(null);
              }} />
          </label>
          <div>
            <span id={countId}>{Array.from(draft).length} / {maxReasonLength}</span>
            <button type="submit" disabled={pending || !draft.trim() || draft.trim() === confirmed.reason}>
              {tx('提交意见', 'Send comment')}
            </button>
          </div>
        </form>
      )}
      <div className="articleFeedbackToast" role="status">{notice}</div>
    </div>
  );
}
