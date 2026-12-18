// Shared shape for items rendered inside the learning mode card grid.
export interface cardGridInterface {
  _id: string;
  imageUrl: string;
  name: string;
  slug: string;
  ownerId?: string;
  role?: string;
  personalityTraits?: string[];
  backstory?: string;
  interests?: string[];
  gender?: "male" | "female" | "neutral";
  voice?: string;
}
