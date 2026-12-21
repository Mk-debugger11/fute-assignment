import { getCurrentUser } from "./auth";
import { can, type Action } from "./permissions";

// Thrown anywhere in server code; respond() turns it into a JSON answer.
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const jsonError = (status: number, message: string) =>
  Response.json({ error: message }, { status });

// Wraps every API route, so an unexpected failure is logged and never leaks details.
export async function respond(work: () => Promise<Response>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof HttpError) return jsonError(error.status, error.message);
    console.error(error);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}

// The gate for every protected API route: logged in, then allowed by role.
export async function requireUser(request: Request, action: Action) {
  if (!isSameOrigin(request)) throw new HttpError(403, "Cross-site request refused");
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Not logged in");
  if (!can(user.role, action)) throw new HttpError(403, "Your role is not allowed to do this");
  return user;
}

// Blocks cross-site form posts. Browsers always send Origin on POST.
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // GET, or a non-browser client such as curl
  return URL.parse(origin)?.host === request.headers.get("host");
}

// 303 makes the browser follow with a GET. Relative, so it works behind a proxy.
export const seeOther = (path: string) =>
  new Response(null, { status: 303, headers: { Location: path } });
