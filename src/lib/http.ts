export const jsonError = (status: number, message: string) =>
  Response.json({ error: message }, { status });

// Blocks cross-site form posts. Browsers always send Origin on POST.
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser client such as curl: it has no victim's cookie
  return URL.parse(origin)?.host === request.headers.get("host");
}

// 303 makes the browser follow with a GET. Relative, so it works behind a proxy.
export const seeOther = (path: string) =>
  new Response(null, { status: 303, headers: { Location: path } });
