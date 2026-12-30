// Shared shape for items rendered inside the learning mode card grid.
export interface cardGridInterface {
  _id: string;
  imageUrl: string;
  name: string;
  slug: string;
  /** Full link, for cards that don't open `<path>/<_id>`. */
  href?: string;
  ownerId?: string;
  role?: string;
  personalityTraits?: string[];
  backstory?: string;
  interests?: string[];
  gender?: "male" | "female" | "neutral";
  voice?: string;
}
