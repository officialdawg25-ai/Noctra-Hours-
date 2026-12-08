// The seven Noctra Hours capabilities: the homepage rail, the /services page
// and their detail screens all read from here.
//
// Pricing: Noctra Hours publishes two starting prices — website projects from
// R3,500 and website care from R250 per month. No package or tier prices are
// assigned here, and nothing else is given a price: it is quoted on scope.

export const PRICE_NOTE = 'Starting prices are indicative, not binding offers. Project development fees are separate from recurring costs: domain registration, hosting, third-party subscriptions, payment processing fees and ongoing care are listed separately in your proposal.';

const QUOTE = {
  label: 'Quoted on scope',
  amount: null,
  detail: 'Priced on scope, complexity, functionality, integrations, content, infrastructure and timeline. You receive a written proposal with deliverables, milestones and costs before any work begins.',
};

export const QUOTE_STEPS = [
  'Tell us about the business and the problem — you do not need to know the technical solution.',
  'We review the requirement and, where needed, ask a few clarifying questions.',
  'You receive a written proposal: scope, deliverables, timeline, once-off and recurring costs.',
];

export const ENGAGEMENT = [
  ['Discovery', 'We understand the business, its goals, users and constraints.'],
  ['Proposal', 'Scope, deliverables, milestones and price are agreed in writing.'],
  ['Design & build', 'The solution is designed, developed and reviewed with you.'],
  ['Testing & launch', 'Functionality, responsiveness and reliability are checked before release.'],
  ['Care', 'Optional ongoing support under a defined monthly agreement.'],
];

// contactService must be one of the enquiry form's project types.
export const CAPABILITIES = [
  {
    id: 'website-development',
    title: 'Website development',
    kicker: 'The digital front door',
    problem: 'Customers cannot quickly tell what you do, trust you, or see how to take the next step.',
    summary: 'A credible, accessible website that explains your offering and makes it easy for customers to act.',
    why: 'A website is the digital front door to a business. It is often the first place a customer decides whether you are credible, whether you can help them and how to get in touch. A clear one shortens that decision; an unclear one loses it quietly.',
    who: 'Businesses that need a complete online presence, a site that reflects what they have grown into, or a focused page for a campaign or service.',
    visual: 'web',
    contactService: 'Website development',
    builds: ['Business and corporate websites', 'Service-based websites', 'Landing pages', 'Content-managed websites', 'Responsive interfaces for phone, tablet and desktop', 'Search-engine-ready foundations', 'Analytics and conversion integrations, where scoped'],
    how: ['We map what customers need to know and the action you want them to take.', 'Pages are structured around your services, not a template.', 'The site is built to load quickly, read well on any device and be found by search engines.', 'Enquiries route to you through a working form or contact path.'],
    receive: ['An agreed sitemap and scope before work begins', 'Interface design and development', 'Responsive and cross-browser testing', 'Search-engine foundations: titles, descriptions, structure', 'Launch, plus a handover of how to request changes'],
    scope: ['Number of pages and how much content needs writing or migrating', 'Whether you need to edit content yourself (a content-managed site)', 'Forms, booking or analytics integrations', 'Domain and hosting are separate recurring costs'],
    pricing: { label: 'Website projects', amount: 'From R3,500', detail: 'Website projects may start from R3,500, subject to requirements and final quotation. Larger or more complex websites are quoted on scope.' },
  },
  {
    id: 'ecommerce',
    title: 'E-commerce development',
    kicker: 'Selling online',
    problem: 'Selling through messages, manual payments and stock lists kept in different places does not scale.',
    summary: 'A structured online shopping experience — from product discovery to checkout and order handling.',
    why: 'When orders arrive through chats and payments are confirmed by screenshot, every sale costs time and mistakes become likely. A proper store lets customers browse, buy and pay on their own, while orders arrive in one place.',
    who: 'Businesses that sell products — or bookable services — and want customers to complete purchases without back-and-forth.',
    visual: 'commerce',
    contactService: 'E-commerce development',
    builds: ['Product catalogues and collections', 'Shopping experiences and product search', 'Shopping carts and checkout', 'Payment gateway integrations', 'Order management', 'Product and inventory workflows', 'Customer order notifications'],
    how: ['Customers browse a catalogue built around how they actually shop.', 'The cart and checkout collect what is needed to fulfil the order — nothing more.', 'Payment is processed by a third-party gateway; the store records the result.', 'You and the customer are notified, and the order appears where your team manages it.'],
    receive: ['Store structure and catalogue setup', 'Checkout and payment gateway configuration', 'Order notification emails', 'Testing of the full purchase journey', 'Training on managing products and orders'],
    scope: ['Payment gateway choice — gateways charge their own transaction fees', 'Number of products, variants and how stock is tracked', 'Delivery, collection and fulfilment rules', 'Integration with existing stock or accounting tools'],
    pricing: QUOTE,
  },
  {
    id: 'digital-systems',
    title: 'Digital systems',
    kicker: 'Operations, organised',
    problem: 'Information lives in spreadsheets, notebooks and inboxes, so the business is hard to run and harder to see.',
    summary: 'Purpose-built systems for managing internal operations, information and the work your team does every day.',
    why: 'Most businesses outgrow their spreadsheets gradually. A system designed around how the business actually operates reduces unnecessary manual administration and gives you a clearer view of what is happening.',
    who: 'Businesses with repeated internal processes — bookings, orders, jobs, clients or staff — that have become difficult to manage by hand.',
    visual: 'systems',
    contactService: 'Digital systems',
    builds: ['Business management systems', 'Administrative and staff portals', 'Customer management workflows', 'Booking systems', 'Order management', 'Reporting interfaces', 'Workflow automation', 'Database-backed applications'],
    how: ['We map the process as it really runs today, including the workarounds.', 'Information is structured in a database, with the right people able to see and change the right things.', 'Repeated steps are simplified or automated.', 'Reports show the state of the business without compiling it by hand.'],
    receive: ['A documented process map and agreed scope', 'The system, with user roles and access control', 'Data migration from existing sheets, where scoped', 'Testing with your real workflows', 'Training and a handover document'],
    scope: ['How many processes, users and roles are involved', 'Existing data to migrate and how clean it is', 'Integrations with tools you already use', 'Hosting and database costs depend on usage'],
    pricing: QUOTE,
  },
  {
    id: 'application-development',
    title: 'Application development',
    kicker: 'Beyond a website',
    problem: 'Your customers or staff need to log in, do things and see information specific to them — a website alone cannot do that.',
    summary: 'Web and mobile applications with accounts, roles and functionality built around a specific job.',
    why: 'A website mostly presents information. An application lets people do things: sign in, manage their account, submit and track requests, or carry out their work. When the interaction is the product, you need an application.',
    example: [
      ['Website', 'A gym publishes its classes, prices and location so people can find it and get in touch.'],
      ['Application', 'Members sign in, book a class, see their membership status and receive reminders — and staff manage attendance.'],
    ],
    who: 'Businesses that need customer portals, staff tools, membership platforms or a product that people use rather than read.',
    visual: 'apps',
    contactService: 'Application development',
    builds: ['Web applications', 'Customer portals', 'Staff applications', 'Membership platforms', 'Account-based experiences', 'Mobile applications', 'Role-based interfaces', 'API integrations'],
    how: ['Users sign in securely; what they see depends on their role.', 'Screens are designed around the tasks people come to complete.', 'The application talks to a database and, where needed, to other systems through APIs.', 'It is tested on the devices and browsers your users actually have.'],
    receive: ['User journeys and screen designs agreed before build', 'The application, with authentication and roles', 'An administrative interface where needed', 'Testing across devices', 'Deployment and handover documentation'],
    scope: ['Web application, installable web app or app-store mobile app — each has different costs', 'Number of user types, screens and integrations', 'Data sensitivity and the protection it requires', 'Hosting, app-store developer fees and third-party services are recurring costs'],
    pricing: QUOTE,
  },
  {
    id: 'process-digitisation',
    title: 'Business process digitisation',
    kicker: 'From paper to workflow',
    problem: 'Repetitive tasks run on paper, messages and memory, so things get lost, delayed or done twice.',
    summary: 'Turning manual processes into structured digital workflows — forms, approvals, notifications and records.',
    why: 'A process that depends on someone remembering is fragile. Moving it into a structured workflow captures information once, routes it to the right person and keeps a record, without changing what the business does.',
    who: 'Businesses that rely on paper forms, message threads or manual follow-ups for applications, approvals, job cards, inspections or requests.',
    visual: 'process',
    contactService: 'Business process digitisation',
    builds: ['Digital forms', 'Structured workflows', 'Automated notifications', 'Data capture', 'Approval processes', 'Operational integrations', 'Digital record management'],
    how: ['Information is captured once, in a structured digital form.', 'The workflow routes it to whoever needs to act, in order.', 'People are notified automatically instead of being chased.', 'Every step is recorded, so status and history are visible.'],
    receive: ['A map of the current and proposed process', 'The digital forms and workflow', 'Notification and approval rules', 'A searchable record of submissions', 'Training for the people who use it'],
    scope: ['How many processes are being digitised', 'Approval steps and who is involved', 'Where the records must end up', 'Whether paper records need to be captured digitally'],
    pricing: QUOTE,
  },
  {
    id: 'systems-integration',
    title: 'Systems integration & automation',
    kicker: 'Tools that talk',
    problem: 'Your tools do not talk to each other, so people copy the same information between them by hand.',
    summary: 'Connecting the tools you already use so information moves between them reliably.',
    why: 'Integration connects existing business tools rather than replacing everything. When the website, payments, messaging and records share information automatically, re-typing disappears and mistakes become less likely.',
    who: 'Businesses already using several tools — a website, a payment provider, a CRM, accounting software or messaging — that operate in isolation.',
    visual: 'integrate',
    contactService: 'Systems integration & automation',
    builds: ['API integrations', 'Payment integrations', 'Messaging integrations', 'CRM integrations', 'Website-to-system connections', 'Workflow automation', 'Data synchronisation, where the tools support it'],
    how: ['We identify which information should move between which tools, and when.', 'Connections use each tool\'s official interface (API) where one exists.', 'Automations run on events — a new order, a form submission, a payment.', 'Failures are logged, so problems are noticed rather than silently lost.'],
    receive: ['An integration map of your tools and data flows', 'The configured integrations and automations', 'Error handling and logging', 'Documentation of what runs, and when', 'Testing with real-world scenarios'],
    scope: ['Whether each tool offers an API, and on which plan', 'Volume and frequency of the data moving', 'Some tools charge for API access or automation usage', 'Changes made by third-party providers can require maintenance'],
    pricing: QUOTE,
  },
  {
    id: 'ongoing-care',
    title: 'Ongoing care & infrastructure support',
    kicker: 'After launch',
    problem: 'After launch, nobody is looking after updates, security, backups or the small changes the business keeps needing.',
    summary: 'Maintenance, monitoring, support and continuous improvement under an agreed plan.',
    why: 'Launching a digital product is not the end of its lifecycle. Software needs updates, infrastructure needs attention and businesses change. Care keeps what you have built reliable and evolving with you.',
    who: 'Any business with a website, store, system or application in daily use — whether or not we built it, subject to an assessment.',
    visual: 'care',
    contactService: 'Ongoing care',
    builds: ['Maintenance', 'Security updates', 'Performance monitoring', 'Technical support', 'Backups, where applicable', 'Bug fixes', 'Infrastructure management', 'Continuous improvements under an agreed plan'],
    how: ['We agree what is covered and how requests are made.', 'Updates and checks are carried out on a regular schedule.', 'Issues you report are handled within the agreed arrangement.', 'Improvements are planned with you, not done ad hoc.'],
    receive: ['A written care agreement with defined inclusions', 'Scheduled maintenance and updates', 'Monitoring and backups where the plan includes them', 'A clear way to request help', 'Periodic recommendations'],
    scope: ['What is being cared for and how complex it is', 'How much change and support time you need each month', 'Hosting, domains and licences are billed separately', 'Work outside the agreed plan is quoted separately'],
    pricing: { label: 'Monthly care', amount: 'From R250 / month', detail: 'Care plans may start from R250 per month, depending on what is being maintained and the support required.' },
  },
];

export const capabilityById = id => CAPABILITIES.find(c => c.id === id);
