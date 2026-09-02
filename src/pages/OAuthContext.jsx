import React from "react";
import { ShieldCheck } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";

export default function OAuthConsent() {
  const ctx = new URLSearchParams(window.location.search).get("ctx");
  return (
    <AuthLayout
      icon={ShieldCheck}
      title="Authorization request"
      subtitle="This app is running without any platform-specific OAuth dependency."
    >
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          The consent flow has been simplified for local standalone use.
        </p>

        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
          <div className="font-medium text-foreground">Request reference</div>
          <div className="mt-1 break-all text-muted-foreground">
            {ctx || "No request context was provided."}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            className="flex-1 h-12 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground"
            onClick={() => window.history.back()}
          >
            Back
          </button>
          <button
            type="button"
            className="flex-1 h-12 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            onClick={() => window.location.href = "/"}
          >
            Continue
          </button>
        </div>
      </div>
    </AuthLayout>
  );
}
      // Cookie-backed sessions carry no token; sending "Bearer null" would
      // shadow the valid cookie, so add the header only when a token exists.

