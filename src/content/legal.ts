import { profile } from "@/data/profile";

/** Plain-language policies. Update these when the site starts or stops doing something. */
export const LEGAL_UPDATED = "2026-12-28";

export interface LegalDoc {
  title: string;
  description: string;
  body: string;
}

const email = `[${profile.email}](mailto:${profile.email})`;

export const legal = {
  privacy: {
    title: "Privacy Policy",
    description: "What this website collects, why, and who processes it: contact form, assistant, analytics and advertising.",
    body: `
This is the personal website of ${profile.name}. It sells nothing and has no visitor accounts. If you have a question about your data, write to ${email}.

## What you send me

**The contact form** asks for your name, email address, what your message is about, a subject and the message. It is delivered to my inbox by [Resend](https://resend.com/legal/privacy-policy), and I use it to reply to you. The website itself doesn't store it.

**The assistant** answers questions about my work. If no AI model is connected, your question is looked up inside your own browser and goes nowhere. If a model is connected, the assistant says so, and your question and the conversation are sent to an AI provider to write the answer. This website doesn't keep them. Please leave out anything private.

## What is collected automatically

**Page statistics.** Vercel Web Analytics and Speed Insights count page views and measure loading speed, without cookies and without identifying you.

**Server logs.** Vercel hosts the site and processes standard technical logs, such as IP addresses, to keep it secure and running.

**Abuse limits.** When you use the contact form or the assistant, your IP address is turned into a one-way code and counted for up to a day, so one visitor can't flood the service. The address itself isn't kept.

## What stays in your browser

Your theme, your animation setting and your advertising choice are saved in your browser's local storage. They are never sent to me. The [Cookie Policy](/cookie-policy) lists them.

## Advertising

Articles may show ads from Google AdSense, when ads are switched on. No advertising script loads, and no advertising cookie is set, unless you choose **Allow ads**. Google's [privacy policy](https://policies.google.com/privacy) covers what it does with that data. Nothing outside the articles carries ads.

## Your choices

You can ask me for a copy of anything you've sent, or ask me to correct or delete it, by writing to ${email}. While ads are switched on, a link in the footer lets you change your mind about them at any time.
`,
  },
  cookies: {
    title: "Cookie Policy",
    description: "The few things this website saves in your browser, the advertising cookies it asks about first, and how to change your mind.",
    body: `
This website sets no cookies of its own for visitors. It saves three small settings in your browser's local storage, and it asks before anything to do with advertising.

## What is saved

| Name | What it's for | Kept until |
| --- | --- | --- |
| \`gt-theme\` | Your choice of dark or light | You clear site data |
| \`gt-motion\` | Your choice of animations on or off | You clear site data |
| \`gt-consent-v1\` | Whether you allowed ads, and when | You clear site data |

A sign-in cookie exists for the private admin area. Visitors never receive it.

## Advertising cookies

Articles may carry ads. When ads are switched on and you choose **Allow ads**, Google AdSense loads and may set cookies to show and measure ads, and to personalise them where that's allowed. Google explains this in [how it uses data from partner sites](https://policies.google.com/technologies/partner-sites).

If you choose **No ads**, or don't choose, the AdSense script never loads.

## Changing your mind

While ads are switched on, **Cookie choices** in the footer opens the question again at any time. You can also turn off personalised Google ads everywhere at [adssettings.google.com](https://adssettings.google.com).
`,
  },
  terms: {
    title: "Terms of Use",
    description: "The rules for using this website: acceptable use, who owns the content, and limits on what it promises.",
    body: `
By using this website you agree to these terms. They are short on purpose.

## Using the site

Use it lawfully. Please don't send spam or abuse through the contact form or the assistant, try to get into the admin area, overload the site with automated requests, or pass the content off as your own.

## Who owns what

I wrote the articles and case studies and designed the site, unless it says otherwise. You're welcome to quote a short passage if you credit it and link back. Please ask before republishing a whole article. Code in my public GitHub repositories follows the licence in each repository. Product names and logos belong to their owners.

## The assistant

Answers from the assistant are assembled automatically and can be wrong. Nothing it says is an offer, a commitment or a statement made by me. If something matters, ask me directly.

## No guarantees

The content is provided as it is, for information. The engineering notes describe what worked in a particular situation, and yours may differ. The [Disclaimer](/disclaimer) says more.

## Other websites

Links lead to sites I don't run, and ads are third-party content. I'm not responsible for either.
`,
  },
  disclaimer: {
    title: "Disclaimer",
    description: "How to read the case studies, articles, demos and ads on this website.",
    body: `
## Case studies and articles

These describe systems I built and what I learned from them. They are for education, not professional advice. Check any design against your own requirements, scale and legal obligations before you reuse it.

## Project status

Projects are labelled as beta, live, archived or not public. Take-home projects and coursework are labelled as that too. A listing here doesn't mean a company endorses me or the project.

## Demonstrations

The data in the interactive demos is made up. InvestIQ is a technical demonstration, and nothing it produces is financial advice. MedSarthi coordinates healthcare and doesn't give medical advice.

## Advertising and links

Any ads are third-party content that I don't endorse. External pages can change or disappear without my knowing.

## Corrections

If something here is wrong, please [tell me](/contact) and I'll fix it.
`,
  },
} satisfies Record<string, LegalDoc>;
