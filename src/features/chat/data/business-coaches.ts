import { cardGridInterface } from "@/types/card";

export interface BusinessCoach extends cardGridInterface {
  /** Conversation mode on the server; each one has its own history and daily limit. */
  mode?: "business" | "negotiation" | "presentation";
  tutorName: string;
  description: string;
}

/** Cards on the Business Coach page. Images are square files in public/Images. */
export const BUSINESS_COACHES: BusinessCoach[] = [
  {
    _id: "general",
    slug: "general",
    name: "Business Coach",
    tutorName: "Business Coach",
    description: "Master professional English, draft emails and practise workplace conversations.",
    imageUrl: "/Images/business-coach.webp",
    mode: "business",
  },
  {
    _id: "interview",
    slug: "interview",
    name: "Mock Job Interview",
    tutorName: "Interview Coach",
    description:
      "Practise natural, role-specific interview questions and get a detailed scorecard.",
    imageUrl: "/Images/mock-interview.webp",
    // Has its own page, because the learner picks a role first.
    href: "/learning-modes/interview",
  },
  {
    _id: "salary-negotiation",
    slug: "salary-negotiation",
    name: "Salary Negotiation",
    tutorName: "David",
    description: "Ask for a raise or a better offer, and answer a manager's objections.",
    imageUrl: "/Images/salary-negotiation.webp",
    mode: "negotiation",
  },
  {
    _id: "client-presentation",
    slug: "client-presentation",
    name: "Client Presentation",
    tutorName: "Sophia",
    description: "Present your ideas clearly and handle difficult client questions.",
    imageUrl: "/Images/client-presentation.webp",
    mode: "presentation",
  },
];
