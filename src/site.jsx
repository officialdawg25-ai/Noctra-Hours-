import React, { useEffect, useRef, useState } from 'react';
import './scroll/scrollStory.css';
import Splash, { shouldShowSplash } from './brand/HandIntro.jsx';
import { useSmoothScroll } from './scroll/smoothScroll.js';
import CmsServices from './pages/CmsServices.jsx';
import DescentHero from './home/descent/DescentHero.jsx';
import OceanIntention from './home/OceanIntention.jsx';
import LandingSequence from './home/landing/LandingSequence.jsx';
import CapabilityRail from './home/CapabilityRail.jsx';
import IdeaCTA from './home/IdeaCTA.jsx';
import Reality from './home/story/Reality.jsx';
import Opportunity from './home/story/Opportunity.jsx';
import ConnectedInfrastructure from './home/story/ConnectedInfrastructure.jsx';
import IndustryExplorer from './home/story/IndustryExplorer.jsx';
import ProcessJourney from './home/story/ProcessJourney.jsx';
import Ecosystem from './home/story/Ecosystem.jsx';
import Principles from './home/story/Principles.jsx';
import BeyondLaunch from './home/story/BeyondLaunch.jsx';
import './home/story/story.css';
import { InsightsIndex, ArticlePage, InsightsPreview } from './insights/Insights.jsx';
import { articleBySlug } from './insights/articles.js';
import { SiteHeader, SiteFooter, navFromCms } from './layout/Chrome.jsx';
import ContactPage from './pages/ContactPage.jsx';

const services = [
  {n:'01',title:'Web development',desc:'Professional websites and digital experiences built around the way your business works.',href:'/services/web-development',tag:'DIGITAL PRESENCE'},
  {n:'02',title:'E-commerce',desc:'Thoughtful online stores, product catalogues and commerce infrastructure designed to convert.',href:'/services/ecommerce',tag:'DIGITAL COMMERCE'},
  {n:'03',title:'Digital systems',desc:'Custom applications, portals and connected workflows that make complex operations simpler.',href:'/services/digital-systems',tag:'BUSINESS SYSTEMS'},
  {n:'04',title:'Website care',desc:'Ongoing maintenance, security attention and technical support beyond launch day.',href:'/services/website-care',tag:'CONTINUOUS CARE'}
];
const process = [
  ['01','Discovery','Understanding the business, its goals, challenges, users and requirements.'],
  ['02','Strategy & architecture','Determining the appropriate solution, architecture, technologies and scope.'],
  ['03','Design','Creating the experience, interfaces and interaction systems.'],
  ['04','Engineering','Developing the actual website, application or digital system.'],
  ['05','Testing & QA','Verifying functionality, responsiveness, reliability and security.'],
  ['06','Launch','Deploying the completed solution and handing it over.'],
  ['07','Evolution & care','Supporting, maintaining and improving the solution over time under an agreed plan.']
];
const pages = {
'/services/web-development':{eyebrow:'CAPABILITY / 01',title:'Websites engineered around your business.',intro:'A considered digital presence should do more than look good. It should explain your value, build confidence and make the next step obvious.',body:'We plan and build responsive websites around your customers, your services and the outcomes your business needs.',items:['Business and corporate websites','Landing pages and campaign pages','Professional portfolios','Website redesigns','Responsive web experiences'],faqs:[['What is included in a business website?','Scope is agreed before work begins and may include discovery, structure, interface design, development, responsive testing, SEO foundations and launch support.'],['Can you redesign an existing website?','Yes. We first review the existing site, content, platform and goals before recommending a practical redesign approach.']]},
'/services/ecommerce':{eyebrow:'CAPABILITY / 02',title:'Build your digital storefront.',intro:'Create a clearer path from product discovery to checkout with an online store designed around your catalogue and operations.',body:'We develop commerce experiences with considered product presentation, checkout journeys and the operational foundations needed to manage orders.',items:['Online store development','Product catalogues and collections','Shopping cart and checkout','Payment gateway integration','Order management and customer accounts','Transactional email integration'],faqs:[['Can you integrate online payments?','Payment integration depends on the selected provider, merchant eligibility, onboarding, account approval and successful sandbox and production testing.'],['Are payment fees included?','No. Gateway, transaction, hosting, domain and third-party service fees are separate unless explicitly included in a written proposal.']]},
'/services/digital-systems':{eyebrow:'CAPABILITY / 03',title:'Turn complex processes into connected systems.',intro:'When spreadsheets and disconnected tools become a constraint, a purpose-built system can create a more coherent way to work.',body:'We scope and develop practical digital tools that connect information, people and business workflows without adding unnecessary complexity.',items:['Booking and appointment systems','Customer and employee portals','Custom dashboards','Business management applications','Workflow automation','Database-driven applications'],faqs:[['Do all projects need a database?','No. We choose architecture based on the actual requirements, data sensitivity, integrations and operational needs.'],['Can you connect existing services?','Where APIs and permissions allow, integrations can connect existing systems. Feasibility is assessed during discovery.']]},
'/services/website-care':{eyebrow:'CAPABILITY / 04',title:'Your digital presence deserves continuous attention.',intro:'A launch is a milestone, not the end of the work. Keep your website maintained, monitored and aligned with your business.',body:'Website care is provided under a defined monthly agreement with clear limits, responsibilities and escalation paths.',items:['Software and dependency updates','Security and availability checks','Backup and recovery planning','Performance reviews','Content updates within agreed limits','Technical support','Hosting and deployment management where contracted'],faqs:[['Does website care include unlimited changes?','No. Each plan has agreed support hours, update limits and response expectations. Larger changes are quoted separately.'],['Can you maintain a site built by another provider?','Usually, after a technical review of the platform, hosting, codebase, access and current condition.']]}
};
import { routeMeta } from './seo/meta.js';
const A = ({href,children,className=''}) => <a className={className} href={href}>{children}</a>;
function Label({children}){return <div className="eyebrow"><span></span>{children}</div>}
function CTA(){return <section className="cta"><Label>YOUR NEXT DIGITAL PROJECT STARTS HERE</Label><h2>Let's build what your business needs next<span>.</span></h2><p>Tell us about your business, what you're trying to achieve and where technology could make a difference.</p><A href="/contact" className="button">Start a project <span>↗</span></A></section>}
const workTypes = [
  {n:'01',kind:'WEB PRESENCE',title:'Business websites',desc:'Multi-page websites that explain what a business does, establish credibility and make it easy for customers to take the next step.',features:['Corporate and company websites','Service and professional websites','About, services and contact pages'],fit:'For businesses that need a complete, credible online presence.',visual:'business'},
  {n:'02',kind:'CAMPAIGN EXPERIENCE',title:'Landing pages',desc:'Focused pages built around one clear objective: generate an enquiry, introduce an offer, launch a product or collect registrations.',features:['Lead-generation pages','Product and campaign launches','Event and registration pages'],fit:'For campaigns, individual offers and measurable conversion journeys.',visual:'landing'},
  {n:'03',kind:'DIGITAL COMMERCE',title:'E-commerce platforms',desc:'Online stores that connect product discovery with cart, checkout, payment and order-management experiences.',features:['Product catalogues and collections','Cart and checkout journeys','Payment and order integrations'],fit:'For businesses selling products or services online.',visual:'commerce'},
  {n:'04',kind:'BUSINESS INFRASTRUCTURE',title:'Business systems',desc:'Purpose-built tools that organise information, automate repeatable work and give teams a clearer view of operations.',features:['Booking and management systems','Operational dashboards','Workflow and database applications'],fit:'For businesses replacing disconnected tools or manual processes.',visual:'systems'},
  {n:'05',kind:'INTERACTIVE SOFTWARE',title:'Web applications',desc:'Interactive browser-based software with user accounts, role-based access, portals and application-specific functionality.',features:['Customer and employee portals','Member platforms and SaaS products','Role-based application interfaces'],fit:'For products and services that need more than a conventional website.',visual:'apps'},
  {n:'06',kind:'MOBILE-FIRST EXPERIENCES',title:'Progressive web & Android apps',desc:'Mobile-first experiences that can be installed and used like an app, with Android APK packaging considered where the project requires it.',features:['Installable progressive web apps','Responsive app-like interfaces','Android packaging and device testing where scoped'],fit:'For businesses that want an app-style mobile experience without assuming a native build is always necessary.',visual:'mobile'}
];
function WorkVisual({type}){return <div className={'work-visual work-visual-'+type.visual} aria-hidden="true"><div className="wv-browser"><div className="wv-top"><i/><i/><i/><span>NOCTRA / DIGITAL STUDY</span></div>{type.visual==='business'&&<div className="wv-business"><small>STUDIO / BUSINESS</small><b>Make your<br/>next move.</b><i/><i/><div><span/> <span/> <span/></div></div>}{type.visual==='landing'&&<div className="wv-landing"><small>CAMPAIGN / 01</small><b>One clear<br/>next step.</b><p>Focused message. Clear action.</p><span>GET STARTED ↗</span></div>}{type.visual==='commerce'&&<div className="wv-commerce"><div className="wv-product-art"/><div><small>COLLECTION / 01</small><b>Everyday<br/>essentials.</b><span>VIEW COLLECTION ↗</span></div><div className="wv-product-row"><i/><i/><i/></div></div>}{type.visual==='systems'&&<div className="wv-dashboard"><aside><b>N.</b><i/><i/><i/><i/></aside><div><small>OVERVIEW / OPERATIONS</small><b>Good morning.</b><div className="wv-metrics"><i/><i/><i/></div><div className="wv-chart"><i/><i/><i/><i/><i/><i/><i/></div></div></div>}{type.visual==='apps'&&<div className="wv-app"><aside><b>WORKSPACE</b><i/><i/><i/></aside><div><small>MEMBER PORTAL</small><b>Your workspace.</b><div className="wv-app-panels"><i/><i/><i/></div></div></div>}{type.visual==='mobile'&&<div className="wv-devices"><div className="wv-phone"><i/><b>Made<br/>to move.</b><span>OPEN APP ↗</span></div><div className="wv-install"><small>INSTALL EXPERIENCE</small><b>Available<br/>on your device.</b><i/><i/></div></div>}</div><span className="work-visual-caption">INTERFACE DIRECTION / CONCEPT</span></div>}
function WorkCatalogue({compact=false}){const viewportRef=useRef(null);const firstSetRef=useRef(null);const pauseUntilRef=useRef(0);const [paused,setPaused]=useState(false);const [position,setPosition]=useState(0);useEffect(()=>{const viewport=viewportRef.current;const firstSet=firstSetRef.current;if(!viewport||!firstSet)return;let frame=0;let previous=0;let currentStep=-1;let reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;const motionQuery=window.matchMedia('(prefers-reduced-motion: reduce)');const onMotion=event=>{reduced=event.matches};motionQuery.addEventListener?.('change',onMotion);const tick=now=>{if(previous===0)previous=now;const elapsed=Math.min(now-previous,40);previous=now;if(!reduced&&!paused&&window.innerWidth>640&&now>pauseUntilRef.current){viewport.scrollLeft+=elapsed*.018;const loopWidth=firstSet.scrollWidth;if(loopWidth>0&&viewport.scrollLeft>=loopWidth)viewport.scrollLeft-=loopWidth;const step=Math.min(5,Math.floor((viewport.scrollLeft%loopWidth)/(loopWidth/6)));if(step!==currentStep){currentStep=step;setPosition(step)}}frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(frame);motionQuery.removeEventListener?.('change',onMotion)}},[paused]);const pauseBriefly=()=>{pauseUntilRef.current=performance.now()+4500};const move=(direction)=>{const viewport=viewportRef.current;if(!viewport)return;pauseBriefly();const card=viewport.querySelector('.work-type');const distance=card?card.getBoundingClientRect().width+24:viewport.clientWidth*.8;viewport.scrollBy({left:direction*distance,behavior:'smooth'})};const renderCards=(duplicate=false)=><div className="work-catalogue-set" ref={duplicate?undefined:firstSetRef} aria-hidden={duplicate?'true':undefined} inert={duplicate||undefined}>{workTypes.map(type=><article className="work-type" key={type.n}><WorkVisual type={type}/><div className="work-type-copy"><div className="work-type-meta"><span>{type.n} / {type.kind}</span><span>CAPABILITY STUDY</span></div><h3>{type.title}</h3><p>{type.desc}</p><div className="work-type-detail"><small>WHAT IT CAN INCLUDE</small><ul>{type.features.map(feature=><li key={feature}>{feature}</li>)}</ul></div><div className="work-type-fit">{type.fit}</div>{duplicate?<div className="work-type-link">DISCUSS THIS TYPE OF PROJECT <span>↗</span></div>:<A href="/contact" className="work-type-link">DISCUSS THIS TYPE OF PROJECT <span>↗</span></A>}</div></article>)}</div>;return <div className={compact?'work-catalogue work-catalogue-compact':'work-catalogue'}><div className="work-catalogue-controls"><span>01—06 / DIGITAL CAPABILITIES</span><div><button type="button" aria-label="Previous digital work category" onClick={()=>move(-1)}>←</button><button type="button" aria-label="Next digital work category" onClick={()=>move(1)}>→</button></div></div><div className="work-catalogue-viewport" ref={viewportRef} role="region" aria-label="Digital work categories" tabIndex={0} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setPaused(false)}} onPointerDown={()=>setPaused(true)} onPointerUp={()=>setPaused(false)} onWheel={pauseBriefly} onScroll={()=>{const viewport=viewportRef.current;const firstSet=firstSetRef.current;if(viewport&&firstSet){const width=Math.max(1,firstSet.scrollWidth);setPosition(Math.min(5,Math.floor((viewport.scrollLeft%width)/(width/6))))}}}>{renderCards(false)}{renderCards(true)}</div><div className="work-catalogue-progress" aria-hidden="true"><span style={{width:(position+1)/6*100+'%'}}/></div></div>}
function Services({cms}){return <><PageIntro eyebrow="CAPABILITIES / WHAT WE DO" title="Technology, applied with purpose." desc="Seven capabilities, each built around a business problem. Open any capability to see what we build, how it works, what you receive and how to request a quotation."/><CapabilityRail/><CmsServices items={cms?.services}/><section className="section pricing"><Label>COMMERCIAL APPROACH</Label><h2>Build. Maintain. Expand<span>.</span></h2><div className="pricing-grid"><div><small>01 / BUILD</small><h3>Once-off development</h3><p>Defined project scope, deliverables and milestones. Website projects may start from R3,500, subject to requirements and final quotation.</p></div><div><small>02 / MAINTAIN</small><h3>Monthly website care</h3><p>Ongoing support with agreed limits. Care plans may start from R250 per month, depending on coverage and responsibility.</p></div><div><small>03 / EXPAND</small><h3>Continuous improvement</h3><p>New functionality, integrations, automation and larger digital systems as your needs evolve.</p></div></div><p className="fineprint">Starting prices are indicative, not binding offers. Domain registration, hosting, premium licences, third-party services, payment processing and out-of-scope work are quoted separately unless stated otherwise.</p></section><CTA/></>}
function ServiceDetail({data}){return <><PageIntro eyebrow={data.eyebrow} title={data.title} desc={data.intro}/><section className="section detail-layout"><div><Label>THE APPROACH</Label><p className="lead">{data.body}</p><A href="/contact" className="button">Discuss this service <span>↗</span></A></div><div><Label>WHAT WE CAN BUILD</Label><ul className="check-list">{data.items.map(x=><li key={x}>{x}</li>)}</ul></div></section><section className="section faq"><Label>COMMON QUESTIONS</Label><h2>Before we begin<span>.</span></h2>{data.faqs.map(([q,a])=><details key={q}><summary>{q}<span>+</span></summary><p>{a}</p></details>)}</section><CTA/></>}
function FeaturedProjects({ items = [] }) {
  if (!items.length) return null;
  return (
    <section className="section featured-projects">
      <div className="section-head">
        <div>
          <Label>SELECTED PROJECTS / PUBLISHED WORK</Label>
          <h2>
            Digital work,
            <br />
            put into practice<span>.</span>
          </h2>
        </div>
        <p>
          Published project entries from the studio portfolio. Project type and
          delivery status are identified clearly.
        </p>
      </div>
      <div className="featured-project-grid">
        {items.map((item, i) => {
          const data = item.data || {},
            image =
              typeof data.cover_image_url === "string" &&
              /^https:\/\//i.test(data.cover_image_url)
                ? data.cover_image_url
                : "",
            url =
              typeof data.live_url === "string" &&
              /^https:\/\//i.test(data.live_url)
                ? data.live_url
                : "";
          const content = (
            <>
              <div className="featured-project-image">
                {image ? (
                  <img
                    src={image}
                    alt={data.image_alt || item.title}
                    loading="lazy"
                  />
                ) : (
                  <span>{String(i + 1).padStart(2, "0")}</span>
                )}
              </div>
              <div className="featured-project-copy">
                <small>
                  {data.project_type || "DIGITAL PROJECT"} /{" "}
                  {data.delivery_status || "PUBLISHED ENTRY"}
                </small>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <span>
                  {data.industry || "DIGITAL DEVELOPMENT"} <b>↗</b>
                </span>
              </div>
            </>
          );
          return url ? (
            <a
              className="featured-project"
              href={url}
              target="_blank"
              rel="noreferrer"
              key={item.id}
            >
              {content}
            </a>
          ) : (
            <article className="featured-project" key={item.id}>
              {content}
            </article>
          );
        })}
      </div>
    </section>
  );
}
function Work({cms}){return <><PageIntro eyebrow="DIGITAL WORK / CATALOGUE" title="The right digital product for the job." desc="Not every business needs the same thing. Explore six distinct types of digital experiences, from a focused landing page to a connected business system or installable application."/><FeaturedProjects items={cms?.projects}/><section className="section work-catalogue-page"><div className="work-catalogue-note"><span>HOW TO READ THIS CATALOGUE</span><p>These are capability studies showing the structure and direction of different project types. They are illustrative concepts, not claims of commissioned client work or completed deployments.</p></div><WorkCatalogue/><div className="work-catalogue-end"><Label>HAVE A REQUIREMENT THAT DOESN'T FIT A CATEGORY?</Label><h2>Let's define what<br/>the solution needs to do<span>.</span></h2><A href="/contact" className="button">Discuss your project <span>↗</span></A></div></section><CTA/></>}function About(){return <><PageIntro eyebrow="ABOUT / NOCTRA HOURS" title="We believe technology should move business forward." desc="Noctra Hours is an independent digital development studio focused on creating purposeful digital experiences and practical technology solutions."/><section className="section detail-layout"><div><Label>OUR PERSPECTIVE</Label><p className="lead">We bring together strategic thinking, thoughtful design and modern development to help businesses establish stronger digital foundations.</p></div><div><p>Our work is guided by precision over complexity, functionality before decoration and strategy before development. We believe good technology should make the next step clearer—not add another layer of friction.</p><p>We work with businesses that want to establish a stronger digital presence, improve customer interactions or make the way they operate more connected.</p><p>Based in Giyani, Limpopo, our initial focus is the businesses and communities of the region, with a view to serving organisations across South Africa.</p></div></section><section className="section values"><Label>OUR PRINCIPLES</Label>{['Precision over complexity','Functionality before decoration','Strategy before development','Performance by design','Long-term digital partnerships'].map((x,i)=><div key={x}><span>0{i+1}</span>{x}</div>)}</section><CTA/></>}
function Process(){return <><PageIntro eyebrow="PROCESS / HOW WE WORK" title="A considered approach. A clear process." desc="A transparent delivery process creates shared understanding, better decisions and a stronger result."/><section className="section process-full">{process.map(([n,t,d])=><article key={n}><span>{n}</span><div><h2>{t}</h2><p>{d}</p></div><small>NOCTRA / DELIVERY</small></article>)}</section><CTA/></>}
function Legal({privacy=false}){return <><PageIntro eyebrow={privacy?'LEGAL / PRIVACY':'LEGAL / TERMS'} title={privacy?'Privacy is part of good practice.':'Clear expectations matter.'} desc={privacy?'This page explains how project enquiry information is handled.':'These general website terms describe the conditions for using the Noctra Hours website.'}/><section className="section legal"><h2>{privacy?'Information we collect':'Website use'}</h2><p>{privacy?'When you submit a project enquiry, we may collect your name, business details, contact information, project requirements and communication preferences.':'You may use this website for lawful information and enquiry purposes. Website content is provided for general information and may be updated as the business develops.'}</p><h2>{privacy?'Why we use it':'No offer or engagement'}</h2><p>{privacy?'Information is used to review and respond to your enquiry, assess project fit, communicate about requested services and maintain appropriate business records. We do not ask for passwords or unnecessary sensitive information.':'Submitting an enquiry does not create a client relationship, reserve capacity or constitute acceptance of a project. Work begins only after scope, fees, responsibilities and terms are agreed in writing.'}</p><h2>{privacy?'Storage and protection':'Intellectual property'}</h2><p>{privacy?'Enquiry information is intended to be stored in access-restricted systems and retained only as long as reasonably necessary for enquiry handling, business records and applicable legal obligations. Reasonable technical and organisational safeguards are used, although no online transmission or storage can be guaranteed completely secure.':'Unless otherwise agreed in writing, website text, design elements and materials remain the property of their respective owners. You may not copy or reuse protected materials without permission.'}</p><h2>{privacy?'Your choices':'Project agreements'}</h2><p>{privacy?'You may request access to or correction of personal information, or raise a privacy concern, by contacting Noctra Hours. This policy should be reviewed and updated with the final business contact details and retention procedure before launch.':'Any development engagement will be governed by a separate proposal, scope of work and service agreement covering deliverables, payment milestones, revisions, third-party costs, ownership, support and change requests.'}</p><h2>{privacy?'South African privacy principles':'Third-party services and availability'}</h2><p>{privacy?'Noctra Hours aims to handle personal information in accordance with the Protection of Personal Information Act (POPIA). Where applicable, you may request access to or correction of your information, object to processing, request deletion, or withdraw consent where consent is the lawful basis. Website infrastructure, database and transactional email providers may process information on the studio’s behalf, including in regions outside South Africa. Information will be retained only for a defined business or legal purpose and protected with reasonable safeguards. The final retention schedule and operator contact details must be completed before the enquiry form is enabled.':'This website may rely on third-party infrastructure, hosting, email, payment or software services. Their availability and terms are controlled by those providers. Noctra Hours does not guarantee uninterrupted website availability or the suitability of third-party services for a particular purpose. Any client project will have its own agreed scope, payment, ownership, warranty and support terms.'}</p><h2>Contact</h2><p>For questions about this page or a project enquiry, use the <A href="/contact">contact page</A>. These website terms and privacy disclosures should be reviewed against the final operating model before public launch.</p></section><CTA/></>}
function DynamicPage({page}){const sections=Array.isArray(page.data?.sections)?page.data.sections:[];return <><PageIntro eyebrow={page.data?.eyebrow||'NOCTRA HOURS'} title={page.title} desc={page.summary}/>{sections.map((section,i)=><section className="section dynamic-page-section" key={i}><Label>{section.eyebrow||String(i+1).padStart(2,'0')}</Label>{section.heading&&<h2>{section.heading}</h2>}{section.body&&<p>{section.body}</p>}</section>)}<CTA/></>}
function NotFound(){return <><PageIntro eyebrow="404 / NOT FOUND" title="This page isn't here." desc="The page may have moved, or the address may be incorrect."/><section className="section"><A href="/" className="button">Return home ↗</A></section></>}
function PageIntro({eyebrow,title,desc}){return <section className="page-intro"><Label>{eyebrow}</Label><h1>{title}</h1>{desc&&<p>{desc}</p>}</section>}

function Home({config={},splashDone=true}){
  return <>
    <DescentHero ready={splashDone}/>
    <OceanIntention/>
    <LandingSequence/>
    <Reality/>
    <Opportunity/>
    <CapabilityRail/>
    <ConnectedInfrastructure/>
    <IndustryExplorer/>
    <ProcessJourney/>
    <Ecosystem/>
    <Principles/>
    <BeyondLaunch/>
    <InsightsPreview/>
    <IdeaCTA config={config}/>
  </>;
}

function Industries(){return <><IndustryExplorer headingLevel={1}/><CTA/></>}

function metaFor(path){
  if(routeMeta[path])return routeMeta[path];
  if(pages[path])return [pages[path].title+' | Noctra Hours',pages[path].intro];
  const m=path.match(/^\/insights\/([a-z0-9-]+)$/);
  const a=m&&articleBySlug(m[1]);
  if(a)return [a.title+' | Noctra Hours Insights',a.description];
  return null;
}

export default function App(){
  const [siteConfig,setSiteConfig]=useState({});
  const [feed,setFeed]=useState({});
  useSmoothScroll();
  useEffect(()=>{fetch('/api/public-content',{headers:{accept:'application/json'}}).then(r=>r.ok?r.json():{}).then(setFeed).catch(()=>{});},[]);
  const cms=feed.cms_available===true?feed:undefined;
  const settings=cms?.settings||{};
  const publicConfig={...siteConfig,siteName:settings.site_identity?.name,logoUrl:settings.site_identity?.logo_url,contactEmail:settings.contact?.email||siteConfig.contactEmail,socialLinks:settings.social_links?.length?settings.social_links:siteConfig.socialLinks};
  const path=window.location.pathname.replace(/\/$/,'')||'/';
  const [splash,setSplash]=useState(()=>path==='/'&&shouldShowSplash());
  useEffect(()=>{
    // Restore the scroll position on reload ourselves: the scroll scenes change
    // layout as they initialise, which makes the browser's own restore unreliable.
    const key='nh-scroll:'+window.location.pathname;
    if('scrollRestoration' in history)history.scrollRestoration='manual';
    const nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
    const saved=+sessionStorage.getItem(key)||0;
    let t1=0,t2=0;
    if(nav&&(nav.type==='reload'||nav.type==='back_forward')&&saved>0&&!window.location.hash){
      const go=()=>window.scrollTo({top:saved,behavior:'instant'});
      t1=setTimeout(go,30);t2=setTimeout(go,500);
    }
    const save=()=>{try{sessionStorage.setItem(key,String(Math.round(window.scrollY)));}catch{}};
    window.addEventListener('pagehide',save);
    return()=>{clearTimeout(t1);clearTimeout(t2);window.removeEventListener('pagehide',save);};
  },[]);
  useEffect(()=>{
    // Direct links to a section: jump there instantly once the page has laid out,
    // and again after scroll scenes have initialised.
    const id=decodeURIComponent(window.location.hash.slice(1));
    if(!id||id.startsWith('capability-'))return undefined;
    const go=()=>{const el=document.getElementById(id);if(el)el.scrollIntoView({behavior:'instant',block:'start'});};
    const r=requestAnimationFrame(go);const t=setTimeout(go,700);
    return()=>{cancelAnimationFrame(r);clearTimeout(t);};
  },[]);
  useEffect(()=>{fetch('/api/site-config',{headers:{accept:'application/json'}}).then(r=>r.ok?r.json():{}).then(setSiteConfig).catch(()=>{});},[]);
  const customPage=!metaFor(path)&&cms?.pages?.find(item=>'/'+item.slug===path);
  const meta=metaFor(path)||(customPage?[customPage.title+' | Noctra Hours',customPage.summary||'']:null);
  const [title,description]=meta||['Page not found | Noctra Hours','Return to the Noctra Hours homepage.'];
  const articleMatch=path.match(/^\/insights\/([a-z0-9-]+)$/);
  const article=articleMatch&&articleBySlug(articleMatch[1]);
  useEffect(()=>{
    document.title=title;
    const origin=(siteConfig.siteUrl||window.location.origin).replace(/\/$/,'');
    const setMeta=(selector,attrs)=>{let el=document.head.querySelector(selector);if(!el){el=document.createElement('meta');document.head.appendChild(el);}Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));};
    setMeta('meta[name="description"]',{name:'description',content:description});
    setMeta('meta[name="robots"]',{name:'robots',content:meta?'index,follow':'noindex'});
    setMeta('meta[property="og:title"]',{property:'og:title',content:title});
    setMeta('meta[property="og:description"]',{property:'og:description',content:description});
    setMeta('meta[property="og:type"]',{property:'og:type',content:article?'article':'website'});
    setMeta('meta[property="og:site_name"]',{property:'og:site_name',content:'Noctra Hours'});
    setMeta('meta[property="og:url"]',{property:'og:url',content:origin+path});
    setMeta('meta[property="og:image"]',{property:'og:image',content:origin+'/og-image.jpg'});
    setMeta('meta[name="twitter:card"]',{name:'twitter:card',content:'summary_large_image'});
    setMeta('meta[name="twitter:title"]',{name:'twitter:title',content:title});
    setMeta('meta[name="twitter:description"]',{name:'twitter:description',content:description});
    let canonical=document.head.querySelector('link[rel="canonical"]');
    if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical);}
    canonical.href=origin+path;
    let schema=document.getElementById('noctra-business-schema');
    if(!schema){schema=document.createElement('script');schema.id='noctra-business-schema';schema.type='application/ld+json';document.head.appendChild(schema);}
    const org={'@type':'ProfessionalService',name:'Noctra Hours',description:'Independent digital development studio designing and engineering websites, e-commerce, applications and connected digital systems.',url:origin,logo:origin+'/favicon.svg',areaServed:{'@type':'Country',name:'South Africa'},address:{'@type':'PostalAddress',addressLocality:'Giyani',addressRegion:'Limpopo',addressCountry:'ZA'},serviceType:['Website development','E-commerce development','Digital systems','Application development','Business process digitisation','Systems integration and automation','Ongoing care and infrastructure support']};
    const graph=[org];
    if(article)graph.push({'@type':'Article',headline:article.title,description:article.description,articleSection:article.category,mainEntityOfPage:origin+path,author:{'@type':'Organization',name:'Noctra Hours'},publisher:{'@type':'Organization',name:'Noctra Hours',logo:{'@type':'ImageObject',url:origin+'/favicon.svg'}}});
    if(article||path!=='/')graph.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:origin+'/'},...(article?[{'@type':'ListItem',position:2,name:'Insights',item:origin+'/insights'},{'@type':'ListItem',position:3,name:article.title,item:origin+path}]:[{'@type':'ListItem',position:2,name:title.split(' | ')[0],item:origin+path}])]});
    schema.textContent=JSON.stringify({'@context':'https://schema.org','@graph':graph});
  },[title,description,path,siteConfig.siteUrl]);
  let content;
  if(path==='/')content=<Home config={publicConfig} splashDone={!splash}/>;
  else if(path==='/services')content=<Services cms={cms}/>;
  else if(pages[path])content=<ServiceDetail data={pages[path]}/>;
  else if(path==='/industries')content=<Industries/>;
  else if(path==='/work')content=<Work cms={cms}/>;
  else if(path==='/about')content=<About/>;
  else if(path==='/process')content=<Process/>;
  else if(path==='/insights')content=<InsightsIndex/>;
  else if(article)content=<ArticlePage slug={article.slug}/>;
  else if(path==='/contact')content=<ContactPage config={publicConfig}/>;
  else if(path==='/privacy-policy')content=<Legal privacy/>;
  else if(path==='/terms-of-service')content=<Legal/>;
  else content=customPage?<DynamicPage page={customPage}/>:<NotFound/>;
  const home=path==='/';
  if(settings.maintenance_mode===true)return <main className="maintenance-screen"><Label>NOCTRA HOURS / MAINTENANCE</Label><h1>We’ll be back shortly.</h1><p>The website is temporarily unavailable while we make improvements.</p></main>;
  return <>
    {splash&&<Splash onDone={()=>setSplash(false)}/>}
    <a className="skip-link" href="#main-content">Skip to content</a>
    <SiteHeader path={path} overlay={home} nav={navFromCms(cms)}/>
    <main id="main-content" className={home?'':'has-header-offset'}>{content}</main>
    <SiteFooter config={publicConfig}/>
  </>;
}
