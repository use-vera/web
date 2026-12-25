import { type PosterTone } from "@/components/vera/event-poster";

export interface HowItWorksStep {
  id: "find" | "book" | "walk-in" | "relive";
  title: string;
  description: string;
  tone: PosterTone;
}

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    id: "find",
    title: "find it.",
    description:
      "Say what you're in the mood for, or ask Vera and she'll pick three and tell you why. You'll see where your friends are going, too.",
    tone: "yellow",
  },
  {
    id: "book",
    title: "book it.",
    description:
      "Pick your ticket and see the full price, fees and all, before you pay. Going with friends? Buy for everyone and let them pay you back in the app.",
    tone: "pink",
  },
  {
    id: "walk-in",
    title: "walk in.",
    description:
      "Your ticket is a code on your phone. One scan at the door and you're in. A code only gets one person in, once.",
    tone: "blue",
  },
  {
    id: "relive",
    title: "relive it.",
    description:
      "Post your photos and videos, see everyone else's, and keep talking in the event's chat with the people who were there.",
    tone: "green",
  },
];

export interface HowItWorksChange {
  question: string;
  answer: string;
  tone: PosterTone;
}

/** What you can still do once you've bought a ticket. */
export const HOW_IT_WORKS_CHANGES: HowItWorksChange[] = [
  {
    question: "can't make it?",
    answer:
      "Resell it on Vera, if the organizer allows resale. There's a limit on the price, so no scalping.",
    tone: "yellow",
  },
  {
    question: "giving it to a friend?",
    answer: "Send it to their @handle or email. They get their own code, and yours stops working.",
    tone: "pink",
  },
  {
    question: "want a better spot?",
    answer: "Move up to a better ticket and pay only the difference.",
    tone: "blue",
  },
  {
    question: "event cancelled?",
    answer: "You're refunded automatically, to whatever you paid with.",
    tone: "green",
  },
];

export interface HowItWorksFaq {
  question: string;
  answer: string;
}

export const HOW_IT_WORKS_FAQS: HowItWorksFaq[] = [
  {
    question: "How do I know a ticket is real?",
    answer:
      "Every ticket on Vera has its own code, tied to the account that holds it. The door marks it used the moment it's scanned, so a copy or a screenshot won't get a second person in.",
  },
  {
    question: "How much can a ticket be resold for?",
    answer:
      "Up to 25% more than was paid for it, unless the organizer sets a different limit. The buyer gets a new code when they pay, and the old one stops working.",
  },
  {
    question: "What happens if an event is cancelled?",
    answer:
      "You're refunded automatically to your original payment method, and we let you know as soon as the organizer cancels.",
  },
  {
    question: "Is my payment information safe?",
    answer:
      "Vera never sees your card number. Payments run through Paystack's secure checkout. If you choose to save a card, Paystack keeps it and we only see enough to show you which one it is, like the last four digits.",
  },
  {
    question: "Do I need a ticket to see an event's moments?",
    answer:
      "No. Anyone signed in to Vera can look through an event's moments. You need a ticket to post, like or comment, and to join the event's chat.",
  },
  {
    question: "What if I bought the wrong ticket?",
    answer:
      "If you want a better one, upgrade from your ticket and pay the difference. For anything else, ask the organizer: they can refund your purchase.",
  },
];
