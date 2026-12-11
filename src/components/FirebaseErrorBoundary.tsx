import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from "../firebase";

interface FirebaseErrorBoundaryProps {
  children: React.ReactNode;
}

interface FirebaseErrorBoundaryState {
  error: Error | null;
}

export class FirebaseErrorBoundary extends React.Component<
  FirebaseErrorBoundaryProps,
  FirebaseErrorBoundaryState
> {
  constructor(props: FirebaseErrorBoundaryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): FirebaseErrorBoundaryState {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }

    let parsedMessage = error.message;
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && parsed.error) {
        parsedMessage = parsed.error;
      }
    } catch {
      // Raw error message
    }

    const isQuotaError =
      parsedMessage.includes("Quota exceeded") ||
      parsedMessage.includes("Free daily");

    const quotaUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;

    return (
      <div className="min-h-dvh bg-[#F6F7F4] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#FCA5A5] rounded-3xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-3 text-[#991B1B]">
            <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
            <h1 className="text-lg font-bold text-[#111C15]">
              {isQuotaError ? "Database Quota Reached" : "Something went wrong"}
            </h1>
          </div>

          <p className="text-sm text-[#425449] leading-relaxed">
            {isQuotaError
              ? "The free daily Firestore quota has been reached. Quota resets daily at midnight Pacific."
              : parsedMessage}
          </p>

          {isQuotaError && (
            <p className="text-xs text-[#5B6D62] break-all">
              Console: {quotaUrl}
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              this.setState({ error: null });
              window.location.reload();
            }}
            className="min-h-[48px] w-full px-5 rounded-2xl bg-[#1B5E3A] text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Reload App</span>
          </button>
        </div>
      </div>
    );
  }
}
