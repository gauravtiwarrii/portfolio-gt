import type { CaseStudy } from "@/types";

export const raew: CaseStudy = {
  slug: "raew",
  overview: [
    "Raj Agro Engineering Works makes agricultural machinery in Mirzapur, Uttar Pradesh. The platform gives buyers a proper catalogue with full specifications, and gives the company one place to receive enquiries and manage what is on the site.",
    "It also does a job most company sites don't: anyone can check whether an internship certificate issued by the company is genuine.",
  ],
  problem: [
    "Farm machinery is bought on specifications. A buyer wants capacity, power and dimensions before they pick up the phone, and enquiries can arrive as calls, messages and quotation requests.",
    "The site had to publish that detail clearly, let staff keep it up to date, and give every enquiry a clear route in.",
  ],
  role: {
    title: "Full-Stack Developer & IT Systems Lead",
    points: [
      "Developed and maintained the company's web applications",
      "Implemented the product management and enquiry workflows",
      "Worked on APIs and database integration",
      "Managed hosting and technical operations",
      "Supported internal IT systems and automation",
    ],
  },
  challenges: [
    {
      title: "Dense specifications on small screens",
      body: "Each machine has a long table of figures. It has to stay readable on a phone.",
    },
    {
      title: "Public site, private tools",
      body: "Staff manage products on the same site that customers browse, so the two sides have to be cleanly separated.",
    },
  ],
  solution: [
    "Every machine has its own page with photographs, a full specification table and a direct way to ask for a price. Quotation requests carry the product with them, so staff know what the conversation is about.",
    "Staff sign in through Clerk to reach the admin area. Everything else is public and fast, served from Vercel with a content security policy in place.",
  ],
  architecture: {
    title: "One site, two audiences",
    description:
      "Buyers browse the public catalogue and send quotation requests or WhatsApp messages. Staff sign in with Clerk to manage products and enquiries through the same Next.js application and database. A public page verifies internship certificates.",
    columns: [["buyer", "staff"], ["catalogue", "clerk"], ["app"], ["database", "whatsapp"], ["verify"]],
    nodes: [
      { id: "buyer", label: "Buyer", role: "Public visitor", detail: "Compares machines, reads specifications and asks for a price." },
      { id: "staff", label: "Staff", role: "Signed in", detail: "Manages products and follows up on enquiries." },
      {
        id: "catalogue",
        label: "Catalogue",
        role: "Six machines",
        detail: "Photographs, specification tables and a quotation request on every product page.",
        tone: "accent",
      },
      {
        id: "clerk",
        label: "Clerk",
        role: "Authentication",
        detail: "Handles staff sign-in, so the site never stores a password.",
        tone: "cyan",
      },
      {
        id: "app",
        label: "Next.js on Vercel",
        role: "Pages and API",
        detail: "Serves the public pages, the admin area and the endpoints behind the forms, with a content security policy.",
        tone: "accent",
      },
      { id: "database", label: "Database", role: "Products and enquiries", detail: "What staff edit here is what buyers see." },
      {
        id: "whatsapp",
        label: "WhatsApp",
        role: "Direct enquiries",
        detail: "Opens a chat with the sales team for people who would rather message.",
        tone: "green",
      },
      {
        id: "verify",
        label: "Certificate check",
        role: "Public page",
        detail: "Enter the ID printed on an internship certificate to see whether the company issued it.",
        tone: "gold",
      },
    ],
    edges: [
      { from: "buyer", to: "catalogue" },
      { from: "staff", to: "clerk" },
      { from: "catalogue", to: "app" },
      { from: "clerk", to: "app" },
      { from: "app", to: "database" },
      { from: "app", to: "whatsapp" },
      { from: "database", to: "verify" },
    ],
  },
  features: [
    { title: "Product catalogue", body: "Machines with photographs and complete specification tables." },
    { title: "Quotation requests", body: "A form that carries the chosen product into the enquiry." },
    { title: "WhatsApp enquiries", body: "Start a chat with the sales team from any page." },
    { title: "Admin area", body: "Staff-only product and enquiry management behind Clerk sign-in." },
    { title: "Certificate verification", body: "A public check for internship certificates, by certificate ID." },
    { title: "Company gallery", body: "The workshop, the machines and the people behind them." },
  ],
  decisions: [
    {
      decision: "Hand authentication to Clerk",
      why: "A small company shouldn't have to look after password storage, resets and session security itself.",
      tradeoff: "It adds an outside service that staff access depends on.",
    },
    {
      decision: "Give every machine its own page",
      why: "A buyer can share one link with a partner, and each specification table can be found through search.",
    },
  ],
  walkthrough: {
    src: "/projects/raew/product-long.webp",
    alt: "RAEW product page for a rotavator: a photograph of the machine at work, its specifications, features and uses",
    caption: "Product page",
    width: 1800,
    height: 3800,
  },
  screenshots: [
    {
      src: "/projects/raew/home.webp",
      alt: "RAEW home page introducing the manufacturer and its machines",
      caption: "Home page",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
    {
      src: "/projects/raew/product.webp",
      alt: "RAEW product page with a machine photograph and specifications",
      caption: "Product page",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
    {
      src: "/projects/raew/quote.webp",
      alt: "RAEW quotation request form",
      caption: "Quotation request",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
    {
      src: "/projects/raew/verify.webp",
      alt: "RAEW certificate verification page",
      caption: "Certificate verification",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
  ],
  outcomes: ["Live at raew.in as the company's public site."],
  caveat: "The code belongs to the company and isn't public.",
};
