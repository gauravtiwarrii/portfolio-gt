# Deployment

How to put this site online and keep it running. The steps assume Vercel, which already hosts the current site. The last section covers other hosts.

## Before the first release

1. Read the site as a stranger would, on a phone too. The case studies, the recruiter page and the section introductions were written for you, so check that you'd say each sentence yourself.
2. Run the checks:

   ```bash
   npm install
   npm run check
   npm run test:e2e
   npm run links
   ```

3. Push to a branch, not to `main`. Vercel gives the branch its own preview address, and the live site stays as it is.
4. Set the environment variables below for both Preview and Production, then redeploy the preview.
5. Go through [After each release](#after-each-release) on the preview address.
6. Merge into `main`. That updates the live site.

If something is wrong afterwards, open the previous deployment in Vercel and choose **Instant Rollback**.

## Environment variables

Add them under **Settings → Environment Variables** in the Vercel project. All are optional. A feature without its key switches itself off and tells the visitor what to do instead.

| Variable | Turns on | Where to get it |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Correct canonical links and share images. Defaults to `https://hellogaurav.me` | Your main address, no slash at the end |
| `RESEND_API_KEY` | Sending from the contact form | [resend.com](https://resend.com), API Keys. "Sending access" is enough |
| `CONTACT_FROM` | Your own sender address | An address on a domain verified in Resend |
| `CONTACT_TO` | A different inbox. Defaults to the address in `src/data/profile.ts` | |
| `GITHUB_TOKEN` | A higher request limit and the contribution calendar | GitHub, Settings, Developer settings. A token with public read access is enough |
| `AI_API_KEY`, `AI_MODEL` | The AI assistant | Any provider with an OpenAI-compatible chat endpoint |
| `AI_BASE_URL` | A provider other than OpenAI | The address in the provider's documentation, up to and including `/v1` |
| `GROQ_API_KEY` | Groq, in place of `AI_API_KEY`. `AI_MODEL` is still needed | [console.groq.com](https://console.groq.com) |
| `ADMIN_PASSWORD` | The editor at `/admin` | Make up a long one, used nowhere else |
| `ADMIN_SESSION_SECRET` | Signing everyone out when you change it | Any long random text |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limits shared by all servers | [upstash.com](https://upstash.com), a Redis database, REST API |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | The tag that proves site ownership to AdSense | AdSense, starts with `ca-pub-` |
| `NEXT_PUBLIC_ADSENSE_SLOT_CONTENT` | Ads in articles, and the consent question | AdSense, the number of an ad unit |

Names that start with `NEXT_PUBLIC_` end up in the browser and take effect at build time. Never put a secret in one. The others stay on the server.

## Contact form

Without `CONTACT_FROM`, messages are sent from Resend's shared test address, which delivers only to the email your Resend account is registered with. To send from your own domain, add it in Resend, create the DNS records it shows you, wait for it to say verified, then set `CONTACT_FROM`:

```text
Portfolio <hello@hellogaurav.me>
```

Send yourself a message through the live form afterwards. The form says "Sent" only when Resend has accepted the message.

## Assistant

With no key, the assistant searches the site's own content, which costs nothing. With a key, each question is sent to your provider along with the facts from the site. Two limits protect your bill: 8 questions a minute and 60 a day for each visitor, with answers of at most 450 tokens. Set a spending limit with the provider as well.

Unless Upstash is connected, each server counts on its own, so the real limits are looser than those numbers.

## Domain

Choose `www.hellogaurav.me` as the primary domain in **Settings → Domains** and let `hellogaurav.me` redirect to it. Every canonical link, share image and sitemap entry uses the address in `NEXT_PUBLIC_APP_URL`, so set it to `https://www.hellogaurav.me`.

The GATE study site had this domain first. `next.config.ts` forwards its old pages to `gate.hellogaurav.me`, which means their names, such as `/faq` or `/resources`, can't be pages here.

## Articles

Commit files to `content/blogs/` and push. The editor at `/admin` works on Vercel too, but its files are read-only there, so it hands you a finished file to commit.

## After each release

- [ ] The home page loads in both themes, on a computer and a phone
- [ ] Both resumes download, with your name in the file name
- [ ] The contact form delivers a message to your inbox
- [ ] The GitHub section shows numbers. If it says live numbers are paused, add `GITHUB_TOKEN`
- [ ] `/sitemap.xml` and `/robots.txt` show your main address
- [ ] A link to a case study shows its picture in a chat app or on LinkedIn's [Post Inspector](https://www.linkedin.com/post-inspector/)
- [ ] `/admin` asks for a password

Submit `/sitemap.xml` in Google Search Console once.

Vercel Analytics and Speed Insights are built in and start on Vercel only. Switch both on in the project's settings to see the numbers.

## Security notes

- Pages send a strict Content Security Policy. If you add an outside script, image host or frame, allow it in `next.config.ts` or the browser will block it.
- The policy permits inline scripts, because the pages are static and can't carry a fresh token for each visit. No visitor input is ever placed in a page, which is what keeps that safe.
- Sign-in allows 5 attempts in 15 minutes. Changing `ADMIN_PASSWORD` ends every session.
- Contact and assistant requests are checked and limited in size and rate, and browsers can't send them from another website. Messages are never written to the logs.
- Run `npm audit` from time to time, and before each release.

## Another host

Any server with Node.js 22 or later works:

```bash
npm ci
npm run build
npm start
```

Put it behind HTTPS. Make sure your proxy sets `X-Forwarded-For` itself and doesn't pass on the visitor's version, because the rate limits rely on it. If the disk is permanent, the editor at `/admin` saves directly.
