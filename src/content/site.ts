// Every fact on the site comes from this file, which is built from Mohammad's CV.
// Do not add numbers or claims that are not in the CV.

export const site = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://oulabi.dev",
  name: "Mohammad AlOulabi",
  nameAr: "محمد العلبي",
  role: "Tech Manager",
  city: "Riyadh",
  email: "it.moh.ou@gmail.com",
  linkedin: "https://www.linkedin.com/in/mohammad-aloulabi/",
  github: "https://github.com/MohOulabi",
  /** This site's code. */
  source: "https://github.com/MohOulabi/oulabi.dev",
  description:
    "Tech manager in Riyadh with 10+ years of building digital products and leading the teams behind them: Riyadh Season, Formula 1 Saudi Arabian Grand Prix and Visit Saudi ticketing, government programs and AI-driven delivery.",
} as const;

export type Project = {
  slug: string;
  name: string;
  url: string;
  domain: string;
  image: string;
  line: string;
  /** The code, when it is open source. */
  source?: string;
};

export type ProjectGroup = { id: string; title: string; projects: Project[] };

export const work: {
  title: string;
  groups: ProjectGroup[];
  more: { label: string; url: string }[];
} = {
  title: "Platforms I've shipped",
  groups: [
    {
      id: "events",
      title: "National events and tourism",
      projects: [
        {
          slug: "webook",
          name: "webook.com",
          url: "https://webook.com/",
          domain: "webook.com",
          image: "/work/webook.webp",
          line: "Saudi Arabia's events platform: concerts, attractions and the Riyadh Season on-sales.",
        },
        {
          slug: "riyadhseason",
          name: "Riyadh Season",
          url: "https://riyadhseason.com/",
          domain: "riyadhseason.com",
          image: "/work/riyadhseason.webp",
          line: "The gateway to one of the world's largest entertainment festivals: zones, events and tickets.",
        },
        {
          slug: "visitsaudi",
          name: "Visit Saudi booking",
          url: "https://book.visitsaudi.com/",
          domain: "book.visitsaudi.com",
          image: "/work/visitsaudi.webp",
          line: "The official booking experience for Saudi tourism: experiences, events and packages.",
        },
        {
          slug: "kafu",
          name: "Kafu Games",
          url: "https://kafugames.com/",
          domain: "kafugames.com",
          image: "/work/kafu.webp",
          line: "An esports tournament platform for the region's gaming community: brackets, matches and prizes.",
        },
      ],
    },
    {
      id: "government",
      title: "Regulators and government",
      projects: [
        {
          slug: "smart-investor",
          name: "Smart Investor",
          url: "https://si.cma.gov.sa/",
          domain: "si.cma.gov.sa",
          image: "/work/smart-investor.webp",
          line: "The CMA's financial-literacy platform, teaching investment basics to the Saudi public.",
        },
        {
          slug: "eeaward",
          name: "Energy Efficiency Award",
          url: "https://eeaward.seec.gov.sa/en",
          domain: "eeaward.seec.gov.sa",
          image: "/work/eeaward.webp",
          line: "The Saudi Energy Efficiency Center's national award: nominations, judging and recognition.",
        },
        {
          slug: "dco",
          name: "Digital Cooperation Organization",
          url: "https://dco.org/",
          domain: "dco.org",
          image: "/work/dco.webp",
          line: "The multilateral body for digital-economy cooperation between its member states.",
        },
      ],
    },
    {
      id: "ventures",
      title: "Ventures and open source",
      projects: [
        {
          slug: "bimventures",
          name: "BIM Ventures",
          url: "https://bimventures.com/",
          domain: "bimventures.com",
          image: "/work/bimventures.webp",
          line: "A Saudi venture studio that builds companies from the ground up with its expertise, resources and network.",
        },
        {
          slug: "drawsmith",
          name: "Drawsmith",
          url: "https://drawsmith.dev/",
          domain: "drawsmith.dev",
          image: "/work/drawsmith.webp",
          line: "An open-source SVG diagram engine for React, in beta: thirteen kinds of diagram a model can write and a person can fix, with an editor you own.",
          source: "https://github.com/MohOulabi/drawsmith",
        },
        {
          slug: "react-brackets",
          name: "React Brackets",
          url: "https://react-brackets.oulabi.dev/",
          domain: "react-brackets.oulabi.dev",
          image: "/work/react-brackets.webp",
          line: "An open-source React library for tournament brackets: elimination, round robin and Swiss, live and swipeable on a phone.",
          source: "https://github.com/MohOulabi/react-brackets",
        },
      ],
    },
  ],
  more: [
    { label: "tickets.saudiarabiangp.com", url: "https://tickets.saudiarabiangp.com/" },
    { label: "soum.tech", url: "https://soum.tech/" },
    { label: "gosteer.sa", url: "https://gosteer.sa/" },
    { label: "wafrawealth.sa", url: "https://wafrawealth.sa/" },
    { label: "thameen.cma.gov.sa", url: "https://thameen.cma.gov.sa/" },
    { label: "mulimgcc.org", url: "https://mulimgcc.org/" },
  ],
};

export const projects: Project[] = work.groups.flatMap((g) => g.projects);

export type Role = { company: string; title: string; start: string; end: string; line: string };

export const career: { title: string; roles: Role[] } = {
  title: "Ten years, six teams.",
  roles: [
    {
      company: "BIM Ventures",
      title: "Tech Manager",
      start: "2023",
      end: "now",
      line: "Leads 20 engineers, QA and designers across 16 startup and government projects; technical lead on RFPs, BRDs and architecture.",
    },
    {
      company: "Webook.com",
      title: "Technical Lead and Full Stack Developer",
      start: "2019",
      end: "2023",
      line: "Led a 15-person team on ticketing for Riyadh Season, Formula 1 and Visit Saudi; micro-frontends on Next.js and Nginx.",
    },
    {
      company: "Digital Oasis",
      title: "Software Engineer and System Analyst",
      start: "2019",
      end: "2019",
      line: "Gathered requirements with clients, wrote the UML, and built Node.js and React applications.",
    },
    {
      company: "Balot",
      title: "Team Lead, Full Stack Developer and Business Analyst",
      start: "2018",
      end: "2019",
      line: "Wrote the specifications and prototypes, then led the team that built the APIs and React frontends.",
    },
    {
      company: "DCode",
      title: "Junior Software Developer",
      start: "2016",
      end: "2018",
      line: "Turned client requirements into specifications, Figma designs, and React and PHP web apps.",
    },
    {
      company: "Freelance",
      title: "Frontend Developer",
      start: "2015",
      end: "2016",
      line: "Frontend builds for clients. Where it started.",
    },
  ],
};

export const finePrint = {
  certifications: [
    {
      name: "Project Management Professional (PMP)",
      by: "Project Management Institute",
      year: "2025",
    },
    { name: "Professional Scrum Master I (PSM I)", by: "Scrum.org", year: "2025" },
  ],
  education: "BSc Software Engineering, Applied Science University, Amman, 2018, graded Excellent.",
  openSource:
    "Creator of Drawsmith, an open-source SVG diagram engine for React, of react-brackets and of nextcrazy-cli; maintainer of the WooCommerce provider for Next.js Commerce.",
  speaking:
    "Instructor at a Facebook-hosted developer workshop in Riyadh and at React workshops at Astro Lab.",
  languages: "Arabic, native. English, fluent.",
};

export const skills: { area: string; items: string }[] = [
  {
    area: "Delivery",
    items:
      "Technical project management, RFPs and proposals, BRDs and SRS, scoping and estimation, budgets, vendors, risk, Scrum and Kanban, Jira",
  },
  {
    area: "Engineering",
    items:
      "Next.js, React, React Native, TypeScript, TanStack, Tailwind CSS, Node.js, Express, Laravel, PHP, MySQL, REST, micro-frontends, system architecture",
  },
  { area: "Cloud", items: "CI/CD, Vercel, Google Cloud, DigitalOcean, Nginx, Git" },
  {
    area: "AI",
    items:
      "Delivery with coding agents (Claude Code), agent skills and instructions, LLM integration (OpenAI, Claude, Vercel AI SDK), self-hosted models (DeepSeek)",
  },
  {
    area: "Product",
    items: "UI/UX collaboration, Figma prototyping, SEO, Google Analytics, Mixpanel",
  },
];

export const cv = {
  pdf: "/cv/Mohammad-AlOulabi-CV.pdf",
  summary:
    "Hands-on technology leader with 10+ years of building digital products. I lead teams of up to 20 engineers, QA and designers, write production code, and work between clients, product owners and engineering.",
};
export const proof = {
  /** Sector word under each pane, by project slug. */
  sector: {
    webook: "Events",
    riyadhseason: "Festival",
    visitsaudi: "Tourism booking",
    kafu: "Esports",
    "smart-investor": "Financial literacy",
    eeaward: "National award",
    dco: "Digital economy",
    bimventures: "Venture studio",
    drawsmith: "Open source",
    "react-brackets": "Open source",
  } as Record<string, string>,
  /** His role on each platform. */
  role: {
    webook: "Technical lead, Webook",
    riyadhseason: "Technical lead, Webook",
    visitsaudi: "Technical lead, Webook",
    kafu: "Technical lead, Webook",
    "smart-investor": "Tech manager, BIM Ventures",
    eeaward: "Tech manager, BIM Ventures",
    dco: "Technical lead, Webook",
    bimventures: "Tech manager, BIM Ventures",
    drawsmith: "Creator",
    "react-brackets": "Creator",
  } as Record<string, string>,
};
export const notFound = {
  title: "Page not found",
  line: "There is nothing at this address.",
  home: "Go to Mohammad AlOulabi's page",
};

export const names = {
  given: "Mohammad",
  family: "AlOulabi",
  givenAr: "محمد",
  familyAr: "العلبي",
  variants: [
    "Mohammad Al Oulabi",
    "Mohammad Al-Oulabi",
    "Mohammad Aloulabi",
    "Mohammed AlOulabi",
    "Mohammed Al Oulabi",
    "Mohamed AlOulabi",
    "Mohamed Al Oulabi",
    "Mohamad AlOulabi",
    "Muhammad AlOulabi",
    "Muhammad Al Oulabi",
    "Mohammad Oulabi",
    "Mohammed Oulabi",
    "AlOulabi",
    "Al Oulabi",
    "محمد العلبي",
    "العلبي",
  ],
  /** His handles on the profiles he links to (site.linkedin, site.github): Google reads a profile's handle as an alternateName. */
  handles: ["MohOulabi", "mohammad-aloulabi"],
};

export const seo = {
  title: "Mohammad AlOulabi · Tech Manager & Technical Project Manager",
  socialTitle: "Mohammad AlOulabi · Tech Manager & Technical Project Manager in Riyadh",
  /** The short name (the manifest's short_name, the iOS home-screen title). */
  shortName: "AlOulabi",
  description:
    "Tech manager and developer in Riyadh. I lead engineering at BIM Ventures, built ticketing systems at Webook, and created Drawsmith and React Brackets.",
  /** His roles as recruiters search them. */
  jobTitles: ["Tech Manager", "Technical Project Manager"],
  /** When this site was first built. */
  created: "2026-11-07T02:50:23+03:00",
  /**
   * When the facts on the page last changed (the JSON-LD dateModified, the sitemap's lastmod). Set it by hand when the
   * content changes, never at build time: a date that moves on every deploy tells search engines nothing.
   */
  updated: "2026-12-14T07:00:00+03:00",
  /**
   * Who he is in one paragraph, for search and AI answers (the JSON-LD description, llms.txt): career, live, finePrint
   * and the CV summary, said plainly in the third person.
   */
  about:
    "Mohammad AlOulabi (محمد العلبي) is a tech manager and technical project manager in Riyadh, Saudi Arabia, with 10+ years of building digital products. At BIM Ventures he leads 20 engineers, QA and designers across 16 startup and government projects; at Webook he led the 15-person team behind ticketing and booking for Riyadh Season, the Formula 1 Saudi Arabian Grand Prix and Visit Saudi. PMP and PSM I certified, he still writes production code in Next.js, React, Node.js and Laravel, and runs delivery with coding agents such as Claude Code.",
  /** The card image (public/og.jpg): a real frame of the show with his name and role. */
  ogImage: {
    url: "/og.jpg",
    width: 1200,
    height: 630,
    alt: "Mohammad AlOulabi (محمد العلبي), tech manager and developer in Riyadh, above an illustrated watermill beside a turquoise river.",
  },
  /** Who grants PMP and PSM I (finePrint.certifications[].by). */
  issuers: {
    "Project Management Institute": "https://www.pmi.org/",
    "Scrum.org": "https://www.scrum.org/",
  } as Record<string, string>,
  /**
   * His skills as the plain terms people search for, every one from `skills` and `kit` above (knowsAbout in the
   * JSON-LD, the skills in llms.txt).
   */
  knowsAbout: [
    "Technical Project Management",
    "Project Management (PMP)",
    "Agile",
    "Scrum",
    "Kanban",
    "Jira",
    "RFPs and Proposals",
    "Business Requirements Documents (BRD)",
    "Software Requirements Specifications (SRS)",
    "Scoping and Estimation",
    "Budgeting",
    "Vendor Management",
    "Risk Management",
    "Stakeholder Management",
    "Engineering Team Leadership",
    "Next.js",
    "React",
    "React Native",
    "TypeScript",
    "TanStack",
    "Tailwind CSS",
    "Node.js",
    "Express",
    "Laravel",
    "PHP",
    "MySQL",
    "REST APIs",
    "Micro-frontends",
    "System Architecture",
    "CI/CD",
    "Vercel",
    "Google Cloud",
    "DigitalOcean",
    "Nginx",
    "Git",
    "AI-assisted Software Delivery",
    "Coding Agents",
    "Claude Code",
    "Agent Skills",
    "LLM Integration",
    "OpenAI API",
    "Claude API",
    "Vercel AI SDK",
    "Self-hosted LLMs (DeepSeek)",
    "UI/UX Collaboration",
    "Figma Prototyping",
    "SEO",
    "Google Analytics",
    "Mixpanel",
  ],
};
