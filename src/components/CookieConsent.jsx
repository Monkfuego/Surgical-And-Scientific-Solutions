import React from "react";

const STORAGE_KEY = "sss_cookie_notice";

export default function CookieConsent() {
  const [visible, setVisible] = React.useState(false);
  React.useEffect(() => {
    setVisible(localStorage.getItem(STORAGE_KEY) !== "dismissed");
  }, []);
  if (!visible) return null;
  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-3 rounded-lg border border-border bg-background/95 p-4 text-sm shadow-xl backdrop-blur sm:left-auto sm:max-w-md">
      <p className="text-muted-foreground">We use essential storage for cart and site preferences. Optional analytics are not enabled.</p>
      <button type="button" onClick={() => { localStorage.setItem(STORAGE_KEY, "dismissed"); setVisible(false); }} className="self-start rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Dismiss</button>
    </div>
  );
}
