// Insights articles, part B.

export const ARTICLES_B = [
  {
    slug: 'understanding-cloud-hosting',
    title: 'Understanding cloud hosting',
    description: 'Where does a website or application actually live? A practical explanation of hosting options, what you pay for and what to ask a provider.',
    category: 'Engineering',
    related: ['website-performance-and-core-web-vitals', 'understanding-digital-infrastructure-costs', 'website-security-fundamentals'],
    body: `Every website and application runs somewhere. "Hosting" is the general term for that somewhere, and "the cloud" describes renting it from providers rather than owning physical servers.

## Common hosting models
- **Static hosting:** pre-built pages served quickly from many locations. Ideal for most marketing websites, typically affordable and fast.
- **Managed platforms:** the provider runs servers, updates and scaling for you, and you deploy your application to them.
- **Serverless functions:** small pieces of server code that run on demand, such as processing a form, without a permanently running server.
- **Virtual servers:** more control and more responsibility, including updates and security.

## What you are paying for
Hosting costs usually depend on traffic, storage, computing time and extra services such as databases or email. Some plans are fixed monthly; others are usage-based and need monitoring to avoid surprises.

## Questions to ask a provider or developer
- Where is the data stored, and does that matter for your legal obligations?
- How are backups made, and has restoring one been tested?
- What happens during a traffic spike?
- How are updates and security patches handled, and by whom?
- Who has access to the account? The business should own its accounts.

## Ownership matters
Domains, hosting accounts and important service accounts should be registered to the business, with your developer given access. That way, you remain in control regardless of who maintains the system.

## Choosing well
The right hosting is the simplest option that meets your requirements for speed, reliability, data handling and budget. A marketing website rarely needs the infrastructure of a large application.`,
  },
  {
    slug: 'website-performance-and-core-web-vitals',
    title: 'Website performance and Core Web Vitals',
    description: 'What makes a website feel fast, how Google measures it, and the practical decisions that keep pages quick on mobile networks.',
    category: 'Engineering',
    related: ['understanding-cloud-hosting', 'website-security-fundamentals', 'website-vs-web-application'],
    body: `Speed is part of the experience. A slow page makes people wait before they can understand your offer, and on mobile data that wait costs them money as well as patience.

## What Core Web Vitals measure
Core Web Vitals are Google's measurements of real-world page experience. They currently focus on three things:
- **Largest Contentful Paint (LCP):** how quickly the main content appears.
- **Interaction to Next Paint (INP):** how quickly the page responds when someone taps or clicks.
- **Cumulative Layout Shift (CLS):** how much the layout jumps around while loading.

They are measured from real visitors where enough data exists, which is why a fast developer laptop can be misleading.

## Common causes of slow pages
- Large images that are not resized or compressed for the screen.
- Too much JavaScript, often from plugins or third-party scripts.
- Fonts and resources that block the page from appearing.
- Slow servers or hosting far from visitors.
- Embedded widgets loading before they are needed.

## Practical improvements
- Serve images in modern formats at the right size, and load them lazily below the fold.
- Load only the code a page needs, when it needs it.
- Reserve space for images and embeds so the layout does not shift.
- Use a content delivery network so files are served close to visitors.
- Audit third-party scripts and keep only those that earn their place.

## Performance is not a one-off
Every new feature, image or script affects speed. Measuring regularly, especially after changes, keeps a fast site fast.`,
  },
  {
    slug: 'website-security-fundamentals',
    title: 'Website security fundamentals',
    description: 'The basics every business website and application should get right — explained without jargon, and without promises nobody can keep.',
    category: 'Engineering',
    related: ['understanding-cloud-hosting', 'what-happens-after-a-website-launches', 'what-happens-behind-an-online-payment'],
    body: `No system can honestly be called perfectly secure. What a business can do is reduce risk sensibly and know what to do if something goes wrong.

## Foundations
- **HTTPS everywhere:** information between visitors and your site is encrypted.
- **Updates:** software, plugins and dependencies are kept current, because many attacks target known, already-fixed weaknesses.
- **Strong access control:** unique accounts, strong passwords, multi-factor authentication for administrative access, and access removed when people leave.
- **Least privilege:** each person and system gets only the access it needs.
- **Secrets on the server:** passwords and keys for other services never appear in web pages or public code.

## Forms and user input
Anything a visitor can type is treated as untrusted. Forms validate input, protect against automated spam, and limit how often they can be submitted. Applications check permissions on the server for every request, not only in the interface.

## Data you hold
Collect only what you need, store it securely, and know who can access it. Personal information carries legal obligations; in South Africa, the Protection of Personal Information Act (POPIA) sets them out.

## Backups and recovery
Regular backups, stored separately and tested by actually restoring them, turn a potential disaster into an inconvenience.

## Monitoring
Monitoring and logging help you notice unusual behaviour, failures or downtime early, ideally before customers do.

## Security is maintenance
Most security work happens after launch: updates, reviews and responding to new information. That is why it belongs in an ongoing care plan rather than a one-time checklist.`,
  },
  {
    slug: 'how-to-digitise-manual-business-processes',
    title: 'How to digitise manual business processes',
    description: 'A practical approach to moving paper forms, message threads and manual follow-ups into structured digital workflows — without disrupting the business.',
    category: 'Systems & integration',
    related: ['when-automation-makes-commercial-sense', 'why-business-systems-become-disconnected', 'how-apis-connect-digital-platforms'],
    body: `Digitising a process is not about replacing paper with a screen. It is about capturing information once, routing it to the right people, and keeping a reliable record.

## Choose the right process first
Good candidates are processes that are repeated often, involve several people, and suffer from lost information or delays: applications, job cards, approvals, inspections, requests and onboarding.

## Map the process as it really runs
Write down every step, who does it, what information is used and where it goes. Include the workarounds people use when the official process does not work. These usually reveal what the digital version must handle.

## Design the digital workflow
- **Capture:** a structured form that collects the right information the first time, with validation.
- **Route:** rules that send it to whoever must act next, in order.
- **Notify:** automatic alerts instead of chasing.
- **Record:** a searchable history of every submission and decision.
- **Report:** a view of what is outstanding and where it is stuck.

## Introduce it carefully
Start with one process and a small group of users. Run it alongside the old method briefly if the risk warrants it. Gather feedback, adjust, then expand. Training matters as much as software.

## Measure what changed
Compare before and after using measures that matter to the business: time from request to completion, number of follow-ups, missing information. Use your own numbers rather than general claims.

## Keep it simple
The best digital process is often simpler than the paper one it replaces, because it removes steps that only existed to move information between people.`,
  },
  {
    slug: 'when-automation-makes-commercial-sense',
    title: 'When automation makes commercial sense',
    description: 'Automation saves time when it targets the right work. A practical way to decide what to automate — and what to leave alone.',
    category: 'Systems & integration',
    related: ['how-to-digitise-manual-business-processes', 'how-apis-connect-digital-platforms', 'understanding-digital-infrastructure-costs'],
    body: `Automation is appealing because it promises work that does itself. It delivers when the work is repetitive, rule-based and frequent. Applied elsewhere, it can add complexity without saving much.

## Good candidates for automation
- Tasks that follow clear rules, such as sending a confirmation when an order is paid.
- Information copied between tools, such as enquiries entered into a CRM.
- Reminders and follow-ups that are often forgotten.
- Routine reports compiled from the same sources each week.

## Poor candidates
- Decisions that need judgement, context or a personal touch.
- Processes that are still changing frequently.
- Rare tasks, where building the automation costs more than doing the work.
- Processes that are broken: automating a broken process makes the problems happen faster.

## A simple way to evaluate
Estimate how often the task happens, how long it takes each time, and what an error costs. Compare that with the cost of building and maintaining the automation, including subscription fees for any tools involved. Use your own figures; the answer differs for every business.

## Design for failure
Automations depend on other systems, and those systems sometimes fail or change. Good automations log what they do, alert someone when they fail, and avoid creating duplicates when retried.

## Keep people informed
The team should know what is automated and what is not. Clear ownership prevents both double work and the assumption that "the system handles it" when it does not.`,
  },
  {
    slug: 'what-happens-after-a-website-launches',
    title: 'What happens after a website launches?',
    description: 'Launch day is the start of a website\'s working life. What needs attention afterwards, and how to plan for it.',
    category: 'Operations & care',
    related: ['website-security-fundamentals', 'understanding-digital-infrastructure-costs', 'website-performance-and-core-web-vitals'],
    body: `After launch, a website starts doing its real job: being found, read and used. It also starts ageing. Software is updated, browsers change and the business evolves. Planning for this avoids the slow decline of a site nobody looks after.

## In the first weeks
- Confirm forms, notifications and integrations work with real enquiries.
- Check search engines can find and index the pages.
- Review how people actually use the site, and where they leave.
- Collect feedback from customers and the team.

## Ongoing technical needs
- **Updates** to software, plugins and dependencies.
- **Security attention**, including access reviews.
- **Backups**, with restores tested.
- **Monitoring** of availability and performance.
- **Renewals** of the domain, hosting and certificates.

## Ongoing business needs
- Content updates as services, prices and people change.
- New pages or features as the business grows.
- Improvements based on what visitors actually do.

## Who is responsible?
Decide this before launch. Some businesses update content themselves and use a care plan for technical work. Others prefer a single arrangement that covers both. Either works, as long as responsibilities are written down.

## What a care plan should define
What is included, how requests are made, how quickly they are handled, what falls outside the plan, and what it costs each month. Clarity here prevents both neglect and surprise invoices.`,
  },
  {
    slug: 'understanding-digital-infrastructure-costs',
    title: 'Understanding digital infrastructure costs',
    description: 'Development fees, hosting, domains, subscriptions and care: what each cost is for, when it recurs, and how to read a proposal.',
    category: 'Operations & care',
    related: ['what-happens-after-a-website-launches', 'understanding-cloud-hosting', 'understanding-ecommerce-infrastructure'],
    body: `The cost of a digital product is not a single number. Some costs are paid once, others recur, and some are charged by third parties rather than your developer. Understanding the structure makes proposals easier to compare.

## Once-off costs
- **Discovery and planning:** understanding requirements and defining scope.
- **Design and development:** building the website, application or system.
- **Content work:** writing, migrating or preparing content, if included.
- **Setup:** configuring hosting, domains, integrations and accounts.

## Recurring costs
- **Hosting and infrastructure:** where the product runs; fixed or usage-based.
- **Domain registration:** usually renewed annually with a registrar.
- **Third-party subscriptions:** email services, software licences, plugins or platform fees.
- **Transaction fees:** charged by payment gateways on each payment.
- **Ongoing care:** maintenance, updates, monitoring and support under an agreed plan.

## What drives development cost
Scope, complexity, functionality, integrations, content requirements, infrastructure requirements, the delivery timeline and the level of support afterwards. Two projects that look similar on the surface can differ significantly underneath.

## How to read a proposal
- Is the scope specific about what is and is not included?
- Are once-off and recurring costs listed separately?
- Which third-party costs will you pay directly?
- What happens if requirements change during the project?
- Who will own the accounts, code and content?

## Avoiding surprises
Ask for recurring costs to be estimated for the first year. Make sure important accounts are registered to the business. And treat ongoing care as part of the budget, not an afterthought.`,
  },
];
