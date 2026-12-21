import type { Role } from "@/generated/prisma/enums";

// One table answers "who may do what". Server code asks can(); the UI asks it
// too, but only to decide what to show.
const allowed = {
  "version:upload": ["DESIGNER"],
  "analysis:run": ["DESIGNER"],
  "version:read": ["DESIGNER", "REVIEWER"],
  "change:review": ["REVIEWER"],
  "approved:read": ["DESIGNER", "REVIEWER", "MARKETING"],
} satisfies Record<string, Role[]>;

export type Action = keyof typeof allowed;

export function can(role: Role, action: Action): boolean {
  return (allowed[action] as Role[]).includes(role);
}
