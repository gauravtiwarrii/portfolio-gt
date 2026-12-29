import type { CaseStudy } from "@/types";

export const medsarthi: CaseStudy = {
  slug: "medsarthi",
  overview: [
    "MedSarthi helps patients and their families in India find a hospital and arrange a visit. People can start from a city, a treatment or a plain search, and either send a request or talk to a coordinator on WhatsApp.",
    "MedSarthi coordinates care but doesn't provide it. The site says so plainly, and it points people to the 112 emergency line when something can't wait.",
  ],
  problem: [
    "Choosing a hospital is stressful, and the person searching is often not the patient. They may be on a phone, short of time, and unsure of the medical words.",
    "The site had to help without giving medical advice, collect only what a coordinator needs, and make consent something people actually understand.",
  ],
  role: {
    title: "Freelance full-stack developer",
    points: [
      "Designed and built the website for the client",
      "Structured hospitals, cities and treatments so each can be a starting point",
      "Built the appointment request flow, including the consent step",
    ],
  },
  challenges: [
    {
      title: "Asking for health information responsibly",
      body: "A request can include a treatment, insurance details and medical reports. People need to know what they are agreeing to before any of it is sent.",
    },
    {
      title: "Keeping a long form manageable",
      body: "All the details at once would put most people off, especially on a phone.",
    },
  ],
  solution: [
    "The appointment request is split into six short steps: patient, treatment, insurance, reports, appointment and consent. Consent comes last, when the person can see everything they are about to share, and it is recorded with its version, date and time.",
    "Hospital, city and treatment pages all lead to the same request, so nobody has to go back and start again. WhatsApp stays one tap away for anyone who would rather talk.",
  ],
  architecture: {
    title: "From search to coordinator",
    description:
      "Visitors browse hospitals, cities and treatments, then fill in a six-step request that ends with consent. The request is stored and a coordinator follows up. WhatsApp offers a direct route at any point.",
    columns: [["visitor"], ["discover", "whatsapp"], ["request"], ["consent", "store"], ["coordinator"]],
    nodes: [
      {
        id: "visitor",
        label: "Patient or family",
        role: "Any device",
        detail: "Can arrive from a city, a treatment, a hospital page or the search box.",
      },
      {
        id: "discover",
        label: "Discovery",
        role: "Cities, treatments, hospitals",
        detail: "Pages for 24 cities and 16 treatments, plus hospital and doctor listings and quick answers to common questions.",
        tone: "accent",
      },
      {
        id: "whatsapp",
        label: "WhatsApp",
        role: "Direct route",
        detail: "Opens a conversation with a coordinator for people who don't want to fill in a form.",
        tone: "green",
      },
      {
        id: "request",
        label: "Six-step request",
        role: "One decision at a time",
        detail: "Patient, treatment, insurance, reports, appointment and consent, each on its own screen.",
        tone: "accent",
      },
      {
        id: "consent",
        label: "Consent",
        role: "Versioned record",
        detail: "The notice is written in plain language. Its version, and the date and time someone agrees to it, are recorded with their request.",
        tone: "cyan",
      },
      {
        id: "store",
        label: "Supabase",
        role: "Database",
        detail: "Stores the request for the coordination team. Reports sit in private storage, and a record is kept every time one is opened.",
      },
      {
        id: "coordinator",
        label: "Coordinator",
        role: "A person, not a bot",
        detail: "Contacts the hospital and gets back to the family.",
      },
    ],
    edges: [
      { from: "visitor", to: "discover" },
      { from: "visitor", to: "whatsapp" },
      { from: "discover", to: "request" },
      { from: "request", to: "consent" },
      { from: "consent", to: "store" },
      { from: "store", to: "coordinator" },
      { from: "whatsapp", to: "coordinator", dashed: true },
    ],
  },
  features: [
    { title: "Find care by place or need", body: "24 city pages and 16 treatment pages, with hospital and doctor listings." },
    { title: "Six-step appointment request", body: "One subject per step, so the form never feels long." },
    { title: "Recorded consent", body: "The version people agreed to is stored with the date and time." },
    { title: "WhatsApp from anywhere", body: "A conversation is always one tap away." },
    { title: "Clear limits", body: "Notices explain that MedSarthi is not a hospital and show the 112 emergency number." },
    { title: "Works on a phone", body: "Every page and the whole request flow adapt to small screens." },
  ],
  decisions: [
    {
      decision: "Put consent at the end",
      why: "Agreeing to share details makes more sense once you have seen the details.",
      tradeoff: "People reach the consent question later, so each earlier step has to earn its place.",
    },
    {
      decision: "Let every page start a request",
      why: "Families search by city, by treatment and by hospital name. Any of those should lead straight to help.",
    },
  ],
  walkthrough: {
    src: "/projects/medsarthi/home-long.webp",
    alt: "MedSarthi home page: a search for hospitals and treatments, a short enquiry form, what the service does and doesn't do, and the treatments it covers",
    caption: "Home page",
    width: 1800,
    height: 4053,
  },
  screenshots: [
    {
      src: "/projects/medsarthi/home.webp",
      alt: "MedSarthi home page with a search for hospitals and treatments",
      caption: "Home page",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
    {
      src: "/projects/medsarthi/hospitals.webp",
      alt: "Hospital listing page on MedSarthi",
      caption: "Hospital listings",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
    {
      src: "/projects/medsarthi/refer-mobile.webp",
      alt: "First step of the appointment request on a phone",
      caption: "Appointment request on a phone",
      width: 780,
      height: 1688,
      frame: "phone",
    },
  ],
  outcomes: ["Live at medsarthihealthcare.com."],
  caveat:
    "The code belongs to the client and isn't public. No patient data appears on this page: every screenshot shows public pages or an empty form.",
};
