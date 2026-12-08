// Insights articles, part A. Bodies use a minimal format: "## " starts a
// heading, "- " a list item, blank lines separate paragraphs.

export const ARTICLES_A = [
  {
    slug: 'website-vs-business-system',
    title: 'Why a website is not the same as a business system',
    description: 'A website helps people find and understand your business. A business system helps you run it. Knowing the difference prevents expensive mismatches.',
    category: 'Foundations',
    related: ['when-does-a-business-need-an-application', 'why-business-systems-become-disconnected', 'website-vs-web-application'],
    body: `Many businesses ask for "a website" when what they need is something else entirely. It is an understandable mix-up: both live on the internet and both are built with similar tools. But they do different jobs, and choosing the wrong one can cost time and money.

## What a website does
A website is mainly for people outside the business. It explains what you offer, builds confidence and gives visitors a way to take the next step — call, enquire, book or buy. Its success is measured by whether the right people understand you and act.

## What a business system does
A business system is mainly for people inside the business. It records and organises the work: customers, orders, bookings, jobs, stock, staff and reports. Its success is measured by whether the business runs more smoothly and whether you can see what is happening.

## Where they meet
The two often connect. An enquiry form on a website can create a record in a system. An online store is a customer-facing website and an order system at the same time. That connection is where much of the value lies, because information entered once can travel where it is needed.

## A practical test
Ask who the main user is and what they need to do.
- If the main user is a potential customer who needs to understand and contact you, you need a website.
- If the main users are your team, who need to manage information and work, you need a system.
- If customers need to sign in and do things themselves, you may need an application.

## Why it matters
A beautiful website will not fix disorganised operations, and a powerful internal system will not attract customers on its own. Naming the actual problem first — discovery, operations or both — leads to a solution that fits, and a budget spent where it makes a difference.`,
  },
  {
    slug: 'when-does-a-business-need-an-application',
    title: 'When does a business need an application?',
    description: 'Applications make sense when people need to sign in and do things, not just read. Here are the signals that a website is no longer enough.',
    category: 'Foundations',
    related: ['website-vs-web-application', 'website-vs-business-system', 'when-automation-makes-commercial-sense'],
    body: `Not every business needs an application, and building one too early can be an expensive detour. But there are clear signals that a website alone has stopped being enough.

## The core difference
A website presents information. An application lets people act on information that belongs to them: their bookings, their orders, their account, their tasks. If the interaction is the product, you are in application territory.

## Signals worth paying attention to
- Customers repeatedly ask for information that only you can look up, such as the status of a request or an account balance.
- The same request is handled by several people passing messages and spreadsheets between them.
- Staff need a dedicated tool to do their work, especially on the move.
- Different people need to see different things, so access must depend on who they are.
- You are considering a membership, subscription or portal model.

## Questions to ask before building
Who will use it, and how often? What must they be able to do on their own? What information does it need to read or change, and where does that information live today? What happens if it is unavailable for an hour?

## Web, installable or app store?
An application can run in the browser, be installed from the browser as a progressive web app, or be distributed through app stores. Browser-based applications are usually the simplest to maintain. App-store distribution adds review processes and developer fees, and is worth it when you need deep device features or store visibility.

## Start with the smallest useful version
The most reliable path is a focused first version that solves the central problem well, learns from real use, and grows from there. A clear scope at the start protects both the budget and the outcome.`,
  },
  {
    slug: 'website-vs-web-application',
    title: 'Website versus web application: what is the difference?',
    description: 'Both run in a browser, but they are built and maintained differently. A plain-language comparison with practical examples.',
    category: 'Foundations',
    related: ['when-does-a-business-need-an-application', 'website-vs-business-system', 'understanding-cloud-hosting'],
    body: `Open a browser and you could be looking at either a website or a web application. The address bar looks the same. The difference is in what you can do and what happens behind the screen.

## A website
A website is mostly the same for every visitor. A restaurant's website shows the menu, hours and location to everyone. Content changes occasionally, usually by the business.

## A web application
A web application responds to the individual user. A booking platform shows your bookings, lets you change them and remembers your preferences. Information is created and changed constantly — by users, staff and other systems.

## What changes behind the scenes
- **Accounts and access:** applications need sign-in, roles and permissions.
- **Data:** applications rely on a database that stores and protects user information.
- **Logic:** rules decide what happens when someone acts, such as preventing a double booking.
- **Testing:** more possible paths means more to test before each release.
- **Care:** applications need ongoing maintenance because they hold live data and depend on other services.

## Examples side by side
- A gym's website lists classes and prices. A gym's application lets members book classes and see their membership status.
- A school's website explains admissions. An admissions application lets parents apply, upload documents and track progress.

## Which do you need?
If your goal is to be found and understood, a website. If people need to sign in and get something done, an application. Many businesses need both, connected: the website brings people in, and the application serves them once they are customers.`,
  },
  {
    slug: 'understanding-ecommerce-infrastructure',
    title: 'Understanding e-commerce infrastructure',
    description: 'An online store is more than product pages. A look at the parts that make selling online work — and the decisions to make before choosing a platform.',
    category: 'Commerce',
    related: ['what-happens-behind-an-online-payment', 'how-apis-connect-digital-platforms', 'understanding-digital-infrastructure-costs'],
    body: `When people picture an online store, they picture product pages and a checkout button. Those are the visible parts. Behind them sits a set of components that must work together for selling online to actually save time.

## The parts of an online store
- **Catalogue:** products, variants, prices, images and descriptions, organised the way customers shop.
- **Cart and checkout:** collecting what is needed to fulfil the order, and nothing more.
- **Payments:** handled by a payment gateway, which processes the card or transfer and reports the result.
- **Orders:** a record of what was bought, by whom, and its status.
- **Stock:** availability that ideally reflects what you actually have.
- **Fulfilment:** delivery, collection or service rules, and the people who carry them out.
- **Notifications:** confirmations and updates for both customer and business.

## Decisions to make before choosing a platform
How many products do you have, and how often do they change? Do you sell in other places too, such as a physical shop or social channels, and does stock need to be shared? How will orders be delivered or collected? Which payment methods do your customers expect? Who will manage the store day to day?

## Costs that are easy to miss
Payment gateways charge transaction fees. Some platforms charge monthly subscriptions or take a percentage of sales. Courier integrations, apps and extensions can carry their own costs. A good proposal lists these separately from the build cost.

## Start with the operation, not the template
The most effective stores are designed around how the business fulfils orders. When the catalogue, checkout and order handling match the real operation, selling online removes work instead of adding a new channel to manage.`,
  },
  {
    slug: 'what-happens-behind-an-online-payment',
    title: 'What happens behind an online payment?',
    description: 'From the "Pay" button to the confirmation email: the steps, the parties involved and why your website should never handle card details itself.',
    category: 'Commerce',
    related: ['understanding-ecommerce-infrastructure', 'website-security-fundamentals', 'how-apis-connect-digital-platforms'],
    body: `A customer presses "Pay" and, a moment later, sees a confirmation. In between, several parties have exchanged information. Understanding the sequence helps you choose payment options and recognise what can go wrong.

## The parties involved
- **Your store**, which knows what is being bought and for how much.
- **The payment gateway**, a specialist provider that securely collects payment details and communicates with the financial system.
- **The banks and card networks**, which approve or decline the transaction.

## The sequence, simplified
- The customer chooses to pay, and your store creates a payment request with the amount and a reference.
- The customer enters payment details on the gateway's secure page or embedded form — not on your own server.
- The gateway asks the customer's bank to approve the payment, sometimes with an extra verification step.
- The result comes back to the gateway, which informs your store — typically through a redirect and a separate server-to-server message, often called a webhook.
- Your store marks the order as paid and sends confirmations.

## Why the server-to-server message matters
A customer might close their browser before returning to your site. If your store only trusted the browser redirect, the order could remain "unpaid" even though money moved. The gateway's direct notification is the reliable signal, and the integration must handle it correctly.

## Why your site should not handle card details
Collecting card numbers directly brings strict security obligations. Using a reputable gateway's hosted fields or payment page keeps that sensitive data away from your server, which significantly reduces risk.

## What to check when choosing a gateway
Supported payment methods, transaction fees, payout timing, refund handling, and the quality of its documentation and integration options.`,
  },
  {
    slug: 'why-business-systems-become-disconnected',
    title: 'Why business systems become disconnected',
    description: 'Nobody designs a fragmented business on purpose. It happens one sensible decision at a time. Recognising the pattern is the first step to fixing it.',
    category: 'Systems & integration',
    related: ['how-apis-connect-digital-platforms', 'how-to-digitise-manual-business-processes', 'website-vs-business-system'],
    body: `Fragmentation rarely comes from a bad decision. It comes from many reasonable ones, each made to solve the problem in front of you at the time.

## How it usually happens
A business starts with a phone and a notebook. Then a spreadsheet for customers. A messaging group for the team. A website with a contact form that sends emails. An accounting package. A booking tool someone recommended. Each tool works. Together, they do not talk.

## The symptoms
- The same information is typed into several places.
- Nobody is sure which version of a spreadsheet is current.
- Answering a simple question, such as how many orders are outstanding, takes an afternoon.
- Work depends on specific people remembering specific things.
- Customers notice the gaps when they have to repeat themselves or chase updates.

## Why it gets worse with growth
More customers, staff and channels multiply the handovers between tools. What one person could hold in their head no longer fits. Errors become more likely and harder to trace.

## What reconnecting looks like
It is rarely necessary to replace everything. Usually the work is to:
- Decide where each kind of information should live — one place of record.
- Connect tools so information moves automatically instead of being re-typed.
- Replace only the tools that genuinely cannot serve the business.
- Make the current state visible to the people who need it.

## A useful first step
Map one important process from start to finish — for example, from enquiry to paid invoice — and note every place information is written down or copied. The map usually shows exactly where the friction is.`,
  },
  {
    slug: 'how-apis-connect-digital-platforms',
    title: 'How APIs connect digital platforms',
    description: 'APIs are how software talks to other software. A plain-language guide to what they are, what they make possible and what to check before relying on one.',
    category: 'Systems & integration',
    related: ['why-business-systems-become-disconnected', 'when-automation-makes-commercial-sense', 'what-happens-behind-an-online-payment'],
    body: `If your store can check whether a payment succeeded, or your website can add an enquiry to a CRM, an API is almost certainly involved.

## What an API is
API stands for application programming interface. It is a defined way for one system to ask another for information or to ask it to do something. Think of it as a service counter with clear rules: you make a request in the expected format, and you receive a predictable answer.

## What APIs make possible
- A website form creating a contact in a CRM.
- An online store confirming payments with a gateway.
- Orders being sent to an accounting package.
- Notifications sent through a messaging or email service.
- A dashboard pulling figures from several tools into one view.

## Events and webhooks
Some integrations ask for information on a schedule. Others are triggered by events: when something happens in one system — a payment, a booking — it notifies another immediately. These notifications are often called webhooks, and they are what makes integrations feel instant.

## What to check before relying on an API
- Does the tool offer an API on the plan you use, and does it cost extra?
- Is the documentation clear and the API actively maintained?
- Are there limits on how many requests you can make?
- What happens when the other service is unavailable? Good integrations retry and log failures.
- How is access secured? Credentials must stay on the server, never in a web page.

## Integration is ongoing work
APIs change as providers update their products. An integration that works today may need adjustment later, which is one reason integrations belong in an ongoing care arrangement.`,
  },
];
