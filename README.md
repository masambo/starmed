# Star Medical Services

Static HTML/CSS website with TypeScript interactions and Vercel serverless email forms. Official website: https://starmednamibia.com.

## Local development

Run `npm install`, `npm run build`, then `npm run dev`. The local static server previews the pages; form delivery requires the Vercel runtime and `RESEND_API_KEY`.

Run `npm test` for enquiry validation, recipient routing and delivery error tests. These tests mock Resend and do not send email.

## Pages and enquiries

- `/`: homepage with the expanded Our Services section and one shared Appointments & Enquiries form at `#contact`.
- `/occupational-medicine`: Occupational Medicine & Corporate Wellness information.
- `/uluntu-medicare`: N$250 pay-per-consult care information.
- `/aesthetic-medicine`: aesthetic treatment information. No branch is specified, as requested.

All service enquiry and booking buttons lead to the shared homepage form. The `enquiry` query parameter preselects `appointment`, `corporate`, `uluntu` or `aesthetic`; visitors can change the selection in the form. Only applicable appointment or company fields are shown and submitted.

The shared form uses `/api/submit-enquiry`. All requests go to `info@starmednamibia.com` with a subject identifying the request type. Email is sent from the existing verified-sender identity `forms@forms.starmednamibia.com`; keep that domain verified in Resend and configure `RESEND_API_KEY` in Vercel. A successful submission means Resend accepted the email, not that a booking is confirmed. The legacy appointment endpoint remains available for cached pages and uses the same recipient.

The old subscription application endpoint returns HTTP 410. The old application PDF URL redirects to the shared homepage form with Uluntu selected. The original PDF remains in the repository as an existing asset, but is no longer linked from the website.

Vercel uses clean URLs and runs `npm run build` to generate `dist/`. `_redirects` includes the static routes for Netlify; email APIs require the Vercel runtime.

Generated aesthetic assets and their prompts are documented in `images/GENERATED-ASSETS.md`. All assets used by the pages are stored locally.

## Visual design

The homepage and service pages share `css/editorial.css`: the existing blue and green identity, Playfair Display headings, DM Sans body text, generous spacing and restrained motion. The homepage contains all six services with coordinated AI photographs. The original team and founder photographs remain in use; the team image has an optimised WebP copy.

The facilities gallery and random image shuffler have been removed. Locations use an accessible branch accordion with an enhanced photograph for each practice, plus addresses, telephone links and map directions. Without JavaScript, each branch's contact details still open normally. The founder's longer story, medical aid information and Uluntu FAQs use native expandable details.

`ts/main.ts` handles the mobile navigation, clinic photo selection and image reveals. Animations respect reduced-motion settings, and page content stays visible without JavaScript. The enquiry backend, recipient routing and consent requirements are unchanged.

A floating WhatsApp contact button is available on all four pages and links to the original practice number, +264 81 214 9941. It works without JavaScript and includes keyboard focus, a hover/focus label and mobile safe-area spacing.
