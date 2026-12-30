import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

interface DeleteAccountDialogProps {
  hasPaidPlan: boolean;
  onCancel: () => void;
  /** Deletes the account. Rejects if it fails. */
  onConfirm: () => Promise<void>;
}

/** Asks before deleting the account. Render it only while it should be open. */
export default function DeleteAccountDialog({
  hasPaidPlan,
  onCancel,
  onConfirm,
}: DeleteAccountDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  // A native modal dialog keeps keyboard focus inside and sits above everything else.
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const handleConfirm = async () => {
    setIsDeleting(true);
    setFailed(false);
    try {
      await onConfirm();
    } catch {
      setFailed(true);
      setIsDeleting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-text"
      onCancel={(e) => {
        // Escape key
        e.preventDefault();
        if (!isDeleting) onCancel();
      }}
      onClick={(e) => {
        // Only the area outside the box is the dialog element itself.
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 shadow-xl border-0 backdrop:bg-black/50"
    >
      <div className="p-6 flex flex-col gap-4 font-nunito-sans">
        <h2 id="delete-account-title" className="text-lg font-bold text-ink">
          Delete your account?
        </h2>
        <p id="delete-account-text" className="text-sm text-muted leading-relaxed">
          This permanently deletes your profile, chat history, saved words, characters and progress
          {hasPaidPlan ? ", and ends your paid plan" : ""}. It can&apos;t be undone.
        </p>
        {failed && (
          <p role="alert" className="text-sm text-red-600">
            Your account could not be deleted. Please try again.
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            autoFocus
            disabled={isDeleting}
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl bg-surface-soft text-ink text-sm font-semibold border-0 cursor-pointer disabled:opacity-60"
          >
            Keep account
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void handleConfirm()}
            className="flex-1 py-3 rounded-xl bg-red-600 text-white text-sm font-semibold border-0 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isDeleting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
            {isDeleting ? "Deleting…" : "Delete account"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
