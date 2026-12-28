import { ArrowUpRight } from "lucide-react";
import { certifications } from "@/data/certifications";
import { formatMonth } from "@/data/experience";
import { education } from "@/data/profile";

export function Education() {
  return (
    <section id="education" className="section" aria-label="Education and certifications">
      <div className="shell">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-title">Education</h2>
            <p className="mt-8 text-heading text-balance">
              {education.degree}, specializing in {education.specialization}
            </p>
            <p className="mt-3 text-fg-2">
              {education.institution}, {education.place}
            </p>
            <p className="mt-1 text-fg-3 tnum">
              {education.start} to {education.end}
              {education.grade ? `, ${education.grade}` : ""}
            </p>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-title">Certifications</h2>
            <ul className="mt-8">
              {certifications.map((item) => (
                <li key={item.name} className="grid gap-x-8 gap-y-1 border-t border-line py-5 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div>
                    <h3 className="text-balance">{item.name}</h3>
                    <p className="mt-1 text-[0.9375rem] text-fg-2">
                      {item.issuer}
                      {item.detail ? `. ${item.detail}.` : ""}
                    </p>
                  </div>
                  <p className="flex items-baseline gap-5 text-[0.9375rem] text-fg-3 sm:flex-col sm:items-end sm:gap-1">
                    {item.date ? <time dateTime={item.date}>{formatMonth(item.date)}</time> : null}
                    {item.verifyUrl ? (
                      <a href={item.verifyUrl} className="go text-fg" data-out aria-label={`View certificate: ${item.name}`}>
                        View certificate <ArrowUpRight size={15} aria-hidden="true" />
                      </a>
                    ) : null}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
