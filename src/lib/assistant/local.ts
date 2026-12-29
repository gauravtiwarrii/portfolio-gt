import { certifications } from "@/data/certifications";
import { formatMonth, formatRange, experience } from "@/data/experience";
import { education, profile, resumes } from "@/data/profile";
import { projects } from "@/data/projects";
import { allSkills, skillCategories, tierLabels } from "@/data/skills";
import type { Project, ProjectCategory } from "@/types";
import { documents, projectLink } from "./knowledge";

/**
 * Answers without a model. Known questions get text assembled from the site's
 * data, and everything else is a keyword search over the same documents.
 */
const words = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9+#. ]+/g, " ")
    .split(/\s+/)
    .map((word) => word.replace(/^\.+|\.+$/g, ""))
    .filter((word) => word.length > 1 && !STOP.has(word));

const STOP = new Set(
  "a an and any are about at be been can could did do does for from give has have he her him his how i in is it know list may me my of on or show some tell that the their there they this to us used using was what when where which who why will with work worked would you your gaurav tiwari please".split(
    " ",
  ),
);

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const mentions = (question: string, name: string) =>
  new RegExp(`(^|[^a-z0-9])${escapeRegex(name.toLowerCase())}($|[^a-z0-9+#])`).test(question);

const ALIASES: Record<string, readonly string[]> = {
  raew: ["raj agro"],
  investiq: ["invest iq"],
  "nl-database-agent": ["sql agent", "database agent"],
  "gate-da": ["gate"],
  splitsmart: ["split smart"],
  "distributed-web-crawler": ["crawler"],
  "flight-delay-prediction": ["flight delay"],
  "real-time-retail-data-pipeline": ["retail pipeline", "real-time retail"],
  "cpu-scheduler": ["cpu scheduler", "cpu scheduling"],
  "ai-tic-tac-toe": ["tic tac toe", "tic-tac-toe"],
  medsarthi: ["med sarthi"],
};

function describeProject(project: Project): string {
  const actions = [
    project.caseStudy ? `[Read the case study](/projects/${project.slug})` : null,
    project.links.live ? `[Open the live site](${project.links.live})` : null,
    project.links.source ? `[See the source](${project.links.source})` : null,
  ].filter(Boolean);
  return [
    `**${project.fullName ? `${project.name} (${project.fullName})` : project.name}** is ${article(project.tagline)}.`,
    project.summary,
    `Built with ${project.stack.slice(0, 7).join(", ")}. Status: ${project.status.label.toLowerCase()}.`,
    actions.length ? actions.join(" · ") : "Its source isn't public.",
  ].join("\n\n");
}

/** "AI-native platform" becomes "an AI-native platform". Taglines that start with a verb are left alone. */
function article(tagline: string): string {
  const lower = /^[A-Z]{2}/.test(tagline) ? tagline : tagline.charAt(0).toLowerCase() + tagline.slice(1);
  if (/^(a|an|the|five|six|seven|ask|what|shared|practice|streaming|encrypted|forecasting)\b/i.test(tagline)) {
    return `a project: ${lower}`;
  }
  return `${/^[aeiou]/i.test(tagline) ? "an" : "a"} ${lower}`;
}

const listProjects = (category: ProjectCategory, limit = 6) =>
  projects
    .filter((project) => project.categories.includes(category))
    .slice(0, limit)
    .map((project) => `- ${projectLink(project)}: ${project.tagline}`)
    .join("\n");

const about = () =>
  `${profile.name} is a ${profile.role} studying Computer Science at ${education.institution}, specializing in ${education.specialization}. He builds systems that bring together data engineering, artificial intelligence and modern software development.\n\nHis main project is [PyLake](/projects/pylake), an AI-native data lakehouse platform. He has also built live sites for businesses, including [RAEW](/projects/raew) and [MedSarthi](/projects/medsarthi).\n\n[More about him](/about)`;

const resume = () =>
  `He keeps two resumes, one for each track:\n\n${resumes
    .map((item) => `- [${item.label}](${item.href}): ${item.description.toLowerCase()}`)
    .join("\n")}\n\nThere is also a [60-second summary](/hire) you can read or print.`;

const contact = () =>
  `Email is the quickest way: [${profile.email}](mailto:${profile.email}). You can also use the [contact form](/contact) or connect on [LinkedIn](${profile.links.linkedin}).`;

const availability = () =>
  profile.availability.open
    ? `Yes. ${profile.availability.detail}\n\nYou can reach him through the [contact form](/contact) or at [${profile.email}](mailto:${profile.email}).`
    : `He isn't looking right now, but you can still [get in touch](/contact).`;

const experienceAnswer = () =>
  `${experience
    .flatMap((entry) =>
      entry.roles.map(
        (role) => `- **${role.title}**, ${entry.organization}, ${formatRange(role.start, role.end)}`,
      ),
    )
    .join("\n")}\n\nThe [experience timeline](/#experience) has the responsibilities, and the [RAEW case study](/projects/raew) covers what he built there.`;

const technologies = () =>
  `These are the ones he has used most in shipped work:\n\n${skillCategories
    .map((category) => {
      const core = category.skills.filter((skill) => skill.tier === "core").map((skill) => skill.name);
      return core.length ? `- **${category.name}:** ${core.join(", ")}` : null;
    })
    .filter(Boolean)
    .join("\n")}\n\nThe [skills section](/#skills) traces every one of them to the projects that used it.`;

function describeSkill(name: string): string | null {
  const skill = allSkills.find((item) => item.name === name);
  if (!skill) return null;
  const used = skill.projects.map((slug) => projects.find((project) => project.slug === slug)).filter((item) => item !== undefined);
  if (!used.length) {
    return `He has studied or tried ${skill.name}, but there's no public project using it yet.`;
  }
  return `Yes. ${skill.name} is in his "${tierLabels[skill.tier].label.toLowerCase()}" group (${tierLabels[skill.tier].description.charAt(0).toLowerCase()}${tierLabels[skill.tier].description.slice(1)}). He used it in:\n\n${used
    .map((project) => `- ${projectLink(project)}: ${project.tagline}`)
    .join("\n")}`;
}

const NOT_FOUND = `I can't find that in the public information on this site, so I won't guess. You could try a project or a technology by name, or [ask Gaurav directly](/contact).`;

const PRIVATE = `That isn't something this site shares, so I can't answer it. You can [ask Gaurav directly](/contact).`;

export interface LocalAnswer {
  text: string;
  found: boolean;
}

export function answerLocally(input: string): LocalAnswer {
  const question = input.toLowerCase().replace(/[’]/g, "'").trim();
  const has = (pattern: RegExp) => pattern.test(question);
  const found = (text: string): LocalAnswer => ({ text, found: true });

  // A named project or technology is the clearest signal, so check those first.
  const project = projects.find((item) =>
    [item.name, item.slug, item.fullName ?? "", ...(ALIASES[item.slug] ?? [])].some((name) => name && mentions(question, name)),
  );
  if (project) return found(describeProject(project));

  if (has(/\b(resume|résumé|cv|curriculum)\b/)) return found(resume());
  if (has(/\b(contact|email|e-mail|reach|get in touch|message him|linkedin|phone)\b/)) return found(contact());
  if (has(/\b(salary|ctc|compensation|income|earns?|address|birthday|married|girlfriend|boyfriend|family|religion|caste|politics|password|passwords)\b|\bhow old\b|\bhis age\b/))
    return { text: PRIVATE, found: false };
  if (has(/\b(available|availability|intern|interns|internship|internships|hire|hiring|open to|full-time|freelance|looking for)\b/))
    return found(availability());
  if (has(/\b(certificat\w*|certified|credential\w*)\b/))
    return found(
      `${certifications
        .map((item) => `- **${item.name}**, ${item.issuer}${item.date ? `, ${formatMonth(item.date)}` : ""}`)
        .join("\n")}\n\nThe [education section](/#education) has the details.`,
    );
  if (has(/\b(education|university|college|degree|study|studies|studying|student|graduat\w*|b\.?tech)\b/))
    return found(
      `He is doing a ${education.degree}, specializing in ${education.specialization}, at ${education.institution}. The course runs from ${education.start} to ${education.end}.`,
    );
  if (has(/\bfull[- ]?stack\b/))
    return found(
      `Yes. He has built and shipped complete applications, from database to interface:\n\n${listProjects("Full Stack")}\n\nHe also worked as a Full-Stack Developer & IT Systems Lead at Raj Agro Engineering Works.`,
    );
  if (has(/\b(data engineering|data engineer|pipelines?|lakehouse|warehouse)\b/) && has(/\b(project|projects|built|build|work|experience|made)\b/))
    return found(`These are his data engineering projects:\n\n${listProjects("Data Engineering")}\n\n[See every project](/projects)`);
  if (has(/\b(ai|artificial intelligence|llm|agents?|genai|generative)\b/) && has(/\b(project|projects|built|build|work|experience|made|do)\b/))
    return found(`These projects use AI:\n\n${listProjects("Artificial Intelligence")}\n\n[See every project](/projects)`);
  if (has(/\b(machine learning|ml)\b/)) return found(`These are his machine learning projects:\n\n${listProjects("Machine Learning")}`);
  if (has(/\b(client|clients|business|businesses)\b/)) return found(`He has built sites for real businesses:\n\n${listProjects("Client Work")}`);

  const skill = [...allSkills]
    .sort((a, b) => b.name.length - a.name.length)
    .find((item) => mentions(question, item.name.replace(/^Apache |^Amazon /, "")) || mentions(question, item.name));
  if (skill) {
    const text = describeSkill(skill.name);
    if (text) return found(text);
  }

  if (has(/\b(technolog\w*|tech stack|stack|skills?|tools?|languages?|frameworks?)\b/)) return found(technologies());
  if (has(/\b(experience|employment|job|jobs|worked|career|role|roles)\b/)) return found(experienceAnswer());
  if (has(/\b(projects?|portfolio|built|build)\b/))
    return found(
      `Four to start with:\n\n${projects
        .filter((item) => item.featured)
        .map((item) => `- ${projectLink(item)}: ${item.tagline}`)
        .join("\n")}\n\n[See all ${projects.length} projects](/projects)`,
    );
  if (has(/\b(where|location|based|live|lives|from|home ?town|city|country)\b/))
    return found(`He is based in ${profile.location.current}, and his hometown is ${profile.location.hometown}.`);
  if (has(/\b(articles?|blog|writing|writes|read)\b/)) return found(`His articles are on the [writing page](/blog).`);
  if (has(/\b(who('s| is| are)|introduce|yourself|himself|summary)\b|\babout (gaurav|him|you)\b|^about\W*$/)) return found(about());
  if (has(/^(hi|hello|hey|namaste)\b/))
    return found(`Hello. Ask me about Gaurav's projects, skills, education or availability, or pick one of the suggestions.`);

  // Plain keyword search over the same documents, weighted by rarity.
  const terms = [...new Set(words(question))];
  if (!terms.length) return { text: NOT_FOUND, found: false };
  const indexed = documents.map((doc) => ({ doc, title: words(doc.title), body: new Set(words(doc.text)) }));
  const scored = indexed
    .map(({ doc, title, body }) => {
      let score = 0;
      let matched = 0;
      for (const term of terms) {
        const spread = indexed.filter((item) => item.body.has(term) || item.title.includes(term)).length;
        if (!spread) continue;
        const weight = Math.log(1 + documents.length / spread);
        const inTitle = title.includes(term);
        if (inTitle) score += weight * 2;
        if (body.has(term)) score += weight;
        if (inTitle || body.has(term)) matched += 1;
      }
      return { doc, score, coverage: matched / terms.length };
    })
    // One shared word out of four is a coincidence, not an answer.
    .filter((item) => item.score > 2.2 && item.coverage >= 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  if (!scored.length) return { text: NOT_FOUND, found: false };
  return found(
    `The closest matches on this site:\n\n${scored
      .map(({ doc }) => `- ${doc.href ? `[${doc.title}](${doc.href})` : doc.title}: ${doc.text.slice(0, 150).replace(/\s+\S*$/, "")}…`)
      .join("\n")}`,
  );
}
