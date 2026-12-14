/** Index order also selects the paper model and its interaction. */
export const sketches = [
  {
    id: "drawsmith",
    label: "Drawsmith",
    image: 0,
    line: "Draw and edit diagrams",
    note: "I built Drawsmith to edit diagrams. Add a stop to her walk and watch what happens to the cart road.",
    role: "Open source",
    question: "I want to move one line.",
    description:
      "When a model draws a diagram and gets one connection wrong, I want to grab that line and change it myself. So I built an open-source SVG diagram engine for React. It supports 13 kinds of diagrams and is in beta.",
    detail:
      "Try adding the orchard to the map. Drawsmith adds a stop, reroutes the walk and connects the orchard to the market. One undo takes back all three changes. The cart road stays put.",
  },
  {
    id: "bimventures",
    label: "BIM Ventures",
    image: 2,
    line: "Turning ideas into ventures",
    note: "I negotiated invoicing terms, then designed the software to stay within the provider’s limits.",
    role: "Tech manager · 2023 – present",
    question: "How many invoices can we send at once?",
    description:
      "When I integrated ZATCA e-invoicing across several platforms, the provider limited how many requests we could make. I handled the agreements and pricing, then designed the software around those limits.",
    detail:
      "I lead 20 people across engineering, QA and design. We’ve worked on 16 startup and government projects. I write proposals, work out scope and estimates, and still put code into production.",
  },
  {
    id: "webook",
    label: "Webook",
    image: 1,
    line: "Building ticketing systems",
    note: "I split the site so one team could release a change while another kept checkout running.",
    role: "Technical lead · 2019 – 2023",
    question: "One checkout. Who gets to ship?",
    description:
      "As technical lead, I wanted teams to be able to release changes independently. I designed a micro-frontend architecture with Next.js and Nginx and worked on both sides of the API.",
    detail:
      "I led a team of 15. Together we built ticketing and booking for Riyadh Season, the Formula 1 Saudi Arabian Grand Prix and Visit Saudi. We served millions of people and sold hundreds of thousands of tickets.",
  },
  {
    id: "react-brackets",
    label: "React Brackets",
    image: 3,
    line: "Follow a tournament",
    note: "I built a React library for tournament brackets. Pick the winners and follow them to the final.",
    role: "Open source",
    question: "How do you fit a tournament on a phone?",
    description:
      "A bracket can spread across a whole wall. On a phone I want to follow a player from one round to the next with my thumb.",
    detail:
      "I built an open-source React library for swipeable, live tournament brackets. It handles elimination, round robin and Swiss formats.",
  },
] as const;
