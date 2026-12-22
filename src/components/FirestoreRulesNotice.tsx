import { useState } from 'react';
import { AlertTriangle, Check, Copy, RefreshCw } from 'lucide-react';
import rulesText from '../../firestore.rules?raw';

interface FirestoreRulesNoticeProps {
  onRetry?: () => void;
}

export function FirestoreRulesNotice({ onRetry }: FirestoreRulesNoticeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rulesText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored if clipboard is blocked
    }
  };

  return (
    <div
      role="alert"
      className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            <h3 className="font-display text-sm font-bold text-amber-950">
              Publish Firestore Security Rules in Your Firebase Console
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-amber-900 sm:text-sm">
              Your account signed in successfully, but your Firebase project (
              <code className="font-mono text-xs font-semibold">wecare-hospitals-aa31c</code>) is
              currently denying Firestore reads and writes with its default locked rules. Open{' '}
              <span className="font-semibold">
                Firebase Console → Firestore Database → Rules
              </span>
              , paste these rules, and click <span className="font-semibold">Publish</span>.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B3A66] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B5FA5]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                Copied Rules
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Rules
              </>
            )}
          </button>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100/60"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      </div>

      <details className="mt-4 rounded-xl border border-amber-200/80 bg-white/80 p-3">
        <summary className="cursor-pointer text-xs font-semibold text-[#0B3A66]">
          View firestore.rules snippet
        </summary>
        <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
          {rulesText}
        </pre>
      </details>
    </div>
  );
}
