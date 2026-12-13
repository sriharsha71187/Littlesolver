// Where the server routes live. On the website they are on the same site; the Android/iOS app is a
// bundled copy of the site with no server of its own, so its build sets NEXT_PUBLIC_API_BASE to the live site.
export const api = (path: string) => `${process.env.NEXT_PUBLIC_API_BASE ?? ""}${path}`;
