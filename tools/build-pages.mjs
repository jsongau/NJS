#!/usr/bin/env node
// Builds the NJS Studio pages from one set of section partials.
//   node tools/build-pages.mjs          write every page and sitemap.xml
//   node tools/build-pages.mjs --check  fail if a committed page is stale
//
// Every section lives once in partials/studio/<name>.html. A page is a short template in
// partials/studio/pages/<page>.html made of <!--@name--> lines (a whole line, replaced by that
// partial, recursively) and {{var}} values from PAGES below. Pages are plain static files, so
// Vercel serves them with no build step; this tool runs on the Mac before a commit.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { GYMS as COACH_GYMS, KIND_SYM, kindJewel } from '../assets/studio/places.js';
import { FOCUS_ART, focusArt, focusTint } from '../assets/studio/focusart.js';
import { ANIMALS as ATH_ANIMALS, avatar as athAvatar } from '../assets/studio/portal/avatars.js';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const P = join(ROOT, 'partials/studio');
export const SITE = 'https://nathanjsong.com';

const FAQ = JSON.parse(readFileSync(join(P, 'faq.json'), 'utf8'));
// Client agents that have their own page at /agents/<id>.
const AGENTS = JSON.parse(readFileSync(join(P, 'agents.json'), 'utf8'));
const GOALS = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/goals.json'), 'utf8'));
const FOCUS = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/focus.json'), 'utf8'));
// The well-rounded path: five pillars, and per focus its pillars, health notes, ladder and questions.
// Gear Jay uses: [id, name, brand, why, link, [focus ids]]. Empty until he fills it; nothing renders while it is empty.
const GEAR = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/gear.json'), 'utf8'));
const GUIDES = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/guides.json'), 'utf8'));
// Chain studios (CorePower, Orangetheory and so on): map only, never ranked, no profile pages.
const CHAINS = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/chains.json'), 'utf8'));
const PATH = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/path.json'), 'utf8'));
const TECH = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/techniques.json'), 'utf8'));
const PROJECTS = JSON.parse(readFileSync(join(ROOT, 'assets/studio/data/projects.json'), 'utf8')).projects;

const ORG = {
  '@type': 'ProfessionalService', '@id': SITE + '/#studio', name: 'NJS Studio', url: SITE + '/',
  description: 'Websites, customer portals and AI agents for local businesses, built by Nathan J. Song.',
  founder: { '@type': 'Person', name: 'Nathan J. Song', url: SITE + '/resume' },
  address: { '@type': 'PostalAddress', addressLocality: 'Brea', addressRegion: 'CA', addressCountry: 'US' },
  areaServed: 'Orange County, California',
};
const ld = (type, extra) => ({ '@context': 'https://schema.org', '@type': type, ...extra });

// The questions on the fitness home, read from the page itself so the search data cannot drift from what a visitor sees.
const HOME_FIT_FAQ = ld('FAQPage', { mainEntity: [...readFileSync(join(ROOT, 'partials/studio/pages/fitness.html'), 'utf8').matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g)].map((m) => ({ '@type': 'Question', name: m[1], acceptedAnswer: { '@type': 'Answer', text: m[2].replace(/<[^>]+>/g, '') } })) });
// NJS Fitness: one coach entity shared by every fitness page.
const COACH = {
  '@type': 'Person', '@id': SITE + '/fitness#coach', name: 'Nathan J. Song', sameAs: ['https://www.instagram.com/natejsong/'], alternateName: ['Nathan Song', 'Jiaming Song'], givenName: 'Nathan', familyName: 'Song', jobTitle: ['Kickboxing coach', 'Boxing coach', 'Personal trainer'],
  description: 'Nathan J. Song, also known as Nathan Song and Jiaming Song, is a kickboxing and boxing coach and personal trainer in Orange County, the Inland Empire and Los Angeles, California.',
  url: SITE + '/fitness/coach',
  knowsAbout: ['Personal training', 'Muscle building', 'Fat loss', 'Steel club training', 'Steel mace training', 'Boxing', 'Kickboxing', 'Muay Thai', 'Yoga', 'Reformer Pilates'],
  areaServed: ['Brea, CA', 'Rancho Santa Margarita, CA', 'Corona, CA', 'Orange County, California', 'Inland Empire, California', 'Los Angeles County, California', 'East Los Angeles, CA', 'Whittier, CA'],
};
// Where the fitness side is offered: the three gym regions, plus Los Angeles County (in-home and online today; a gym there is coming).
const FIT_AREAS = ['Orange County, California', 'Inland Empire, California', 'Los Angeles County, California'];
const crumbs = (slug, name) => ld('BreadcrumbList', { itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Fitness', item: SITE + '/fitness' },
  { '@type': 'ListItem', position: 2, name, item: SITE + '/fitness/' + slug },
] });
// A guide is ranked only when Jay has given every gym on it a rank. Until then it is a list grouped by region.
function guideRanked(g) { return g.gyms.every((x) => Number.isInteger(x.rank)); }
const NUMW = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const numWord = (n) => NUMW[n] || (n < 30 ? 'twenty-' + NUMW[n - 20] : String(n));
const capWord = (n) => { const w = numWord(n); return w[0].toUpperCase() + w.slice(1); };
const guideN = (k) => GUIDES.guides[k].gyms.length;
function guideOrder(g) { return guideRanked(g) ? [...g.gyms].sort((a, b) => a.rank - b.rank) : g.gyms; }
function fitPage(slug, name, title, description, service, parent) {
  return {
    out: 'fitness/' + slug + '/index.html', path: '/fitness/' + slug, nav: null, mode: 'fitness',
    title, description, og_title: title.replace(/ · NJS Fitness$/, ''), og_description: description,
    skip_href: '#top', skip_text: 'Skip to the page',
    jsonld: service ? [ld('Service', { name: service, serviceType: service, provider: COACH, areaServed: FIT_AREAS, url: SITE + '/fitness/' + slug }), crumbs(slug, name)] : null,
  };
}

export const PAGES = {
  home: {
    out: 'index.html', path: '/', nav: null,
    title: 'NJS Studio · Build your project · Nathan J. Song',
    description: "NJS Studio is Nathan J. Song's build practice in Brea, California. Pick your business and the features it needs, watch your plan fill in, then book a call or send the plan.",
    og_title: 'NJS Studio · Websites, portals and AI agents',
    og_description: "Tell me what you run. I'll show you what to build. Websites, customer portals and AI agents for local businesses, by Nathan J. Song in Orange County.",
    skip_href: '#build', skip_text: 'Skip to the configurator',
    jsonld: { '@context': 'https://schema.org', ...ORG },
  },
  plans: {
    out: 'plans/index.html', path: '/plans', nav: 'plans', h1: 'pl-h',
    title: 'Plans · Basic, Premium and Partner · NJS Studio',
    description: 'Three ways to work with Nathan J. Song: a hosted website that ranks nearby, a system your customers log in to and pay through, or a partner running AI agents in your back office.',
    og_title: 'NJS Studio plans: a website, a system, or me alongside you',
    og_description: 'Basic, Premium and Partner plans for local businesses in Orange County. Every plan starts with a short audit and ends with something live.',
    skip_href: '#pricing', skip_text: 'Skip to the plans',
    jsonld: [
      ld('Service', { name: 'Websites, customer portals and AI agents', provider: { '@id': ORG['@id'] }, areaServed: ORG.areaServed,
        hasOfferCatalog: { '@type': 'OfferCatalog', name: 'NJS Studio plans', itemListElement: ['Basic', 'Premium', 'Partner'].map((n) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: n } })) } }),
      ld('FAQPage', { mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }),
    ],
  },
  build: {
    out: 'build/index.html', path: '/build', nav: 'build', h1: 'b-h',
    title: 'Build your project · NJS Studio',
    description: 'Pick your business and what it should do, watch your plan and timeline fill in, then send the plan or request a 20-minute call with Nathan J. Song.',
    og_title: 'Build your project with NJS Studio',
    og_description: 'A two-minute configurator for websites, customer portals and AI agents. Send the plan, get times for your first audit session.',
    skip_href: '#build', skip_text: 'Skip to the configurator',
    jsonld: ld('WebPage', { name: 'Build your project', about: { '@id': ORG['@id'] } }),
  },
  work: {
    out: 'work/index.html', path: '/work', nav: 'work', h1: 'd-h',
    title: 'Delivered projects · Every feature shipped · NJS Studio',
    description: 'Boba Night, CoverCapy, PM Countdown and BoxVacay: products Nathan J. Song designed, built and still runs, with every shipped feature listed and checked.',
    og_title: 'Delivered by NJS Studio: every feature shipped, still live',
    og_description: 'Four live products with their features, numbers and sources. Client projects join the wall as they ship.',
    skip_href: '#delivered', skip_text: 'Skip to the projects',
    jsonld: ld('ItemList', { name: 'Delivered projects', itemListElement: PROJECTS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'CreativeWork', name: p.name, url: p.url, description: p.sub, creator: { '@id': ORG['@id'] } } })) }),
  },
  funnels: {
    out: 'funnels/index.html', path: '/funnels', nav: null, h1: 'fn-h', css: 'funnels',
    title: 'Funnel Build Templates · Intake and Growth Funnels · NJS Studio',
    description: 'Working funnel templates by Nathan J. Song: a memorial and senior care intake funnel and a sweepstakes growth funnel, with the ads, CRM pipelines, automations and reporting behind them.',
    og_title: 'Funnels that end in a booked call, not a click',
    og_description: 'Click through working funnel templates, from the first ad to the CRM pipeline and the Monday report.',
    skip_href: '#fn-list', skip_text: 'Skip to the templates',
    jsonld: ld('CollectionPage', { name: 'Funnel build templates', hasPart: [{ '@type': 'CreativeWork', name: 'Memorial and senior care intake funnel', url: SITE + '/funnels/memorial' }, { '@type': 'CreativeWork', name: 'Sweepstakes growth funnel', url: SITE + '/ritual' }] }),
  },
  'funnel-behind': {
    out: 'funnels/memorial/behind/index.html', path: '/funnels/memorial/behind', nav: null, h1: 'bh-h', css: 'funnel-memorial',
    title: 'Behind the Funnel: Meta Ads, Zapier and GoHighLevel · Funnel Build Template · NJS Studio',
    description: 'What runs the memorial intake funnel: one lead traced through Meta ads, Zapier and GoHighLevel, the add-ons that plug in, and the pipelines, follow-up and reporting behind it.',
    og_title: 'Behind the funnel: Meta ads, Zapier and GoHighLevel',
    og_description: 'One lead traced end to end, the add-ons, the pipelines and the follow-up.',
    skip_href: '#stack', skip_text: 'Skip to the stack',
    jsonld: ld('WebPage', { name: 'Behind the memorial intake funnel', isPartOf: { '@type': 'CollectionPage', name: 'Funnel build templates', url: SITE + '/funnels' } }),
  },
  'funnel-builder': {
    out: 'funnels/memorial/builder/index.html', path: '/funnels/memorial/builder', nav: null, h1: 'fb-h', css: 'funnel-builder',
    title: 'Memorial Landing Page Builder · Funnel Build Template · NJS Studio',
    description: 'Build a funeral pre-planning or senior care landing page in two minutes: nine starting pages, researched wording angles with sources, and live phone and desktop preview.',
    og_title: 'Memorial landing page builder',
    og_description: 'Nine starting pages, researched wording angles with sources, live preview.',
    skip_href: '#builder', skip_text: 'Skip to the builder',
    jsonld: ld('WebPage', { name: 'Memorial landing page builder', isPartOf: { '@type': 'CollectionPage', name: 'Funnel build templates', url: SITE + '/funnels' } }),
  },
  'funnel-memorial': {
    out: 'funnels/memorial/index.html', path: '/funnels/memorial', nav: null, h1: 'headline', css: 'funnel-memorial',
    title: 'Memorial and Senior Care Intake Funnel · Funnel Build Template · NJS Studio',
    description: 'A funnel build template for funeral pre-planning and senior care: three intake paths, ten sourced planning tools, and the ads, CRM and follow-up behind them.',
    og_title: 'Memorial and senior care intake funnel, a build template',
    og_description: 'Three intake paths, ten planning tools, and the ads, CRM and follow-up behind them. Concept brand, demo only.',
    skip_href: '#kit', skip_text: 'Skip to the planning toolkit',
    jsonld: ld('WebPage', { name: 'Memorial and senior care intake funnel', isPartOf: { '@type': 'CollectionPage', name: 'Funnel build templates', url: SITE + '/funnels' } }),
  },
  ops: {
    out: 'marketing-ops/index.html', path: '/marketing-ops', nav: null, h1: 'ops-h', css: 'ops',
    title: 'Meta Ads, GoHighLevel CRM and Marketing Automation · Nathan J. Song',
    description: 'How Nathan J. Song runs Meta ads, GoHighLevel pipelines, email and SMS follow-up, review requests and owner reporting, with a worked example for funeral planning.',
    og_title: 'Ads and CRM, run as one system',
    og_description: 'Meta ads, GoHighLevel, automation, reviews and reporting, with results from three years in dental and a worked example for memorial planning and senior living.',
    skip_href: '#example', skip_text: 'Skip to the worked example',
    jsonld: ld('ProfilePage', { name: 'Marketing operations', mainEntity: { '@type': 'Person', name: 'Nathan J. Song', url: SITE + '/resume', jobTitle: 'Marketing operations manager', knowsAbout: ['Meta Ads', 'GoHighLevel', 'CRM automation', 'Email and SMS marketing', 'Review management', 'Conversion tracking'] } }),
  },
  care: {
    out: 'care/index.html', path: '/care', nav: 'care',
    title: 'Care plans · Hosting, Care and Partner · NJS Studio',
    description: 'Who looks after your site once it is live: hosting and backups, payment and AI helper checks, or a nightly review loop. Month to month, accounts in your name.',
    og_title: 'NJS Studio care plans: keep it running',
    og_description: 'Hosting, Care and Partner plans, month to month. Platform bills go to you directly with no markup.',
    skip_href: '#care', skip_text: 'Skip to the care plans',
    jsonld: ld('Service', { name: 'Website and AI agent care plans', provider: { '@id': ORG['@id'] }, areaServed: ORG.areaServed }),
  },
  crew: {
    out: 'crew/index.html', path: '/crew', nav: 'crew', h1: 'w-h',
    title: 'The crew · One lead, five AI agents · NJS Studio',
    description: 'You work with Nathan J. Song from the first call to the hand off. Behind him is a crew of AI agents he directs and checks, each on written rules.',
    og_title: 'NJS Studio: one lead, five AI agents',
    og_description: 'How the crew works, how every change is checked, and how a project runs from audit to hand off.',
    skip_href: '#crew', skip_text: 'Skip to the crew',
    jsonld: ld('AboutPage', { name: 'The crew', mainEntity: { '@type': 'Person', name: 'Nathan J. Song', url: SITE + '/resume', worksFor: { '@id': ORG['@id'] } } }),
  },
  showcase: {
    out: 'showcase/index.html', path: '/showcase', nav: null, css: 'showcase', showcase: ['portal', 'crm', 'funnel'],
    title: 'Showcase · Portals, pipelines and funnels · NJS Studio',
    description: 'Three working demos of what NJS Studio builds for small businesses: a client portal, a CRM pipeline with automations and a funnel with its pages. Try each one.',
    og_title: 'NJS Studio showcase: portals, pipelines and funnels',
    og_description: 'Try a client portal builder, a CRM pipeline and a funnel canvas. The real versions are built on your own tools.',
    skip_href: '#sc-jump', skip_text: 'Skip to the demos',
    jsonld: ld('CollectionPage', { name: 'Showcase', description: 'Working demos of client portals, CRM pipelines and funnels built by NJS Studio.', url: SITE + '/showcase' }),
  },
  ...Object.fromEntries(Object.entries(AGENTS.agents).map(([id, a]) => ['agent-' + id, {
    out: 'agents/' + id + '/index.html', path: '/agents/' + id, nav: null, tpl: 'agent', css: 'agent', agent: id,
    title: a.title, description: a.description, og_title: a.name + ': ' + a.h1[0], og_description: a.description,
    skip_href: '#ap-jobs', skip_text: 'Skip to what it does',
    jsonld: [ld('Service', { name: a.name, serviceType: 'AI agent for small business', description: a.description, provider: { '@id': ORG['@id'] }, areaServed: ORG.areaServed, url: SITE + '/agents/' + id }),
      ld('FAQPage', { mainEntity: a.faq.map(([q, an]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: an } })) }),
      ld('BreadcrumbList', { itemListElement: [['NJS Studio', '/'], ['The crew', '/crew'], [a.name, '/agents/' + id]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) })],
  }])),
  fitness: {
    out: 'fitness/index.html', path: '/fitness', nav: null, mode: 'fitness',
    title: 'Nathan J. Song | Personal Trainer & Boxing Coach in Orange County',
    description: 'Train privately with Nathan J. Song. Boxing, kickboxing, strength, conditioning, and steel club training in Brea, Rancho Santa Margarita, Corona, and select Southern California locations.',
    og_title: 'Train With Nathan J. Song',
    og_description: 'Private coaching built around your technique, goals, and individual development.',
    skip_href: '#packs', skip_text: 'Skip to the packs',
    jsonld: [
      ld('ProfilePage', { mainEntity: COACH }),
      ld('Service', { name: 'Personal training packs', serviceType: 'Personal training', provider: { '@id': COACH['@id'] }, areaServed: FIT_AREAS,
        hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Training packs', itemListElement: [{ '@type': 'Offer', itemOffered: { '@type': 'Service', name: '12 Sessions of Private Coaching' } }] } }),
    ],
  },
  'fit-pt': fitPage('personal-training', 'Personal training', 'Personal Training for Muscle Building and Fat Loss in Orange County · NJS Fitness',
    'One on one personal training for muscle building and fat loss in Brea and Rancho Santa Margarita, with a three-time SHRED winner. Twelve private sessions.', 'Personal training'),
  'fit-clubs': fitPage('clubs-and-maces', 'Clubs and maces', 'Steel Club and Steel Mace Training in Orange County · NJS Fitness',
    'Learn the shield cast, the mill, the reverse mill and the mace 360 with coach Nathan J. Song. Steel clubs and maces for strong, durable shoulders and grip, in Orange County.', 'Steel club and steel mace training'),
  'fit-striking': fitPage('striking', 'Striking', 'Boxing, Kickboxing and Muay Thai Coach in Orange County · NJS Fitness',
    'Private boxing, kickboxing and Muay Thai with Nathan J. Song in Brea and Rancho Santa Margarita: focus mitts, speed paddles, Thai pads, setups and stance work.', 'Private boxing, kickboxing and Muay Thai'),
  'fit-boxing': fitPage('boxing', 'Boxing', 'Private Boxing Coach in Orange County · Focus Mitts and Speed Paddles · NJS Fitness',
    'One on one boxing with Nathan J. Song on focus mitts and speed paddles: stance, footwork, setups, combinations and defense. Brea and Rancho Santa Margarita.', 'Private boxing lessons'),
  'fit-kickboxing': fitPage('kickboxing', 'Kickboxing', 'Private Kickboxing Coach in Orange County · Thai Pads, Teeps and Setups · NJS Fitness',
    'One on one kickboxing with Nathan J. Song on Thai pads: the front teep, the round kick, switch kicks and the punches that set them up. Orange County.', 'Private kickboxing lessons'),
  'fit-muaythai': fitPage('muay-thai', 'Muay Thai', 'Private Muay Thai Coach in Orange County · NJS Fitness',
    'One on one Muay Thai with Nathan J. Song: teeps, round kicks, knees, elbows and the clinch on Thai pads. Brea and Rancho Santa Margarita, Orange County.', 'Private Muay Thai lessons'),
  'fit-yoga': fitPage('yoga-and-pilates', 'Yoga and Pilates', 'Private Yoga and Reformer Pilates in Orange County · NJS Fitness',
    'Private yoga with 400+ hours of training behind it, and reformer Pilates sessions while Nathan J. Song completes his certification. Orange County, at home or online.', 'Private yoga and reformer Pilates'),
  'fit-muscle': fitPage('muscle-building', 'Muscle building', 'Muscle Building Personal Trainer in Orange County · NJS Fitness',
    'Private strength training for building muscle in Brea and across Orange County. Clean form, load that goes up each week, in a 12-session pack.', 'Muscle building personal training'),
  'fit-fatloss': fitPage('fat-loss', 'Fat loss', 'Fat Loss Personal Trainer in Orange County · NJS Fitness',
    'Private training for fat loss in Brea and across Orange County. Strength work that keeps your muscle, conditioning rounds and simple eating habits, in a 12-session pack.', 'Fat loss personal training'),
  'fit-conditioning': fitPage('conditioning', 'Conditioning', 'Private Conditioning Coach in Orange County · NJS Fitness',
    'Private conditioning sessions in Brea and across Orange County: timed rounds and intervals on pads, the bag and bodyweight, in a 12-session pack.', 'Conditioning training'),
  'fit-shoulders': fitPage('shoulder-strength', 'Shoulder strength', 'Shoulder Strength and Mobility Training in Orange County · Steel Clubs and Maces · NJS Fitness',
    'Private shoulder training in Brea and across Orange County with steel clubs and maces: rotation, stability and strength, in a 12-session pack.', 'Shoulder strength training'),
  'fit-mobility': fitPage('mobility-and-yoga', 'Mobility and yoga', 'Private Yoga and Mobility Sessions in Orange County · NJS Fitness',
    'Private yoga and mobility sessions in Brea and across Orange County, with 400+ hours of yoga training behind them. Hips, back and shoulders that move freely.', 'Private yoga and mobility'),
  'fit-pilates': fitPage('reformer-pilates', 'Reformer Pilates', 'Private Reformer Pilates in Orange County · NJS Fitness',
    'Private reformer Pilates sessions in Orange County with Nathan J. Song, who is completing his reformer certification. Core strength, alignment and control.', 'Reformer Pilates'),
  'fit-coach': {
    ...fitPage('coach', 'About Nathan', 'Nathan J. Song (Jiaming Song): Kickboxing and Boxing Coach · NJS Fitness',
      'Nathan J. Song, also known as Nathan Song and Jiaming Song: kickboxing and boxing coach and personal trainer in Orange County. See his weekly schedule and book.', null),
  },
  'fit-path': fitPage('path', 'The path', 'A Well-Rounded Body: Strength, Engine, Mobility, Control and Skill · NJS Fitness',
    'The five parts of a capable body and the training that builds each one: strength, conditioning, mobility, core control and striking skill, with a four-level ladder for each.', null),
  'fit-notes': fitPage('notes', "Coach's notes", "Coach's Notes: Warm-Ups, Band Workouts and Shoulder Care · NJS Fitness",
    'Short, sourced notes from a personal trainer in Orange County: a warm-up worth ten minutes, a full band workout, and what helps a sore AC joint.', null),
  'fit-guides': fitPage('guides', 'Guides', 'Where to Train in Southern California: Boxing, Kickboxing and Muay Thai Gym Guides · NJS Fitness',
    'Guides to boxing, kickboxing and Muay Thai gyms across Los Angeles, Orange County and the Inland Empire, written by a working coach. No paid placements.', null),
  'fit-guide-boxing': fitPage('guides/boxing-gyms-socal', 'Boxing gyms', 'Boxing Gyms in Southern California: ' + guideN('boxing') + ' Worth Knowing in LA, OC and the Inland Empire · NJS Fitness',
    capWord(guideN('boxing')) + ' boxing gyms across Los Angeles, Orange County and the Inland Empire, with what each is known for and its official link. Written by a working coach.', null),
  'fit-guide-kickboxing': fitPage('guides/kickboxing-gyms-socal', 'Kickboxing and Muay Thai gyms', 'Kickboxing and Muay Thai Gyms in Southern California: ' + guideN('kickboxing') + ' Worth Knowing · NJS Fitness',
    capWord(guideN('kickboxing')) + ' kickboxing and Muay Thai gyms across Los Angeles, Orange County and the Inland Empire, with what each is known for and its official link.', null),
  'fit-guide-yoga': fitPage('guides/yoga-studios-socal', 'Yoga studios', 'Yoga Studios in Southern California: ' + guideN('yoga') + ' Worth Knowing, Hot and Not Hot · NJS Fitness',
    capWord(guideN('yoga')) + ' yoga studios across Los Angeles, Orange County and the Inland Empire, with styles, heated or not, and each official link.', null),
  'fit-near': fitPage('guides/near-me', 'Near me', 'Map of Boxing, Kickboxing, Jiu-Jitsu, Pilates and Yoga Near Me in Southern California · NJS Fitness',
    'An interactive map of boxing, kickboxing, jiu-jitsu, Pilates and yoga in Los Angeles, Orange County and the Inland Empire. Filter by kind and sort by distance.', null),
  'fit-guide-pilates': fitPage('guides/reformer-pilates-studios-socal', 'Reformer Pilates studios', 'Reformer Pilates Studios in Southern California: ' + guideN('pilates') + ' Worth Knowing in LA, OC and the Inland Empire · NJS Fitness',
    capWord(guideN('pilates')) + ' reformer Pilates studios across Los Angeles, Orange County and the Inland Empire, with what each offers and its official link.', null),
  'fit-note-warmup': fitPage('notes/warm-up', 'Warm-up', 'A Ten Minute Warm-Up That Works: Four Parts, With Sources · NJS Fitness',
    'A four-part warm-up for lifting and striking, and what the research says about warm-ups, injuries and static stretching.', null),
  'fit-note-habit': fitPage('notes/habit-guide', 'The habit guide', 'How to Build a Training Habit, and What a Coach Adds: A Sourced Guide · NJS Fitness',
    'Why a habit matters more than motivation, five steps to build one, why a gym membership alone often is not enough, what a coach changes, and when paying for one makes sense. Six sources, all linked.', null),
  'fit-note-fixed': fitPage('notes/fixed-day', 'Same day, every week', 'Why a Fixed Training Day Works: What a UCL Habit Study Found · NJS Fitness',
    'Why your session sits on the same day every week: what a University College London study found about repetition, missed days and consistency.', null),
  'fit-note-one': fitPage('notes/start-with-one', 'Start with one', 'One Session a Week, Then Two: What the CDC Recommends for Adults · NJS Fitness',
    'The CDC guideline for adults (strength work on two days, 150 minutes of movement) and how one coached session a week builds toward it.', null),
  'fit-note-twelve': fitPage('notes/twelve-weeks', 'Twelve weeks', 'Why Twelve Weeks: The 66 Day Habit Finding and a Weekly Session · NJS Fitness',
    'Where the twelve week pack comes from: a UCL study found a new habit took 66 days on average, and why a weekly session gets more room.', null),
  'fit-note-bands': fitPage('notes/band-workouts', 'Band workouts', 'A Full Resistance Band Workout, and Whether Bands Build Strength · NJS Fitness',
    'A six-move resistance band workout for home or travel, and what a review of seven studies found when bands were compared with weights.', null),
  'fit-note-ac': fitPage('notes/ac-joint', 'AC joint', 'A Sore AC Joint: What Helps, Where Acupuncture Fits, and When to Train · NJS Fitness',
    'What a shoulder separation is, what standard care looks like, what the evidence says about acupuncture for shoulder pain, and how to train once you are cleared.', null),
  'fit-note-recovery': fitPage('notes/recovery-room', 'Recovery room', 'Cryotherapy, Normatec Boots, Red Light and HydroMassage: What Is Worth It · NJS Fitness',
    'What each recovery room tool is, what the research says about cryotherapy, compression boots, red light therapy, HydroMassage beds and sports massage, and which gyms list them.', null),
  // The coach portal: an app screen for invited clients. Its own shell (no site header, footer or main.js, so
  // nothing here reaches the event tracker), noindex, and left out of sitemap.xml.
  'fit-portal': {
    ...fitPage('portal', 'Coaching portal', 'Coaching Portal for Invited Clients · NJS Fitness',
      'The coaching portal for invited NJS Fitness clients: homework from Nathan, your week, your progress, and form checks sent between sessions.'),
    noindex: true,
    jsonld: [ld('WebPage', { name: 'Coaching portal', url: SITE + '/fitness/portal', isPartOf: { '@type': 'WebSite', name: 'NJS Fitness', url: SITE + '/fitness' } })],
  },
  'fit-book': {
    ...fitPage('book', 'Book a time', 'Book a Personal Training Session · NJS Fitness',
      'Start the 12-pack: pick a time in Brea, Rancho Santa Margarita or Corona, or request in-home or online training. Nathan confirms every booking personally.', null),
  },
};
const FOCUS_PAGE = { 'fit-muscle': 'muscle', 'fit-fatloss': 'fat-loss', 'fit-conditioning': 'conditioning', 'fit-shoulders': 'shoulders', 'fit-boxing': 'boxing', 'fit-kickboxing': 'kickboxing', 'fit-muaythai': 'muay-thai', 'fit-mobility': 'mobility', 'fit-pilates': 'pilates' };
for (const [key, id] of Object.entries(FOCUS_PAGE)) {
  PAGES[key].jsonld.push(ld('FAQPage', { mainEntity: PATH.focus[id].qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }));
}
// The coach page: his week, built from the schedule the booking step reads, and plain answers about who he is.
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const coachWeek = () => [1, 2, 3, 4, 5, 6, 0].map((d) => ({ d, items: Object.keys(COACH_GYMS).map((id) => {
  const g = COACH_GYMS[id]; const day = Object.assign({}, g, (g.byDay || {})[d]);
  const set = g.sched.includes(d) ? Object.values(day.blocks || {}).map((b) => [b[1].split(' · ')[0], b[3] || (/classes/.test(b[1]) ? 'My classes' : 'My class')]) : [];
  const all = set.concat((g.also || {})[d] || []);
  return all.length ? { id, g, all, priv: g.sched.includes(d) } : null; }).filter(Boolean) }));
const COACH_QA = [
  ['Who is Nathan J. Song?', 'Nathan J. Song is a kickboxing and boxing coach and personal trainer in Orange County, the Inland Empire and Los Angeles, California. He trains functional mobility and dynamic striking, with experience in fat loss and muscle building, and teaches steel clubs and maces. He wrestled in high school, coached clients in Sydney, Australia, and came back to training and his first fight after a concussion in 2018.'],
  ['Are Nathan Song and Jiaming Song the same coach?', 'Yes. Nathan J. Song is also known as Nathan Song and Jiaming Song. All three names are the same coach.'],
  ['Does Nathan J. Song train people in Los Angeles?', 'Yes. Today that is in-home training at the client\'s residence across East Los Angeles, or online by live video. A Los Angeles gym is coming soon; until then the closest gym is in North Orange County.'],
  ['Where does Nathan J. Song coach?', 'He coaches at ' + Object.values(COACH_GYMS).map((g) => g.name === '9Round RSM' ? '9Round in Rancho Santa Margarita' : g.name).join(', ').replace(/, ([^,]*)$/, ' and $1') + ', and offers in-home sessions across Southern California and live sessions online.'],
  ['When are his classes?', coachWeek().map((r) => WEEKDAYS[r.d] + ': ' + r.items.map((x) => x.g.name + ', ' + x.all.map((a) => a[0]).join(' and ')).join('; ') + '.').join(' ') + ' Times are Pacific. Private sessions run around the classes and on other days by request.'],
  ['What does Nathan J. Song teach?', 'Private one-on-one training in boxing, kickboxing and Muay Thai, steel clubs and maces, muscle building, fat loss, conditioning, mobility and yoga, and reformer Pilates while he completes his certification.'],
  ['How do I book a session?', 'Send a request at nathanjsong.com/fitness/book, and he reaches out to confirm. Training comes as a 12-pack of private sessions.'],
];
// My week as a real week (2026-12-27): seven columns from Sunday, one colour per gym (orange UFC Gym, green 9Round, purple Club Studio).
const CW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// Second pass the same day: a morning band and an evening band, one card per class, and the openings around each class drawn as
// slots to request: before the first class, any break between two classes (with its length), and after the last one.
const cwParse = (str) => { const m = /^(\d+):(\d+)(?: (AM|PM))?(?: to (\d+):(\d+) (AM|PM))?$/.exec(str); if (!m) return null;
  const mins = (h, mm, mer) => ((+h % 12) + (mer === 'PM' ? 12 : 0)) * 60 + +mm;
  if (!m[4]) return { s: mins(m[1], m[2], m[3]), e: null };
  const e = mins(m[4], m[5], m[6]); let st = mins(m[1], m[2], m[3] || m[6]); if (!m[3] && st > e) st -= 720; return { s: st, e }; };
const cwFmt = (t, mer = true) => { const h = Math.floor(t / 60), mm = t % 60; return ((h + 11) % 12 + 1) + ':' + String(mm).padStart(2, '0') + (mer ? (h < 12 ? ' AM' : ' PM') : ''); };
const cwLen = (n) => (n % 60 ? n + ' minutes' : n === 60 ? '1 hour' : n / 60 + ' hours');
const cwCell = (d, part) => coachWeek().find((r) => r.d === d).items.map((x) => { const href = '/fitness/book?pack=12&amp;loc=' + x.g.slug + '&amp;dow=' + d;
  const cls = x.all.map((a) => ({ a, t: cwParse(a[0]) })).filter((c) => c.t).sort((p, q) => p.t.s - q.t.s); const out = [];
  const slot = (at, b, small) => out.push([at, '<a class="cw-s" href="' + href + '"><span><small>' + small + '</small><b>' + b + '</b></span><i>Request<span class="sr"> a private session on ' + WEEKDAYS[d] + ' at ' + esc(x.g.name) + '</span></i></a>']);
  cls.forEach((c, i) => { const prev = cls[i - 1];
    if (!i) slot(c.t.s, cwFmt(c.t.s), 'Open before');
    else if (prev.t.e !== null && c.t.s - prev.t.e >= 30) slot(prev.t.e, cwFmt(prev.t.e, false).replace(':00', '') + ' to ' + cwFmt(c.t.s).replace(':00', ''), cwLen(c.t.s - prev.t.e) + ' open');
    out.push([c.t.s, '<div class="cw-c"><p class="cw-g">' + esc(x.g.name) + '</p><b>' + esc(c.a[0]) + '</b><span>' + esc(c.a[1].replace(/^My classes$/, 'My classes')) + '</span></div>']);
    if (i === cls.length - 1) slot(c.t.s, c.t.e !== null ? cwFmt(c.t.e) : 'This class', 'Open after'); });
  const mine = out.filter(([at]) => (at < 720) === (part === 'am')).map((o) => o[1]).join('');
  return mine ? '<div class="cw-b cw-' + x.id + '">' + mine + '</div>' : ''; }).join('');
const renderCoachWeek = () => '<div class="cw" data-cw><ul class="cw-key" aria-label="Gyms">' + ['brea', 'rsm', 'corona'].filter((id) => COACH_GYMS[id]).map((id) => '<li class="cw-' + id + '"><i aria-hidden="true">' + packGx(id, 'cw') + '</i><span><b>' + esc(COACH_GYMS[id].name) + '</b><small>' + esc(COACH_GYMS[id].region.split(' · ')[1] || COACH_GYMS[id].region) + '</small></span></li>').join('') + '<li class="cw-kslot"><i aria-hidden="true"></i><span><b>Open slot</b><small>Request it</small></span></li></ul>' +
  '<ol class="cw-grid"><li class="cw-side" aria-hidden="true"><span></span><span><i>Morning</i></span><span><i>Evening</i></span></li>' + [0, 1, 2, 3, 4, 5, 6].map((d) => { const am = cwCell(d, 'am'), pm = cwCell(d, 'pm');
    return '<li class="cw-day" data-cw-d="' + d + '"><h3><abbr title="' + WEEKDAYS[d] + '">' + CW_SHORT[d] + '</abbr><span class="cw-now" hidden>Today</span></h3>' +
    '<div class="cw-part' + (am ? '' : ' cw-none') + '"><p class="cw-pl">Morning</p>' + am + '</div><div class="cw-part' + (pm ? '' : ' cw-none') + '"><p class="cw-pl">Evening</p>' + pm + '</div></li>'; }).join('') + '</ol></div>';
// My story (2026-12-27): seven chapters in Jay's own words, one drawing each. Four drawings are the goal drawings; three are drawn here in the same style.
const ST_K = '#121416', ST_S = 'stroke="' + ST_K + '" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"';
const stSvg = (inner) => '<svg class="nf-fa" viewBox="0 0 64 64" fill="none" aria-hidden="true">' + inner + '</svg>';
const ST_ART = {
  breath: ['#FFE9E1', stSvg('<circle class="st-ring" cx="32" cy="36" r="27" stroke="#FF8A6B" stroke-width="1.600" stroke-dasharray="2 5"/><circle class="st-ring st-ring2" cx="32" cy="36" r="21" stroke="#F2B544" stroke-width="1.600" stroke-dasharray="2 5"/>' +
    '<path d="M32 7v15M32 22c-2 3-4 4-6 5M32 22c2 3 4 4 6 5" ' + ST_S + '/><g class="st-lungs"><path d="M28 24c-8-3-17 6-17 20 0 8 6 11 12 8 4-2 5-7 5-13z" fill="#FF8A6B" ' + ST_S + '/><path d="M36 24c8-3 17 6 17 20 0 8-6 11-12 8-4-2-5-7-5-13z" fill="#FF8A6B" ' + ST_S + '/>' +
    '<path d="M16 40c.5-5 3-9 7-11M48 40c-.5-5-3-9-7-11" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".8"/></g>')],
  mat: ['#DDF3EF', stSvg('<rect x="6" y="8" width="52" height="50" rx="9" fill="#2FB3A3" ' + ST_S + '/><circle cx="32" cy="33" r="19" stroke="#fff" stroke-width="2.400"/><circle cx="32" cy="33" r="6" stroke="#fff" stroke-width="2" stroke-dasharray="2 4"/>' +
    '<g class="st-orbit"><circle cx="21" cy="33" r="6.500" fill="#FF8A6B" ' + ST_S + '/><circle cx="43" cy="33" r="6.500" fill="#F2B544" ' + ST_S + '/><path d="M27.500 33h9" ' + ST_S + '/></g><path d="M11 14h8" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".7"/>')],
  rest: ['#ECEAE6', stSvg('<ellipse cx="32" cy="57" rx="20" ry="2.600" fill="' + ST_K + '" opacity=".1"/><rect x="8" y="20" width="44" height="26" rx="6" fill="#fff" ' + ST_S + '/><rect x="52" y="28" width="5" height="10" rx="2" fill="#C9CDD3" ' + ST_S + '/>' +
    '<rect x="13" y="25" width="9" height="16" rx="2.500" fill="#E5683F"/><rect class="st-cell st-cell2" x="25" y="25" width="9" height="16" rx="2.500" fill="#F2B544"/><rect class="st-cell st-cell3" x="37" y="25" width="9" height="16" rx="2.500" fill="#2FB3A3"/>' +
    '<path d="M14 12h4M22 9v6M46 52h6" stroke="' + ST_K + '" stroke-width="2" stroke-linecap="round" opacity=".3"/>')],
};
const stArt = (k) => (ST_ART[k] ? '<span class="st-chip" style="--tint:' + ST_ART[k][0] + '">' + ST_ART[k][1] + '</span>' : '<span class="st-chip" style="--tint:' + focusTint(k) + '">' + focusArt(k) + '</span>');
const STORY = [
  ['As a kid', 'breath', 'It started with asthma.', 'I had asthma as a kid. Breath was the first thing I had to work for, and I still pay attention to it in every session I coach.', ''],
  ['High school', 'mat', 'Wrestling got me moving.', 'I wrestled in high school. That mat was the start of my athletic journey.', ''],
  ['Sydney, Australia', 'muscle', 'I coached lifters in Sydney.', 'I trained clients in Sydney, Australia. The work was bodybuilding, lifting, HIIT and athletic movement like plyometrics.', '<ul class="st-tags"><li>Bodybuilding</li><li>Lifting</li><li>HIIT</li><li>Plyometrics</li></ul>'],
  ['2018', 'rest', 'A concussion stopped everything.', 'In 2018 I suffered a concussion. Constant migraines kept me out of training for years, and getting back was a struggle.', ''],
  ['During Covid', 'clubs', 'I picked up the clubs.', 'During Covid I got deep into club swings and built real mastery there, for shoulder mobility. They became my signature.', '<a class="st-link" href="/fitness/clubs-and-maces">See clubs and maces</a>'],
  ['After Covid', 'boxing', 'I made up for lost time.', 'I hired great coaches who pushed me, and I trained very hard to make up for the years I lost. I had my first fight, with reformer Pilates as my edge against younger competition and my way of staying injury free.', '<a class="st-link" href="/fitness/striking">See striking</a>'],
  ['Now', 'mobility', 'Today my focus is yoga.', 'Yoga is what I am deep in right now. I train it first. Then I teach it.', '<a class="st-link" href="/fitness/mobility-and-yoga">See mobility and yoga</a>'],
];
// How I coach: four steps, each a line the site already says. Proof: nine cards; the ones with a chapter number open that chapter of the story.
const COACH_HOW = [
  ['shoulders', 'First session', 'I check how you move.', 'Your first session starts with an assessment. Then we train.'],
  ['core', 'Your plan', 'I build it on your two goals.', 'Your twelve weeks are planned around the two goals you choose.'],
  ['boxing', 'Every session', 'I coach it myself.', 'One on one, and I push as hard as your form allows.'],
  ['conditioning', 'Every week', 'You check in with me.', 'I send you out to explore, and you bring it back to me.'],
];
const renderCoachHow = () => '<ol class="ch">' + COACH_HOW.map(([art, k, h, p], i) => '<li class="ch-i"><span class="ch-n">' + (i + 1) + '</span><span class="st-chip" style="--tint:' + focusTint(art) + '">' + focusArt(art) + '</span><p class="st-k">' + esc(k) + '</p><h3>' + esc(h) + '</h3><p>' + esc(p) + '</p></li>').join('') + '</ol>';
const COACH_PROOF = [
  [1, 'High school', 'Wrestling', 'The mat was the start of my athletic journey.'],
  [2, 'Sydney, Australia', 'Coached clients abroad', 'Bodybuilding, lifting, HIIT and plyometrics.'],
  [4, 'Signature specialty', 'Steel clubs and maces', 'Built during Covid, for shoulder mobility. Shield casts, mills and 360s.'],
  [5, 'The comeback', 'My first fight', 'I came back from years away, trained very hard and fought.'],
  [5, 'In certification', 'Reformer Pilates', 'My edge in the ring. Bookable now while I complete my certification.'],
  [6, 'Now', 'Yoga', 'More than 400 hours of yoga training, and it is my focus today.'],
  [null, 'Striking', 'Kickboxing and boxing', 'Pads, mitts and Thai pads, coached from the first stance to full rounds.', '/fitness/striking', 'See striking'],
  [null, 'Three in a row', 'SHRED wins', 'A body transformation challenge I won three times back to back.'],
  [null, 'Every week', 'Seven days on the floor', 'Classes at three gyms, private sessions around them.', '#schedule', 'See my class schedule'],
];
const renderCoachProof = () => '<ul class="cp">' + COACH_PROOF.map(([ch, k, h, p, href, label]) => '<li class="cp-i"><p class="st-k">' + esc(k) + '</p><h3>' + esc(h) + '</h3><p>' + esc(p) + '</p>' +
  (ch !== null ? '<a href="#story" data-st-jump="' + ch + '">Read chapter ' + (ch + 1) + '<span class="sr">: ' + esc(STORY[ch][0]) + '</span></a>' : href ? '<a href="' + href + '">' + esc(label) + '</a>' : '') + '</li>').join('') + '</ul>';
const renderStory = () => '<div class="st" data-st><ol class="st-rail" aria-label="Chapters">' + STORY.map(([k], i) => '<li><button type="button" data-st-go="' + i + '"' + (i ? '' : ' aria-current="step"') + '><i>' + (i + 1) + '</i><span>' + esc(k) + '</span></button></li>').join('') + '</ol>' +
  '<div class="st-stage">' + STORY.map(([k, art, h, p, more], i) => '<article class="st-pane' + (i ? '' : ' st-on') + '" data-st-pane="' + i + '"><div class="st-art">' + stArt(art) + '</div><div class="st-txt"><p class="st-k"><b>' + (i + 1) + ' of ' + STORY.length + '</b>' + esc(k) + '</p><h3>' + esc(h) + '</h3><p>' + esc(p) + '</p>' + more + '</div></article>').join('') + '</div>' +
  '<div class="st-nav"><button type="button" data-st-prev aria-label="Previous chapter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button><button type="button" class="st-next" data-st-next><span data-st-nx>Next: ' + esc(STORY[1][0]) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div></div>';
// The 12-pack stage (2026-11-27): one table feeds the dark panel and the four place cards beside it.
// A card that is hovered, focused or tapped swaps the panel to its place, in that gym's map colour.
// [id, colour, dark colour for text on cream, kicker, [line one, the perk], sentence, price note, button, book link, about link, [badge number, badge unit], sessions, card title, card link words]
const HOME_GX = '<svg class="nf-gx nf-gx-home" viewBox="0 0 64 64" fill="none" aria-hidden="true"><defs><clipPath id="gx-home"><circle cx="32" cy="32" r="27"/></clipPath></defs><circle class="gx-orbit" cx="32" cy="32" r="30.5" stroke="#FFC857" stroke-width="1.5" stroke-dasharray="2 5"/><circle cx="32" cy="32" r="27.5" fill="#1D2126" stroke="#FFC857" stroke-width="2.5"/><g clip-path="url(#gx-home)"><path d="M4 50h56v14H4z" fill="#2A2F36"/><rect x="40.500" y="14" width="5.500" height="11" rx="1" fill="#F4EFE9"/><path d="M14 51V30l18-15 18 15v21z" fill="#F4EFE9"/><path d="M10 32.500L32 14l22 18.500" stroke="#FFC857" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/><g class="gx-kb"><path d="M27.500 38a4.500 4.500 0 0 1 9 0" stroke="#121416" stroke-width="2.600" stroke-linecap="round"/><circle cx="32" cy="43" r="6.500" fill="#FFC857" stroke="#121416" stroke-width="1.200"/><circle cx="30" cy="41" r="1.600" fill="#fff" opacity=".75"/></g></g></svg>';
const PACK_PLACES = [
  ['brea', '#FF8A6B', '#B4472A', 'Brea · North OC', ['12 private sessions.', '3-year gym membership.'], '12 private sessions with individualized weekly programming.', '12 private sessions', 'Train With Me in Brea', 'loc=brea', 'where-brea', ['3', 'years'], 12, 'UFC Gym | Brea', 'Boxing, kickboxing, strength training, and athletic conditioning.', 'Includes a 3-year gym membership'],
  ['rsm', '#7FD3C8', '#1B7268', 'Rancho Santa Margarita · South OC', ['24 private half hours.', '1-year 9Round membership.'], '24 private 30-minute sessions with individualized weekly programming.', '24 sessions · 30 min', 'Train With Me at 9Round', 'loc=rancho-santa-margarita', 'where-rsm', ['1', 'year'], 24, '9Round | Rancho Santa Margarita', 'Private striking instruction and conditioning.', 'Includes a 1-year 9Round membership'],
  ['corona', '#B9A7F5', '#5B43C4', 'Corona · Inland Empire', ['12 private sessions.', '3 months of Club Studio.'], '12 private sessions with individualized weekly programming.', '12 private sessions', 'Train With Me in Corona', 'loc=corona&amp;dow=6', 'where-corona', ['3', 'months'], 12, 'Club Studio | Corona', 'Strength, conditioning, and multidisciplinary fitness.', 'Includes 3 months of Club Studio access'],
  ['home', '#FFC857', '#8A5A00', 'Your residence', ['12 private sessions.', 'In your own space.'], '12 private sessions with individualized weekly programming.', '12 private sessions', 'Book In-Home Training', 'loc=in-home', 'where-home', ['12', 'sessions'], 12, 'Private Residence', 'Individual coaching in the convenience of your own space.', '12 private sessions'],
];
const packGx = (id, n) => (id === 'home' ? HOME_GX : HOME_ART[id][1]).replace('id="gx-' + id + '"', 'id="gx-' + id + '-pk' + n + '"').replace('url(#gx-' + id + ')', 'url(#gx-' + id + '-pk' + n + ')').replace(' data-gx="gx-' + id + '"', '');
const packRing = (n) => { const f = (v) => v.toFixed(2); let t = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a); t += '<path style="--i:' + i + '" d="M' + f(100 + 82 * c) + ' ' + f(100 + 82 * sn) + 'L' + f(100 + 94 * c) + ' ' + f(100 + 94 * sn) + '"/>'; } return '<svg class="pk-ring" viewBox="0 0 200 200" fill="none" stroke-linecap="round" stroke-width="' + (n > 12 ? 7 : 11) + '" aria-hidden="true">' + t + '</svg>'; };
// The member question above the 12-pack stage (2026-12-27): "not yet" shows the packs, "I am a member" shows the member
// door: one card per gym, each opening the booking page as a member pricing inquiry (?member=1, read by pricefx.js).
const PACK_MEM = [
  ['brea', 'UFC Gym Brea', 'Brea · North OC', 'loc=brea', 'Brea'],
  ['rsm', '9Round Rancho Santa Margarita', 'Rancho Santa Margarita · 9Round', 'loc=rancho-santa-margarita', '9Round'],
  ['corona', 'Club Studio Corona', 'Corona · Inland Empire', 'loc=corona', 'Corona'],
];
const PKM_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
// The member door wears the 12-pack stage's own layout (dark panel left, place cards right, same classes), so the choice
// reads the same way and the section keeps its size when the answer changes.
const renderPackMember = () => { const P = (id) => PACK_PLACES.find((x) => x[0] === id), b0 = PACK_MEM[0], p0 = P(b0[0]);
  return '<div class="pk pkm-mem" data-pkm-pane="yes" data-pkm-m>' +
  '<article class="pk-stage" aria-labelledby="pkm-h" style="--pk-c:' + p0[1] + '">' +
  '<div class="pk-top"><h3 id="pkm-t">My private clients</h3><span class="nf-tag">For members · by inquiry</span></div>' +
  '<div class="pk-panes"><div class="pk-pane pk-on" style="--hg:' + p0[1] + '">' +
    '<div class="pk-txt"><p class="pk-k" data-pkm-k>' + b0[2] + '</p><p class="pk-h" id="pkm-h"><span>Take Your Training</span><b>Beyond the Group Class.</b></p>' +
    '<p class="pk-p">If you\'ve attended my classes, you\'ve already experienced how I coach. Private training gives us time to work on the details we can\'t always address in a group setting.</p><p class="pk-p">We\'ll refine your technique, identify what is holding you back, and develop a program that complements the classes you already attend.</p>' +
    '<ul class="pk-ul"><li>Individual attention and technical corrections</li><li>Training tailored to your ability</li><li>A structured plan that complements your classes</li><li>Preferred pricing for existing members, where available</li></ul></div>' +
    '<div class="pk-side"><div class="pk-art">' + packRing(12) + '<span data-pkm-gx>' + packGx(b0[0], 'ms') + '</span></div></div>' +
    '<div class="pk-buy"><p class="pk-price pk-lock"><b>By inquiry</b><span>Personal Training for Existing Members</span></p><div class="pk-go"><a class="nf-btn pk-btn pkm-go" data-pkm-btn href="/fitness/book?pack=12&amp;' + b0[3] + '&amp;member=1"><span data-pkm-bt>Inquire About Member Pricing</span>' + PKM_ARROW + '</a></div></div>' +
  '</div></div>' +
  '<div class="pk-push" data-pkm-perk><p><b>At UFC Gym Brea:</b> a complimentary first session with me.</p></div>' +
  '</article>' +
  '<div class="pk-cards" role="group" aria-label="Pick your gym">' + PACK_MEM.map(([id, name, k, q, short], i) => { const pl = P(id);
    return '<article class="pk-card' + (i ? '' : ' pk-on') + '" data-pkm-card="' + id + '" data-hg="' + pl[1] + '" data-k="' + k + '" data-q="' + q + '" data-short="' + short + '" style="--hg:' + pl[1] + ';--hgd:' + pl[2] + '">' +
      '<button type="button" class="pk-pick" aria-pressed="' + (i ? 'false' : 'true') + '" aria-label="' + name + ': I am a member here">' + packGx(id, 'mc') + '</button>' +
      '<div class="pk-c"><p class="pk-ck">' + k + '</p><h3>' + name + '</h3><p class="pk-cp"><span>I am a member here</span></p><a class="pk-book pkm-go" href="/fitness/book?pack=12&amp;' + q + '&amp;member=1">Inquire About Member Pricing</a></div></article>'; }).join('') +
    '<article class="pk-card pkm-who" style="--hg:#E3E8EE;--hgd:#6B7480"><i class="pk-pick pkm-star" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><defs><linearGradient id="fs-a" x1="18" y1="14" x2="46" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFF6DF"/><stop offset="1" stop-color="#E7C97F"/></linearGradient><linearGradient id="fs-b" x1="18" y1="14" x2="46" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#D9B45F"/><stop offset="1" stop-color="#8C6A22"/></linearGradient><radialGradient id="fs-d" cx="26" cy="22" r="30" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3A3F47"/><stop offset="1" stop-color="#0C0D0F"/></radialGradient></defs><circle class="fs-ring" cx="32" cy="32" r="30.500" stroke="#B8944A" stroke-width="1.400" stroke-dasharray=".6 2.594"/><circle cx="32" cy="32" r="27.500" fill="url(#fs-d)" stroke="#D9B45F" stroke-width="1.200"/><g class="fs-gui" stroke="#D9B45F" stroke-width=".45" opacity=".5"><ellipse cx="32" cy="32" rx="25" ry="9.500" transform="rotate(0 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9.500" transform="rotate(20 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9.500" transform="rotate(40 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9.500" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9.500" transform="rotate(80 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9.500" transform="rotate(100 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9.500" transform="rotate(120 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9.500" transform="rotate(140 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9.500" transform="rotate(160 32 32)"/></g><circle cx="32" cy="32" r="19.500" fill="#121416" stroke="#D9B45F" stroke-width=".7" stroke-dasharray="1 1.600"/><g class="fs-star"><path d="M32 32L28.24 26.82 32.00 16.50z" fill="url(#fs-a)"/><path d="M32 32L32.00 16.50 35.76 26.82z" fill="url(#fs-b)"/><path d="M32 32L35.76 26.82 46.74 27.21z" fill="url(#fs-a)"/><path d="M32 32L46.74 27.21 38.09 33.98z" fill="url(#fs-b)"/><path d="M32 32L38.09 33.98 41.11 44.54z" fill="url(#fs-a)"/><path d="M32 32L41.11 44.54 32.00 38.40z" fill="url(#fs-b)"/><path d="M32 32L32.00 38.40 22.89 44.54z" fill="url(#fs-a)"/><path d="M32 32L22.89 44.54 25.91 33.98z" fill="url(#fs-b)"/><path d="M32 32L25.91 33.98 17.26 27.21z" fill="url(#fs-a)"/><path d="M32 32L17.26 27.21 28.24 26.82z" fill="url(#fs-b)"/><path d="M32.00 16.50L35.76 26.82L46.74 27.21L38.09 33.98L41.11 44.54L32.00 38.40L22.89 44.54L25.91 33.98L17.26 27.21L28.24 26.82z" stroke="#FFF6DF" stroke-width=".6" stroke-linejoin="round"/></g><path class="fs-glint" d="M44 14l1.200 3.300 3.300 1.200-3.300 1.200L44 23l-1.200-3.300-3.300-1.200 3.300-1.200z" fill="#fff"/></svg></i>' +
      '<div class="pk-c" role="group" aria-label="My inner circle: people who know me and returning clients"><p class="pk-ck">My inner circle</p>' +
      '<div class="pkm-ticks"><label><input type="checkbox" data-pkm-flag="friend"><span>I know Nathan</span></label><label><input type="checkbox" data-pkm-flag="back"><span>I have trained with Nathan</span></label></div></div></article>' +
  '</div></div>'; };
const renderPackStage = () => '<div class="pkm" id="member-pricing" data-pkm><div class="pkm-q" role="group" aria-label="Do you already have a gym membership?"><p>Do You Already Have a Gym Membership?</p>' +
  '<div class="pkm-sw"><button type="button" data-pkm-set="no" aria-pressed="true">I Need a Membership</button><button type="button" data-pkm-set="yes" aria-pressed="false">I\'m Already a Member</button></div></div>' +
  '<div class="pkm-cell"><div class="pkm-pane" data-pkm-pane="no">' + renderPackStageInner() + '</div>' + renderPackMember() + '</div></div>';
const renderPackStageInner = () => '<div class="pk" data-pk>' +
  '<article class="pk-stage" aria-labelledby="p12" style="--pk-c:' + PACK_PLACES[0][1] + '">' +
  '<div class="pk-top"><h3 id="p12">Private Coaching Program</h3><span class="nf-tag">Once a week · one price at every place</span></div>' +
  '<div class="pk-panes">' + PACK_PLACES.map(([id, hg, , k, h, p, note, btn, q, about, badge, n], i) => '<div class="pk-pane' + (i ? '' : ' pk-on') + '" data-pk-pane="' + id + '" style="--hg:' + hg + '">' +
    '<div class="pk-txt"><p class="pk-k">' + k + '</p><p class="pk-h"><span>' + h[0] + '</span><b>' + h[1] + '</b></p><p class="pk-p">' + p + '</p>' +
    '<ul class="pk-ul"><li>Training built around your two primary goals</li><li>Individual technique instruction</li><li>Progress assessments</li><li>Guidance for training between sessions</li></ul></div>' +
    '<div class="pk-side"><div class="pk-art">' + packRing(n) + packGx(id, 's') + '<span class="pk-badge"><b>' + badge[0] + '</b><small>' + badge[1] + '</small></span></div><a class="pk-about" href="/fitness#' + about + '">How it works here</a></div>' +
    '<div class="pk-buy"><p class="pk-price pk-lock"><b>Package Pricing</b><span>' + note + ' · shown at checkout</span></p><div class="pk-go"><a class="nf-btn pk-btn" href="/fitness/book?pack=12&amp;' + q + '">' + btn + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></div></div>' +
    '</div>').join('') + '</div>' +
  '<div class="pk-push"><p>Prefer to train more frequently? Complete your twelve sessions over six weeks.</p><a href="/fitness/book?pack=12&amp;pace=2">Explore Twice-Weekly Coaching</a></div>' +
  '</article>' +
  '<div class="pk-cards" role="group" aria-label="Pick where you train">' + PACK_PLACES.map(([id, hg, hgd, k, , , , btn, q, , , , title, what, inc], i) => '<article class="pk-card' + (i ? '' : ' pk-on') + '" id="pk-' + id + '" data-pk-card="' + id + '" data-hg="' + hg + '" style="--hg:' + hg + ';--hgd:' + hgd + '">' +
    '<button type="button" class="pk-pick" aria-pressed="' + (i ? 'false' : 'true') + '" aria-label="' + k.split(' · ')[0] + ': show what the package includes">' + packGx(id, 'c') + '</button>' +
    '<div class="pk-c"><h3>' + title.replace(/^(.*? \|) (.*)$/, '<span class="ph">$1</span> <span class="ph">$2</span>') + '</h3><p class="pk-cd">' + what + '</p><p class="pk-cp"><span>' + inc + '</span></p><a class="pk-book" href="/fitness/book?pack=12&amp;' + q + '">' + btn + '</a></div></article>').join('') + '</div></div>';
const renderCoachQa = () => '<div class="nf-faq cv-faq">' + COACH_QA.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('') + '</div>';
PAGES['fit-coach'].jsonld = [ld('ProfilePage', { name: 'Nathan J. Song', mainEntity: Object.assign({}, COACH, { workLocation: Object.values(COACH_GYMS).map((g) => ({ '@type': 'ExerciseGym', name: g.name, address: { '@type': 'PostalAddress', addressLocality: g.city, addressRegion: 'CA', addressCountry: 'US' } })) }) }),
  ld('FAQPage', { mainEntity: COACH_QA.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }), crumbs('coach', 'About Nathan')];
PAGES['fit-book'].jsonld = [crumbs('book', 'Book a time')];
PAGES['fit-guides'].jsonld = [crumbs('guides', 'Guides')];
PAGES['fit-near'].jsonld = [ld('BreadcrumbList', { itemListElement: [['Fitness', '/fitness'], ['Guides', '/fitness/guides'], ['Near me', '/fitness/guides/near-me']].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) })];
// Gym guides: an ItemList of the gyms in page order, so the list itself is readable by search engines.
for (const [key, id] of [['boxing', 'fit-guide-boxing'], ['kickboxing', 'fit-guide-kickboxing'], ['pilates', 'fit-guide-pilates'], ['yoga', 'fit-guide-yoga']]) {
  const g = GUIDES.guides[key];
  PAGES[id].jsonld = [ld('ItemList', { name: PAGES[id].og_title, numberOfItems: guideOrder(g).length, dateModified: GUIDES.checked,
    itemListElement: guideOrder(g).map((x, i) => ({ '@type': 'ListItem', position: i + 1, item: Object.assign({ '@type': 'SportsActivityLocation', name: x.name, address: { '@type': 'PostalAddress', addressLocality: x.city, addressRegion: 'CA' } }, x.p ? { url: SITE + '/fitness/guides/gyms/' + x.p.slug } : x.site ? { url: x.site } : {}) })) }),
  ld('BreadcrumbList', { itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Fitness', item: SITE + '/fitness' }, { '@type': 'ListItem', position: 2, name: 'Guides', item: SITE + '/fitness/guides' }, { '@type': 'ListItem', position: 3, name: PAGES[id].og_title, item: SITE + PAGES[id].path }] })];
}
const note = (key, slug, name, headline) => { PAGES[key].jsonld = [ld('Article', { headline, author: COACH, datePublished: '2026-11-10', mainEntityOfPage: SITE + '/fitness/' + slug }), ld('BreadcrumbList', { itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Fitness', item: SITE + '/fitness' }, { '@type': 'ListItem', position: 2, name: "Coach's notes", item: SITE + '/fitness/notes' }, { '@type': 'ListItem', position: 3, name, item: SITE + '/fitness/' + slug }] })]; };
PAGES['fit-notes'].jsonld = [crumbs('notes', "Coach's notes")];
note('fit-note-warmup', 'notes/warm-up', 'Warm-up', 'A ten minute warm-up in four parts');
note('fit-note-habit', 'notes/habit-guide', 'The habit guide', 'How to build a training habit, and what a coach adds');
note('fit-note-fixed', 'notes/fixed-day', 'Same day, every week', 'The same day every week beats a good intention');
note('fit-note-one', 'notes/start-with-one', 'Start with one', 'Start with one session a week, add a second');
note('fit-note-twelve', 'notes/twelve-weeks', 'Twelve weeks', 'Why the pack is twelve weeks');
note('fit-note-bands', 'notes/band-workouts', 'Band workouts', 'A full resistance band workout');
note('fit-note-recovery', 'notes/recovery-room', 'Recovery room', 'The recovery room: what each tool is and what the research says');
note('fit-note-ac', 'notes/ac-joint', 'AC joint', 'A sore AC joint: what helps and where acupuncture fits');
PAGES['fit-path'].jsonld = [crumbs('path', 'The path'), ld('ItemList', { name: 'The five pillars', itemListElement: PATH.pillars.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p[1], description: p[2] })) })];
for (const [k, id] of [['boxing', 'fit-guide-boxing'], ['kickboxing', 'fit-guide-kickboxing'], ['pilates', 'fit-guide-pilates'], ['yoga', 'fit-guide-yoga']]) PAGES[id].count_word = guideN(k) > 20 ? String(guideN(k)) : capWord(guideN(k));
PAGES['fit-guides'].n_boxing = capWord(guideN('boxing')); PAGES['fit-guides'].n_kick = capWord(guideN('kickboxing')); PAGES['fit-guides'].n_pilates = capWord(guideN('pilates')); PAGES['fit-guides'].n_yoga = capWord(guideN('yoga'));
// One page per gym that has a profile (`p`) in guides.json. Every fact on it comes from p.src.
const GUIDE_META = { boxing: ['fit-guide-boxing', 'Boxing gym', 'Boxing gyms'], kickboxing: ['fit-guide-kickboxing', 'Kickboxing and Muay Thai gym', 'Kickboxing and Muay Thai gyms', 'More kickboxing and Muay Thai gyms'], pilates: ['fit-guide-pilates', 'Reformer Pilates studio', 'Reformer Pilates studios', 'More reformer Pilates studios'], yoga: ['fit-guide-yoga', 'Yoga studio', 'Yoga studios', 'More yoga studios'] };
GUIDE_META.boxing[3] = 'More boxing gyms';
const GUIDE_CTA = { boxing: ['boxing', 'A gym class moves fast. Twelve private sessions with me cover stance, footwork and conditioning, so you walk into any gym on this list ready to keep up.'], kickboxing: ['kickboxing', 'A gym class moves fast. Twelve private sessions with me cover stance, footwork and conditioning, so you walk into any gym on this list ready to keep up.'], pilates: ['pilates', 'A group reformer class moves fast. Twelve private sessions with me build the core control, breathing and spring work first, so you walk into any studio on this list ready to keep up.'], yoga: ['mobility', 'A studio class moves at the pace of the room. Twelve private sessions with me build the mobility, breathing and basic postures first, so you walk into any studio on this list at ease.'] };
const REGION_NAME = { LA: 'Los Angeles', OC: 'Orange County', IE: 'Inland Empire' };
const CHECKED_DAY = new Date(GUIDES.checked + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
function gymBody(key, x) {
  const [gid, kind, plural] = GUIDE_META[key]; const g = GUIDES.guides[key]; const q = x.p; const unit = g.unit || 'gym';
  const ext = (href, text, cls) => '<a' + (cls ? ' class="' + cls + '"' : '') + ' href="' + href + '" target="_blank" rel="noopener">' + text + '<span class="sr"> (opens in a new tab)</span></a>';
  const rows = [
    q.since ? ['Since', esc(q.since)] : null,
    ...(q.people || []).map(([role, name]) => [esc(role), esc(name)]),
    q.address ? ['Address', esc(q.address)] : null,
    q.offers ? ['What it offers', '<ul>' + q.offers.map((o) => '<li>' + esc(o) + '</li>').join('') + '</ul>'] : null,
    x.heat ? ['Room', ({ hot: 'Heated classes', none: 'No heated classes listed', both: 'Heated and unheated classes' })[x.heat]] : null,
    q.hours ? ['Hours', esc(q.hours)] : null,
    q.price ? ['Prices', esc(q.price)] : null,
    (x.site || x.instagram) ? ['Official links', [x.site ? ext(x.site, 'Official site') : '', x.instagram ? ext(x.instagram, 'Instagram') : ''].filter(Boolean).join(' · ')] : null,
    ['Last checked', '<time datetime="' + GUIDES.checked + '">' + CHECKED_DAY + '</time>'],
  ].filter(Boolean);
  const near = g.gyms.filter((y) => y.p && y !== x).sort((a, b) => (b.region === x.region) - (a.region === x.region)).slice(0, 4);
  return [
    '<section class="nf-hero sub nf-gd nf-gp" aria-labelledby="gp-h" style="padding-bottom:10px">', '  <div class="wrap">', '    <div>',
    '      <p class="nf-crumb"><a href="/fitness">Fitness</a> / <a href="/fitness/guides">Guides</a> / <a href="' + PAGES[gid].path + '">' + plural + '</a> / ' + esc(x.name) + '</p>',
    '      <p class="nf-k nf-bk-k nf-gp-k">' + gic(KEY_ICON[key]) + kind + ' · ' + esc(x.city) + ' · ' + REGION_NAME[x.region] + '</p>',
    '      <h1 id="gp-h" class="nf-gp-h1">' + esc(x.name) + '</h1>',
    '      <p class="nf-lede">' + esc(x.known) + (q.about ? ' ' + esc(q.about) : '') + '</p>',
    '      <div class="nf-ctas">' + (x.site ? ext(x.site, 'Visit the official site', 'nf-btn') : '') + (x.instagram ? ext(x.instagram, 'See its Instagram', 'nf-btn') : '') + (x.lat ? '<a class="nf-btn" href="/fitness/guides/near-me?focus=' + q.slug + '">See it on the map</a>' : '') + '</div>',
    '      <p class="nf-gp-ck">Checked ' + CHECKED_DAY + ' · Independent profile · No paid placement</p>',
    '    </div>', '  </div>', '</section>', '',
    '<section class="nf-sec tight" aria-labelledby="gp-facts">', '  <div class="wrap nf-gp-grid">',
    '    <div>',
    '      <h2 id="gp-facts" class="nf-gp-h2">The facts</h2>',
    '      <dl class="nf-gp-dl">' + rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') + '</dl>',
    '      <p class="nf-note nf-gp-src"><b>Where this comes from:</b> ' + q.src.map(([t, u]) => ext(u, esc(t))).join(' · ') + '. Hours, prices and coaches change, so confirm with the ' + unit + ' before you go. NJS Fitness is not affiliated with ' + esc(x.name) + '. Something wrong or out of date? <a href="/fitness/book">Tell me</a>.</p>',
    '    </div>',
    '    <aside class="nf-gp-me" aria-labelledby="gp-me">',
    '      <p class="nf-k">From the coach who wrote this</p>',
    '      <h2 id="gp-me">Learn the basics one on one first.</h2>',
    '      <p>' + GUIDE_CTA[key][1] + '</p>',
    '      <a class="nf-btn nf-coral" href="/fitness/book?pack=12&focus=' + (key === 'boxing' ? 'boxing' : 'kickboxing') + '">Book your first session</a>',
    '      <p class="nf-gp-me-n">I confirm by email.</p>',
    '    </aside>',
    '  </div>', '</section>', '',
    '<section class="nf-sec tight" aria-labelledby="gp-more">', '  <div class="wrap">',
    '    <div class="nf-h"><div><p class="nf-k">Keep looking</p><h2 id="gp-more">' + GUIDE_META[key][3] + '</h2></div><p><a class="nf-gp-all" href="' + PAGES[gid].path + '">See the full list</a></p></div>',
    '    <div class="nf-cards c2">' + near.map((y) => '<a class="nf-card" href="/fitness/guides/gyms/' + y.p.slug + '"><p class="nf-k">' + esc(y.city) + ' · ' + y.region + '</p><h3>' + esc(y.name) + '</h3><p>' + esc(y.known) + '</p><span class="nf-more">Open the profile</span></a>').join('') + '</div>',
    '  </div>', '</section>'].join('\n');
}
for (const key of Object.keys(GUIDE_META)) for (const x of GUIDES.guides[key].gyms) {
  if (!x.p) continue;
  const [gid, kind, plural] = GUIDE_META[key]; const slug = 'guides/gyms/' + x.p.slug; const id = 'fit-gym-' + x.p.slug;
  PAGES[id] = { ...fitPage(slug, x.name, x.name + ', ' + x.city + ': Coaches, Classes and Official Links · NJS Fitness',
    x.name + ' in ' + x.city + ': who runs it, what it offers, the address and its official links. Checked ' + CHECKED_DAY + '. An independent profile by a working coach.', null), tpl: 'fit-gym', gymref: [key, x] };
  const founder = (x.p.people || []).find(([role]) => /^Founder/.test(role));
  PAGES[id].jsonld = [
    ld('SportsActivityLocation', Object.assign({ name: x.name, description: x.known, address: Object.assign({ '@type': 'PostalAddress', addressLocality: x.city, addressRegion: 'CA', addressCountry: 'US' }, x.p.address ? { streetAddress: x.p.address } : {}) },
      x.site ? { url: x.site } : {}, x.instagram ? { sameAs: [x.instagram] } : {}, x.p.since ? { foundingDate: x.p.since } : {}, founder ? { founder: { '@type': 'Person', name: founder[1].split(',')[0] } } : {})),
    ld('WebPage', { name: PAGES[id].og_title, url: SITE + PAGES[id].path, dateModified: GUIDES.checked, author: COACH, isPartOf: { '@type': 'WebPage', url: SITE + PAGES[gid].path } }),
    ld('BreadcrumbList', { itemListElement: [['Fitness', '/fitness'], ['Guides', '/fitness/guides'], [plural, PAGES[gid].path], [x.name, PAGES[id].path]].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) })];
}
for (const [k, id] of [['boxing', 'fit-guide-boxing'], ['kickboxing', 'fit-guide-kickboxing'], ['pilates', 'fit-guide-pilates'], ['yoga', 'fit-guide-yoga']]) PAGES[id].art = k;
// NJS Athletes (wave 1, 2026-12-26): the roster at /fitness/athletes and one page per athlete, from
// partials/fitness/athletes.json. Only a published athlete gets a page, and the hub exists only once one is
// published, so an empty or unreleased roster builds nothing. NJS_ATHLETES_PREVIEW=<file> builds every row of
// that file instead, noindex and under a ribbon: sample content lives outside the repo, never in it.
const ATH_PREVIEW = process.env.NJS_ATHLETES_PREVIEW || '';
const ATH = JSON.parse(readFileSync(ATH_PREVIEW || join(ROOT, 'partials/fitness/athletes.json'), 'utf8'));
const ATH_LIST = ATH.athletes.filter((a) => ATH_PREVIEW || a.published);
const ATH_TINT = ['pink', 'violet', 'coral', 'gold'];
// Sponsor buttons show only once payments exist (athletes.json "sponsor": true). A row with role "instructor" is a
// guest instructor Jay features: they can be booked at their own link and sponsored into a session with him.
const ATH_SPONSOR = !!ATH.sponsor;
const athGuest = (a) => a.role === 'instructor';
{
  PAGES['fit-athletes'] = { ...fitPage('athletes', 'Athletes', 'NJS Athletes: The Roster of People I Coach · NJS Fitness',
    'Meet the athletes Nathan J. Song coaches in boxing, kickboxing, strength and mobility. Browse the roster and follow each training journal, session by session.', null),
    tpl: 'fit-athletes', xcss: 'athletes', roster: true, noindex: !!ATH_PREVIEW };
  PAGES['fit-athletes'].jsonld = [ld('CollectionPage', { name: 'NJS Athletes: The Roster', url: SITE + '/fitness/athletes', author: COACH }), crumbs('athletes', 'Athletes')];
  ATH_LIST.forEach((a, i) => {
    const id = 'fit-athlete-' + a.slug;
    PAGES[id] = { ...fitPage('athletes/' + a.slug, a.name, a.name + (athGuest(a) ? ' · Guest Instructor' : ' · NJS Athlete ' + a.no) + ' · NJS Fitness',
      athGuest(a) ? a.name + ', guest instructor in the NJS circle: ' + a.disciplines.join(' and ').toLowerCase() + '. Book a class, or sponsor a session with Nathan J. Song.' : a.name + ', NJS Athlete ' + a.no + ', coached by Nathan J. Song' + (a.disciplines.length ? ' in ' + a.disciplines.join(' and ').toLowerCase() : '') + '. Training journal, video log and milestones.', null),
      tpl: 'fit-athlete', xcss: 'athletes', athlete: a, tint: ATH_TINT[i % 4], noindex: !!ATH_PREVIEW };
    PAGES[id].jsonld = [ld('ProfilePage', { name: a.name, url: SITE + PAGES[id].path, author: COACH }),
      ld('BreadcrumbList', { itemListElement: [['Fitness', '/fitness'], ['Athletes', '/fitness/athletes'], [a.name, PAGES[id].path]].map(([name, path], k) => ({ '@type': 'ListItem', position: k + 1, name, item: SITE + path })) })];
  });
}
// Watch (2026-12-27): Jay's Instagram on the site. Instagram's own profile embed shows the latest posts and keeps
// itself current; posts listed in partials/fitness/instagram.json are pinned below as single embeds. Every frame is
// lazy, so nothing from Instagram loads until it scrolls into view.
const IG = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/instagram.json'), 'utf8'));
PAGES['fit-watch'] = { ...fitPage('watch', 'Watch', 'Watch Nathan J. Song Coach: Boxing, Kickboxing and Mobility on Film · NJS Fitness',
  'Watch Nathan J. Song coach: combinations, pad rounds and drills from his sessions, embedded from Instagram (@' + IG.handle + ').', null), tpl: 'fit-watch', xcss: 'watch', watch: true };
PAGES['fit-watch'].jsonld = [ld('CollectionPage', { name: 'Watch Nathan J. Song coach', url: SITE + '/fitness/watch', author: COACH }), crumbs('watch', 'Watch')];
function watchBody() {
  // Watch: every video in one place, filtered by where it lives (Instagram, YouTube) and by what it shows. A platform with
  // no address in social.json shows as "Soon" and cannot be picked; topic chips appear only when pinned videos carry one.
  const prof = 'https://www.instagram.com/' + IG.handle + '/';
  const frame = (src, title, cls) => '<div class="wt-frame ' + cls + '"><iframe src="' + esc(src) + '" title="' + esc(title) + '" loading="lazy" allowtransparency="true" allowfullscreen scrolling="no" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
  const yt = (u) => { const m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{6,})/.exec(u); return m ? m[1] : null; };
  const vids = IG.posts.map((x) => { const id = yt(x.url); return { plat: id ? 'youtube' : 'instagram', src: id ? 'https://www.youtube-nocookie.com/embed/' + id : x.url.replace(/\/?$/, '/') + 'embed/', title: x.title || '', topic: x.topic || '' }; });
  const SOC = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/social.json'), 'utf8'));
  const live = (id) => id === 'instagram' || vids.some((v) => v.plat === id) || !!(SOC.find((r) => r[0] === id) || [])[3];
  const PL = [['all', 'All'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['facebook', 'Facebook']];
  const PIC = { all: '<path d="M4 6h7v7H4zM13 6h7v7h-7zM4 15h7v3H4zM13 15h7v3h-7z"/>', instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.600"/><circle cx="16.700" cy="7.300" r=".8"/>', youtube: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.500 9.500v5l4.500-2.500z"/>', facebook: '<circle cx="12" cy="12" r="9"/><path d="M13 20v-7h2.500l.5-3H13V8.500c0-1 .5-1.500 1.500-1.500H16"/>' };
  const topics = [...new Set(vids.map((v) => v.topic).filter(Boolean))];
  const chips = '<div class="wt-bar" data-wt><div class="wt-chips" role="group" aria-label="Where the video lives">' + PL.map(([id, name], i) => { const on = id === 'all' || live(id);
      return '<button type="button" data-wt-plat="' + id + '" aria-pressed="' + (i ? 'false' : 'true') + '"' + (on ? '' : ' disabled') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + PIC[id] + '</svg>' + name + (on ? '' : '<small>Soon</small>') + '</button>'; }).join('') + '</div>' +
    (topics.length > 1 ? '<div class="wt-chips wt-topics" role="group" aria-label="What the video shows"><button type="button" data-wt-topic="" aria-pressed="true">Everything</button>' + topics.map((t) => '<button type="button" data-wt-topic="' + esc(t) + '" aria-pressed="false">' + esc(t) + '</button>').join('') + '</div>' : '') + '</div>';
  return ['<section class="wt-hero" aria-labelledby="wt-h">', '  <div class="wrap">',
    '    <p class="nf-crumb"><a href="/fitness">Fitness</a> / Watch</p>', '    <p class="nf-k">On film</p>', '    <h1 id="wt-h">Watch me coach.</h1>',
    '    <p class="wt-lede">Combinations, pad rounds and drills from my sessions. Watch how I coach, then come and feel it in person.</p>',
    '    <p class="wt-ctas"><a class="btn btn-lime" href="/fitness/book">Book your first session</a><a class="btn" href="' + prof + '" target="_blank" rel="noopener">Follow @' + esc(IG.handle) + '<span class="sr"> on Instagram (opens in a new tab)</span></a></p>',
    chips, '  </div>', '</section>',
    '<section class="wt-sec" aria-labelledby="wt-latest" data-wt-item data-plat="instagram">', '  <div class="wrap">', '    <h2 id="wt-latest">Latest from my Instagram</h2>',
    frame(prof + 'embed/', 'The latest posts from @' + IG.handle + ' on Instagram', 'wt-prof'),
    '    <p class="wt-note">If the posts do not load here, <a href="' + prof + '" target="_blank" rel="noopener">open my Instagram</a>.</p>', '  </div>', '</section>',
    vids.length ? ['<section class="wt-sec" aria-labelledby="wt-picks">', '  <div class="wrap">', '    <h2 id="wt-picks">Start with these</h2>',
      '    <div class="wt-grid">' + vids.map((v) => '<figure data-wt-item data-plat="' + v.plat + '" data-topic="' + esc(v.topic) + '">' + frame(v.src, v.title || 'A video from Nathan J. Song', v.plat === 'youtube' ? 'wt-yt' : 'wt-post') + '<figcaption>' + (v.topic ? '<small>' + esc(v.topic) + '</small>' : '') + esc(v.title) + '</figcaption></figure>').join('') + '</div>',
      '    <p class="wt-none" data-wt-none hidden>Nothing under that filter yet.</p>', '  </div>', '</section>'].join('\n') : ''].join('\n');
}
// The fitness home's film strip: one video playing in the page, then the way to the Watch page. Jay, 2026-12-28: it plays
// here, with its real preview showing (a drawn poster that opened a pop-up was tried first and replaced the same day). The
// frame is lazy, so Instagram or YouTube load only when the strip is near, and its height is fixed, so nothing shifts.
// It shows the first pinned video in instagram.json, or the one marked "home": true; with none, the profile's latest posts.
function homeFilm(cls) {
  const prof = 'https://www.instagram.com/' + IG.handle + '/';
  const pick = IG.posts.find((x) => x.home) || IG.posts[0];
  const ytid = pick && (/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{6,})/.exec(pick.url) || [])[1];
  const src = !pick ? prof + 'embed/' : ytid ? 'https://www.youtube-nocookie.com/embed/' + ytid : pick.url.replace(/\/?$/, '/') + 'embed/';
  const title = pick && pick.title ? pick.title : 'The latest posts from @' + IG.handle + ' on Instagram';
  const kind = ytid ? 'yt' : pick ? 'post' : 'prof';
  return '<figure class="hw-fig ' + cls + ' hw-k-' + kind + '"><div class="hw-frame hw-' + kind + '"><iframe src="' + esc(src) + '" title="' + esc(title) + '" loading="lazy" allowtransparency="true" allowfullscreen scrolling="no" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>' +
    '<figcaption><b>On film</b><a href="' + prof + '" target="_blank" rel="noopener">Follow @' + esc(IG.handle) + '<span class="sr"> on Instagram (opens in a new tab)</span></a></figcaption></figure>';
}
function renderHomeWatch() {
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  return ['<section class="nf-sec tight hw-sec" id="watch" aria-labelledby="hw-h">', '  <div class="wrap">', '    <div class="hw">',
    '      ' + homeFilm('hw-solo'),
    '      <div class="hw-t"><p class="nf-k">On film</p><h2 id="hw-h">Watch Me Coach</h2><p>Combinations, pad rounds and drills from my sessions. Watch how I coach, then come and feel it in person.</p>',
    '        <p class="hw-go"><a class="hw-more" href="/fitness/watch">See All Videos' + arrow + '</a></p></div>',
    '    </div>', '  </div>', '</section>'].join('\n');
}
const ATH_GLOVE = '<svg viewBox="0 0 96 96" aria-hidden="true"><path d="M30 22c0-8 8-12 18-12h10c12 0 20 8 20 20v16c0 12-8 20-20 20H42c-10 0-16-6-16-14V40c-6 0-10-4-10-10s6-10 14-8z" fill="var(--ath-c)" stroke="#121416" stroke-width="4" stroke-linejoin="round"/><path d="M30 22v24" stroke="#121416" stroke-width="4" stroke-linecap="round"/><rect x="34" y="66" width="36" height="20" rx="6" fill="#fff" stroke="#121416" stroke-width="4"/><path d="M34 76h36" stroke="#121416" stroke-width="3"/></svg>';
// A face is the athlete's approved photo, else the animal they picked in the portal (the same twelve, drawn by
// Goldsmith; avatar() stamps fresh ids on every call, so call it once per place), else the glove.
const athFace = (a) => (a.photo ? '<img src="' + a.photo + '" alt="' + esc(a.name) + '" loading="lazy" decoding="async">' : a.avatar && ATH_ANIMALS[a.avatar] ? '<span class="ath-av" style="--ath-avbg:' + ATH_ANIMALS[a.avatar].bg + '">' + athAvatar(a.avatar, 'go') + '</span>' : ATH_GLOVE);
const athRibbon = () => (ATH_PREVIEW ? '<p class="ath-rib" role="note"><b>Preview.</b> Sample content stands in for real sessions, photos and videos. Not public, not indexed.</p>' : '');
// Cover art, second pass (Goldsmith, 2026-12-26). A ring at night: a rose spotlight from the top, three ropes sagging
// into a padded corner post, the roster number as champagne-edged numerals, and one prop for what the athlete trains
// (heavy bag, kettlebell or lotus). Light comes from the top left on every solid; shading is a gradient, never a blur.
// Every id carries a suffix from a counter: these covers repeat on a page and a fixed id would resolve to the first
// copy, which a filter can hide. Key art sits between x 200 and 1000 so the card's crop never cuts it.
let athUid = 0;
const athSpark = (x, y, r, d) => '<path class="ath-tw" style="animation-delay:' + d + 's" d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'z" fill="#fff"/>';
const ATH_PROP = {
  bag: (u) => '<ellipse cx="700" cy="230" rx="58" ry="6" fill="#000" fill-opacity=".5"/><g class="ath-cov-bag"><path d="M700 0v30" stroke="#CFC6CC" stroke-width="3"/><circle cx="700" cy="33" r="5" fill="#CFC6CC"/><path d="M700 36 674 64M700 36l-9 28M700 36l9 28M700 36l26 28" stroke="#CFC6CC" stroke-width="2.2" stroke-linecap="round"/>' +
    '<rect x="666" y="60" width="68" height="152" rx="28" fill="var(--ath-c2)"/><rect x="666" y="98" width="68" height="13" fill="var(--ath-c)"/><rect x="666" y="172" width="68" height="5" fill="#000" fill-opacity=".18"/><rect x="666" y="60" width="68" height="152" rx="28" fill="url(#ath-sh' + u + ')"/>' +
    '<path d="M700 66v140" stroke="#000" stroke-opacity=".22" stroke-width="1.6" stroke-dasharray="3 6"/><path d="M682 80v96" stroke="#fff" stroke-opacity=".42" stroke-width="5" stroke-linecap="round"/><ellipse cx="700" cy="64" rx="30" ry="7" fill="#000" fill-opacity=".28"/></g>',
  bell: (u) => '<ellipse cx="700" cy="230" rx="62" ry="7" fill="#000" fill-opacity=".5"/><path d="M670 150c-14-56 74-56 60 0" stroke="var(--ath-c2)" stroke-width="15" stroke-linecap="round"/><path d="M670 150c-14-56 74-56 60 0" stroke="#000" stroke-opacity=".28" stroke-width="15" stroke-linecap="round" stroke-dasharray="0 62 80"/><path d="M675 142c-8-40 46-44 52-12" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M700 138c32 0 52 22 52 48 0 22-12 40-22 44h-60c-10-4-22-22-22-44 0-26 20-48 52-48z" fill="var(--ath-c2)"/><path d="M700 138c32 0 52 22 52 48 0 22-12 40-22 44h-60c-10-4-22-22-22-44 0-26 20-48 52-48z" fill="url(#ath-sh' + u + ')"/><circle cx="700" cy="186" r="20" fill="none" stroke="var(--ath-c)" stroke-width="4"/><path d="M666 166c4-12 14-18 24-20" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>',
  lotus: () => '<ellipse cx="700" cy="230" rx="92" ry="7" fill="#000" fill-opacity=".45"/><g class="ath-cov-lotus">' + [[-62, 'var(--ath-c2)', .55], [62, 'var(--ath-c2)', .55], [-34, 'var(--ath-c)', .8], [34, 'var(--ath-c)', .8], [0, 'var(--ath-c)', 1]].map(([r, c, o]) => '<g transform="rotate(' + r + ' 700 222)"><path d="M700 112c-26 34-26 80 0 110 26-30 26-76 0-110z" fill="' + c + '" fill-opacity="' + o + '"/><path d="M700 126c-10 26-10 62 0 88" stroke="#fff" stroke-opacity=".35" stroke-width="2.2" stroke-linecap="round"/></g>').join('') + '</g><path d="M612 224q88 16 176 0" stroke="var(--ath-c2)" stroke-width="5" stroke-linecap="round"/>',
};
const athProp = (a) => { const k = ((a && a.disciplines[0]) || '').toLowerCase(); return /strength|condition/.test(k) ? 'bell' : /mobil|yoga|pilates/.test(k) ? 'lotus' : 'bag'; };
const athCover = (a) => {
  const u = athUid++; const guest = a && athGuest(a); const no = a && !guest ? a.no : '';
  const rope = (y) => '<path d="M-20 ' + (y + 34) + 'Q470 ' + (y + 58) + ' 950 ' + y + '" stroke="var(--ath-c)" stroke-width="5" stroke-linecap="round"/><path d="M-20 ' + (y + 32) + 'Q470 ' + (y + 56) + ' 950 ' + (y - 2) + '" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/>';
  const star = () => { const P = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 36 : 84, t = (-90 + k * 36) * Math.PI / 180; P.push([Math.round(430 + r * Math.cos(t)), Math.round(126 + r * Math.sin(t))]); } return P.map((q, k) => '<path d="M430 126L' + q.join(' ') + 'L' + P[(k + 1) % 10].join(' ') + 'z" fill="#E9C98F" fill-opacity="' + (k % 2 ? '.30' : '.14') + '"/>').join('') + '<path d="M' + P.map((q) => q.join(' ')).join('L') + 'z" stroke="#E9C98F" stroke-opacity=".6" stroke-width="1.5" stroke-linejoin="round"/>'; };
  return '<svg class="ath-cov" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true"><defs>' +
    '<linearGradient id="ath-bg' + u + '" x2="0" y2="1"><stop stop-color="#21111C"/><stop offset="1" stop-color="#120910"/></linearGradient>' +
    '<radialGradient id="ath-gl' + u + '" cx="700" cy="20" r="420" gradientUnits="userSpaceOnUse"><stop stop-color="var(--ath-c)" stop-opacity=".55"/><stop offset="1" stop-color="var(--ath-c)" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="ath-co' + u + '" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="ath-sh' + u + '"><stop stop-color="#fff" stop-opacity=".16"/><stop offset=".38" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>' +
    '<linearGradient id="ath-nu' + u + '" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity=".03"/></linearGradient>' +
    '<pattern id="ath-g' + u + '" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0v24" stroke="#E9C98F" stroke-opacity=".08"/></pattern></defs>' +
    '<rect width="1200" height="260" fill="url(#ath-bg' + u + ')"/><rect width="1200" height="260" fill="url(#ath-g' + u + ')"/><rect width="1200" height="260" fill="url(#ath-gl' + u + ')"/>' +
    '<path d="M650-10h100l170 270H480z" fill="url(#ath-co' + u + ')"/>' +
    (no ? '<text x="236" y="182" fill="url(#ath-nu' + u + ')" stroke="#E9C98F" stroke-opacity=".45" stroke-width="1.5" font-family="Geist,system-ui,sans-serif" font-weight="800" font-size="176" letter-spacing="-7">' + no + '</text>' : guest ? star() : '') +
    rope(96) + rope(136) + rope(176) + '<path d="M470 150v82M250 158v80" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>' +
    '<rect x="962" y="62" width="26" height="198" rx="7" fill="#2B1826"/><rect x="962" y="62" width="9" height="198" rx="4" fill="#fff" fill-opacity=".1"/>' + [88, 128, 168].map((y) => '<rect x="944" y="' + y + '" width="46" height="20" rx="8" fill="var(--ath-c)"/><rect x="948" y="' + (y + 3) + '" width="20" height="5" rx="2.5" fill="#fff" fill-opacity=".5"/>').join('') +
    '<path d="M0 230h1200" stroke="#fff" stroke-opacity=".22" stroke-width="1.5"/>' + ATH_PROP[athProp(a)](u) +
    athSpark(560, 52, 9, 0) + athSpark(842, 44, 6, 1.1) + athSpark(884, 118, 4, 2) + athSpark(318, 40, 5, 2.7) + '</svg>';
};
const athChips = (a) => a.disciplines.map((d) => '<span class="ath-chip">' + esc(d) + '</span>').join('');
// The roster (second pass, 2026-12-26; Jay: "i hate the pills", make browsing fun). Three parts, no pills and no
// search box: a row of discipline tiles with the site's own focus drawings, a strip of round faces (tap one), and a
// deck of big cards you swipe, arrow or shuffle through. The deck is a native scroll-snap row, so a phone swipes it
// with no script; the script only marks the centred card and moves the row.
const ATH_KIND = { boxing: 'boxing', kickboxing: 'kickboxing', strength: 'muscle', conditioning: 'conditioning', mobility: 'mobility' };
const ATH_I = (b) => '<svg class="nf-fi" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>';
// Everyone: three figures shoulder to shoulder. Athletes: a ring corner with its ropes. Instructors: a star over a mat.
const ATH_ALL = ATH_I('<circle cx="32" cy="20" r="8"/><path d="M17 52c0-10 6-17 15-17s15 7 15 17"/><circle cx="13" cy="27" r="5.5"/><path d="M4 50c0-7 3-12 9-13"/><circle cx="51" cy="27" r="5.5"/><path d="M60 50c0-7-3-12-9-13"/>');
const ATH_RING = ATH_I('<path d="M46 10v46"/><rect x="40" y="16" width="12" height="7" rx="3"/><rect x="40" y="30" width="12" height="7" rx="3"/><rect x="40" y="44" width="12" height="7" rx="3"/><path d="M40 19.500C26 19.500 14 22 6 26M40 33.500C26 33.500 14 36 6 40M40 47.500C26 47.500 14 50 6 54"/>');
const ATH_STAR = ATH_I('<path d="M32 8l6.5 13.500 14.500 2-10.500 10.200 2.500 14.800L32 41.500l-13 7 2.500-14.800L11 23.500l14.500-2z"/><path d="M12 57h40"/>');
function rosterBody() {
  const none = !ATH_LIST.length;
  // What a sponsor gets, as one line for a card: the tier names, in lower case.
  const gets = (ATH.tiers || []).map((t) => t[1].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' or $1');
  const kinds = [...new Set(ATH_LIST.filter((a) => !athGuest(a)).flatMap((a) => a.disciplines))];
  const openNo = String(ATH_LIST.filter((a) => !athGuest(a)).length + 1).padStart(3, '0');
  const tag = (a) => (athGuest(a) ? 'Guest instructor / ' + a.no : 'NJS Athlete / ' + a.no);
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.2 3.5 9.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8.5 1.9c0 5.900-8.500 11.200-8.500 11.200z" fill="currentColor"/></svg>';
  const kd = (a) => esc(a.disciplines.concat(athGuest(a) ? 'instructors' : 'athletes').join('|').toLowerCase());
  const ring = (a, i) => '<button type="button" class="ath-ring ath-' + ATH_TINT[i % 4] + (athGuest(a) ? ' ath-ring-g' : '') + '" data-ath-ring="' + i + '" data-kinds="' + kd(a) + '"><span class="ath-ring-f">' + athFace(a) + '</span><b>' + esc(a.first) + '</b><small>' + a.no + '</small></button>';
  const card = (a, i) => '<article class="ath-pane ath-' + ATH_TINT[i % 4] + (athGuest(a) ? ' ath-pane-g' : '') + '" data-ath-card="' + i + '" data-kinds="' + kd(a) + '" aria-label="' + esc(a.name) + '">' + athCover(a) + (a.sample ? '<em class="ath-tag">Sample</em>' : '') +
    '<div class="ath-pane-b"><span class="ath-pane-face">' + athFace(a) + '</span><p class="ath-no">' + tag(a) + '</p><h2>' + esc(a.name) + '</h2><p class="ath-chips">' + athChips(a) + '</p>' +
    (athGuest(a) ? '<p class="ath-goal">' + esc(a.line || '') + '</p><dl class="ath-stat ath-stat-2"><div><dt>Teaches in</dt><dd>' + esc(a.region || '') + '</dd></div><div><dt>Wants to train</dt><dd>' + esc(a.wants || '') + '</dd></div></dl>' +
      '<div class="ath-cta">' + (ATH_SPONSOR ? '<a class="btn btn-lime ath-go" href="/fitness/athletes/' + a.slug + '#sponsor" data-ath-sponsor data-mode="instructor" data-who="' + esc(a.name) + '" data-wants="' + esc(a.wants || '') + '">' + HEART + 'Buy ' + esc(a.first) + ' a session</a>' : '') + '<a class="btn ath-go ath-go-2" href="/fitness/athletes/' + a.slug + '">Meet ' + esc(a.first) + '</a></div>'
      : (a.goal ? '<p class="ath-goal"><b>Working toward:</b> ' + esc(a.goal) + '</p>' : '') +
      (a.journal.length + a.videos.length + a.milestones.length ? '<dl class="ath-stat">' + [[a.journal.length, 'Sessions logged'], [a.videos.length, 'Videos'], [a.milestones.length, 'Milestones']].map(([n, l]) => '<div><dt>' + l + '</dt><dd>' + n + '</dd></div>').join('') + '</dl>' : '<p class="ath-goal">Coached by Nathan J. Song. The first session goes up soon.</p>') +
      (ATH_SPONSOR && gets ? '<p class="ath-gets"><b>Sponsors get</b> ' + gets + '</p>' : '') +
      '<div class="ath-cta">' + (ATH_SPONSOR ? '<a class="btn btn-lime ath-go" href="/fitness/athletes/' + a.slug + '#sponsor" data-ath-sponsor data-mode="athlete" data-who="' + esc(a.name) + '">' + HEART + 'Sponsor ' + esc(a.first) + '</a><a class="btn ath-go ath-go-2" href="/fitness/athletes/' + a.slug + '">See ' + esc(a.first) + "'s page</a>" : '<a class="btn btn-lime ath-go" href="/fitness/athletes/' + a.slug + '">View ' + esc(a.first) + "'s journey</a>") + '</div>') + '</div></article>';
  const openCard = '<article class="ath-pane ath-open-pane" data-ath-card="open" data-kinds="" aria-label="An open roster spot"><svg class="ath-open-art" viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true"><defs><linearGradient id="ath-oc" x2="0" y2="1"><stop stop-color="#FF4F9A" stop-opacity=".42"/><stop offset="1" stop-color="#FF4F9A" stop-opacity="0"/></linearGradient></defs><path d="M250-10h100l170 380H80z" fill="url(#ath-oc)"/><path d="M-10 22q310 34 620-8M-10 50q310 34 620-8" stroke="#E9C98F" stroke-opacity=".22" stroke-width="2.5" stroke-linecap="round"/>' + athSpark(470, 70, 10, 0) + athSpark(520, 150, 5, 1.2) + athSpark(96, 60, 6, 2.1) + '</svg><div class="ath-pane-b"><span class="ath-open-q" aria-hidden="true">' + openNo + '</span><p class="ath-no">Roster spot / ' + openNo + '</p><h2>This spot is yours.</h2><p class="ath-goal">Every athlete here started with one session. I assess how you move, coach you past where you stop, and your page begins the day you do.</p><a class="btn btn-lime ath-go" href="/fitness/book">Book your first session</a></div></article>';
  const giftCard = ATH_SPONSOR ? '<article class="ath-pane ath-open-pane ath-gift-pane" data-ath-card="gift" data-kinds="" id="sponsor" aria-label="Sponsor a spot"><svg class="ath-open-art" viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true"><defs><linearGradient id="ath-gc" x2="0" y2="1"><stop stop-color="#E9C98F" stop-opacity=".4"/><stop offset="1" stop-color="#E9C98F" stop-opacity="0"/></linearGradient></defs><path d="M250-10h100l170 380H80z" fill="url(#ath-gc)"/>' + athSpark(470, 70, 10, 0) + athSpark(520, 150, 5, 1.2) + athSpark(96, 60, 6, 2.1) + '</svg><div class="ath-pane-b"><span class="ath-gift-h" aria-hidden="true">' + HEART + '</span><p class="ath-no">Sponsor a spot</p><h2>Who belongs on my&nbsp;roster?</h2><p class="ath-goal">Sponsor their first session with me. They train, their page begins, and your name goes on it as their first sponsor, if you want it there.</p><button type="button" class="btn btn-lime ath-go" data-ath-sponsor data-mode="gift">' + HEART + 'Sponsor their first session</button></div></article>' : '';
  const kindTab = (k, on) => '<button type="button" class="ath-k" aria-pressed="' + (on ? 'true' : 'false') + '" data-ath-f="' + esc(k.toLowerCase()) + '"><i>' + (FOCUS_ICONS[ATH_KIND[k.toLowerCase()]] ? FI(FOCUS_ICONS[ATH_KIND[k.toLowerCase()]]) : ATH_ALL) + '</i><span>' + esc(k) + '</span></button>';
  const arrow = (d) => '<button type="button" class="ath-arr ath-arr-' + (d < 0 ? 'l' : 'r') + '" data-ath-go="' + d + '" aria-label="' + (d < 0 ? 'Previous athlete' : 'Next athlete') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M14.5 5 8 12l6.5 7' : 'M9.5 5 16 12l-6.5 7') + '" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  return ['<section class="ath-hero" aria-labelledby="ath-h">', '  <div class="wrap">', athRibbon(),
    '    <p class="nf-k">NJS Athletes · The Roster</p>', '    <h1 id="ath-h">' + (ATH_SPONSOR ? 'Who do you want to <em>back?</em>' : none ? 'Want your name on <em>my roster?</em>' : 'Who do you want to <em>follow?</em>') + '</h1>',
    '    <p class="ath-lede">' + (none ? (ATH_SPONSOR ? 'The first athletes go up here soon. Until then, back someone you believe in: sponsor their first session with me, and their page starts with your name on it.' : 'I am building a page for every athlete I coach: their sessions, their video log and their milestones. The first spot is open, and it starts with one session.') : (ATH_LIST.some(athGuest) ? 'The athletes I coach, and the instructors I train beside. ' : ATH_LIST.length === 1 ? 'Meet the first athlete on my roster. ' : 'These are the athletes I coach. ') + (ATH_SPONSOR ? (ATH_LIST.length === 1 ? 'See the work, and sponsor more of it: a photo, a video, or a whole session you call.' : 'Pick one, see their work, and sponsor more of it: a photo, a video, or a whole session you call.') : 'Pick one and follow the work, session by session.')) + '</p>',
    '  </div>', '  <div class="ath-sel" data-ath-sel>',
    '    <div class="wrap">' + (none || (!kinds.length && !ATH_LIST.some(athGuest)) ? '' : '<div class="ath-kinds" role="group" aria-label="Browse by what they train"><button type="button" class="ath-k" aria-pressed="true" data-ath-f=""><i>' + ATH_ALL + '</i><span>Everyone</span></button>' + (ATH_LIST.some(athGuest) ? '<button type="button" class="ath-k" aria-pressed="false" data-ath-f="athletes"><i>' + ATH_RING + '</i><span>Athletes</span></button><button type="button" class="ath-k ath-k-g" aria-pressed="false" data-ath-f="instructors"><i>' + ATH_STAR + '</i><span>Instructors</span></button>' : '') + kinds.map((k) => kindTab(k)).join('') + '</div>'),
    '    <div class="ath-rings" data-ath-rings' + (none ? ' hidden' : '') + '>' + ATH_LIST.map(ring).join('') + '<button type="button" class="ath-ring ath-ring-open" data-ath-ring="open" data-kinds=""><span class="ath-ring-f" aria-hidden="true">+</span><b>You</b><small>' + openNo + '</small></button>' +
      (ATH_LIST.length < 3 ? '' : '<button type="button" class="ath-shuf" data-ath-shuf><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.500c1.800 0 3-1.200 4-2.800M21 7h-3.500c-1.800 0-3 1.200-4 2.800M18 4l3 3-3 3M18 14l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Shuffle</span></button>') + '</div></div>',
    '    <div class="ath-deck-w">' + (none && !giftCard ? '' : arrow(-1)) + '<div class="ath-deck" data-ath-deck tabindex="0" aria-label="The roster. Swipe or use the arrow keys.">' + ATH_LIST.map(card).join('') + giftCard + openCard + '</div>' + (none && !giftCard ? '' : arrow(1)) + '</div>',
    '    <p class="ath-hint ath-count" data-ath-count aria-live="polite"' + (none && !giftCard ? ' hidden' : '') + '></p>',
    '  </div>',
    '  <div class="wrap ath-how" id="how">', '    <p class="nf-k">Sponsoring</p>', '    <h2>How does sponsoring work?</h2>',
    '    <ol class="ath-steps">' + [['Pick who you are backing', 'Choose an athlete from the roster, or name someone you believe in and sponsor their first session.'], ['Send your request', 'Pick what you want to sponsor and send it. I reply by email with a secure payment link.'], ['Get more of their work', 'They train, I film it, and you get what you sponsored: the photo, the video, or the session you called. Your name goes on their page.']].map(([h, p], i) => '<li><i>' + (i + 1) + '</i><h3>' + h + '</h3><p>' + p + '</p></li>').join('') + '</ol>',
    '    <button type="button" class="btn btn-lime" data-ath-sponsor data-mode="gift">' + HEART + 'Sponsor a first session</button>', '  </div>',
    ATH_SPONSOR ? '  <div class="wrap ath-how ath-rewards" id="rewards"><p class="nf-k">Sponsoring</p><h2>What does a sponsor get?</h2><ul class="ath-rw">' + (ATH.tiers || []).map(([amt, name, line]) => '<li><b>' + (typeof amt === 'number' ? '$' + amt : 'A session') + '</b><h3>' + esc(name) + '</h3><p>' + esc(line) + '</p></li>').join('') + '<li><b>Always</b><h3>Your name on their page</h3><p>Shown as their sponsor, or kept private if you prefer.</p></li></ul><p class="ath-join">Training with me and want a page of your own? <a href="/fitness/book">Book your first session</a>.</p></div>' : '',
    '</section>', athSponsorSheet()].join('\n');
}
// The sponsor sheet (2026-12-26). It sends a request through lead-intake (door "sponsor", everything in the message,
// no meta), and Jay replies with a payment link. Tiers come from athletes.json
// ("tiers": [[amount or "session", name, line]]). It renders only when "sponsor" is true.
const ATH_FOCUS = ['Boxing', 'Kickboxing', 'Strength', 'Conditioning', 'Mobility'];
function athSponsorSheet() {
  if (!ATH_SPONSOR) return '';
  const tiers = ATH.tiers || [];
  return ['<dialog class="ath-sp" data-ath-sp aria-labelledby="ath-sp-h">', '  <button type="button" class="ath-sp-x" data-ath-sp-close aria-label="Close">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>',
    '  <form data-ath-sp-form novalidate>', '    <p class="ath-no">Sponsor</p>', '    <h2 id="ath-sp-h" data-ath-sp-h>Who do you want to back?</h2>', '    <p class="ath-sp-lede" data-ath-sp-lede></p>',
    '    <label class="ath-sp-f" data-ath-sp-their hidden><span>Their name</span><input name="their" autocomplete="off" maxlength="80"></label>',
    '    <fieldset class="ath-sp-tiers" data-ath-sp-tiers><legend>What you are sponsoring</legend>' + tiers.map(([amt, name, line], i) => '<label class="ath-sp-t"><input type="radio" name="tier" value="' + esc(String(amt)) + '" data-label="' + esc((typeof amt === 'number' ? '$' + amt + ' ' : '') + name) + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + (typeof amt === 'number' ? '$' + amt : 'A session') + '</b><strong>' + esc(name) + '</strong><small>' + esc(line) + '</small></span></label>').join('') + '</fieldset>',
    '    <label class="ath-sp-f" data-ath-sp-focus hidden><span>What should the session train?</span><select name="focus">' + ATH_FOCUS.map((f) => '<option>' + f + '</option>').join('') + '</select></label>',
    '    <div class="ath-sp-2"><label class="ath-sp-f"><span>Your name</span><input name="name" required autocomplete="name" maxlength="120"></label><label class="ath-sp-f"><span>Your email</span><input type="email" name="email" required autocomplete="email" maxlength="254"></label></div>',
    '    <label class="ath-sp-f"><span>A note for them (optional)</span><textarea name="note" maxlength="280" rows="2"></textarea></label>',
    '    <label class="ath-sp-chk"><input type="checkbox" name="anon"><span>Keep my name off their page</span></label>',
    '    <input class="hp" type="text" name="company_website" tabindex="-1" autocomplete="off" aria-hidden="true">',
    '    <p class="ath-sp-err" data-ath-sp-err role="alert"></p>',
    '    <button type="submit" class="btn btn-lime" data-ath-sp-send><span>Send my sponsorship request</span></button>',
    '    <p class="ath-sp-fine">This sends me a request. I reply by email with a secure payment link. A sponsorship pays for training and is final once paid. It is not a charitable gift.</p>',
    '  </form>',
    '  <div class="ath-sp-done" data-ath-sp-done hidden><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="42" fill="#FF4F9A"/><path d="M48 70S24 55 24 38.500A12.500 12.500 0 0 1 48 33a12.500 12.500 0 0 1 24 5.500C72 55 48 70 48 70z" fill="#fff"/></svg><h2 tabindex="-1" data-ath-sp-thanks>You are in their corner.</h2><p>Your request is with me. I will email you a payment link and confirm the details.</p><button type="button" class="btn" data-ath-sp-close>Close</button></div>',
    '</dialog>'].join('\n');
}
// The featured card in the fitness mega nav (About panel). Written to assets/studio/athfeat.js so the menu
// needs no data fetch and only carries the one face it shows. With nobody published it offers the open spot.
export function athFeatCard() {
  const a = ATH_LIST.find((x) => x.featured) || ATH_LIST[0];
  const go = '<svg class="mn-ath-arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const art = '<svg class="mn-ath-art" viewBox="0 0 300 170" fill="none" aria-hidden="true"><path d="M60 -6h60l110 190H-30z" fill="#fff" fill-opacity=".05"/><path d="M-6 6q150 22 312-8M-6 22q150 22 312-8" stroke="#FF4F9A" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>' + athSpark(262, 30, 8, 0) + athSpark(228, 62, 4, 1.3) + '</svg>';
  if (!a) return '<a class="mn-ath mn-ath-open" href="/fitness/athletes' + (ATH_SPONSOR ? '#sponsor' : '') + '">' + art + '<span class="mn-ath-top"><span class="mn-ath-av mn-ath-q" aria-hidden="true">001</span><span class="mn-ath-id"><em>The Roster</em><strong>' + (ATH_SPONSOR ? 'Back someone' : 'Spot 001 is open') + '</strong><small>' + (ATH_SPONSOR ? 'Sponsor their first session' : 'A page for every athlete I coach') + '</small></span></span><span class="mn-ath-p">' + (ATH_SPONSOR ? 'Name someone you believe in. They train with me, and their page starts with your name on it.' : 'Your sessions, your video log and your milestones, on a page of your own.') + '</span><span class="mn-ath-go">' + (ATH_SPONSOR ? 'Sponsor a session' : 'See the roster') + go + '</span></a>';
  return '<a class="mn-ath ath-' + ATH_TINT[ATH_LIST.indexOf(a) % 4] + '" href="/fitness/athletes/' + a.slug + '">' + art + '<span class="mn-ath-top"><span class="mn-ath-av">' + athFace(a) + '</span><span class="mn-ath-id"><em>' + (athGuest(a) ? 'Guest instructor / ' : 'NJS Athlete / ') + a.no + '</em><strong>' + esc(a.name) + '</strong><small>' + esc(a.disciplines.join(' and ')) + '</small></span></span>' +
    (a.season ? '<span class="mn-ath-goal"><i></i>' + esc(a.season.name) + ', week ' + a.season.week + ' of ' + a.season.weeks + '</span>' : '') +
    '<span class="mn-ath-p">' + (athGuest(a) ? 'In my circle. Book a class, or put ' + esc(a.first) + ' in the ring with me.' : ATH_SPONSOR ? 'Coached by Nathan J. Song. See the work, then sponsor more of it.' : 'Coached by Nathan J. Song. Follow the sessions, one by one.') + '</span><span class="mn-ath-go">' + (athGuest(a) ? 'Meet ' + esc(a.first) : ATH_SPONSOR ? 'Sponsor ' + esc(a.first) : 'View ' + esc(a.first) + "'s journey") + go + '</span></a>';
}
const athMedia = (v, big) => '<button type="button" class="ath-media" data-ath-yt="' + esc(v.yt || '') + '" aria-label="Play: ' + esc(v.title) + '">' +
  (v.yt ? '<img src="https://i.ytimg.com/vi/' + esc(v.yt) + '/hqdefault.jpg" alt="" loading="lazy" decoding="async">' : '<svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="640" height="360" fill="#1B1E22"/><path d="M0 290h640" stroke="var(--ath-c)" stroke-width="4"/><rect x="470" y="40" width="70" height="190" rx="30" fill="var(--ath-c)" stroke="#121416" stroke-width="5"/><path d="M505 0v40" stroke="#fff" stroke-width="4"/><circle cx="200" cy="110" r="30" fill="#F1C9A5" stroke="#121416" stroke-width="5"/><path d="M200 140v90M200 160l90-20M200 165l-50 40M200 230l-40 60M200 230l70 30 90-70" fill="none" stroke="var(--ath-c2)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/></svg>') +
  '<span class="ath-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z" fill="#121416"/></svg></span><span class="ath-ytb">YouTube</span>' + (v.len ? '<span class="ath-len">' + esc(v.len) + '</span>' : '') + '</button>';
const athCombo = (c) => (c && c.length ? '<ol class="ath-combo" aria-label="Combination">' + c.map(([t, k], i) => '<li' + (k === 'kick' ? ' class="k"' : '') + '><i>' + (i + 1) + '</i>' + esc(t) + '</li>').join('') + '</ol>' : '');
const ATH_BADGE = { round: '<path d="M32 4l8 6 10-1 3 10 9 5-4 9 4 9-9 5-3 10-10-1-8 6-8-6-10 1-3-10-9-5 4-9-4-9 9-5 3-10 10 1z" fill="var(--ath-c)" stroke="#121416" stroke-width="3"/><circle cx="32" cy="32" r="9" fill="#fff" stroke="#121416" stroke-width="3"/>', streak: '<circle cx="32" cy="32" r="26" fill="var(--ath-c2)" stroke="#121416" stroke-width="3"/><circle cx="32" cy="32" r="17" fill="#fff" stroke="#121416" stroke-width="3"/><path d="M24 32l6 6 11-12" fill="none" stroke="#121416" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', skill: '<rect x="8" y="8" width="48" height="48" rx="14" fill="#6B4FE0" stroke="#121416" stroke-width="3"/><path d="M20 40l8-16 8 10 8-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' };
function athleteBody(a, tint) {
  const guest = athGuest(a);
  const tabs = [['journal', 'Training Journal', a.journal.length], ['video', 'Video log', a.videos.length], ['photos', 'Photos', a.photos.length], ['miles', 'Milestones', a.milestones.length]].filter((t) => t[2]);
  const post = (j) => '<article class="ath-post"><header><span class="ath-mini">' + athFace(a) + '</span><div><b>' + esc(a.name) + '</b><small>' + esc(j.discipline) + ' · ' + esc(j.date) + '</small></div><span class="ath-sess">Session ' + String(j.n).padStart(2, '0') + '</span></header>' +
    (j.yt !== undefined ? athMedia({ yt: j.yt, title: j.title, len: j.len }) : '') + '<div class="ath-post-b"><h3>' + esc(j.title) + '</h3>' + athCombo(j.combo) +
    (j.note ? '<p class="ath-note"><span>Coach\'s note</span>' + esc(j.note) + '</p>' : '') + (j.milestone ? '<p class="ath-won">Milestone earned: ' + esc(j.milestone) + '</p>' : '') + '</div></article>';
  const panels = {
    journal: () => (a.coach_note ? '<div class="ath-coach"><i>N</i><div><span>From your head coach</span><p>' + esc(a.coach_note) + '</p></div></div>' : '') + a.journal.map(post).join(''),
    video: () => '<div class="ath-vid ath-vid-big">' + athMedia(a.videos[0], true) + '<div><h3>' + esc(a.videos[0].title) + '</h3><small>' + esc(a.videos[0].meta) + '</small></div></div><div class="ath-vg">' + a.videos.slice(1).map((v) => '<div class="ath-vid">' + athMedia(v) + '<div><h3>' + esc(v.title) + '</h3><small>' + esc(v.meta) + '</small></div></div>').join('') + '</div>',
    photos: () => '<div class="ath-pg">' + a.photos.map((p, i) => '<figure>' + (p.src ? '<img src="' + p.src + '" alt="' + esc(p.cap) + '" loading="lazy" decoding="async">' : '<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="240" fill="' + ['#FFE9E1', '#DDF3EF', '#ECE7FD', '#121416', '#F4EEE8', '#FFE9E1'][i % 6] + '"/><circle cx="' + (60 + (i * 37) % 80) + '" cy="' + (90 + (i * 23) % 50) + '" r="52" fill="var(--ath-c' + (i % 2 ? '2' : '') + ')"/><rect x="' + (30 + (i * 41) % 110) + '" y="60" width="44" height="130" rx="20" fill="#6B4FE0" stroke="#121416" stroke-width="4"/><path d="M0 206h200" stroke="#121416" stroke-width="4"/></svg>') + '<figcaption>' + esc(p.cap) + '</figcaption></figure>').join('') + '</div>',
    miles: () => '<div class="ath-ms">' + a.milestones.map((m) => '<div class="ath-m"><svg viewBox="0 0 64 64" aria-hidden="true">' + (ATH_BADGE[m.art] || ATH_BADGE.round) + '</svg><b>' + esc(m.name) + '</b><small>' + esc(m.date) + '</small></div>').join('') + '</div>',
  };
  const s = a.season;
  // What a sponsor gets, as locked tiles (2026-12-27): the offer is real even before the first session is logged, and
  // it is what the page is for. Each tile opens the sponsor sheet on its tier.
  const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3" fill="#FF4F9A" stroke="#fff" stroke-width="1.8"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#fff" stroke-width="1.8"/></svg>';
  const tile = ([amt, name, line], i) => '<a class="ath-lk ath-lk-' + i + '" href="#sponsor" data-ath-sponsor data-mode="athlete" data-who="' + esc(a.name) + '" data-tier="' + esc(String(amt)) + '"><span class="ath-lk-art"><svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="200" fill="#1B0E19"/><circle cx="' + (90 + i * 60) + '" cy="' + (80 + i * 14) + '" r="74" fill="' + ['#FF4F9A', '#FFB36B', '#6B4FE0'][i % 3] + '"/><circle cx="' + (230 - i * 50) + '" cy="130" r="56" fill="' + ['#FFB36B', '#6B4FE0', '#FF4F9A'][i % 3] + '"/><rect x="' + (140 + i * 10) + '" y="30" width="46" height="130" rx="20" fill="#F1C9A5"/></svg><i>' + LOCK + '</i></span><span class="ath-lk-b"><em>' + (typeof amt === 'number' ? '$' + amt + ' sponsors' : 'Session sponsors') + '</em><strong>' + esc(name) + '</strong><small>' + esc(line) + '</small><b>' + (typeof amt === 'number' ? 'Sponsor for $' + amt : 'Sponsor a session') + '</b></span></a>';
  const offer = !guest && ATH_SPONSOR && (ATH.tiers || []).length ? '      <section class="ath-offer" aria-labelledby="ath-offer-h"><p class="ath-no">For sponsors</p><h2 id="ath-offer-h">Want more of ' + esc(a.first) + '?</h2><div class="ath-lks">' + ATH.tiers.map(tile).join('') + '</div></section>' : '';
  const soon = '      <section class="ath-soon"><p class="ath-no">Coming to this page</p><ul>' + [['Training Journal', 'Each session: the combination we built and my notes.'], ['Video log', 'The rounds on film, session by session.'], ['Photos', 'From the sessions, each one approved first.'], ['Milestones', 'Awarded the day they are earned.']].map(([h, p]) => '<li><b>' + h + '</b><span>' + p + '</span></li>').join('') + '</ul></section>';
  return ['<section class="ath-pro ath-' + tint + '" aria-labelledby="ath-h">', '  <div class="wrap">', athRibbon(),
    '    <nav class="ath-crumb" aria-label="Breadcrumb"><a href="/fitness/athletes">The Roster</a> / <span>' + esc(a.name) + '</span></nav>',
    '    <div class="ath-cover">' + athCover(a) + '<span class="ath-by">' + (guest ? 'In my circle' : 'Coached by Nathan J. Song') + '</span>' + (s ? '<span class="ath-season"><i></i>' + esc(s.name) + ' · week ' + s.week + ' of ' + s.weeks + '</span>' : '') + '</div>',
    '    <div class="ath-id"><span class="ath-ava">' + athFace(a) + '</span><div class="ath-who"><p class="ath-no">' + (guest ? 'Guest instructor / ' : 'NJS Athlete / ') + a.no + '</p><h1 id="ath-h">' + esc(a.name) + '</h1><p class="ath-chips">' + athChips(a) + '</p>' + (guest ? '<p class="ath-goal">' + esc(a.line || '') + '</p>' : a.goal ? '<p class="ath-goal"><b>Working toward:</b> ' + esc(a.goal) + '</p>' : '') + '</div>',
    '      <div class="ath-acts"><button type="button" class="btn" data-ath-share>Share</button>' + (ATH_SPONSOR ? '<a class="btn btn-lime" href="#sponsor" data-ath-sponsor data-mode="' + (guest ? 'instructor' : 'athlete') + '" data-who="' + esc(a.name) + '" data-wants="' + esc(a.wants || '') + '">' + (guest ? 'Buy ' + esc(a.first) + ' a session' : 'Sponsor ' + esc(a.first)) + '</a>' : '<a class="btn btn-lime" href="/fitness/book">Train with Nathan</a>') + '</div></div>',
    '    <div class="ath-cols"><div class="ath-main">', offer,
    tabs.length ? '      <div class="ath-tabs" role="tablist" aria-label="' + esc(a.first) + '\'s page">' + tabs.map(([id, name, n], i) => '<button type="button" role="tab" id="ath-tab-' + id + '" aria-controls="ath-p-' + id + '" aria-selected="' + (i ? 'false' : 'true') + '"' + (i ? ' tabindex="-1"' : '') + ' data-ath-tab="' + id + '">' + name + ' <small>' + n + '</small></button>').join('') + '</div>' +
      tabs.map(([id], i) => '<div role="tabpanel" id="ath-p-' + id + '" aria-labelledby="ath-tab-' + id + '"' + (i ? ' hidden' : '') + '>' + panels[id]() + '</div>').join('\n') : (a.coach_note ? '<div class="ath-coach"><i>N</i><div><span>From your head coach</span><p>' + esc(a.coach_note) + '</p></div></div>' : '') + (guest ? '      <p class="ath-hint">' + esc(a.first) + "'s first session with me goes up here.</p>" : soon),
    '    </div><aside class="ath-rail">',
    guest ? '      <section class="ath-card ath-card-cta ath-card-g" id="sponsor"><p class="ath-no">From your head coach</p><h2>Put ' + esc(a.first) + ' in the ring.</h2><p>' + esc(a.first) + ' teaches ' + esc(a.disciplines.join(' and ').toLowerCase()) + '. Sponsor a private ' + esc((a.wants || 'striking').toLowerCase()) + ' session with me and I coach it, film it and post it here.</p>' + (ATH_SPONSOR ? '<a class="btn btn-lime" href="#sponsor" data-ath-sponsor data-mode="instructor" data-who="' + esc(a.name) + '" data-wants="' + esc(a.wants || '') + '">Buy ' + esc(a.first) + ' a session</a>' : '') + (a.book_url ? '<a class="btn ath-go-2" href="' + esc(a.book_url) + '" rel="noopener">Book a class with ' + esc(a.first) + '</a>' : '') + '<a class="ath-back" href="/fitness/athletes">Browse the roster</a></section>' : '',
    !guest && ATH_SPONSOR ? '      <section class="ath-card ath-card-cta ath-card-sp" id="sponsor"><p class="ath-no">Sponsor ' + esc(a.first) + '</p><h2>Put your name behind ' + esc(a.first) + '.</h2><ul class="ath-sp-list">' + (ATH.tiers || []).map(([amt, name]) => '<li><b>' + (typeof amt === 'number' ? '$' + amt : 'A session') + '</b><span>' + esc(name) + '</span></li>').join('') + '</ul><a class="btn btn-lime" href="#sponsor" data-ath-sponsor data-mode="athlete" data-who="' + esc(a.name) + '">Sponsor ' + esc(a.first) + '</a></section>' : '',
    guest ? '' : s ? '      <section class="ath-card"><p class="ath-no">' + esc(s.name) + '</p><h2>' + s.planned + ' coached sessions</h2><div class="ath-bar"><i style="width:' + Math.round(s.done / s.planned * 100) + '%"></i></div><p class="ath-row"><span>Training done</span><b>' + s.done + ' of ' + s.planned + '</b></p><div class="ath-pips" aria-hidden="true">' + Array.from({ length: s.planned }, (_, i) => '<i' + (i < s.done ? ' class="d"' : '') + '></i>').join('') + '</div></section>' : '',
    guest ? '' : '      <p class="ath-join ath-join-l">Training with me and want a page of your own? <a href="/fitness/book">Book your first session</a>.</p>',
    '    </aside></div>', '  </div>', '</section>', athSponsorSheet()].join('\n');
}

PAGES['fit-near'].art = 'near'; PAGES['fit-guides'].art = 'hub';
for (const [id, p] of Object.entries(PAGES)) p.id = id;

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function renderFaq() {
  return ['<section class="sec faq" id="faq" aria-labelledby="faq-h">', '  <div class="wrap">',
    '    <div class="sec-h"><div><span class="kick">Questions</span><h2 id="faq-h">What it costs, how long it takes, who owns it.</h2></div><p>Straight answers before the call. Anything missing, ask me on it.</p></div>',
    '    <div class="faq-list">',
    ...FAQ.map(([q, a]) => '      <details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>'),
    '    </div>', '  </div>', '</section>'].join('\n');
}

// Fitness goals: one card per goal, from partials/fitness/goals.json. Icons by Agent Goldsmith:
// 32 grid, 2px strokes, one flat accent shape (.a), same language as the studio icons.
const GI = (b) => '<svg class="gi" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>';
const GOAL_ICONS = {
  run5k: '<circle class="a" cx="20" cy="6.5" r="3" stroke="none"/><circle cx="19" cy="5.5" r="2.6"/><path d="M12 13l4-3 4 2 3 4M16 10l-2 8 5 3v7M14 18l-4 4H5"/>',
  run10k: '<path class="a" d="M5 26c6-1 9-5 11-10s5-9 11-10" stroke="none" opacity="0"/><path d="M4 27c6-1 9-5 11-10s5-9 12-10"/><circle class="a" cx="27" cy="7" r="3" stroke="none"/><circle cx="4" cy="27" r="1.6" fill="currentColor" stroke="none"/><path d="M10 7h4M12 5v4" stroke-width="1.6"/>',
  fight: '<rect class="a" x="11" y="22" width="13" height="7" rx="1.5" stroke="none"/><rect x="9" y="4" width="16" height="16" rx="6"/><path d="M9 14c-3 0-4 4-1 5.5"/><rect x="10" y="20" width="14" height="7.5" rx="1.5"/><path d="M27 4l3-2M28 8h3" stroke-width="1.6"/>',
  strike: '<circle class="a" cx="21" cy="16" r="7" stroke="none"/><circle cx="20" cy="15" r="8"/><circle cx="20" cy="15" r="3.5"/><path d="M2 15h6M4 10l4 2M4 20l4-2"/>',
  grapple: '<path class="a" d="M10 12c3 4 9 4 12 0l3 6c-5 5-13 5-18 0z" stroke="none"/><path d="M6 18c5 5 15 5 20 0M9 12c3 4 11 4 14 0M8 8l-3 4 3 6M24 8l3 4-3 6"/><path d="M13 23v4M19 23v4"/>',
  energy: '<path class="a" d="M18.5 3.5L8.5 17.5h7L14.5 28.5l10-14h-7z" stroke="none" transform="translate(1 .5)"/><path d="M17.5 3L7.5 17h7l-1 11 10-14h-7z"/>',
  weight: '<path class="a" d="M8 12h16l2 15H6z" stroke="none" opacity=".9"/><path d="M7 11h18l2.4 17H4.6zM12 11a4 4 0 0 1 8 0"/><path d="M13 20l3-3 3 3" stroke-width="1.8"/>',
  injury: '<path class="a" d="M16 4.5v22c-4.5-2-8.5-5.5-8.5-11.5V8z" stroke="none"/><path d="M16 3l10 4v8c0 7-4.5 11-10 13-5.5-2-10-6-10-13V7z"/><path d="M12 15h8M16 11v8"/>',
  strong: '<rect class="a" x="4.5" y="9" width="5" height="14" rx="1.6" stroke="none"/><rect x="4.5" y="9" width="5" height="14" rx="1.6"/><rect x="22.5" y="9" width="5" height="14" rx="1.6"/><path d="M9.5 16h13M2 12.5v7M30 12.5v7"/>',
  desk: '<rect class="a" x="6" y="6" width="20" height="13" rx="2" stroke="none" opacity=".35"/><rect x="5" y="5" width="22" height="14" rx="2"/><path d="M12 27h8M16 19v8"/><path d="M11 13c2-3 8-3 10 0" stroke-width="1.8"/>',
};
function renderGoals() {
  const card = ([id, name, how, tags, who], i) => '      <button type="button" class="fx-goal" data-goal="' + id + '" aria-pressed="false" style="--i:' + i + '">' +
    '<span class="fx-gi">' + GI(GOAL_ICONS[id]) + '</span><b>' + esc(name) + '</b><span class="fx-how">' + esc(how) + '</span>' +
    '<span class="fx-tags">' + tags.map((t) => '<i>' + esc(t) + '</i>').join('') + '</span><em>' + esc(who) + '</em></button>';
  return ['<section class="sec fx-goals" id="goals" aria-labelledby="fg-h">', '  <div class="wrap">',
    '    <div class="sec-h"><div><span class="kick">What do you want your body to do?</span><h2 id="fg-h">Pick a goal.</h2></div><p>Each one shows how I\'d train you for it, and says plainly which parts I coach myself.</p></div>',
    '    <div class="fx-goal-grid">', ...GOALS.map(card), '    </div>',
    '    <div class="fx-pick" id="fx-pick" aria-live="polite"><p>Pick a goal above and I\'ll set up your request.</p><a class="btn btn-lime" href="#book">Request a private session</a></div>',
    '  </div>', '</section>'].join('\n');
}


// Fitness focus areas: one list (partials/fitness/focus.json) drives the home picker and the booking form.
// Icons by Agent Goldsmith on a 64 grid, 2.5px strokes, coral accent shapes (.a). Each icon has one moving
// part; its transform-origin is the point it is attached at (the club at the shoulder, the flame at its base).
const FI = (b) => '<svg class="nf-fi" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>';
const FOCUS_ICONS = {
  recover: '<path class="a nf-a-breathe" d="M32 8c8 10 12 16 12 22a12 12 0 0 1-24 0c0-6 4-12 12-22z"/><path class="nf-a-trail" stroke-dasharray="4 4" d="M8 52c6-4 10-4 16 0s10 4 16 0 10-4 16 0"/>',
  band: '<path class="nf-a-breathe a" d="M14 32c8-9 28-9 36 0c-8 9-28 9-36 0z"/><path d="M6 24v16M58 24v16"/><circle cx="10" cy="32" r="4"/><circle cx="54" cy="32" r="4"/>',
  muscle: '<path d="M8 56h48" opacity=".35"/><g class="nf-a-lift"><rect class="a" x="10" y="22" width="8" height="20" rx="2" stroke="none"/><rect x="10" y="22" width="8" height="20" rx="2"/><rect class="a" x="46" y="22" width="8" height="20" rx="2" stroke="none"/><rect x="46" y="22" width="8" height="20" rx="2"/><path d="M18 32h28M5 27v10M59 27v10"/></g><path class="nf-a-spark" d="M32 8v6M24 11l3 4M40 11l-3 4"/>',
  'fat-loss': '<g class="nf-a-flick"><path class="a" d="M32 56c-9 0-14-6-14-13 0-8 7-12 8-20 5 4 6 8 6 12 2-2 3-5 3-8 6 5 11 10 11 17 0 7-5 12-14 12z" stroke="none" opacity=".9"/><path d="M32 58c-10 0-16-7-16-15 0-10 9-14 9-24 6 4 8 9 8 13 2-2 3-5 3-9 7 6 12 12 12 20 0 8-6 15-16 15z"/></g><path d="M26 50c0-4 3-6 6-9 3 3 6 5 6 9" opacity=".6"/>',
  shoulders: '<circle cx="32" cy="44" r="5"/><path d="M14 58c4-8 10-12 18-12s14 4 18 12" opacity=".5"/><path class="nf-a-trail" d="M14 22a20 20 0 0 1 36 0" stroke-dasharray="3 5" opacity=".5"/><g class="nf-a-swing"><path d="M32 44V16" stroke-width="3"/><circle class="a" cx="32" cy="11" r="6" stroke="none"/><circle cx="32" cy="11" r="6"/></g>',
  boxing: '<g class="nf-a-punch"><path class="a" d="M22 22h16a10 10 0 0 1 10 10v2a10 10 0 0 1-10 10H26a6 6 0 0 1-6-6V24z" stroke="none"/><path d="M20 20h18a12 12 0 0 1 12 12v2a12 12 0 0 1-12 12H26a8 8 0 0 1-8-8V22a2 2 0 0 1 2-2z"/><path d="M18 46v8h14v-8M32 20v8"/></g><g class="nf-a-fade"><path d="M4 26h8M2 34h10M4 42h8"/></g>',
  kickboxing: '<rect class="nf-a-hit a" x="44" y="14" width="12" height="36" rx="5" stroke="none"/><rect class="nf-a-hit" x="44" y="14" width="12" height="36" rx="5"/><path class="nf-a-draw" d="M8 54C14 40 24 32 40 30" stroke-dasharray="44" /><path d="M8 54l-2 4M8 54l5 1"/>',
  'muay-thai': '<rect x="48" y="12" width="10" height="40" rx="4"/><g class="nf-a-teep"><path d="M6 36h22"/><path class="a" d="M28 28h10a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6H28z" stroke="none"/><path d="M28 28h10a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6H28"/></g><path d="M6 46h14" opacity=".4"/>',
  conditioning: '<path class="a" d="M32 54S10 42 10 26a11 11 0 0 1 22-4 11 11 0 0 1 22 4c0 16-22 28-22 28z" stroke="none" opacity=".25"/><path d="M32 54S10 42 10 26a11 11 0 0 1 22-4 11 11 0 0 1 22 4c0 16-22 28-22 28z"/><path class="nf-a-pulse" d="M4 34h14l4-8 6 16 5-12 3 4h24" stroke-dasharray="80"/>',
  mobility: '<circle class="nf-a-breathe a" cx="32" cy="32" r="22" stroke="none" opacity=".22"/><circle cx="32" cy="14" r="5"/><path d="M32 19v18M32 37l-10 16M32 37l10 16M16 24l16 4 16-4"/>',
  pilates: '<path d="M6 46h52M10 46v8M54 46v8"/><path d="M12 40h40" opacity=".4"/><g class="nf-a-slide"><rect class="a" x="18" y="34" width="18" height="8" rx="2" stroke="none"/><rect x="18" y="34" width="18" height="8" rx="2"/></g><path d="M10 38c2-2 4 2 6 0" /><path d="M50 30v10M46 30h8"/>',
};

// Technique icons for the striking pages (same grid and stroke as the focus icons).
const TECH_ICONS = {
  mitt: '<g class="nf-a-hit"><ellipse class="a" cx="40" cy="30" rx="14" ry="17" stroke="none" opacity=".9"/><ellipse cx="40" cy="30" rx="14" ry="17"/><circle cx="40" cy="30" r="6"/></g><path d="M40 47v10"/><g class="nf-a-punch"><path d="M6 30h12"/><circle cx="21" cy="30" r="4"/></g>',
  paddle: '<g class="nf-a-hit"><rect class="a" x="34" y="8" width="12" height="30" rx="6" stroke="none"/><rect x="34" y="8" width="12" height="30" rx="6"/><path d="M40 38v18"/></g><g class="nf-a-fade"><path d="M10 20h12M8 28h14M10 36h12"/></g>',
  thaipad: '<g class="nf-a-hit"><rect class="a" x="14" y="12" width="36" height="16" rx="6" stroke="none"/><rect x="14" y="12" width="36" height="16" rx="6"/><rect x="14" y="32" width="36" height="16" rx="6"/></g><path d="M20 52h24M24 48v4M40 48v4"/>',
  setup: '<circle class="nf-a-seq1 a" cx="14" cy="32" r="7" stroke="none"/><circle cx="14" cy="32" r="7"/><circle class="nf-a-seq2 a" cx="32" cy="32" r="7" stroke="none"/><circle cx="32" cy="32" r="7"/><circle class="nf-a-seq3 a" cx="50" cy="32" r="7" stroke="none"/><circle cx="50" cy="32" r="7"/><path d="M21 32h4M39 32h4"/>',
  step: '<g class="nf-a-stepl"><path class="a" d="M18 40c-4 0-6-4-6-9s2-9 6-9 6 4 6 9-2 9-6 9z" stroke="none"/><path d="M18 40c-4 0-6-4-6-9s2-9 6-9 6 4 6 9-2 9-6 9z"/></g><g class="nf-a-stepr"><path d="M44 46c-4 0-6-4-6-9s2-9 6-9 6 4 6 9-2 9-6 9z"/></g><path d="M8 56h48" opacity=".35"/>',
  slip: '<path d="M8 56c6-10 14-14 24-14s18 4 24 14" opacity=".5"/><g class="nf-a-slipx"><circle class="a" cx="32" cy="24" r="10" stroke="none"/><circle cx="32" cy="24" r="10"/></g><path class="nf-a-fade" d="M50 18l8-4M50 26h9"/>',
  conditioning: FOCUS_ICONS.conditioning,
  teep: FOCUS_ICONS['muay-thai'],
  roundkick: FOCUS_ICONS.kickboxing,
  switch: '<path d="M14 22h30l-6-6M50 42H20l6 6"/><circle class="nf-a-seq1 a" cx="50" cy="22" r="5" stroke="none"/><circle class="nf-a-seq2 a" cx="14" cy="42" r="5" stroke="none"/>',
  knee: '<path d="M10 56h44" opacity=".35"/><g class="nf-a-knee"><path d="M22 52l10-16 14 6"/><circle class="a" cx="32" cy="36" r="6" stroke="none"/><circle cx="32" cy="36" r="6"/></g><rect x="48" y="10" width="8" height="30" rx="3"/>',
  elbow: '<path d="M12 50l14-14 16 6"/><circle class="a" cx="26" cy="36" r="5" stroke="none"/><path class="nf-a-draw" d="M20 22a22 22 0 0 1 32 10" stroke-dasharray="44"/>',
  clinch: '<circle class="a nf-a-breathe" cx="32" cy="30" r="10" stroke="none" opacity=".5"/><circle cx="32" cy="30" r="10"/><path d="M12 50c2-14 8-22 20-22s18 8 20 22"/><path d="M18 20c4-6 9-8 14-8s10 2 14 8"/>',
};
function renderTiles(key) {
  const list = TECH[key];
  if (!list) throw new Error('no techniques for ' + key);
  return '<div class="nf-tiles">' + list.map(([icon, title, text]) => '<article class="nf-tile"><span class="nf-fic">' + FI(TECH_ICONS[icon]) + '</span><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></article>').join('') + '</div>';
}

// A large animated mark for a focus page: the focus icon on a tile, inside the hero's halo and rings.
// The icon sits in its own nested <svg>, so its moving part keeps its 64-grid coordinates.
function renderFocusArt(id) {
  if (!FOCUS_ICONS[id]) throw new Error('no focus icon for ' + id);
  return ['<figure class="nf-art nf-fart" data-nf-fart aria-hidden="true">',
    '<svg viewBox="0 0 360 260" fill="none" stroke-linecap="round" stroke-linejoin="round">',
    '  <defs><linearGradient id="fa-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE1D4"/><stop offset=".72" stop-color="#FBF1EA"/><stop offset="1" stop-color="#FAF6F2"/></linearGradient><radialGradient id="fa-halo"><stop offset="0" stop-color="#FFF7E8"/><stop offset=".55" stop-color="#FFD2BF" stop-opacity=".7"/><stop offset="1" stop-color="#FFD2BF" stop-opacity="0"/></radialGradient><clipPath id="fa-card"><rect x="8" y="8" width="344" height="244" rx="28"/></clipPath></defs>',
    '  <rect x="8" y="8" width="344" height="244" rx="28" fill="url(#fa-sky)"/>',
    '  <g clip-path="url(#fa-card)"><g class="h2-halo"><circle cx="180" cy="128" r="118" fill="url(#fa-halo)"/></g>',
    '  <g class="h2-orbit" stroke-width="2"><circle cx="180" cy="128" r="104" stroke="#B9A7F5" stroke-dasharray="3 11" opacity=".7"/><circle cx="180" cy="128" r="88" stroke="#7FD3C8" stroke-dasharray="26 14" opacity=".5"/></g></g>',
    '  <g class="h2-drift"><circle cx="46" cy="52" r="5" fill="#7FD3C8"/><circle cx="318" cy="204" r="4" fill="#B9A7F5"/><path d="M312 44l3.5 7 7 3.5-7 3.5-3.5 7-3.5-7-7-3.5 7-3.5z" fill="#FF8A6B"/><rect x="38" y="190" width="7" height="12" rx="3.5" fill="#FFD2A8" transform="rotate(-18 41 196)"/></g>',
    '  <g class="fa-sat fa-sat1"><circle cx="180" cy="24" r="6.5" fill="#7FD3C8" stroke="#121416" stroke-width="2.5"/></g><g class="fa-sat fa-sat2"><circle cx="180" cy="216" r="5.5" fill="#FF8A6B" stroke="#121416" stroke-width="2.5"/><circle cx="92" cy="128" r="4" fill="#B9A7F5" stroke="#121416" stroke-width="2"/></g>',
    '  <path class="fa-tw" d="M70 96l2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5z" fill="#121416"/><path class="fa-tw fa-tw2" d="M292 150l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#FF6F61"/>',
    '  <circle class="fa-ring" cx="180" cy="128" r="70" stroke="#FF8A6B" stroke-width="4"/>',
    '  <g class="fa-tile"><rect x="112" y="64" width="136" height="136" rx="38" fill="#121416" opacity=".12" transform="translate(5 7)"/><rect x="112" y="60" width="136" height="136" rx="38" fill="#fff" stroke="#121416" stroke-width="3.5"/>',
    '  <svg class="nf-fi" x="126" y="74" width="108" height="108" viewBox="0 0 64 64" fill="none" stroke="#121416" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + FOCUS_ICONS[id] + '</svg></g>',
    '  <g class="fa-chip fa-chip1"><rect x="26" y="182" width="74" height="50" rx="14" fill="#fff" stroke="#121416" stroke-width="3"/>' + [0, 1, 2, 3].map((k) => '<rect class="fa-bar" style="--k:' + k + '" x="' + (40 + k * 12) + '" y="' + (212 - k * 6) + '" width="7" height="' + (10 + k * 6) + '" rx="2.5" fill="' + (k === 3 ? '#FF8A6B' : '#121416') + '"/>').join('') + '</g>',
    '  <g class="fa-chip fa-chip2"><rect x="256" y="30" width="78" height="42" rx="14" fill="#fff" stroke="#121416" stroke-width="3"/><path class="fa-ecg" d="M266 52h12l4-10 7 20 5-14 4 4h22" stroke="#FF6F61" stroke-width="3"/></g>',
    '</svg>', '</figure>'].join('\n');
}

// ---- The well-rounded path (partials/fitness/path.json) ----
const PILLAR = Object.fromEntries(PATH.pillars.map((p, i) => [p[0], { i, name: p[1], line: p[2], focus: p[3] }]));
const focusRow = (id) => FOCUS.find((f) => f[0] === id);
const pathOf = (id) => { const f = PATH.focus[id]; if (!f) throw new Error('no path data for ' + id); return f; };
// A point on the wheel: spoke k of five, starting at the top and going clockwise, at radius r.
const WC = [180, 150];
const wpt = (k, r) => { const a = (-90 + k * 72) * Math.PI / 180; return [WC[0] + r * Math.cos(a), WC[1] + r * Math.sin(a)].map((n) => Math.round(n * 10) / 10); };
const wpoly = (rs) => rs.map((r, k) => wpt(k, r).join(',')).join(' ');

// The wheel: a five-spoke radar. This page's pillar is full, the pillars it also helps are part
// filled, the rest are open and pulse. Every other spoke is a link to the page that fills it.
function renderWheel(id) {
  const f = pathOf(id), R = 92;
  const level = (pid) => pid === f.main ? 1 : f.also.includes(pid) ? 0.62 : 0.2;
  const nodes = PATH.pillars.map(([pid, name, line, fid], k) => {
    const [x, y] = wpt(k, R), [lx, ly] = wpt(k, R + 30);
    const st = pid === f.main ? 'main' : f.also.includes(pid) ? 'also' : 'open';
    const anchor = Math.abs(lx - WC[0]) < 8 ? 'middle' : lx > WC[0] ? 'start' : 'end';
    const dot = '<g class="wh-node wh-' + st + '" data-wh-line="' + esc(name + ': ' + line) + '"><circle class="wh-hit" cx="' + x + '" cy="' + y + '" r="22"/><circle class="wh-pulse" cx="' + x + '" cy="' + y + '" r="11"/><circle class="wh-dot" cx="' + x + '" cy="' + y + '" r="11"/><text x="' + lx + '" y="' + (ly + 4) + '" text-anchor="' + anchor + '">' + esc(name) + '</text></g>';
    return fid === id ? dot : '<a href="' + focusRow(fid)[3] + '" aria-label="' + esc(name + ': ' + focusRow(fid)[1]) + '">' + dot + '</a>';
  });
  const svg = ['<figure class="nf-art nf-wheel" data-nf-wheel>',
    '<svg viewBox="0 0 360 300" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="The five pillars: ' + esc(PATH.pillars.map((p) => p[1]).join(', ')) + '">',
    '  <g class="wh-grid"><polygon points="' + wpoly([R, R, R, R, R]) + '"/><polygon points="' + wpoly(Array(5).fill(R * 2 / 3)) + '"/><polygon points="' + wpoly(Array(5).fill(R / 3)) + '"/>' + PATH.pillars.map((_, k) => '<path d="M' + WC.join(' ') + 'L' + wpt(k, R).join(' ') + '"/>').join('') + '</g>',
    '  <g class="wh-fill"><polygon points="' + wpoly(PATH.pillars.map((p) => R * level(p[0]))) + '"/></g>',
    '  ' + nodes.join('\n  '),
    '</svg>',
    '<figcaption data-nf-whcap>' + esc(PILLAR[f.main].name + ': ' + PILLAR[f.main].line) + '</figcaption>', '</figure>'].join('\n');
  const missing = PATH.pillars.filter((p) => p[0] !== f.main && !f.also.includes(p[0])).slice(0, 2);
  const cards = missing.map(([pid, name, , fid]) => { const [, fname, fline, href] = focusRow(fid); return '<a class="nf-card nf-pairc" href="' + href + '"><span class="nf-fic">' + FI(FOCUS_ICONS[fid]) + '</span><h3>' + esc(fname) + '</h3><p><b>Adds ' + esc(name) + '.</b> ' + esc(fline) + '</p></a>'; }).join('');
  const also = f.also.length ? ' and helps ' + f.also.map((a) => PILLAR[a].name.toLowerCase()).join(' and ') : '';
  return ['<section class="nf-sec tight" id="wheel" aria-labelledby="wheel-h">', '  <div class="wrap nf-wheelrow">',
    '    <div><div class="nf-h"><div><p class="nf-k">Well-rounded</p><h2 id="wheel-h"><span>' + esc(PILLAR[f.main].name) + ' here.</span><span>Round out the rest.</span></h2></div><p>A capable body has five parts. This page builds ' + PILLAR[f.main].name.toLowerCase() + also + '. The open points on the wheel are what to add next. <a class="nf-more" href="/fitness/path">See the whole path</a></p></div>',
    '    <div class="nf-cards">' + cards + '</div></div>',
    svg, '  </div>', '</section>'].join('\n');
}

// The ladder: four levels, each one something a person can do and check.
function renderLadder(id) {
  const f = pathOf(id);
  const bars = (n) => '<svg class="nf-lv-bars" viewBox="0 0 34 26" aria-hidden="true">' + [0, 1, 2, 3].map((k) => '<rect class="' + (k <= n ? 'on' : '') + '" x="' + (k * 9) + '" y="' + (18 - k * 6) + '" width="6" height="' + (8 + k * 6) + '" rx="2" style="--k:' + k + '"/>').join('') + '</svg>';
  return ['<section class="nf-sec tight" id="ladder" aria-labelledby="ladder-h">', '  <div class="wrap">',
    '    <div class="nf-h"><div><p class="nf-k">Your ladder</p><h2 id="ladder-h"><span>Four levels.</span><span>One step at a time.</span></h2></div><p>Each level is something you can do and check. Your first 12-pack is built to reach level 1. Tap where you are now.</p></div>',
    '    <ol class="nf-ladder" data-nf-ladder>',
    ...f.ladder.map((text, n) => '      <li style="--s:' + n + '"><button type="button" class="nf-lv" aria-pressed="false" data-lv="' + (n + 1) + '">' + bars(n) + '<span class="nf-lv-n">Level ' + (n + 1) + '</span><b>' + esc(PATH.levels[n]) + '</b><span>' + esc(text) + '</span></button></li>'),
    '    </ol>',
    '    <p class="nf-lv-msg" role="status" data-nf-lvmsg>Starting fresh? Your first 12-pack is built to reach level 1.</p>',
    '  </div>', '</section>'].join('\n');
}

// Health: three plain benefits, each with a link to the public source that says it.
function renderHealth(id) {
  const f = pathOf(id);
  return ['<section class="nf-sec tight" id="health" aria-labelledby="health-h">', '  <div class="wrap">',
    '    <div class="nf-h"><div><p class="nf-k">What it does for you</p><h2 id="health-h"><span>Good for more</span><span>than the mirror.</span></h2></div><p>What public health sources say about this kind of training. General information, not medical advice.</p></div>',
    '    <div class="nf-cards c3">',
    ...f.health.map(([title, text, src, url], n) => '      <article class="nf-card nf-hc" style="--i:' + n + '"><svg class="nf-hc-i" viewBox="0 0 44 24" aria-hidden="true"><path d="M1 12h10l3-8 5 16 4-12 3 4h17"/></svg><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p><a class="nf-src" href="' + url + '" target="_blank" rel="noopener">' + esc(src) + '</a></article>'),
    '    </div>', '  </div>', '</section>'].join('\n');
}

// The path hub: the whole wheel, then each pillar with the pages that build it and where each ladder starts and ends.
function renderPathWheel() {
  const R = 92;
  const nodes = PATH.pillars.map(([pid, name, line], k) => {
    const [x, y] = wpt(k, R), [lx, ly] = wpt(k, R + 30);
    const anchor = Math.abs(lx - WC[0]) < 8 ? 'middle' : lx > WC[0] ? 'start' : 'end';
    return '<a href="#p-' + pid + '" aria-label="' + esc(name) + '"><g class="wh-node wh-main" data-wh-line="' + esc(name + ': ' + line) + '"><circle class="wh-hit" cx="' + x + '" cy="' + y + '" r="22"/><circle class="wh-pulse" cx="' + x + '" cy="' + y + '" r="11"/><circle class="wh-dot" cx="' + x + '" cy="' + y + '" r="11"/><text x="' + lx + '" y="' + (ly + 4) + '" text-anchor="' + anchor + '">' + esc(name) + '</text></g></a>';
  });
  return ['<figure class="nf-art nf-wheel nf-wheel-all" data-nf-wheel>',
    '<svg viewBox="0 0 360 300" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="The five pillars: ' + esc(PATH.pillars.map((p) => p[1]).join(', ')) + '">',
    '  <g class="wh-grid"><polygon points="' + wpoly(Array(5).fill(R)) + '"/><polygon points="' + wpoly(Array(5).fill(R * 2 / 3)) + '"/><polygon points="' + wpoly(Array(5).fill(R / 3)) + '"/>' + PATH.pillars.map((_, k) => '<path d="M' + WC.join(' ') + 'L' + wpt(k, R).join(' ') + '"/>').join('') + '</g>',
    '  <g class="wh-fill"><polygon points="' + wpoly(Array(5).fill(R)) + '"/></g>',
    '  ' + nodes.join('\n  '), '</svg>',
    '<figcaption data-nf-whcap>Point at a pillar to see what it means. Tap one to jump to it.</figcaption>', '</figure>'].join('\n');
}
function renderPathPillars() {
  return PATH.pillars.map(([pid, name, line]) => {
    const rows = FOCUS.filter((f) => PATH.focus[f[0]].main === pid);
    return ['<section class="nf-sec tight" id="p-' + pid + '" aria-labelledby="p-' + pid + '-h">', '  <div class="wrap">',
      '    <div class="nf-h"><div><p class="nf-k">Pillar ' + (PILLAR[pid].i + 1) + ' of 5</p><h2 id="p-' + pid + '-h">' + esc(name) + '</h2></div><p><b>' + esc(line) + '</b> ' + (rows.length > 1 ? rows.length + ' ways to build it. Pick the one you would look forward to.' : 'One page builds it.') + '</p></div>',
      '    <div class="nf-cards ' + (rows.length >= 3 ? 'c3' : 'c2') + '">',
      ...rows.map(([fid, fname, fline, href]) => '      <a class="nf-card nf-pathc" href="' + href + '"><span class="nf-fic">' + FI(FOCUS_ICONS[fid]) + '</span><h3>' + esc(fname) + '</h3><p>' + esc(fline) + '</p><dl><div><dt>Level 1</dt><dd>' + esc(PATH.focus[fid].ladder[0]) + '</dd></div><div><dt>Level 4</dt><dd>' + esc(PATH.focus[fid].ladder[3]) + '</dd></div></dl><span class="nf-more">See the ladder</span></a>'),
      '    </div>', '  </div>', '</section>'].join('\n');
  }).join('\n\n');
}

// Gear row for a focus page. Links are marked sponsored and the disclosure sits right above them.
function renderGear(id) {
  const items = GEAR.filter((g) => g[5].includes(id));
  if (!items.length) return '';
  return ['<section class="nf-sec tight" id="gear" aria-labelledby="gear-h">', '  <div class="wrap">',
    '    <div class="nf-h"><div><p class="nf-k">Gear I use</p><h2 id="gear-h"><span>What I train with,</span><span>and why.</span></h2></div><p class="nf-disc">Some of these links pay me a small commission. It costs you nothing, and I only list gear I use.</p></div>',
    '    <div class="nf-cards c3">',
    ...items.map(([gid, name, brand, why, url]) => '      <a class="nf-card nf-gear" href="' + esc(url) + '" target="_blank" rel="sponsored nofollow noopener" data-nf-gear="' + esc(gid) + '"><p class="nf-k">' + esc(brand) + '</p><h3>' + esc(name) + '</h3><p>' + esc(why) + '</p><span class="nf-src">View at ' + esc(brand) + '</span></a>'),
    '    </div>', '  </div>', '</section>'].join('\n');
}

function renderQa(id) {
  const f = pathOf(id);
  return ['<section class="nf-sec tight" id="questions" aria-labelledby="qa-h">', '  <div class="wrap">',
    '    <div class="nf-h"><div><p class="nf-k">Questions</p><h2 id="qa-h">Before you book.</h2></div></div>',
    '    <div class="nf-faq">',
    ...f.qa.map(([q, a]) => '      <details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>'),
    '    </div>', '  </div>', '</section>'].join('\n');
}

// What a visitor can pick as a goal (Jay, 2026-12-25): seven of the nine. Muay Thai and Reformer Pilates keep
// their own pages and their place in the menu but are not offered as picks, and mobility is named plainly.
// The quick request sheet (nf-quick.html) lists the same seven: change both together.
// Two picks are not focus.json rows, so they get no generated page: each links to a page that exists and carries
// its own pillars and icon here. lead-intake does not list their ids yet, so the forms also write them into the message.
const PICK_MORE = [
  ['clubs', 'Clubs and maces', 'Steel clubs and maces for grip, rotation and strong shoulders.', '/fitness/clubs-and-maces'],
  ['core', 'Core strength', 'A steady middle that carries into every lift, strike and stretch.', '/fitness/path'],
];
// Yoga took Shoulder strength's place in the picker (Jay, 2026-12-27: clubs and maces already build the shoulders). The shoulder page stays,
// and an old ?focus=shoulders link now picks clubs and maces. lead-intake does not list `yoga` yet, so the forms also write it into the message.
const PICK_YOGA = ['yoga', 'Yoga', 'Strength, balance and deeper ranges, with steady breath.', '/fitness/yoga-and-pilates'];
const PICK_P = { clubs: { main: 'strength', also: ['mobility', 'control'] }, core: { main: 'control', also: ['strength'] }, yoga: { main: 'mobility', also: ['control'] } };
const PICK_ICON = {
  clubs: '<path d="M8 58h48" opacity=".35"/><g class="nf-a-swing"><path d="M22 50L40 16" stroke-width="3"/><path class="a" d="M36 20l8-12 6 4-8 12z" stroke="none"/><path d="M36 20l8-12 6 4-8 12z"/></g><path d="M44 50L28 22" stroke-width="3" opacity=".55"/><circle cx="26" cy="18" r="6" opacity=".55"/>',
  core: '<circle class="nf-a-breathe a" cx="32" cy="34" r="9" stroke="none" opacity=".85"/><path d="M22 10c-3 10-3 16 0 24s3 14 0 22M42 10c3 10 3 16 0 24s-3 14 0 22"/><path d="M26 26h12M25 34h14M26 42h12"/>',
};
// Jay, 2026-12-27: three goals lead (muscle building, fat loss, kickboxing); the other six sit behind the "more goals" bar on the fitness home.
// The owner's copy (2026-12-28): the names and lines the picker shows. focus.json keeps its own wording for the focus pages. Ids never change.
const GOAL_COPY = {
  muscle: ['Muscle Building', 'Develop muscle through progressive resistance training, proper execution, and consistent programming.'],
  'fat-loss': ['Body Composition', 'Build strength and improve body composition through resistance training, conditioning, and sustainable habits.'],
  kickboxing: ['Kickboxing', 'Develop your striking through Thai padwork, kicking mechanics, combinations, and footwork.'],
  yoga: ['Yoga', 'Explore balance, flexibility, body awareness, and controlled movement through breath.'],
  boxing: ['Boxing', 'Develop punching mechanics, defensive movement, footwork, timing, and combinations through technical drills and mitt work.'],
  conditioning: ['Conditioning', 'Improve your cardiovascular fitness and ability to maintain performance throughout demanding training sessions.'],
  mobility: ['Mobility', 'Develop usable range of motion and better control through your hips, shoulders, and spine.'],
  clubs: ['Steel Clubs & Maces', 'Explore my signature discipline for rotational strength, grip, coordination, and shoulder control.'],
  core: ['Core Strength', 'Develop the trunk strength and stability behind your lifts, strikes, and everyday movement.'],
};
const PICK_TOP = ['muscle', 'fat-loss', 'kickboxing'];
const PICKS_ALL = FOCUS.filter(([id]) => id !== 'muay-thai' && id !== 'pilates').map((f) => f[0] === 'mobility' ? [f[0], 'Mobility', f[2], f[3]] : f[0] === 'shoulders' ? PICK_YOGA : f).concat(PICK_MORE);
const PICKS = PICK_TOP.map((id) => PICKS_ALL.find((f) => f[0] === id)).concat(PICKS_ALL.filter((f) => !PICK_TOP.includes(f[0]))).map((f) => [f[0], ...GOAL_COPY[f[0]], f[3]]);
for (const [pid] of PICKS) if (!FOCUS_ART[pid]) throw new Error('no goal drawing for ' + pid + ' in assets/studio/focusart.js');
function renderFocus() {
  const rest = PICKS.slice(PICK_TOP.length);
  // The bar is a list item between the three leading goals and the rest, so the cards it opens appear under it and it never moves under the pointer.
  // Without script it stays hidden and every goal shows.
  const moreBar = '      <li class="nf-fmore-li" hidden><button type="button" class="nf-fmore" data-nf-fmore aria-expanded="false"><span class="nf-fmore-st" aria-hidden="true">' + rest.map(([id], k) => '<i style="--tint:' + focusTint(id) + ';--k:' + k + '">' + focusArt(id) + '</i>').join('') + '</span><span class="nf-fmore-t"><b><span class="nf-fmore-a">Explore More Training Goals</span><span class="nf-fmore-b">Show Fewer Goals</span></b><small>' + rest.map((f) => esc(f[1])).join(' \u00b7 ') + '</small></span><span class="nf-fmore-x" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></button></li>';
  const card = ([id, name, line, href], i) => (i === PICK_TOP.length ? moreBar + '\n' : '') + '      <li class="nf-fc' + (i >= PICK_TOP.length ? ' nf-fx' : '') + '" style="--i:' + i + '"><button type="button" class="nf-fbtn" data-focus="' + id + '" data-p="' + [(PATH.focus[id] || PICK_P[id]).main].concat((PATH.focus[id] || PICK_P[id]).also).join(' ') + '" aria-pressed="false"><span class="nf-fic nf-fic-a" style="--tint:' + focusTint(id) + '">' + focusArt(id) + '</span><b>' + esc(name) + '</b><span>' + esc(line) + '</span><i class="nf-tick" aria-hidden="true"></i></button><a class="nf-flink" href="' + href + '" aria-label="Explore training: ' + esc(name) + '">Explore Training</a></li>';
  return ['<section class="nf-sec" id="focus" aria-labelledby="focus-h">', '  <div class="wrap">',
    '    <div class="nf-h"><div><p class="nf-k">Your focus</p><h2 id="focus-h"><span>What Would You Like</span><span>to Get Better At?</span></h2></div><p>Choose two priorities for your first training block. I\'ll assess your current ability and build our sessions around the areas that matter most to you. As you progress, we\'ll adjust the program together.</p></div>',
    '    <ul class="nf-focus" data-nf-focus>', ...PICKS.map(card), '    </ul>',
    '    <div class="nf-fbar" data-nf-fbar data-n="0"><svg class="nf-mini" viewBox="-40 -40 80 80" aria-hidden="true" data-nf-mini><polygon points="' + PATH.pillars.map((_, k) => wpt(k, 30).map((n, j) => Math.round((n - WC[j]) * 10) / 10).join(',')).join(' ') + '"/>' + PATH.pillars.map(([pid, name], k) => { const [x, y] = wpt(k, 30); return '<circle data-pl="' + pid + '" data-name="' + name + '" cx="' + Math.round((x - WC[0]) * 10) / 10 + '" cy="' + Math.round((y - WC[1]) * 10) / 10 + '" r="7"/>'; }).join('') + '</svg><p data-nf-fsum><b>Your Training Priorities</b>Select the two areas you would most like to develop.</p><a class="nf-btn nf-ink" href="/fitness/book?pack=12" data-nf-fgo>Build My Training Plan</a></div>',
    '  </div>', '</section>'].join('\n');
}
// The ask floater (bottom right on both homes): questions with answers Jay wrote, shown as a chat. It is scripted and
// says so; never call it live until a model is wired in. Studio answers are the FAQ, so they cannot drift from it.
// The guided talk in the ask floater (2026-12-25): a few questions answered by tapping a choice, two to five choices
// each, ending on one suggestion and real links. Each node: say (lines, {a} {b} {place} {biz} filled from the picks),
// then opts ([label, next node, values to remember]) or acts ([label, kind, target]; kind is quick, call, link or go).
// It is scripted: nothing typed, nothing sent, and it must only say what the site already says.
const ASK_FLOW_BIZ = {
  start: { say: ['Hi, Nathan here, in writing. These are answers I wrote; a live assistant is not switched on yet.', 'What do you run?'],
    opts: [['A gym or studio', 'need', { biz: 'a gym or studio' }], ['A clinic or practice', 'need', { biz: 'a clinic or practice' }], ['A shop or restaurant', 'need', { biz: 'a shop or restaurant' }], ['A service business', 'need', { biz: 'a service business' }], ['Something else', 'need', { biz: 'your business' }]] },
  need: { say: ['Got it: {biz}. What would help most right now?'], opts: [['More leads', 'leads'], ['Booking and payments', 'book'], ['A portal for my clients', 'portal'], ['An AI agent', 'agent'], ['Not sure yet', 'unsure']] },
  leads: { say: ['Start with a lead funnel: one page, one offer, one form.', 'I built an example for a made-up kickboxing gym. Nothing you type there is sent.'], acts: [['Open the example funnel', 'link', '/funnels/gym-free-week'], ['Book a 20-minute call', 'call', ''], ['Start over', 'go', 'start']] },
  book: { say: ['That is a site with online booking and deposits.', 'Build a rough plan here and you will see which plan it lands in.'], acts: [['Build my plan', 'link', '#build'], ['Book a 20-minute call', 'call', ''], ['Start over', 'go', 'start']] },
  portal: { say: ['Try the portal builder demo: pick what your clients see and watch the phone update.', 'The business in it is made up.'], acts: [['Open the portal demo', 'link', '/showcase#sc-portal'], ['Book a 20-minute call', 'call', ''], ['Start over', 'go', 'start']] },
  agent: { say: ['The Front-desk agent is the one to look at first.', 'It sits on your website chat, answers the everyday questions in answers you wrote, and books the visit into your calendar.'], acts: [['Meet the Front-desk agent', 'link', '/agents/frontdesk'], ['See all nine', 'link', '/crew'], ['Book a 20-minute call', 'call', ''], ['Start over', 'go', 'start']] },
  unsure: { say: ['Then the 20-minute call is the right start.', 'You do not need to know what you want first. The call and the audit sort out what is worth building.'], acts: [['Book a 20-minute call', 'call', ''], ['Build a rough plan first', 'link', '#build'], ['Start over', 'go', 'start']] },
};
const ASK = {
  // Fitness is a plain list of questions (the owner's copy, 2026-12-28): it must not look like a live conversation. Every answer states real terms only.
  fit: { name: 'Ask Coach Nathan', faq: true, hello: 'Have a question about training with me? Here are answers to some of the questions I receive most often.',
    qa: [
      ['Can I train with you as a beginner?', 'Yes. All experience levels are welcome. We start with an assessment, so your sessions are built around your current ability.'],
      ['What happens during my first session?', 'I assess how you move, and then we train. I use what I see to plan our sessions and give you direction for the rest of your week.'],
      ['Can I combine boxing and strength training?', 'Yes. You choose two priorities for your first training block, so boxing and muscle building can be part of the same program.'],
      ['Do you offer pricing for existing gym members?', 'You can inquire about member pricing if you belong to UFC Gym in Brea, 9Round in Rancho Santa Margarita, or Club Studio in Corona. The gym\'s team contacts you about it, where it is available.'],
      ['Where can I train with you?', 'At UFC Gym in Brea, 9Round in Rancho Santa Margarita, and Club Studio in Corona, at your residence, or online by live video.'],
      ['How much does private training cost?', 'A private session at your residence is $250. Packages are twelve private sessions, or twenty-four half-hour sessions at 9Round, and the package price is shown on the last step of booking, before you send anything.'],
      ['How often should I train with you?', 'The program is once a week for twelve weeks. If you prefer to train more frequently, you can complete your twelve sessions over six weeks.'],
      ['How do I book a session?', 'Choose a location, a date, and a time, or request a time window, then submit your request. A request is not a confirmed appointment. Payment is set up once your time is set, with me or with the gym\'s team.'],
    ],
    foot: '<a class="ask-go" href="/fitness/book?pack=12" data-qk-open data-ask-shut>Book Your First Session</a><a class="ask-alt" href="/fitness/portal">Try the client portal preview</a>' },
  biz: { name: 'Ask the studio', hello: 'Ask about cost, timing or who owns what. These are answers I wrote; a live assistant is not switched on yet.',
    flow: ASK_FLOW_BIZ, qa: FAQ, foot: '<button type="button" class="ask-go" data-call="ask" data-ask-shut>Book a 20-minute call</button><a class="ask-alt" href="#build" data-ask-shut>Build my plan first</a>' },
};
// Social links (fitness footer). One row per network in partials/fitness/social.json: [id, name, handle, url].
// A row with no url is shown as "soon" and is not a link: never point at a profile that does not exist yet.
const SOCIAL = JSON.parse(readFileSync(join(ROOT, 'partials/fitness/social.json'), 'utf8'));
const SOCIAL_IC = {
  instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.6" cy="7.4" r=".9" fill="currentColor" stroke="none"/>',
  youtube: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.4 9.6v4.8l4.2-2.400z" fill="currentColor" stroke="none"/>',
  facebook: '<circle cx="12" cy="12" r="8.500"/><path d="M13.6 20v-6.200h2.200M13.600 13.800v-3a1.800 1.800 0 0 1 1.800-1.800h.8M10.800 13.800h2.800"/>',
};
// The roster on the fitness home (2026-12-28): published rows of athletes.json only. A field with nothing in it is left out, never filled in.
// The roster on the home, merged with the film strip (Jay, 2026-12-28: one section that goes from seeing people train to
// following them to sponsoring them). Left: one video playing in the page. Right: the published athletes, each with a way
// to follow and a way to sponsor, then the three steps as one connected rail. Published rows only, empty fields left out.
// Sponsoring is a request, never a charge (docs/njs-athletes.md rule 11), and the wording is sponsorship, never charity.
// With nobody published it falls back to the plain film strip.
const renderHomeRoster = () => { const live = ATH.athletes.filter((a) => a.published && a.role !== 'instructor'); if (!live.length) return renderHomeWatch();
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const sp = !!ATH.sponsor;
  const step = (n, href, name, line, go) => '<li><a href="' + href + '"><i aria-hidden="true">' + n + '</i><span><b>' + name + '</b><small>' + line + '</small></span><em>' + go + arrow + '</em></a></li>';
  return ['<section class="nf-sec tight rs rs2" id="roster" aria-labelledby="rs-h">', '  <div class="wrap">',
    '    <div class="rs-t"><div><p class="nf-k">The Roster</p><h2 id="rs-h"><span>Good Coaching Is Reflected</span><span>in the People You Train.</span></h2></div>',
    '      <div class="rs-tp"><p>I\'m proud of the people I work with. Each client brings a different background, personality, and ambition to the training floor.</p><p>Follow their development, see what we\'re practicing together, and discover the work behind their progress.</p></div></div>',
    '    <div class="rs-stage" id="watch">',
    '      ' + homeFilm('rs-film'),
    '      <div class="rs-side">',
    '        <ul class="rs-l">' + live.slice(0, 2).map((a) => { const mile = (a.milestones || []).slice(-1)[0];
      return '<li class="rs-card"><span class="rs-face">' + athFace(a) + '</span><span class="rs-c"><b>' + esc(a.name) + '</b>' +
        (a.disciplines.length ? '<small>' + a.disciplines.map(esc).join(' · ') + '</small>' : '') + (a.goal ? '<span>Working on: ' + esc(a.goal) + '</span>' : '') + (mile ? '<span>' + esc(mile.title || mile[1] || '') + '</span>' : '') +
        (a.coach_note ? '<q>' + esc(a.coach_note) + '</q>' : '') + (!a.disciplines.length && !a.goal && !a.coach_note ? '<span>First training notes coming soon.</span>' : '') + '</span>' +
        '<span class="rs-act"><a class="rs-follow" href="/fitness/athletes/' + a.slug + '">Follow ' + esc(a.first || a.name) + '</a>' + (sp ? '<a class="rs-sp" href="/fitness/athletes/' + a.slug + '#sponsor">Sponsor ' + esc(a.first || a.name) + '</a>' : '') + '</span></li>'; }).join('') + '</ul>',
    '        <ol class="rs-path" aria-label="From watching to sponsoring">' +
      step(1, '/fitness/watch', 'Watch', 'Sessions, pad rounds and drills on film.', 'See All Videos') +
      step(2, '/fitness/athletes', 'Meet', 'Each athlete has a page. Follow what we are practicing.', 'Meet My Athletes') +
      (sp ? step(3, '/fitness/athletes#sponsor', 'Sponsor', 'See promise in someone? Put your name behind their training.', 'Sponsor an Athlete') : '') + '</ol>',
    '        <p class="rs-foot">' + (sp ? '<span>Sponsoring starts as a request. Nothing is charged on this site.</span>' : '') + '<a href="/fitness/book?pack=12">Train With Nathan' + arrow + '</a></p>',
    '      </div>', '    </div>', '  </div>', '</section>'].join('\n'); };
function renderSocial() {
  return '        <ul class="ft-soc" aria-label="Follow my training">' + SOCIAL.filter((x) => x[3]).map(([id, name, handle, url]) => {
    const ic = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (SOCIAL_IC[id] || '') + '</svg>';
    return url ? '<li><a href="' + esc(url) + '" rel="me noopener" target="_blank" class="ft-s ft-s-' + id + '">' + ic + '<span><b>' + esc(name) + '</b><small>' + esc(handle) + '</small></span></a></li>'
      : '<li><span class="ft-s ft-s-soon">' + ic + '<span><b>' + esc(name) + '</b><small>Soon</small></span></span></li>';
  }).join('') + '</ul>';
}
function renderAsk(k) {
  const a = ASK[k];
  return ['<div class="ask ask-' + k + '" data-ask="' + k + '">',
    '  <section class="ask-card" id="ask-card" role="dialog" aria-labelledby="ask-h" hidden>',
    '    <header class="ask-hd"><span class="ask-av ask-av-m" aria-hidden="true"><svg viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="17" fill="#121416"/><path class="ask-av-s" d="M38.500 18C35.500 14 21.500 14 21.500 21.500C21.500 28 38.500 29 38.500 35.500C38.500 43 24.500 43 21.500 39" fill="none" stroke-width="5.600" stroke-linecap="round"/><path d="M38.500 18C35.500 14 21.500 14 21.500 21.500C21.500 28 38.500 29 38.500 35.500C38.500 43 24.500 43 21.500 39" fill="none" stroke="#121416" stroke-width="2.800" stroke-linecap="round"/><rect x="13" y="13" width="7" height="31" rx="1" fill="#FBF5F6"/><polygon points="13,13 20,13 47,44 40,44" fill="#FBF5F6"/><path d="M43.500 13V43a8.500 8.500 0 0 1-8.500 8.500h-5" fill="none" stroke="#FBF5F6" stroke-width="7"/><circle class="ask-av-d" cx="43.500" cy="7" r="3.400"/></svg></span><p><b id="ask-h">' + esc(a.name) + '</b><small>' + (a.faq ? 'Frequently Asked Questions' : 'Answers written by Nathan. Not a live AI yet.') + '</small></p>' + (a.faq ? '' : '<button type="button" class="ask-x ask-re" data-ask-restart aria-label="Start over"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.600-3.700M3 2.500v3h3" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/></svg></button>') + '<button type="button" class="ask-x" data-ask-close aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header>',
    a.faq ? '    <div class="ask-faq"><p>' + esc(a.hello) + '</p>' + a.qa.map(([q, an]) => '<details name="ask-faq"><summary>' + esc(q) + '</summary><p>' + esc(an) + '</p></details>').join('') + '</div>' : ['    <div class="ask-log" data-ask-log aria-live="polite"><p class="ask-m ask-a">' + esc(a.hello) + '</p></div>',
    '    <script type="application/json" data-ask-flow>' + JSON.stringify(a.flow).replace(/</g, '\\u003c') + '</script>',
    '    <p class="ask-ql">Common questions</p>',
    '    <div class="ask-qs" data-ask-qs>' + a.qa.map(([q, an]) => '<button type="button" data-a="' + esc(an).replace(/"/g, '&quot;') + '">' + esc(q) + '</button>').join('') + '</div>'].join('\n'),
    '    <footer class="ask-ft">' + a.foot + '</footer>',
    '  </section>',
    '  <button type="button" class="ask-btn" data-ask-btn aria-expanded="false" aria-controls="ask-card"><span class="ask-lbl"><b>' + esc(a.name) + '</b>' + (a.faq ? '' : '<small>Quick answers</small>') + '</span>' +
      '<svg class="ask-disc" viewBox="0 0 72 72" fill="none" aria-hidden="true"><circle cx="36" cy="36" r="35" fill="#121416"/><path class="ask-bub" d="M20 24a7 7 0 0 1 7-7h18a7 7 0 0 1 7 7v13a7 7 0 0 1-7 7H34l-9 8v-8.300A7 7 0 0 1 20 37z"/><g class="ask-dots" fill="#121416"><circle cx="29" cy="30.500" r="2.600"/><circle cx="36" cy="30.500" r="2.600"/><circle cx="43" cy="30.500" r="2.600"/></g></svg></button>',
    '</div>'].join('\n');
}
function renderFocusForm() {
  return '      <fieldset class="wide"><legend>Your focus <span class="nf-fine" style="font-weight:400">(pick one or two)</span></legend><div class="nf-choice nf-choice-3">' +
    PICKS.map(([id, name]) => '<label><input type="checkbox" name="focus" value="' + id + '"><span>' + esc(name) + '</span></label>').join('') + '</div></fieldset>';
}

// One gym guide: gyms as cards, grouped by region (or in Jay's order once he has ranked them), then the
// method, the sources and where Jay coaches. Outbound links open in a new tab.
const REGIONS = [['LA', 'Los Angeles'], ['OC', 'Orange County'], ['IE', 'Inland Empire']];
function renderGuide(key) {
  const g = GUIDES.guides[key];
  if (!g) throw new Error('no guide ' + key);
  const ranked = guideRanked(g); const unit = g.unit || 'gym'; const Unit = unit[0].toUpperCase() + unit.slice(1);
  const day = new Date(GUIDES.checked + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const count = (r) => g.gyms.filter((x) => x.region === r).length;
  const regs = REGIONS.filter(([r]) => count(r));
  const pad = (n) => String(n).padStart(2, '0');
  const links = (x) => (x.site || x.instagram || x.p)
    ? (x.p ? '<a class="nf-rk-prof" href="/fitness/guides/gyms/' + x.p.slug + '">Full profile<span class="sr"> of ' + esc(x.name) + '</span></a>' : '') + (x.site ? '<a href="' + x.site + '" target="_blank" rel="noopener">Official site<span class="sr"> for ' + esc(x.name) + ', opens in a new tab</span></a>' : '') + (x.instagram ? '<a href="' + x.instagram + '" target="_blank" rel="noopener">Instagram<span class="sr"> for ' + esc(x.name) + ', opens in a new tab</span></a>' : '')
    : '<span class="nf-rk-none">No official site found</span>';
  const row = (x, n) => '      <li class="nf-rk-row" data-region="' + x.region + '">' +
    (n ? '<p class="nf-rk-n" aria-label="Number ' + n + '">' + pad(n) + '</p>' : '') +
    '<div class="nf-rk-who"><h3>' + (x.p ? '<a href="/fitness/guides/gyms/' + x.p.slug + '">' + esc(x.name) + '</a>' : esc(x.name)) + '</h3><p class="nf-rk-where">' + esc(x.city) + (x.heat ? ' · ' + ({ hot: 'Heated', none: 'Not heated', both: 'Heated and not' })[x.heat] : '') + '</p></div>' +
    '<p class="nf-rk-reg"><span>' + x.region + '</span></p>' +
    '<div class="nf-rk-what"><p>' + esc(x.known) + '</p>' + (x.note ? '<p class="nf-rk-note"><b>Nathan:</b> ' + esc(x.note) + '</p>' : '') + '</div>' +
    '<p class="nf-rk-links">' + links(x) + '</p></li>';
  const band = (r, name) => '      <li class="nf-rk-band" data-region="' + r + '">' + regArt(r) + '<h2 id="gd-' + r.toLowerCase() + '">' + name + '</h2><span>' + pad(count(r)) + ' ' + unit + 's</span></li>';
  const rows = ranked ? guideOrder(g).map((x, i) => row(x, i + 1))
    : regs.flatMap(([r, name]) => [band(r, name), ...g.gyms.filter((x) => x.region === r).map((x) => row(x, 0))]);
  const lists = [
    '    <div class="nf-rk' + (ranked ? ' ranked' : '') + '" data-nf-rk>',
    '      <header class="nf-rk-mast"><p class="nf-rk-title">' + gic(KEY_ICON[key], 'nf-gi-lg') + (ranked ? 'The ' + g.gyms.length : 'The list') + '</p>' +
      '<p class="nf-rk-meta">' + esc(g.sport) + ' · Southern California · ' + pad(g.gyms.length) + ' ' + unit + 's · Checked ' + day + '</p></header>',
    '      <div class="nf-rk-bar"><div class="nf-rk-f" role="group" aria-label="Show a region">' +
      '<button type="button" data-rk-f="all" aria-pressed="true">All<small>' + pad(g.gyms.length) + '</small></button>' +
      regs.map(([r, name]) => '<button type="button" data-rk-f="' + r + '" aria-pressed="false">' + gic(r) + name + '<small>' + pad(count(r)) + '</small></button>').join('') + '</div>' +
      '<p class="nf-rk-how"><a class="nf-rk-tomap" href="/fitness/guides/near-me?show=' + KEY_TOP[key] + (key === 'boxing' ? '&kind=boxing' : key === 'kickboxing' ? '&kind=kick' : '') + '">' + gic('pin') + 'See them on the map</a>' + (ranked ? 'Ranked by a working coach. <a href="#method">How</a>' : 'Grouped by region, not ranked yet. <a href="#method">Why</a>') + '</p></div>',
    '      <div class="nf-rk-head" aria-hidden="true">' + (ranked ? '<span>Rank</span>' : '') + '<span>' + Unit + '</span><span>Region</span><span>Known for</span><span>Links</span></div>',
    '      <ol class="nf-rk-list">', ...rows, '      </ol>',
    '    </div>'];
  return ['<section class="nf-sec tight" aria-label="' + esc(g.sport) + ' ' + unit + 's">', '  <div class="wrap">', ...lists, '  </div>', '</section>', '',
    '<section class="nf-sec tight" id="method" aria-labelledby="gd-method">', '  <div class="wrap">',
    '    <div class="nf-h"><div><p class="nf-k">Method</p><h2 id="gd-method"><span>How this list</span><span>is made.</span></h2></div><p>Last checked ' + day + '.</p></div>',
    '    <div class="nf-cards c3">',
    '      <article class="nf-card"><p class="nf-num">01</p><h3>Facts come from sources.</h3><p>What a gym is known for comes from its own site, news coverage or a published directory, all listed below. ' + (ranked ? 'The order is mine.' : 'The list is grouped by region, not ranked: I add my own order as I get to know each gym.') + '</p></article>',
    '      <article class="nf-card"><p class="nf-num">02</p><h3>No paid placements.</h3><p>No gym paid or asked to be here. I do not copy star ratings; follow the link and read the reviews yourself.</p></article>',
    '      <article class="nf-card"><p class="nf-num">03</p><h3>Where I coach.</h3><p>I teach at UFC Gym Brea, 9Round in Rancho Santa Margarita and Club Studio in Corona, so I left them off this list. <a href="/fitness#where">See where I train clients.</a></p></article>',
    '    </div>',
    '    <p class="nf-note nf-gym-src"><b>Sources:</b> ' + g.sources.map(([t, u]) => '<a href="' + u + '" target="_blank" rel="noopener">' + esc(t) + '</a>').join(' · ') + '. A gym missing or changed? <a href="/fitness/book">Tell me</a>.</p>',
    '  </div>', '</section>'].join('\n');
}

// Guide graphics (Goldsmith): one stroke icon per kind, and hero art drawn from the guide's own counts.
const GICON = {
  boxing: '<path d="M7 11V7a4 4 0 0 1 8 0v1h1a3 3 0 0 1 3 3v2a5 5 0 0 1-3 4.6V20H8v-3.2A4 4 0 0 1 5 13a2 2 0 0 1 2-2z"/><path d="M15 8v4M8 20v1.5h8V20"/>',
  kick: '<circle cx="7" cy="5" r="2"/><path d="M7 8l3 5-3 7M10 13l9-2.5 1.5 2.5M7 8l-3 4"/>',
  reformer: '<rect x="2" y="13" width="20" height="3" rx="1.5"/><path d="M5 16v3M19 16v3M7 13V9h6v4M15 11h5M17.5 9v4"/>',
  mat: '<rect x="3" y="14" width="18" height="5" rx="2.5"/><path d="M7 14V8h12v6M10 11h6"/>',
  yoga: '<path d="M12 5c2 2.5 2 6 0 9-2-3-2-6.5 0-9zM12 14c-1-3-4-5-7-5 0 4 3 7 7 7M12 14c1-3 4-5 7-5 0 4-3 7-7 7M4 20h16"/>',
  hot: '<path d="M12 3c1 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3.6 2-4.6 0 2 1 3 2 3 0-3-1-5 1-8.9z"/>',
  pin: '<path d="M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>',
  run: '<circle cx="14" cy="4.5" r="2"/><path d="M13 8l-4 2.5-1.5 3.5M13 8l1.5 5-3.5 3-2 4.5M14.5 13l3.5 2 .5 4M13 8l4 1.5 2.5-2"/>',
  // The three regions: a palm for Los Angeles, surf for Orange County, mountains for the Inland Empire.
  LA: '<path d="M13 21c0-5-.5-8-2-11"/><path d="M11 10c-2.5-2-5-1.5-6.5.5M11 10c-.5-3 1-5 3.5-5.5M11 10c2.5-1.5 5.5-.5 6.5 2M11 10c-3 .5-4.5 3-4.5 5"/><path d="M5 21h14"/><circle cx="18.5" cy="5.5" r="1.8"/>',
  OC: '<path d="M7 11a5 5 0 0 1 10 0"/><path d="M12 3v1.5M5.5 5.5l1 1M18.5 5.5l-1 1"/><path d="M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 19.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  IE: '<path d="M2 19l6-10 4 6 3-4 7 8z"/><path d="M6.6 11.4l1.4 1.2 1.6-1"/><circle cx="18" cy="6" r="2"/>',
};
// Larger, moving art for each region heading on a guide.
const REGION_ART = {
  LA: '<circle class="ra-sun" cx="74" cy="15" r="9" fill="#FF8A6B"/><path d="M40 44V26h8v18M50 44V18h9v26M61 44V30h7v14M70 44V24h8v20M80 44V32h8v12" fill="currentColor" opacity=".9"/><path d="M4 44h88" stroke="currentColor" stroke-width="2"/><path d="M22 44c0-12-1-19-4-26" stroke="currentColor" stroke-width="2.5"/><g class="ra-frond" stroke="#1F8A7D" stroke-width="2.5"><path d="M18 18c-5-4-10-3-13 1M18 18c-1-6 2-10 7-11M18 18c5-3 11-1 13 4M18 18c-6 1-9 6-9 10M18 18c4 1 7 5 7 9"/></g>',
  OC: '<path class="ra-sun" d="M36 27a12 12 0 0 1 24 0z" fill="#FF8A6B"/><path d="M48 6v4M30 12l3 3M66 12l-3 3" stroke="#FF8A6B" stroke-width="2.5"/><g class="ra-wave" stroke="#1F8A7D" stroke-width="2.5"><path d="M-12 33c6-5 12-5 18 0s12 5 18 0 12-5 18 0 12 5 18 0 12-5 18 0 12 5 18 0 12-5 18 0"/></g><g class="ra-wave ra-w2" stroke="currentColor" stroke-width="2.5"><path d="M-12 42c6-5 12-5 18 0s12 5 18 0 12-5 18 0 12 5 18 0 12-5 18 0 12 5 18 0 12-5 18 0"/></g>',
  IE: '<circle class="ra-sun" cx="20" cy="13" r="8" fill="#FF8A6B"/><path d="M2 44l24-30 14 18 10-12 22 24z" fill="currentColor"/><path d="M26 14l-7 8.8 5 3 3-3.4 4 3 1.6-2.8z" fill="#fff"/><path d="M82 44V22" stroke="currentColor" stroke-width="2.5"/><g class="ra-blades" stroke="#7A5BD0" stroke-width="2.5"><path d="M82 22V10M82 22v12M82 22H70M82 22h12"/></g><circle cx="82" cy="22" r="2.4" fill="currentColor"/><path d="M0 44h96" stroke="currentColor" stroke-width="2"/>',
};
const regArt = (r) => '<svg class="nf-ra nf-ra-' + r.toLowerCase() + '" viewBox="0 0 96 48" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + REGION_ART[r] + '</svg>';
const KEY_ICON = { boxing: 'boxing', kickboxing: 'kick', pilates: 'reformer', yoga: 'yoga' };
const gic = (name, cls) => '<svg class="nf-gi' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + GICON[name] + '</svg>';
const ART_FONT = 'font-family="Inter Tight, Inter, sans-serif"';
function artRank(key) {
  const g = GUIDES.guides[key]; const rows = ['LA', 'OC', 'IE'].map((r) => [r, g.gyms.filter((x) => x.region === r).length]);
  const max = Math.max(...rows.map(([, n]) => n), 1);
  return '    <div class="nf-hero-art nf-bk-art"><figure class="nf-art nf-art-rank" aria-hidden="true"><svg viewBox="0 0 360 260" fill="none">' +
    '<rect x="8" y="8" width="344" height="244" rx="26" fill="#121416"/><rect x="28" y="30" width="304" height="5" rx="2.5" fill="#FF8A6B"/>' +
    '<text x="28" y="74" ' + ART_FONT + ' font-size="28" font-weight="700" fill="#F6F3EE" letter-spacing="-1">The list</text>' +
    '<text x="28" y="94" font-family="ui-monospace, monospace" font-size="10.5" fill="#8E9389" letter-spacing="1.4">' + String(g.gyms.length).padStart(2, '0') + ' ' + (g.unit || 'gym').toUpperCase() + 'S · SOUTHERN CALIFORNIA</text>' +
    '<circle cx="306" cy="70" r="26" fill="#FF8A6B"/><g transform="translate(288 52) scale(1.5)" stroke="#121416" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + GICON[KEY_ICON[key]] + '</g>' +
    rows.map(([r, n], i) => { const y = 116 + i * 42; const w = Math.max(18, Math.round((n / max) * 212));
      return '<g class="rk-r rk-r' + i + '"><text x="28" y="' + (y + 21) + '" ' + ART_FONT + ' font-size="24" font-weight="700" fill="#F6F3EE">' + r + '</text>' +
        '<rect x="78" y="' + (y + 3) + '" width="212" height="22" rx="11" fill="#1E2124"/><rect class="rk-bar" x="78" y="' + (y + 3) + '" width="' + w + '" height="22" rx="11" fill="' + (i === 0 ? '#FF8A6B' : i === 1 ? '#7FD3C8' : '#C9CCC4') + '"/>' +
        '<text x="332" y="' + (y + 20) + '" text-anchor="end" font-family="ui-monospace, monospace" font-size="14" font-weight="600" fill="#C9CCC4">' + String(n).padStart(2, '0') + '</text></g>'; }).join('') +
    '</svg></figure></div>';
}
function artNear() {
  const pin = (x, y, fill, ic) => '<g class="nr-pin" transform="translate(' + x + ' ' + y + ')"><circle r="15" fill="' + fill + '"/><g transform="translate(-9.6 -9.6) scale(.8)" stroke="#121416" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + GICON[ic] + '</g></g>';
  return '    <div class="nf-hero-art nf-bk-art"><figure class="nf-art nf-art-near" aria-hidden="true"><svg viewBox="0 0 360 260" fill="none">' +
    '<rect x="8" y="8" width="344" height="244" rx="26" fill="#121416"/>' +
    '<g stroke="#1E2124" stroke-width="1">' + [60, 110, 160, 210].map((y) => '<path d="M24 ' + y + 'H336"/>').join('') + [80, 140, 200, 260, 320].map((x) => '<path d="M' + x + ' 24V236"/>').join('') + '</g>' +
    '<g stroke="#3B3F44" stroke-width="1.5"><circle cx="150" cy="140" r="38"/><circle cx="150" cy="140" r="74"/><circle cx="150" cy="140" r="110" stroke-dasharray="3 6"/></g>' +
    '<circle class="nr-pulse" cx="150" cy="140" r="38" stroke="#FF8A6B" stroke-width="2"/>' +
    '<path class="nr-route" d="M150 140L212 96" stroke="#FF8A6B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="5 6"/>' +
    pin(212, 96, '#FF8A6B', 'boxing') + pin(92, 84, '#7FD3C8', 'yoga') + pin(254, 176, '#C9CCC4', 'reformer') + pin(84, 196, '#C9CCC4', 'kick') + pin(296, 70, '#7FD3C8', 'yoga') +
    '<circle cx="150" cy="140" r="9" fill="#F6F3EE"/><circle cx="150" cy="140" r="4" fill="#FF8A6B"/>' +
    '<g class="nr-tag"><rect x="222" y="112" width="74" height="26" rx="13" fill="#F6F3EE"/><text x="259" y="129.5" text-anchor="middle" ' + ART_FONT + ' font-size="13" font-weight="700" fill="#121416">1.6 miles</text></g>' +
    '</svg></figure></div>';
}
// Near me: every place from every guide in one list. The page sorts it by distance in the browser;
// the visitor's position never leaves the device.
const HEAT = { hot: 'Heated', none: 'No heated classes listed', both: 'Heated and not heated' };
const NEAR_CATS = [['boxing', 'Boxing'], ['kick', 'Kickboxing and Muay Thai'], ['reformer', 'Reformer Pilates'], ['mat', 'Mat Pilates'], ['yoga', 'Yoga']];
const NEAR_AREAS = [['Brea', 33.9167, -117.9001], ['Anaheim', 33.8366, -117.9143], ['Irvine', 33.6846, -117.8265], ['Newport Beach', 33.6189, -117.9298], ['Rancho Santa Margarita', 33.6409, -117.6031], ['Corona', 33.8753, -117.5664], ['Riverside', 33.9806, -117.3755], ['Rancho Cucamonga', 34.1064, -117.5931], ['Temecula', 33.4936, -117.1484], ['Downtown Los Angeles', 34.0407, -118.2468], ['Hollywood', 34.0928, -118.3287], ['Santa Monica', 34.0195, -118.4912], ['North Hollywood', 34.1870, -118.3813], ['Pasadena', 34.1478, -118.1445], ['Long Beach', 33.7701, -118.1937]];
// The filter tree: a branch, then its kinds. Tokens land in each row's data-cat.
const NEAR_TREE = [
  ['strike', 'Striking and MMA', 'boxing', [['boxing', 'Boxing'], ['kick', 'Kickboxing and Muay Thai'], ['bjj', 'Jiu-jitsu'], ['mma', 'MMA']]],
  ['pilates', 'Pilates', 'reformer', [['reformer', 'Reformer'], ['mat', 'Mat']]],
  ['yoga', 'Yoga', 'yoga', [['hot', 'Hot yoga'], ['nothot', 'Not hot']]],
];
const NEAR_LABEL = { boxing: 'Boxing', kick: 'Kickboxing and Muay Thai', bjj: 'Jiu-jitsu', mma: 'MMA', reformer: 'Reformer Pilates', mat: 'Mat Pilates', yoga: 'Yoga' };
const KEY_TOP = { boxing: 'strike', kickboxing: 'strike', grappling: 'strike', pilates: 'pilates', yoga: 'yoga' };
function nearCats(key, x) {
  const t = ((x.p && x.p.offers) || []).join(' | ') + ' | ' + x.known;
  const has = (re) => re.test(t);
  const out = [];
  if (x.kinds) out.push(...x.kinds);
  if (key === 'boxing') out.push('boxing');
  if (key === 'kickboxing') out.push('kick');
  if (KEY_TOP[key] === 'strike') {
    if (has(/muay thai|kickboxing/i)) out.push('kick');
    if (has(/(^|[^k])boxing/i)) out.push('boxing');
    if (has(/jiu.?jitsu|\bbjj\b/i)) out.push('bjj');
    if (has(/\bmma\b|mixed martial/i)) out.push('mma');
  }
  if (key === 'pilates') out.push('reformer');
  if (key === 'yoga') { out.push('yoga'); if (x.heat === 'hot' || x.heat === 'both') out.push('hot'); if (x.heat === 'none' || x.heat === 'both') out.push('nothot'); }
  if (key === 'pilates' || key === 'yoga') { if (has(/\bmat (pilates|work|class)\b|mat pilates/i)) out.push('mat'); if (key === 'yoga' && has(/reformer/i)) out.push('reformer'); }
  const kinds = [...new Set(out)];
  const tops = NEAR_TREE.filter(([, , , subs]) => subs.some(([c]) => kinds.includes(c)) || kinds.includes('yoga') && subs.some(([c]) => c === 'hot')).map(([id]) => id);
  return { kinds, tops: [...new Set([KEY_TOP[key], ...tops])] };
}
// Animated tile art for the branch picker (Goldsmith). Colour comes from the tile's --top.
const TILE_ART = {
  all: '<svg viewBox="0 0 120 84" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 66c18-10 30 6 50-4s28-16 54-6" stroke="currentColor" stroke-width="2" stroke-dasharray="3 6" opacity=".5"/>' +
    '<g class="ta-pin ta-p1"><path d="M30 52s-11-10-11-19a11 11 0 0 1 22 0c0 9-11 19-11 19z" fill="#E0563A"/><circle cx="30" cy="33" r="4" fill="#fff"/></g>' +
    '<g class="ta-pin ta-p2"><path d="M62 44s-13-12-13-23a13 13 0 0 1 26 0c0 11-13 23-13 23z" fill="#1F8A7D"/><circle cx="62" cy="21" r="5" fill="#fff"/></g>' +
    '<g class="ta-pin ta-p3"><path d="M94 56s-11-10-11-19a11 11 0 0 1 22 0c0 9-11 19-11 19z" fill="#7A5BD0"/><circle cx="94" cy="37" r="4" fill="#fff"/></g></svg>',
  strike: '<svg viewBox="0 0 120 84" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M58 4h40" stroke="currentColor" stroke-width="3"/>' +
    '<g class="ta-bag"><path d="M78 4v12" stroke="currentColor" stroke-width="2.5"/><rect x="64" y="16" width="28" height="52" rx="12" fill="var(--top)"/><path d="M64 30h28M64 54h28" stroke="#fff" stroke-width="2" opacity=".55"/></g>' +
    '<g class="ta-glove"><path d="M12 40h18a12 12 0 0 1 12 12v2a10 10 0 0 1-10 10H16a6 6 0 0 1-6-6V42a2 2 0 0 1 2-2z" fill="currentColor"/><path d="M10 50H4M10 58H2" stroke="currentColor" stroke-width="2.5"/></g>' +
    '<g class="ta-hit" stroke="var(--top)" stroke-width="2.5"><path d="M52 34l-5-6M50 46h-8M53 58l-5 6"/></g></svg>',
  pilates: '<svg viewBox="0 0 120 84" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="56" width="104" height="8" rx="4" fill="currentColor"/><path d="M16 64v12M104 64v12" stroke="currentColor" stroke-width="3"/>' +
    '<path d="M100 56V30h8v26" stroke="currentColor" stroke-width="3"/><g class="ta-spring" stroke="var(--top)" stroke-width="2.5"><path d="M100 44l-6-4-6 8-6-8-6 8-6-8"/></g>' +
    '<g class="ta-carriage"><rect x="22" y="44" width="44" height="12" rx="5" fill="var(--top)"/><rect x="26" y="34" width="16" height="10" rx="4" fill="currentColor"/><circle cx="58" cy="34" r="6" fill="currentColor"/></g></svg>',
  yoga: '<svg viewBox="0 0 120 84" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="ta-heat" stroke="var(--top)" stroke-width="2.5" opacity=".7"><path d="M22 34c-5-6 5-9 0-15"/><path d="M98 34c-5-6 5-9 0-15"/><path d="M60 12c-4-4 4-6 0-10" opacity=".7"/></g>' +
    '<g class="ta-sit"><circle cx="60" cy="24" r="8" fill="currentColor"/><path d="M60 34c-9 0-14 8-15 20h30c-1-12-6-20-15-20z" fill="var(--top)"/><path d="M45 50c-10 3-16 7-20 12M75 50c10 3 16 7 20 12" stroke="currentColor" stroke-width="5"/>' +
    '<path d="M28 68c12-8 24-10 32-10s20 2 32 10" stroke="currentColor" stroke-width="7"/></g><path d="M14 78h92" stroke="currentColor" stroke-width="2" opacity=".35"/></svg>',
};
TILE_ART.run = '<svg viewBox="0 0 120 84" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M96 66V30l10-6" stroke="currentColor" stroke-width="3"/><rect x="10" y="62" width="92" height="9" rx="4.5" fill="currentColor"/>' +
  '<g class="ta-belt" stroke="#fff" stroke-width="2" opacity=".7"><path d="M20 66.5h6M36 66.5h6M52 66.5h6M68 66.5h6M84 66.5h6"/></g>' +
  '<g class="ta-run"><circle cx="58" cy="16" r="7" fill="currentColor"/><path d="M56 26l-10 8-4 10M56 26l4 16-12 8-6 11M60 42l12 5 2 13M56 26l12 5 8-7" stroke="var(--top)" stroke-width="5"/></g>' +
  '<g class="ta-hit" stroke="var(--top)" stroke-width="2.5"><path d="M30 24H18M26 36H12M30 48H20"/></g></svg>';
const GUIDE_OF = { boxing: ['fit-guide-boxing', 'Boxing guide'], kickboxing: ['fit-guide-kickboxing', 'Kickboxing guide'], pilates: ['fit-guide-pilates', 'Pilates guide'], yoga: ['fit-guide-yoga', 'Yoga guide'] };
// One emblem per home gym, drawn for this site (no gym logos): a ring and heavy bag, a nine-station round clock,
// and studio lights over a dumbbell. Each has its own accent colour, used for its card and its map pin.
const HOME_ART = {
  brea: ['#FF8A6B', '<svg class="nf-gx nf-gx-brea" viewBox="0 0 64 64" fill="none" aria-hidden="true" data-gx="gx-brea"><defs><clipPath id="gx-brea"><circle cx="32" cy="32" r="27"/></clipPath></defs><circle class="gx-orbit" cx="32" cy="32" r="30.5" stroke="#FF8A6B" stroke-width="1.5" stroke-dasharray="2 5"/><circle cx="32" cy="32" r="27.5" fill="#1D2126" stroke="#FF8A6B" stroke-width="2.5"/><g clip-path="url(#gx-brea)"><path d="M4 50h56v14H4z" fill="#2A2F36"/><path d="M10 28v24M54 28v24" stroke="#F4EFE9" stroke-width="3.5" stroke-linecap="round"/><path d="M10 33h44M10 39h44M10 45h44" stroke="#FF8A6B" stroke-width="1.8"/><rect x="7.5" y="26" width="5" height="6" rx="1.5" fill="#FF8A6B"/><rect x="51.5" y="26" width="5" height="6" rx="1.5" fill="#FF8A6B"/><g class="gx-bag"><path d="M32 2v11" stroke="#F4EFE9" stroke-width="1.6"/><rect x="25.5" y="13" width="13" height="24" rx="6" fill="#FF8A6B" stroke="#121416" stroke-width="1.2"/><path d="M26 19h12M26 31h12" stroke="#121416" stroke-width="1.4" opacity=".55"/><path d="M29.5 17v15" stroke="#fff" stroke-width="2" opacity=".4" stroke-linecap="round"/></g><g class="gx-hit" stroke="#FFE0B8" stroke-width="2.2" stroke-linecap="round"><path d="M45 15l4-3M47 22h5M45 29l4 3"/></g></g></svg>'],
  rsm: ['#7FD3C8', '<svg class="nf-gx nf-gx-rsm" viewBox="0 0 64 64" fill="none" aria-hidden="true" data-gx="gx-rsm"><defs><clipPath id="gx-rsm"><circle cx="32" cy="32" r="27"/></clipPath></defs><circle class="gx-orbit" cx="32" cy="32" r="30.5" stroke="#7FD3C8" stroke-width="1.5" stroke-dasharray="2 5"/><circle cx="32" cy="32" r="27.5" fill="#1D2126" stroke="#7FD3C8" stroke-width="2.5"/><g clip-path="url(#gx-rsm)"><g class="gx-sts"><circle class="gx-st" style="--i:0" cx="32.0" cy="11.5" r="2.7"/><circle class="gx-st" style="--i:1" cx="45.2" cy="16.3" r="2.7"/><circle class="gx-st" style="--i:2" cx="52.2" cy="28.4" r="2.7"/><circle class="gx-st" style="--i:3" cx="49.8" cy="42.2" r="2.7"/><circle class="gx-st" style="--i:4" cx="39.0" cy="51.3" r="2.7"/><circle class="gx-st" style="--i:5" cx="25.0" cy="51.3" r="2.7"/><circle class="gx-st" style="--i:6" cx="14.2" cy="42.2" r="2.7"/><circle class="gx-st" style="--i:7" cx="11.8" cy="28.4" r="2.7"/><circle class="gx-st" style="--i:8" cx="18.8" cy="16.3" r="2.7"/></g><g class="gx-hand"><path d="M32 32V13" stroke="#FF8A6B" stroke-width="2.2" stroke-linecap="round"/><circle cx="32" cy="12" r="3.4" stroke="#FF8A6B" stroke-width="1.6"/></g><g class="gx-glove"><path d="M24.5 33.5c-3 0-3.6-4.6-.6-5.6" stroke="#7FD3C8" stroke-width="3.4" stroke-linecap="round"/><path d="M25 35c-2.5-7 1-13 7.5-13 4.5 0 7.5 3 7.5 7v5c0 3.5-2.5 6-6 6h-4c-2.5 0-4.5-2-5-5z" fill="#7FD3C8" stroke="#121416" stroke-width="1.2"/><rect x="27.5" y="39" width="10" height="5" rx="1.5" fill="#F4EFE9" stroke="#121416" stroke-width="1.2"/><path d="M30 27c2-1.5 5-1.5 7 0" stroke="#121416" stroke-width="1.4" stroke-linecap="round" opacity=".5"/></g></g></svg>'],
  corona: ['#B9A7F5', '<svg class="nf-gx nf-gx-corona" viewBox="0 0 64 64" fill="none" aria-hidden="true" data-gx="gx-corona"><defs><clipPath id="gx-corona"><circle cx="32" cy="32" r="27"/></clipPath></defs><circle class="gx-orbit" cx="32" cy="32" r="30.5" stroke="#B9A7F5" stroke-width="1.5" stroke-dasharray="2 5"/><circle cx="32" cy="32" r="27.5" fill="#1D2126" stroke="#B9A7F5" stroke-width="2.5"/><g clip-path="url(#gx-corona)"><path class="gx-beam gx-beam1" d="M12 6L20 54H40z" fill="#B9A7F5" opacity=".42"/><path class="gx-beam gx-beam2" d="M52 6L24 54H44z" fill="#FF8A6B" opacity=".34"/><path d="M4 50h56v14H4z" fill="#2A2F36"/><g class="gx-db"><path d="M22 27h20" stroke="#F4EFE9" stroke-width="3" stroke-linecap="round"/><rect x="16.5" y="19" width="5" height="16" rx="2" fill="#F4EFE9"/><rect x="42.5" y="19" width="5" height="16" rx="2" fill="#F4EFE9"/><rect x="12.5" y="22" width="4" height="10" rx="1.5" fill="#B9A7F5"/><rect x="47.5" y="22" width="4" height="10" rx="1.5" fill="#B9A7F5"/></g><rect class="gx-eq" style="--i:0" x="21.5" y="42" width="3" height="6" rx="1.2" fill="#B9A7F5"/><rect class="gx-eq" style="--i:1" x="26.0" y="38" width="3" height="10" rx="1.2" fill="#B9A7F5"/><rect class="gx-eq" style="--i:2" x="30.5" y="41" width="3" height="7" rx="1.2" fill="#B9A7F5"/><rect class="gx-eq" style="--i:3" x="35.0" y="37" width="3" height="11" rx="1.2" fill="#B9A7F5"/><rect class="gx-eq" style="--i:4" x="39.5" y="43" width="3" height="5" rx="1.2" fill="#B9A7F5"/><circle cx="12" cy="6.5" r="3" fill="#F4EFE9"/><circle cx="52" cy="6.5" r="3" fill="#F4EFE9"/></g></svg>'],
};
// What each branch adds to training with Jay, in the words of the five pillars on /fitness/path.
const ADDS = { yoga: 'Adds mobility', pilates: 'Adds control', run: 'Adds conditioning', strike: 'Adds skill' };
// Who runs a place shows in its mark: independents keep the teardrop pin, chains get a rounded square with initials
// (letters, not the company's logo) and a small link badge. The same marks are used on the map, in the list and in Run by.
const CHAIN_MONO = { corepower: 'CP', yogasix: 'Y6', ufc: 'UFC', '9round': '9R', rumble: 'RB', orangetheory: 'OT', stride: 'ST' };
const LINK_SVG = '<svg class="nf-link" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.500l1-1a3 3 0 0 1 4.500 4.500l-1 1M9 11.500l-1 1A3 3 0 0 1 3.500 8l1-1"/></svg>'.replace(/(\d\.\d)00\b/g, '$1');
const markChain = (id) => '<span class="nf-mark nf-mark-chain"><b>' + CHAIN_MONO[id] + '</b>' + LINK_SVG + '</span>';
const MARK_INDIE = '<span class="nf-mark nf-mark-indie"><i></i></span>';
// One emblem per kind of place (Goldsmith): champagne line art on a jewel in the kind's colour. Drawn once as a
// sprite, used by every card, the colour key and the map cards. Coral strikes, teal Pilates, violet yoga, amber runs.
const KIND_NAME = { strike: 'Striking', pilates: 'Pilates', yoga: 'Yoga', run: 'Run and HIIT' };
const KIND_SPRITE = ('<svg class="nf-kx-sprite" width="0" height="0" aria-hidden="true" focusable="false">' + Object.entries(KIND_SYM).map(([k, d]) => '<symbol id="kx-' + k + '" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">' + d + '</symbol>').join('') +
  '<symbol id="kx-laurel" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20c-3-2-4.500-5.500-4-10M17 20c3-2 4.500-5.500 4-10"/><path d="M3.200 13.500c1.800-.400 3 .300 3.600 1.800M4.200 9.500c1.700.100 2.700 1 3 2.600M19.800 9.500c-1.700.100-2.700 1-3 2.600M20.800 13.500c-1.800-.400-3 .300-3.600 1.800M8.500 21h7"/><path d="M12 6.500l1.500 3 3.300.500-2.400 2.300.600 3.200-3-1.600-3 1.600.600-3.200-2.400-2.300 3.300-.500z" fill="currentColor" stroke="none"/></symbol></svg>').replace(/(\d\.\d)00\b/g, '$1');
const kx = (top, cls) => '<span class="nf-kx nf-top-' + top + (cls ? ' ' + cls : '') + '" aria-hidden="true"><svg viewBox="0 0 48 48"><use href="#kx-' + top + '"/></svg></span>';
const LAUREL = '<svg class="nf-laurel" viewBox="0 0 24 24" aria-hidden="true"><use href="#kx-laurel"/></svg>';
// Distance stops in miles: every mile up to five, then every five up to thirty. Index 0 is any distance.
const NEAR_MILES = [null, 1, 2, 3, 4, 5, 10, 15, 20, 25, 30];
const TRY_WORD = { yoga: 'Yoga', pilates: 'Pilates', run: 'Intervals', strike: 'Striking' };
function renderNear() {
  const indie = Object.entries(GUIDES.guides).flatMap(([key, g]) => g.gyms.map((x) => ({ key, x, ...nearCats(key, x) })));
  const chained = Object.entries(CHAINS.chains).flatMap(([id, c]) => c.places.map(([name, city, region, address, lat, lng, url]) =>
    ({ chain: id, c, kinds: c.kinds, tops: [c.top], x: { name: c.name + ' ' + name, city, region, lat, lng, addr: address, site: url, known: c.label } })));
  const all = [...indie, ...chained].sort((a, b) => a.x.name.localeCompare(b.x.name));
  const brands = [['indie', 'Independent', indie.length, 'strike pilates yoga'], ...Object.entries(CHAINS.chains).map(([id, c]) => [id, c.name, c.places.length, c.top])];
  const n = (c) => all.filter((r) => r.kinds.includes(c) || r.tops.includes(c)).length;
  const pad = (v) => String(v).padStart(2, '0');
  const scored = all.some((r) => typeof r.x.score === 'number');
  const label = (r) => r.chain ? r.c.label : r.kinds.filter((c) => NEAR_LABEL[c]).map((c) => NEAR_LABEL[c]).join(' · ') + (r.x.heat ? ' · ' + HEAT[r.x.heat] : '');
  const addr = (x) => x.addr ? x.addr : (x.p && x.p.address && /\d/.test(x.p.address) ? x.p.address.split('. ')[0] : '');
  const dir = (x) => 'https://www.google.com/maps/dir/?api=1&travelmode=driving&dir_action=navigate&destination=' + encodeURIComponent(addr(x) ? x.name + ', ' + addr(x) : x.name + ', ' + x.city + ', CA');
  const row = (r) => { const x = r.x; const top = r.chain ? r.c.top : KEY_TOP[r.key]; const ic = r.chain ? r.c.ic : r.kinds.find((c) => GICON[c]) || 'pin'; const [gid, gname] = r.chain ? [] : GUIDE_OF[r.key];
    const g = r.chain ? null : GUIDES.guides[r.key]; const word = r.chain ? '' : gname.replace(/ guide$/, '').toLowerCase();
    const pick = r.chain ? '' : guideRanked(g) ? 'No. ' + x.rank + ' in my ' + word + ' ranking' : 'In my ' + word + ' guide';
    return '        <li class="nf-nr-row nf-top-' + top + '"' + (pick ? ' data-pick="' + pick + '"' : '') + ' data-top="' + top + '" data-ic="' + ic + '" data-cat="' + [...new Set([...r.tops, ...r.kinds])].join(' ') + '"' + (x.lat ? ' data-lat="' + x.lat + '" data-lng="' + x.lng + '"' : '') +
      ' data-region="' + x.region + '" data-brand="' + (r.chain || 'indie') + '"' + (r.chain ? ' data-mono="' + CHAIN_MONO[r.chain] + '"' : '') + ' data-nav="' + dir(x) + '"' + (addr(x) ? ' data-addr="' + esc(addr(x)) + '"' : '') + (x.p ? ' data-slug="' + x.p.slug + '"' + (x.p.since ? ' data-since="' + x.p.since + '"' : '') : '') + (typeof x.score === 'number' ? ' data-score="' + x.score + '"' : '') + '>' +
      '<div class="nf-nr-side">' + kx(top) + '<p class="nf-nr-d"><b>' + x.region + '</b><small></small></p></div>' +
      '<div class="nf-nr-main"><h3>' + (x.p ? '<a href="/fitness/guides/gyms/' + x.p.slug + '">' + esc(x.name) + '</a>' : esc(x.name)) + '</h3>' +
      '<p class="nf-nr-cat nf-top-' + top + '"><b class="nf-nr-kind">' + KIND_NAME[top] + '</b>' + (x.heat === 'hot' || x.heat === 'both' ? gic('hot') : '') + '<span>' + label(r).replace(new RegExp('^' + KIND_NAME[top] + '( · |$)'), '') + '</span></p>' +
      '<p class="nf-nr-tags">' + (pick ? '<a class="nf-nr-pick" href="' + PAGES[gid].path + '#gd-' + x.region.toLowerCase() + '">' + LAUREL + pick + '</a>' : '') + (ADDS[top] ? '<em class="nf-nr-adds">' + ADDS[top] + '</em>' : '') + (r.chain ? '<em class="nf-nr-own">' + LINK_SVG + 'Chain</em>' : '') + '</p>' +
      '<p class="nf-nr-where">' + esc(x.city) + (x.p && x.p.since ? ' · since ' + esc(x.p.since) : '') + '</p>' +
      (addr(x) ? '<p class="nf-nr-addr"><a href="' + dir(x) + '" target="_blank" rel="noopener">' + gic('pin') + '<span>' + esc(addr(x)) + '</span><span class="sr">, start navigation in Google Maps, opens in a new tab</span></a></p>' : '') +
      (r.chain ? '' : '<p class="nf-nr-known">' + esc(x.known) + '</p>') +
      '<p class="nf-rk-links">' + (x.lat ? '<button type="button" data-nr-show>Show on map</button>' : '') + '<a href="' + dir(x) + '" target="_blank" rel="noopener" data-nr-nav>Navigate<span class="sr"> to ' + esc(x.name) + ', opens in a new tab</span></a>' +
      (x.p ? '<a href="/fitness/guides/gyms/' + x.p.slug + '">Full profile<span class="sr"> of ' + esc(x.name) + '</span></a>' : x.site ? '<a href="' + x.site + '" target="_blank" rel="noopener">' + (r.chain ? 'Studio page' : 'Official site') + '<span class="sr"> for ' + esc(x.name) + ', opens in a new tab</span></a>' : '') +
      '</p></div></li>'; };
  const icons = '<template data-nr-icons>' + Object.keys(GICON).map((k) => '<span data-k="' + k + '">' + gic(k) + '</span>').join('') + '</template>';
  const tile = (id, name, sub) => '<button type="button" class="nf-tile nf-top-' + id + '" data-nr-top="' + id + '" aria-pressed="' + (id === 'all') + '">' + TILE_ART[id] +
    '<span class="nf-tile-t"><b>' + name + '</b><small>' + sub + '</small></span><span class="nf-tile-n">' + pad(id === 'all' ? all.length : n(id)) + '</span></button>';
  const regs = REGIONS.map(([r, name]) => [r, name, all.filter((q) => q.x.region === r).length]);
  // What sits within 10 straight-line miles of each gym Jay coaches at, by what it adds.
  const mi = (p, q) => { const R = (d) => d * Math.PI / 180; const h = Math.sin(R(q[0] - p[0]) / 2) ** 2 + Math.cos(R(p[0])) * Math.cos(R(q[0])) * Math.sin(R(q[1] - p[1]) / 2) ** 2; return 3958.8 * 2 * Math.asin(Math.sqrt(h)); };
  const topOf = (r) => r.chain ? r.c.top : KEY_TOP[r.key];
  const homes = Object.entries(COACH_GYMS).map(([id, g]) => { const close = all.filter((r) => r.x.lat && mi(g.at, [r.x.lat, r.x.lng]) <= 10);
    const tryTop = { brea: 'yoga', rsm: 'pilates', corona: 'run' }[id] || 'yoga';
    const within = (m) => all.filter((r) => r.x.lat && topOf(r) === tryTop && mi(g.at, [r.x.lat, r.x.lng]) <= m).length;
    const tryMi = [2, 3, 4, 5, 10, 15, 20].find((m) => within(m) >= 2) || 10;
    return { id, g, tryTop, tryMi, tryN: within(tryMi), near: [['yoga', 'yoga'], ['pilates', 'Pilates'], ['run', 'interval'], ['strike', 'striking']].map(([top, w]) => [close.filter((r) => topOf(r) === top).length, w]) }; });
  return ['<section class="nf-sec tight" aria-label="Places near you">', '  <div class="wrap">',
    '    <div class="nf-rk nf-nr" data-nf-near>',
    '      <div class="nf-nr-try" role="group" aria-label="Examples"><span>New here? Try one:</span>' + homes.map((h) => '<button type="button" data-nr-try data-slug="' + h.g.slug + '" data-top="' + h.tryTop + '" data-mi="' + NEAR_MILES.indexOf(h.tryMi) + '" style="--hg:' + HOME_ART[h.id][0] + '">' + HOME_ART[h.id][1].split('gx-' + h.id).join('gx-' + h.id + '-try') + '<span><b>' + TRY_WORD[h.tryTop] + ' within ' + h.tryMi + ' miles</b><small>of ' + esc(h.g.name) + '</small></span></button>').join('') + '</div>',
    '      <div class="nf-nr-loc"><p class="nf-nr-step"><b>1</b>Pick a spot: one of my gyms above, or your own</p>' +
      '<button type="button" class="nf-btn nf-coral" data-nr-geo>' + gic('pin') + 'Use my location</button><button type="button" class="nf-btn" data-nr-drop aria-pressed="false">Drop a pin</button>' +
      '<label class="nf-nr-pick"><span>or an area</span><select data-nr-city><option value="">Choose an area</option>' + NEAR_AREAS.map(([name, la, ln]) => '<option value="' + la + ',' + ln + '">' + name + '</option>').join('') + '</select></label>' +
      '<form class="nf-nr-addr" data-nr-addr role="search"><input type="search" name="q" placeholder="Or type an address or a city" aria-label="Address or city" autocomplete="street-address" enterkeyhint="search"><button type="submit" class="nf-btn">Find</button></form></div>',
    '      <div class="nf-nr-dist" data-nr-distbox><p class="nf-nr-step"><b>2</b>Set the distance</p>' +
      '<p class="nf-nr-dist-h"><span>Within</span><output data-nr-distout>any distance</output><span class="nf-nr-dist-of" data-nr-distnote>Pick a spot first.</span></p>' +
      '<div class="nf-nr-ruler" data-nr-ruler style="--p:0"><div class="nf-nr-ruler-track"><i class="nf-nr-ruler-fill"></i>' + NEAR_MILES.map((m, i) => '<i class="nf-nr-ruler-tick' + (i === 0 || i >= 5 ? ' big' : '') + (i > 5 ? ' z2' : '') + (i === 5 ? ' turn' : '') + '" style="--q:' + (i / (NEAR_MILES.length - 1)) + '"></i>').join('') +
      '<b class="nf-nr-ruler-thumb"><output class="nf-nr-ruler-bub" data-nr-bub>Any</output></b></div>' +
      '<input type="range" min="0" max="' + (NEAR_MILES.length - 1) + '" step="1" value="0" data-nr-dist aria-label="Distance in miles, drag to set">' +
      '<div class="nf-nr-ruler-nums">' + NEAR_MILES.map((m, i) => '<button type="button" data-tap="aux"' + (i > 5 ? ' class="z2"' : i === 5 ? ' class="turn"' : '') + ' data-nr-mi="' + i + '" style="--q:' + (i / (NEAR_MILES.length - 1)) + '" aria-pressed="' + (i === 0) + '" aria-label="' + (m ? m + (m === 1 ? ' mile' : ' miles') : 'Any distance') + '">' + (m || 'Any') + '</button>').join('') + '</div>' +
      '<p class="nf-nr-ruler-zones" aria-hidden="true"><span class="z1"><i></i>1 mile at a time</span><span class="z2"><i></i>5 miles at a time</span></p></div></div>',
    '      <div class="nf-nr-tiles" role="group" aria-label="What are you looking for"><p class="nf-nr-step"><b>3</b>Choose what you want</p>' + tile('all', 'Everything', 'All ' + all.length + ' places') +
      tile('strike', 'Striking and MMA', 'Skill · boxing, jiu-jitsu') + tile('pilates', 'Pilates', 'Control · reformer, mat') + tile('yoga', 'Yoga', 'Mobility · hot or not') + tile('run', 'Running and HIIT', 'Engine · intervals') + '</div>',
    '      <div class="nf-nr-by" role="group" aria-label="Run by"><p class="nf-nr-by-h">Run by</p><div class="nf-nr-by-s">' + brands.map(([id, name, c, tops]) => '<button type="button" class="nf-nr-brand" data-nr-brand="' + id + '" data-tops="' + tops + '" aria-pressed="false">' + (id === 'indie' ? MARK_INDIE : markChain(id)) + '<span><b>' + name + '</b><small>' + c + (id === 'indie' ? ' places' : ' studios') + '</small></span></button>').join('') + '</div></div>',
    '      <div class="nf-nr-tools"><button type="button" class="nf-nr-open" data-nr-sheet aria-expanded="false"><svg class="nf-gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>Filters<b data-nr-badge hidden>0</b></button>' +
      '<label class="nf-nr-sort"><span>Sort by</span><select data-nr-sort><option value="near">Closest first</option><option value="az">A to Z</option><option value="old">Longest running</option>' + (scored ? '<option value="score">My rating</option>' : '') + '</select></label>' +
      '<p class="nf-nr-status" data-nr-status role="status">' + all.length + ' places, A to Z. Share your location to see the closest first.</p></div>',
    '      <div class="nf-nr-shade" data-nr-shade hidden></div>',
    '      <div class="nf-nr-panel" data-nr-panel aria-label="Filters">',
    '        <div class="nf-nr-grab" aria-hidden="true"></div><p class="nf-nr-ptitle">Filters</p>',
    '        <fieldset class="nf-nr-fs nf-nr-fkind"><legend>Kind</legend><div class="nf-nr-kinds">' +
      '<p class="nf-nr-subhint" data-nr-sub="all">Pick Striking, Pilates or Yoga to choose kinds: boxing or jiu-jitsu, reformer or mat, hot or not.</p>' +
      '<p class="nf-nr-subhint" data-nr-sub="run" hidden>Treadmill and interval studios. Use Run by to pick Orangetheory or STRIDE.</p>' +
      NEAR_TREE.map(([id, name, , subs]) => '<div class="nf-nr-checks nf-top-' + id + '" role="group" aria-label="' + name + ' kinds" data-nr-sub="' + id + '" hidden>' +
        subs.map(([c, sn]) => '<button type="button" data-nr-kind="' + c + '" aria-pressed="false">' + (GICON[c] ? gic(c) : gic('yoga')) + '<span>' + sn + '</span><small>' + pad(n(c)) + '</small></button>').join('') + '</div>').join('') + '</div></fieldset>',
    '        <fieldset class="nf-nr-fs"><legend>Region</legend><div class="nf-nr-checks">' + regs.map(([r, name, c]) => '<button type="button" data-nr-reg="' + r + '" aria-pressed="false">' + gic(r) + '<span>' + name + '</span><small>' + pad(c) + '</small></button>').join('') + '</div></fieldset>',
    '        <div class="nf-nr-pfoot"><button type="button" class="nf-nr-clear" data-nr-clear>Clear all</button><button type="button" class="nf-btn nf-coral" data-nr-done>Show places</button></div>',
    '      </div>',
    // Three home gyms: the places Jay coaches at. Picking one centres the map on it; everything else is what sits around it.
    '      <section class="nf-nr-homes" data-nr-homes aria-labelledby="nr-homes-h">' +
      '<div class="nf-nr-homes-t"><p class="nf-k">Train with me</p><h2 id="nr-homes-h">Three home gyms.</h2>' +
      '<p class="nf-nr-homes-s" data-nr-home-sum>Pick one. The map centres on it and shows what is close by to round you out.</p></div>' +
      '<div class="nf-nr-homes-g">' + homes.map((h) => '<article class="nf-nr-home" style="--hg:' + HOME_ART[h.id][0] + '" data-hg="' + HOME_ART[h.id][0] + '" data-lat="' + h.g.at[0] + '" data-lng="' + h.g.at[1] + '" data-name="' + esc(h.g.name) + '" data-city="' + esc(h.g.city) + '" data-short="' + esc(h.g.short) + '" data-slug="' + h.g.slug + '" data-nav="https://www.google.com/maps/dir/?api=1&amp;travelmode=driving&amp;dir_action=navigate&amp;destination=' + encodeURIComponent(h.g.name + ', ' + h.g.city + ', CA') + '">' +
        '<button type="button" class="nf-nr-home-b" data-nr-home aria-pressed="false">' + HOME_ART[h.id][1] + '<span class="nf-nr-home-n"><b>' + esc(h.g.name) + '</b><small>' + esc(h.g.region) + ' · ' + esc(h.g.short) + '</small><small class="nf-nr-home-d" data-nr-home-d></small></span></button>' +
        '<p class="nf-nr-home-c">Within 10 miles: ' + h.near.map(([n, w]) => '<b>' + n + '</b> ' + w).join(', ') + '</p>' +
        '<a class="nf-nr-home-k" href="/fitness/book?loc=' + h.g.slug + '">Book here<span class="sr"> at ' + esc(h.g.name) + '</span></a></article>').join('') + '</div></section>',
    '      <div class="nf-nr-split" data-nr-split data-view="list">',
    '        <div class="nf-nr-listcol">' + KIND_SPRITE + '<div class="nf-nr-key" aria-label="What the colours mean"><p class="nf-nr-key-why"><b>I coach you at three gyms. This map is for the days between.</b> As your head coach, I assign the rest: yoga for mobility, Pilates for control, intervals for your engine, a fight gym for skill.</p><p class="nf-nr-key-h">Read a card by its colour</p><ul>' + Object.keys(KIND_NAME).map((k) => '<li class="nf-top-' + k + '">' + kx(k) + '<span><b>' + KIND_NAME[k] + '</b><small>' + ADDS[k] + '</small></span></li>').join('') + '</ul><p class="nf-nr-key-p">' + LAUREL + '<span>The laurel marks a place from one of <a href="/fitness/guides">my gym guides</a>. Chains never carry it.</span></p></div><ol class="nf-nr-list" data-nr-list>', ...all.map(row), '        </ol><button type="button" class="nf-btn nf-nr-more" data-nr-more hidden>Show more</button></div>',
    '        <div class="nf-nr-mapbox"><div class="nf-nr-mapbar" role="group" aria-label="Move the map">' +
      '<button type="button" data-nr-fly="me">' + gic('pin') + 'Me</button><button type="button" data-nr-fly="all">All</button>' + ['LA', 'OC', 'IE'].map((r) => '<button type="button" data-nr-fly="' + r + '" aria-label="Move the map to ' + REGION_NAME[r] + '">' + gic(r) + r + '</button>').join('') + '' +
      '<button type="button" class="nf-nr-lucky" data-nr-fly="lucky">Surprise me</button><span class="nf-nr-inview" data-nr-inview aria-live="polite"></span></div>' +
      '<div class="nf-nr-mapwrap"><div class="nf-nr-find" data-nr-find><label class="nf-nr-find-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="text" inputmode="search" enterkeyhint="search" data-nr-q role="combobox" aria-expanded="false" aria-controls="nr-sug" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Try: yoga 4 miles from Brea" aria-label="Search the map. Type a kind, a distance, a place or an address"><button type="button" class="nf-nr-qx" data-nr-qx hidden aria-label="Clear the search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></label><div class="nf-nr-sug" id="nr-sug" role="listbox" aria-label="Suggestions" data-nr-sug hidden></div></div>' +
      '<div class="nf-nr-spots" role="group" aria-label="Measure from"><span>From</span>' + homes.map((h) => '<button type="button" data-nr-home-pin="' + h.g.slug + '" data-nr-spotbtn="' + h.g.slug + '" aria-pressed="false" style="--hg:' + HOME_ART[h.id][0] + '"><i></i>' + h.g.city.replace('Rancho Santa Margarita', 'RSM') + '</button>').join('') + '<button type="button" data-nr-geo data-nr-spotbtn="you" aria-pressed="false"><i class="me"></i>Me</button></div>' +
      '<div class="nf-nr-mapbtns"><button type="button" data-nr-full aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>Expand</span></button>' +
      '<button type="button" data-nr-drop aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6-5.5 6-10a6 6 0 0 0-12 0c0 4.5 6 10 6 10z"/><path d="M12 8v6M9 11h6"/></svg><span>Drop a pin</span></button></div>' +
      '<div class="nf-nr-map" data-nr-map role="application" aria-label="Map of gyms and studios. Every place on it is also in the list."></div>' +
      '<div class="nf-nr-legend" aria-label="What the pins mean"><span><i class="lg-home"></i>My home gyms</span><span>' + MARK_INDIE + 'Independent</span><span><span class="nf-mark nf-mark-chain lg-chain">' + LINK_SVG + '</span>Chain</span><span><i class="lg-pick">' + LAUREL + '</i>In my guides</span></div>' +
      '<aside class="nf-nr-place" data-nr-place hidden aria-label="The place you picked"></aside><div class="nf-nr-fullbar" data-nr-fullbar><button type="button" class="nf-nr-sum" data-nr-deck aria-expanded="true"><span data-nr-sum>Every place on the map</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div>' +
      '<div class="nf-nr-cards" data-nr-cards aria-label="Places on the map, swipe to move the map"></div></div>' +
      '<p class="nf-nr-mapnote">Pins are placed by neighborhood, so tap Navigate for the exact door. Click the map once to zoom with the wheel. Drop a pin to measure from anywhere, and drag it to move.</p></div>',
    '      </div>',
    '      <div class="nf-nr-view" role="group" aria-label="List or map"><button type="button" data-nr-view="list" aria-pressed="true">List</button><button type="button" data-nr-view="map" aria-pressed="false">Map</button></div>',
    '      ' + icons,
    '      <p class="nf-note nf-gym-src">Distances are straight-line and approximate. Your position is used on this page only: I never receive or store it. The map loads street tiles from OpenStreetMap for the area you look at, and an address you type is sent to the OpenStreetMap search to find the spot. There are no star ratings here: I do not copy other sites\' scores. Chain studios come from each company\'s own location pages, checked ' + new Date(CHAINS.checked + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + '; they are not ranked. The three gyms I coach at carry their own pin and are not ranked. Their pins sit at the city centre until I add each street address, so the counts around them are close, not exact. A place missing? <a href="/fitness/book">Tell me</a>.</p>',
    '    </div>', '  </div>', '</section>', '',
    '<section class="nf-sec tight" aria-labelledby="nr-lists">', '  <div class="wrap">',
    '    <div class="nf-h"><div><p class="nf-k">The full lists</p><h2 id="nr-lists">Every independent place is in a guide</h2></div><p>Each guide lists its places by region, with a profile page for nearly every one. Chain studios are on the map only.</p></div>',
    '    <div class="nf-cards c2">' + Object.entries(GUIDES.guides).map(([key, g]) => { const [gid] = GUIDE_OF[key];
      return '<div class="nf-card nf-nr-gcard"><p class="nf-k">' + pad(g.gyms.length) + ' ' + (g.unit || 'gym') + 's</p><h3><a href="' + PAGES[gid].path + '">' + esc(GUIDE_META[key][2]) + ' in Southern California</a></h3>' +
        '<p class="nf-nr-glinks">' + REGIONS.filter(([r]) => g.gyms.some((x) => x.region === r)).map(([r, name]) => '<a href="' + PAGES[gid].path + '#gd-' + r.toLowerCase() + '">' + gic(r) + name + '</a>').join('') + '</p></div>'; }).join('') + '</div>',
    '  </div>', '</section>'].join('\n');
}

// One client agent's page: hero with the portrait, the three jobs, a worked example that plays, what it
// connects to, what it never does, how it ships, the agents it works with, and questions.
function agentBody(id) {
  const pad = (v) => String(v).padStart(2, '0');
  // Each agent may bring its own sections (widgets and samples): partials/studio/agentx/<id>.html, with its
  // own styles and script in assets/studio/agentx/. The script is loaded by agentpage.js when the block exists.
  const axFile = join(P, 'agentx', id + '.html');
  const ax = existsSync(axFile) ? '<div class="ax" data-ax="' + id + '"' + (existsSync(join(ROOT, 'assets/studio/agentx/' + id + '.js')) ? ' data-ax-js' : '') + '>\n' + readFileSync(axFile, 'utf8').trim() + '\n</div>' : '';
  const axdFile = join(P, 'agentx', id + '.deep.html');
  const axd = existsSync(axdFile) ? '<div class="axd" data-axd="' + id + '"' + (existsSync(join(ROOT, 'assets/studio/agentx/' + id + '.deep.js')) ? ' data-axd-js' : '') + '>\n' + readFileSync(axdFile, 'utf8').trim() + '\n</div>' : '';
  const a = AGENTS.agents[id]; const has = (x) => !!AGENTS.agents[x]; const href = (x) => (has(x) ? '/agents/' + x : '/crew#agents');
  const i = AGENTS.order.indexOf(id); const n = AGENTS.order.length; const prev = AGENTS.order[(i + n - 1) % n]; const next = AGENTS.order[(i + 1) % n];
  const who = { agent: a.name, ...a.demo.labels };
  const face = (x, cls) => '<img class="agp-img' + (cls ? ' ' + cls : '') + '" src="/assets/studio/agents/' + x + '.svg" alt="" width="240" height="280" loading="lazy" decoding="async">';
  // The page's own menu: the template's sections plus this agent's own three, found by their h2 ids.
  const axIds = [...ax.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]).slice(0, 3);
  const sub = [['ap-jobs', 'What it does'], ['ap-demo', 'Watch it work'], ...axIds.map((x, k) => [x, ['Try it', 'Samples', 'The detail'][k]]), ['ap-rules', 'Rules'], ...[...axd.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]).slice(0, 3).map((x, k) => [x, ['Day to day', '', 'Is it a fit'][k]]).filter((x) => x[1]), ['faq', 'Questions'], ['final', 'Start']];
  return ['<nav class="subnav" id="subnav" aria-label="On this page">', '  <div class="wrap">' + sub.map(([h, l]) => '<a href="#' + h + '">' + l + '</a>').join('') + '</div>', '</nav>',
    '<section class="sec ap-hero" aria-labelledby="ap-h">', '  <div class="wrap ap-hero-in">',
    '    <div class="ap-hero-t">',
    '      <nav class="ap-crumb" aria-label="Breadcrumb"><a href="/crew">The crew</a><span aria-hidden="true">/</span><a href="/crew#agents">Agents</a><span aria-hidden="true">/</span><b>' + esc(a.name) + '</b></nav>',
    '      <span class="kick">' + esc(a.name) + '</span>',
    '      <h1 id="ap-h">' + esc(a.h1[0]) + '<br><span class="ap-hl">' + esc(a.h1[1]) + '</span></h1>',
    '      <p class="ap-lede">' + esc(a.lede) + '</p>',
    '      <div class="pair"><a class="btn btn-lime" href="/build" data-ap-add="' + id + '" data-carry>Add it and build my plan</a><a class="btn" href="#ap-demo">Watch it handle one</a></div>',
    '      <p class="dep-note">Comes with the Premium and Partner plans. Nothing on this page takes payment.</p>',
    '    </div>',
    '    <figure class="ap-port" data-ap-port>' + face(id).replace(' loading="lazy"', '') + '<figcaption>' + esc(a.animal) + '</figcaption></figure>',
    '  </div>', '</section>',
    '<section class="sec ap-jobs" id="ap-jobs" aria-labelledby="ap-jobs-h">', '  <div class="wrap">',
    '    <div class="sec-h"><div><span class="kick">What it does</span><h2 id="ap-jobs-h">Three jobs. One agent.</h2></div><p>Each job runs on rules you read and approve before it goes live.</p></div>',
    '    <ol class="ap-job-l">' + a.jobs.map(([h, p], k) => '<li><span class="ap-num">' + pad(k + 1) + '</span><h3>' + esc(h) + '</h3><p>' + esc(p) + '</p></li>').join('') + '</ol>',
    '  </div>', '</section>',
    '<section class="sec ap-demo" id="ap-demo" aria-labelledby="ap-demo-h">', '  <div class="wrap">', '    <div class="ap-demo-box" data-ap-demo>',
    '      <div class="ap-demo-h"><div><span class="kick">Watch it work</span><h2 id="ap-demo-h">' + esc(a.demo.h2) + '</h2><p class="ap-demo-l">' + esc(a.demo.label) + '</p></div>',
    '        <button type="button" class="btn ap-play" data-ap-play>Play it again</button></div>',
    '      <div class="ap-demo-g">',
    '        <ol class="ap-steps" data-ap-steps>' + a.demo.steps.map((s, k) => '<li class="ap-step ap-who-' + s.who + '" data-stage="' + s.stage + '" data-k="' + k + '"><span class="ap-time">' + esc(s.t) + '</span><div class="ap-bub"><b>' + esc(s.head) + '</b><p>' + esc(s.text) + '</p><small>' + esc(who[s.who]) + '</small></div></li>').join('') + '</ol>',
    '        <div class="ap-board" aria-hidden="true"><p class="ap-board-h">' + esc(a.demo.board) + '</p><div class="ap-cols">' + a.demo.stages.map((s, k) => '<div class="ap-col" data-col="' + k + '"><span>' + esc(s) + '</span><div class="ap-slot"></div></div>').join('') + '</div>' +
      '<div class="ap-card" data-ap-card><b>' + esc(a.demo.card.name) + '</b><small>' + esc(a.demo.card.sub) + '</small><i>' + esc(a.demo.card.tag) + '</i></div><p class="ap-ping" data-ap-ping>' + esc(a.demo.ping) + '</p></div>',
    '      </div>', '    </div>', '  </div>', '</section>',
    ax,
    '<section class="sec ap-rules" id="ap-rules" aria-labelledby="ap-rules-h">', '  <div class="wrap ap-rules-g">',
    '    <div class="ap-pane"><span class="kick">Connects to</span><h2 id="ap-rules-h">Works with what you already use.</h2><ul class="ap-list ap-yes">' + a.connects.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul><p class="ap-fine">' + esc(a.connects_note) + '</p></div>',
    '    <div class="ap-pane ap-pane-dark"><span class="kick">Written rules</span><h2>What it never does.</h2><ul class="ap-list ap-no">' + a.never.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul></div>',
    (a.settings ? '    <div class="ap-pane ap-set"><div class="ap-set-h"><span class="kick">Starting settings</span><h3>Each one is yours to change</h3><p class="ap-fine">Where I start a new setup. Yours are agreed in writing before anything goes live. Agents never message each other: each one reads your calendar, your CRM or the log.</p></div><dl class="ap-set-l">' + a.settings.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl></div>' : ''),
    '  </div>', '</section>',
    '<section class="sec ap-ship" aria-labelledby="ap-ship-h">', '  <div class="wrap">',
    '    <div class="sec-h"><div><span class="kick">How it ships</span><h2 id="ap-ship-h">Scoped in writing before I build it.</h2></div><p>The same three steps for every agent.</p></div>',
    '    <ol class="ap-job-l ap-ship-l"><li><span class="ap-num">01</span><h3>Pick or describe it</h3><p>Add it to your plan here, or tell me the job on a call.</p></li><li><span class="ap-num">02</span><h3>I scope it in writing</h3><p>What it does, what it never does, and the exact wording it uses.</p></li><li><span class="ap-num">03</span><h3>Built, watched, fixed</h3><p>Checked every night. Any change waits for your OK.</p></li></ol>',
    '  </div>', '</section>',
    axd,
    '<section class="sec ap-more" aria-labelledby="ap-more-h">', '  <div class="wrap">',
    '    <div class="sec-h"><div><span class="kick">Works well with</span><h2 id="ap-more-h">The agents it hands off to.</h2></div><p>Each one does one job. Together they cover the whole visit.</p></div>',
    '    <div class="ap-rel">' + a.with.map((x) => '<a class="ap-rel-c" href="' + href(x) + '"><span class="ap-rel-f">' + face(x) + '</span><b>' + esc(AGENTS.names[x]) + '</b><small>' + (has(x) ? 'See what it does' : 'See it with the crew') + '</small></a>').join('') + '</div>',
    '    <p class="ap-pn"><a href="' + href(prev) + '">Previous: ' + esc(AGENTS.names[prev]) + '</a><a href="/crew#agents">All agents</a><a href="' + href(next) + '">Next: ' + esc(AGENTS.names[next]) + '</a></p>',
    '  </div>', '</section>',
    '<section class="sec faq" id="faq" aria-labelledby="faq-h">', '  <div class="wrap">',
    '    <div class="sec-h"><div><span class="kick">Questions</span><h2 id="faq-h">Asked before every build.</h2></div><p>Anything missing here, ask me on the call.</p></div>',
    '    <div class="faq-list">' + a.faq.map(([q, an]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(an) + '</p></details>').join('') + '</div>',
    '  </div>', '</section>',
    // The floater: talk to this agent. Scripted for now, and it says so. The answers sit in the page.
    '<div class="ac" data-ac>',
    '  <button type="button" class="ac-fab" data-ac-open aria-expanded="false" aria-controls="ac-panel"><span class="ac-fab-f">' + face(id) + '</span><span class="ac-fab-t"><b>Ask the ' + esc(a.name) + '</b><small>Quick answers</small></span></button>',
    '  <section class="ac-panel" id="ac-panel" role="dialog" aria-label="Ask the ' + esc(a.name) + '" hidden>',
    '    <header class="ac-hd"><span class="ac-hd-f">' + face(id) + '</span><p><b>' + esc(a.name) + '</b><small data-ac-note>Quick answers written by Nathan. Not a live AI yet.</small></p><button type="button" class="ac-x" data-ac-close aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header>',
    '    <div class="ac-log" data-ac-log aria-live="polite"><p class="ac-m ac-a">' + esc(a.chat.hello) + '</p></div>',
    '    <div class="ac-qs" data-ac-qs>' + a.chat.quick.map(([q, an], k) => '<button type="button" data-k="' + k + '" data-a="' + esc(an).replace(/"/g, '&quot;') + '">' + esc(q) + '</button>').join('') + '</div>',
    '    <form class="ac-ask" data-ac-form hidden><label class="sr" for="ac-q">Type a question for the ' + esc(a.name) + '</label><input id="ac-q" name="q" type="text" maxlength="400" autocomplete="off" enterkeyhint="send" placeholder="Type your own question"><button type="submit" aria-label="Send"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>',
    '    <footer class="ac-ft"><a class="btn btn-lime" href="/build?call=1" data-carry>Tell Nathan about my business</a></footer>',
    '  </section>', '</div>'].join('\n');
}

export function sitemap() {
  const urls = Object.values(PAGES).filter((p) => !p.noindex).map((p) => p.path).concat('/resume');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + SITE + (u === '/' ? '/' : u) + '</loc></url>').join('\n') + '\n</urlset>\n';
}

const PF = join(ROOT, 'partials/fitness');
const read = (name) => {
  let f = join(P, name + '.html');
  if (!existsSync(f)) f = join(PF, name + '.html');
  if (!existsSync(f)) throw new Error('missing partial ' + name);
  return readFileSync(f, 'utf8').replace(/\n$/, '');
};

function expand(text, seen = []) {
  return text.split('\n').map((line) => {
    const m = line.match(/^<!--@([a-z0-9-/]+)-->$/);
    if (!m) return line;
    if (m[1] === 'faq') return renderFaq();
    if (m[1] === 'fit-goals') return renderGoals();
    if (m[1] === 'nf-focus') return renderFocus();
    if (m[1] === 'nf-focus-form') return renderFocusForm();
    if (m[1] === 'nf-social') return renderSocial();
    if (m[1] === 'ask-fit') return renderAsk('fit');
    if (m[1] === 'ask-biz') return renderAsk('biz');
    if (m[1] === 'nf-quick-goals') return PICKS.map(([id, name]) => '          <button type="button" class="qk-goal" data-v="' + id + '"' + (PICK_P[id] ? ' data-x="1"' : '') + ' data-n="' + esc(name) + '" aria-pressed="false"><i class="qk-art" style="--tint:' + focusTint(id) + '">' + focusArt(id) + '</i><span>' + esc(name) + '</span></button>').join('\n');
    if (m[1].startsWith('nf-tiles-')) return renderTiles(m[1].slice(9));
    if (m[1].startsWith('nf-fart-')) return renderFocusArt(m[1].slice(8));
    if (m[1].startsWith('nf-wheel-')) return renderWheel(m[1].slice(9));
    if (m[1].startsWith('nf-ladder-')) return renderLadder(m[1].slice(10));
    if (m[1].startsWith('nf-health-')) return renderHealth(m[1].slice(10));
    if (m[1].startsWith('nf-qa-')) return renderQa(m[1].slice(6));
    if (m[1].startsWith('nf-gear-')) return renderGear(m[1].slice(8));
    if (m[1] === 'nf-near') return renderNear();
    if (m[1] === 'nf-coach-week') return renderCoachWeek();
    if (m[1] === 'nf-coach-story') return renderStory();
    if (m[1] === 'nf-coach-how') return renderCoachHow();
    if (m[1] === 'nf-coach-proof') return renderCoachProof();
    if (m[1] === 'nf-pack-stage') return renderPackStage();
    if (m[1] === 'nf-home-roster') return renderHomeRoster();
    if (m[1] === 'nf-near-art') return artNear();
    if (m[1].startsWith('nf-gx-')) return packGx(m[1].slice(6), 'bk');
    if (m[1].startsWith('nf-gw-')) return packGx(m[1].slice(6), 'wh');
    if (m[1].startsWith('nf-gc-')) return packGx(m[1].slice(6), 'cal');
    if (m[1].startsWith('nf-gh-')) return packGx(m[1].slice(6), 'hero');
    if (m[1] === 'nf-hero-orbit') { const LINK = { strike: '/fitness/striking', pilates: '/fitness/reformer-pilates', yoga: '/fitness/mobility-and-yoga', run: '/fitness/conditioning' }; return '<div class="ho" data-ho><div class="ho-ring">' + Object.keys(KIND_NAME).map((k, i) => '<button type="button" class="ho-t ho-' + i + '" data-ho-k="' + k + '" data-ho-name="' + KIND_NAME[k] + '" data-ho-add="' + ADDS[k] + '" data-ho-href="' + LINK[k] + '" aria-label="' + KIND_NAME[k] + ': ' + ADDS[k].toLowerCase() + '">' + kindJewel(k) + '</button>').join('') + '</div><p class="ho-cap" data-ho-cap hidden></p></div>'; }
    if (m[1] === 'nf-hero-also') { const L = { strike: ['/fitness/striking', 'Striking'], pilates: ['/fitness/reformer-pilates', 'Pilates'], yoga: ['/fitness/mobility-and-yoga', 'Yoga'], run: ['/fitness/conditioning', 'Cardio'] }; return '<nav class="ar-also" aria-label="Everything I coach">' + Object.keys(KIND_NAME).map((k) => '<a class="nf-top-' + k + '" href="' + L[k][0] + '">' + kindJewel(k) + '<span>' + L[k][1] + '</span></a>').join('') + '</nav>'; }
    if (m[1] === 'nf-coach-qa') return renderCoachQa();
    const KIND_COPY = { strike: ['Striking', 'Timing, coordination, and technique'], pilates: ['Pilates', 'Stability and body control'], yoga: ['Yoga', 'Mobility, balance, and breath'], run: ['Running & HIIT', 'Cardiovascular conditioning'] };
    if (m[1] === 'nf-kinds') return '<ul class="nf-two-k">' + Object.keys(KIND_NAME).map((k) => '<li><a class="nf-top-' + k + '" href="/fitness/guides/near-me?show=' + k + '">' + kindJewel(k) + '<span><b>' + esc(KIND_COPY[k][0]) + '</b><small>' + KIND_COPY[k][1] + '</small></span></a></li>').join('') + '</ul>';
    if (m[1].startsWith('nf-guide-')) return renderGuide(m[1].slice(9));
    if (m[1] === 'nf-path-wheel') return renderPathWheel();
    if (m[1] === 'nf-path-pillars') return renderPathPillars();
    if (seen.includes(m[1])) throw new Error('include loop: ' + seen.concat(m[1]).join(' > '));
    return expand(read(m[1]), seen.concat(m[1]));
  }).join('\n');
}

// Mary's headline rule, enforced here so no page can forget it: a heading with more than one phrase
// ("Pick a pack. Book your first time.") gets each phrase in <span class="ph">, an inline-block, so the
// browser breaks lines between phrases, never inside one. Phrases end at . , : ; ? ! — · or a <br>.
// One-phrase headings are left alone; `text-wrap: balance` in studio.css keeps them from orphaning.
const VOID = /^<(br|img|wbr|input|hr)\b/i;
const BOUND = /([.,:;?!—·])(\s+)/;
export function phraseWrap(inner) {
  if (/class="[^"]*\bph\b/.test(inner) || /<(div|p|ul|ol|li|section|figure|svg)\b/i.test(inner)) return inner;
  const parts = inner.split(/(<[^>]+>)/).filter((x) => x !== '');
  const pieces = []; const seps = []; let cur = '';
  const cut = (sep) => { pieces.push(cur); seps.push(sep); cur = ''; };
  for (let i = 0; i < parts.length; i++) {
    const t = parts[i];
    if (t.startsWith('<')) {
      if (/^<br\b/i.test(t)) { cut(t); continue; }
      if (VOID.test(t) || t.startsWith('</')) { cur += t; continue; }
      // An inline element is one unit; a plain <span> (a stacked line) gets its own phrase wrap.
      const name = t.match(/^<([a-z0-9]+)/i)[1].toLowerCase();
      let depth = 1, j = i + 1, body = '';
      for (; j < parts.length && depth; j++) {
        const u = parts[j];
        if (u.startsWith('<') && !VOID.test(u) && new RegExp('^</?' + name + '\\b', 'i').test(u)) depth += u.startsWith('</') ? -1 : 1;
        if (depth) body += u;
      }
      cur += t + (t === '<span>' ? phraseWrap(body) : body) + '</' + name + '>';
      i = j - 1;
      continue;
    }
    let rest = t;
    for (let m; (m = rest.match(BOUND));) {
      const end = m.index + m[1].length;
      const after = rest.slice(end + m[2].length);
      cur += rest.slice(0, end);
      if (after === '' && i === parts.length - 1) { rest = ''; break; }
      cut(' ');
      rest = after;
    }
    cur += rest;
  }
  pieces.push(cur);
  const real = pieces.filter((p) => p.trim());
  const join = (wrap) => pieces.map((p, k) => (p.trim() ? (wrap ? '<span class="ph">' + p.trim() + '</span>' : p) : '') + (k < seps.length ? seps[k] : '')).join('').trim();
  return real.length < 2 ? join(false) : join(true);
}
// Widow control: the last two words of each phrase (4+ words) share a no-break space.
function widow(seg) {
  const parts = seg.split(/(<[^>]+>)/);
  if (parts.filter((t) => !t.startsWith('<')).join('').trim().split(/\s+/).length < 4) return seg;
  for (let i = parts.length - 1; i >= 0; i--) {
    if (parts[i].startsWith('<')) continue;
    const t = parts[i].replace(/\s+$/, ''); const k = t.lastIndexOf(' ');
    if (k > -1) { parts[i] = t.slice(0, k) + '\u00a0' + t.slice(k + 1) + parts[i].slice(t.length); return parts.join(''); }
  }
  return seg;
}
const widows = (inner) => (/class="ph"/.test(inner) ? inner.replace(/(<span class="ph">)([\s\S]*?)(<\/span>)(?=\s|<br|$)/g, (_, a, b, c) => a + widow(b) + c) : widow(inner));
const phraseHeadings = (html) => html.replace(/(<h([1-3])\b[^>]*>)([\s\S]*?)(<\/h\2>)/g, (_, open, _l, inner, close) => open + widows(phraseWrap(inner)) + close);

// The browser bar colour (<meta name="theme-color">) matches the top of each page: an agent page takes its
// theme's --j1 from agent-themes.css, a fitness page the fitness --bg, every other page the studio --bg.
const THEME = { studio: '#FBF5F6', fitness: '#FAF6F2' };
let agentJ1 = null;
function themeColor(page) {
  if (page.agent) {
    if (!agentJ1) {
      agentJ1 = {};
      const css = readFileSync(join(ROOT, 'assets/studio/agent-themes.css'), 'utf8');
      for (const m of css.matchAll(/body\[data-page="agent-([a-z]+)"\]\s*\{([^}]*)\}/g)) {
        const j = m[2].match(/--j1:\s*(#[0-9A-Fa-f]{3,8})/);
        if (j) agentJ1[m[1]] = j[1];
      }
    }
    return agentJ1[page.agent] || THEME.studio;
  }
  return page.mode === 'fitness' ? THEME.fitness : THEME.studio;
}

export function renderPage(id) {
  const page = PAGES[id];
  const cur = Object.fromEntries(['plans', 'build', 'work', 'care', 'crew'].map((t) => ['cur_' + t, page.nav === t ? ' aria-current="page"' : '']));
  const fit = page.mode === 'fitness';
  const mode = { brand: fit ? 'NJS Fitness' : 'NJS Studio', mode: fit ? 'fitness' : 'business',
    biz_href: fit ? '/' : page.path, fit_href: '/fitness', home_href: fit ? '/fitness' : '/',
    biz_cur: fit ? '' : ' aria-current="true"', fit_cur: fit ? ' aria-current="true"' : '' };
  const axCss = (page.agent && existsSync(join(ROOT, 'assets/studio/agentx/' + page.agent + '.css')) ? '\n<link rel="stylesheet" href="/assets/studio/agentx/' + page.agent + '.css">' : '') + (page.agent && existsSync(join(ROOT, 'assets/studio/agentx/' + page.agent + '.deep.css')) ? '\n<link rel="stylesheet" href="/assets/studio/agentx/' + page.agent + '.deep.css">' : '');
  const extra = { extra_css: page.css ? '<link rel="stylesheet" href="/assets/studio/' + page.css + '.css">' + (page.showcase ? page.showcase.filter((n) => existsSync(join(ROOT, 'assets/studio/showcase/' + n + '.css'))).map((n) => '\n<link rel="stylesheet" href="/assets/studio/showcase/' + n + '.css">').join('') : '') + (page.agent ? '\n<link rel="stylesheet" href="/assets/studio/agent-themes.css">' : '') + axCss : fit ? '<link rel="stylesheet" href="/assets/studio/fitness.css">' + (id === 'fit-book' ? '\n<link rel="stylesheet" href="/assets/studio/booker.css">' : '') + (page.xcss ? '\n<link rel="stylesheet" href="/assets/studio/' + page.xcss + '.css">' : '') : '' };
  const vars = { theme_color: themeColor(page), ...page, ...cur, ...mode, ...extra,...(page.gymref ? { gym_body: gymBody(...page.gymref) } : {}), ...(page.watch ? { watch_body: watchBody() } : {}), ...(page.roster ? { ath_body: rosterBody() } : {}), ...(page.athlete ? { ath_body: athleteBody(page.athlete, page.tint) } : {}), ...(page.agent ? { agent_body: agentBody(page.agent) } : {}), ...(page.showcase ? { showcase_body: showcaseBody(page.showcase) } : {}), ...(page.art ? { hero_art: page.art === 'near' || page.art === 'hub' ? artNear() : artRank(page.art) } : {}), jsonld: page.jsonld ? '<script type="application/ld+json">' + JSON.stringify(page.jsonld).replace(/</g, '\\u003c') + '</script>' : '' };
  let html = expand(read('pages/' + (page.tpl || id)), ['pages/' + id]);
  html = html.replace(/\{\{([a-z_]+)\}\}/g, (_, k) => {
    if (!(k in vars)) throw new Error(id + ': no value for {{' + k + '}}');
    return String(vars[k]);
  });
  // Each tab page's first heading is its h1.
  if (page.h1) {
    const re = new RegExp('<h2 id="' + page.h1 + '">(.*?)</h2>');
    if (!re.test(html)) throw new Error(id + ': no h2#' + page.h1 + ' to promote');
    html = html.replace(re, '<h1 id="' + page.h1 + '">$1</h1>');
  }
  if (page.noindex && !/name="robots"/.test(html)) html = html.replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"');
  html = phraseHeadings(html);
  // An empty {{jsonld}} line leaves no blank line behind.
  return html.replace(/\n\n<\/head>/, '\n</head>').replace(/\n\n<script type="module"/, '\n<script type="module"') + '\n';
}

// /showcase: a hero, a jump row, each demo in its own wrapper (loaded by main.js only on this page), then
// a plain statement of what the studio is and is not, so the demos never pass for a product you sign up for.
function showcaseBody(names) {
  const META = { portal: ['A client portal', 'Blocks, order, theme, live preview'], crm: ['A CRM pipeline', 'Stages, a contact drawer, automations'], funnel: ['A funnel and its pages', 'Steps, versions, a page editor'] };
  const parts = names.filter((n) => existsSync(join(P, 'showcase', n + '.html')));
  const anchor = (n) => (readFileSync(join(P, 'showcase', n + '.html'), 'utf8').match(/<h2[^>]*\sid="([^"]+)"/) || [])[1] || 'sc-' + n;
  return [
    '<section class="sec sc-hero" aria-labelledby="sc-h">', '  <div class="wrap">',
    '    <span class="kick">Showcase</span>',
    '    <h1 id="sc-h"><span class="ph">Try what I build</span> <span class="sc-hl"><span class="ph">for your business.</span></span></h1>',
    '    <p class="sc-lede">Three working demos of what I build for small businesses. Click, drag and change them. Everything in them is made up, and nothing you do is stored or sent. The real version runs on your own accounts.</p>',
    '    <nav class="sc-jump" id="sc-jump" aria-label="The demos">' + parts.map((n) => '<a href="#' + anchor(n) + '" data-haptic="tap"><b>' + esc(META[n][0]) + '</b><span>' + esc(META[n][1]) + '</span></a>').join('') + '</nav>',
    '  </div>', '</section>',
    ...parts.map((n) => '<div class="sc" data-sc="' + n + '"' + (existsSync(join(ROOT, 'assets/studio/showcase/' + n + '.js')) ? ' data-sc-js' : '') + '>\n' + readFileSync(join(P, 'showcase', n + '.html'), 'utf8').trim() + '\n</div>'),
    '<section class="sc-honest" aria-labelledby="sc-honest-h">', '  <div class="wrap"><div class="sc-honest-g">',
    '    <div><span class="kick">Plainly</span><h2 id="sc-honest-h"><span class="ph">A studio.</span> <span class="ph">Not an app</span> <span class="ph">you sign up for.</span></h2></div>',
    '    <div><ul>',
    '      <li><b>I build it on your accounts.</b> GoHighLevel or the CRM you have, Stripe, Google Calendar and Sheets, joined with Zapier where needed. You own every login.</li>',
    '      <li><b>These demos are made up.</b> The businesses, people and steps are invented to show the shape of the work, not results.</li>',
    '      <li><b>Scoped in writing first.</b> What it does, what it never does and what you approve before anything goes live.</li>',
    '    </ul><p class="sc-links">See the <a href="/agents/lead">AI agents</a>, the <a href="/funnels">funnel templates</a> or <a href="/build">how a build runs</a>.</p></div>',
    '  </div></div>', '</section>',
  ].join('\n');
}

// What the live chat function knows about each agent: the same words the pages show, nothing more.
// Written next to the function because an edge function cannot read the repo at run time.
function agentChatData() {
  const data = {};
  for (const id of AGENTS.order) {
    const a = AGENTS.agents[id];
    data[id] = {
      name: a.name, lede: a.lede,
      jobs: a.jobs.map(([h, t]) => h + ': ' + t),
      connects: a.connects.join('; ') + '. ' + a.connects_note,
      never: a.never.join(' '),
      facts: [...a.faq, ...a.chat.quick, ...(a.settings || []).map(([k, v]) => ['What is the starting setting for: ' + k + '?', v + ' The owner can change this.'])],
    };
  }
  return '// Generated by tools/build-pages.mjs from partials/studio/agents.json. Do not edit by hand.\n'
    + 'export type AgentFacts = { name: string; lede: string; jobs: string[]; connects: string; never: string; facts: [string, string][] };\n'
    + 'export const AGENTS: Record<string, AgentFacts> = ' + JSON.stringify(data, null, 1) + ';\n';
}

export function buildAll() {
  const out = {};
  for (const id of Object.keys(PAGES)) out[PAGES[id].out] = renderPage(id);
  out['sitemap.xml'] = sitemap();
  out['supabase/functions/agent-chat/agents.gen.ts'] = agentChatData();
  out['assets/studio/athfeat.js'] = '// Generated by tools/build-pages.mjs from partials/fitness/athletes.json. Do not edit.\nexport const ATH_FEAT = ' + JSON.stringify(athFeatCard()) + ';\n// Who is on the roster, for the Athletes panel: [address, name, line]. At most six.\nexport const ATH_NAV = ' + JSON.stringify(ATH_LIST.slice(0, 6).map((a) => ['/fitness/athletes/' + a.slug, a.name, (athGuest(a) ? 'Guest instructor' : 'NJS Athlete ' + a.no) + (a.disciplines.length ? ' · ' + a.disciplines.join(' and ') : '')])) + ';\n';
  out['robots.txt'] = 'User-agent: *\nAllow: /\n\nSitemap: ' + SITE + '/sitemap.xml\n';
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const files = buildAll();
  let stale = 0;
  for (const [rel, html] of Object.entries(files)) {
    const f = join(ROOT, rel);
    const cur = existsSync(f) ? readFileSync(f, 'utf8') : null;
    if (cur === html) continue;
    if (check) { console.error('stale: ' + rel); stale++; continue; }
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, html);
    console.log('wrote ' + rel);
  }
  if (check && stale) process.exit(1);
  if (check) console.log('pages up to date');
}
