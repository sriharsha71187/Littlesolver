// The phone apps carry some of these pages too, where a store link makes no sense.
const PLAY_STORE = process.env.NEXT_PUBLIC_APP ? "" : "https://play.google.com/store/apps/details?id=app.littlesolver";
export function PlayStore() {
  if (!PLAY_STORE) return null;
  return <a href={PLAY_STORE} className="s-store"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2" width="11" height="20" rx="2.6" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M10.8 18.6h2.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>Get it on Google Play</a>;
}
