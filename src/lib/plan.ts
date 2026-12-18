import { User } from "@/types/user";

type PlanUser = Pick<User, "subscriptionPlan"> & { isGuest?: boolean };

/** True for Gold and Platinum accounts (the server already downgrades expired plans to "free"). */
export const isPaidPlan = (user?: PlanUser | null): boolean =>
  Boolean(user) &&
  !user!.isGuest &&
  (user!.subscriptionPlan === "gold" || user!.subscriptionPlan === "platinum");

/**
 * True only once we KNOW the user is on a free or guest plan. While the user is still loading this
 * is false, so paid users never see locks or the upgrade pop-up flash up on first load.
 */
export const isKnownFreeUser = (user?: PlanUser | null): boolean =>
  Boolean(user) && !isPaidPlan(user);
