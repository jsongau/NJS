// MegaNav 2: each top link keeps working on its own (no JS needed), and a caret opens a panel
// with the deeper pages. Every panel ends on the next step: pick agents, start a plan, send it.
// Desktop opens on hover with a short intent delay; touch and keyboard use the caret button.
// Phones get the same map as an accordion inside the Menu drawer.
import { $, $$, esc, plural, weeksText, reduced } from './util.js';
import { icon } from './icons.js';
import { CLIENT_AGENTS, AGENT_FACES, AGENT_GROUPS, CREW_ART } from './crewart.js';
import { ticketTier } from './delivered.js';
import { agentPicks } from './picks.js';
import { kindJewel } from './places.js';
import { RIGS } from './breathrigs.js';
import { haptic } from './haptics.js';
import { ATH_FEAT, ATH_NAV } from './athfeat.js';

const PLAN = {
  launch: { kick: 'A website, hosted', care: 'keep', line: 'Found nearby, takes bookings.' },
  grow: { kick: 'Customers log in and pay', care: 'tend', line: 'Accounts, payments, an AI helper.' },
  run: { kick: 'I work alongside you', care: 'run', line: 'Your dashboard and agents, run monthly.' },
};
const STEPS = [['s-business', 'Your business', 'pro', 'What you do and where'], ['s-package', 'Pick a plan', 'plan_grow', 'Basic, Premium or Partner'], ['s-features', 'Features and agents', 'bot', 'Pages, logins, agents'], ['s-size', 'How big', 'chart', 'Pages and people'], ['s-style', 'The look', 'pages', 'Colors, type and photos'], ['s-extras', 'Extras', 'bolt', 'CRM, offers and add-ons'], ['s-care', 'Care after launch', 'loop', 'Hosting and fixes, monthly']];
// Mini scenes for the funnel template cards: plain SVG, pink on ink, moving when the card is hovered or the panel opens.
const THUMB = {
  doors: '<svg viewBox="0 0 160 84" aria-hidden="true"><rect width="160" height="84" rx="12" fill="#121416"/><g fill="none" stroke="#3A3E43" stroke-width="2"><rect x="14" y="18" width="24" height="40" rx="12"/><rect x="46" y="18" width="24" height="40" rx="12"/></g><rect class="tm-lit" x="78" y="18" width="24" height="40" rx="12" fill="#FF4F9A"/><path class="tm-flow" d="M104 38h18" stroke="#FF8FC0" stroke-width="2" stroke-dasharray="3 4"/><rect x="124" y="22" width="24" height="32" rx="6" fill="#2A2D31"/><rect class="tm-card" x="128" y="27" width="16" height="7" rx="2" fill="#FF8FC0"/><rect x="128" y="38" width="16" height="4" rx="2" fill="#3A3E43"/><rect x="128" y="45" width="10" height="4" rx="2" fill="#3A3E43"/><path d="M14 68h88" stroke="#2A2D31" stroke-width="2"/></svg>',
  blocks: '<svg viewBox="0 0 160 84" aria-hidden="true"><rect width="160" height="84" rx="12" fill="#121416"/><rect x="18" y="12" width="124" height="62" rx="8" fill="#1C1F22" stroke="#3A3E43"/><rect class="tm-b1" x="26" y="20" width="70" height="8" rx="3" fill="#FF4F9A"/><rect class="tm-b2" x="26" y="33" width="108" height="10" rx="3" fill="#2A2D31"/><rect class="tm-b3" x="26" y="48" width="50" height="18" rx="4" fill="#2A2D31"/><rect class="tm-b4" x="82" y="48" width="52" height="18" rx="4" fill="#3A3E43"/><circle class="tm-cur" cx="120" cy="24" r="4" fill="#FF8FC0"/></svg>',
  ticket: '<svg viewBox="0 0 160 84" aria-hidden="true"><rect width="160" height="84" rx="12" fill="#121416"/><path d="M28 20h104v14a8 8 0 0 0 0 16v14H28V50a8 8 0 0 0 0-16z" fill="#1C1F22" stroke="#3A3E43"/><g class="tm-dig" font-family="ui-monospace,monospace" font-size="14" font-weight="700" fill="#121416"><rect x="44" y="30" width="18" height="24" rx="4" fill="#FF4F9A"/><rect x="68" y="30" width="18" height="24" rx="4" fill="#FF4F9A"/><rect x="92" y="30" width="18" height="24" rx="4" fill="#FF8FC0"/><text x="53" y="47" text-anchor="middle">06</text><text x="77" y="47" text-anchor="middle">13</text><text class="tm-tick" x="101" y="47" text-anchor="middle">17</text></g><path d="M118 26v32" stroke="#3A3E43" stroke-dasharray="2 3"/></svg>'
};
const TEMPLATES = [
  ['/funnels/memorial', 'doors', 'Intake funnel', 'Memorial and senior care: three doors, ten tools, one CRM'],
  ['/funnels/memorial/builder', 'blocks', 'Landing page builder', 'Nine starting pages, wording with sources, a rule check'],
  ['/ritual', 'ticket', 'Growth funnel', 'Sweepstakes entry, referrals, then a team buy']
];
// Small cards that close out a side column, so it ends where the panel content ends (no stretched empty card).
const mini = (href, ic, k, t, s, attrs) => '<a class="mn-mini" href="' + href + '"' + (attrs || '') + '>' + (nxArt(href) || '<span class="mn-ico gic">' + icon(ic) + '</span>') + '<span class="mn-mini-t"><em>' + esc(k) + '</em><strong>' + esc(t) + '</strong><small>' + esc(s) + '</small></span>' + '<svg class="mn-arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></a>';
const STUDIO = [
  ['The studio', [['/care', 'team', 'Care plans', 'Hosting, fixes and updates after launch'], ['/crew', 'bot', 'The crew', 'Who builds it, human and agent'], ['/crew#runs', 'loop', 'How a build runs', 'Audit, plan, build, launch, care'], ['/resume', 'user', 'Résumé', 'Nathan J. Song, the builder']]],
  ['Before you start', [['/plans#faq', 'msg', 'Questions', 'Straight answers on scope and payment'], ['/build?call=1', 'cal', 'Request a call', 'Twenty minutes, no pitch deck'], ['/plans', 'star', "What's included", 'Every plan, side by side'], ['/work', 'mark', 'Delivered work', 'Live projects and what each one does']]],
  ['Templates and tools', [['/funnels', 'crm', 'Funnel templates', 'Intake and growth funnels to start from'], ['/funnels/memorial/builder', 'pages', 'Landing page builder', 'Pick a page, swap the wording'], ['/funnels/gym-free-week', 'cal', 'Gym free-week funnel', 'A free week into a booked visit'], ['/marketing-ops', 'chart', 'Ads and CRM', 'How I run Meta ads and pipelines'], ['/funnels/memorial/behind', 'bolt', 'The stack, wired', 'Meta, Zapier and GoHighLevel']]],
];

const caret = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const arrow = '<svg class="mn-arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Drawings for the fitness menu links (Goldsmith, 2026-12-26): a 48 grid, filled two-tone shapes with an ink outline, one tinted chip each.
// Keyed by the link address, so a link keeps its drawing wherever it appears. A link without one falls back to the shared icon set.
const NX = {
  '/fitness/muscle-building': ['#FFE9E1', '<g transform="rotate(-22 24 24)"><rect x="9" y="22" width="30" height="4" rx="1" fill="#121416"/><rect x="3.500" y="18" width="5" height="12" rx="2" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="39.500" y="18" width="5" height="12" rx="2" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="8.500" y="13" width="7.500" height="22" rx="3" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="32" y="13" width="7.500" height="22" rx="3" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.500 17v7M35 17v7" stroke="#fff" stroke-width="1.700" stroke-linecap="round" opacity=".85"/></g>'],
  '/fitness/fat-loss': ['#FFE9E1', '<path d="M25 5c1.500 7.500 11 10.500 11 21a12 12 0 0 1-24 0c0-5 3-7.500 4.200-11.500 2 1.600 3.200 3.300 3.800 5.500 1.400-5 3.200-9.500 5-15z" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 25.500c2 3 5.500 4.700 5.500 8.500a5.500 5.500 0 0 1-11 0c0-3.300 3.300-4.800 5.500-8.500z" fill="#FFD166" stroke="#121416" stroke-width="1.800" stroke-linejoin="round"/>'],
  '/fitness/conditioning': ['#FFE9E1', '<path d="M24 40S8 30.500 8 19.500A8 8 0 0 1 24 15a8 8 0 0 1 16 4.500C40 30.500 24 40 24 40z" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.500 24.500h7l3-6.500 4.500 12 3-5.500h7.500" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>'],
  '/fitness/shoulder-strength': ['#FBEFD0', '<path d="M9 20a17 17 0 0 1 12-11" fill="none" stroke="#121416" stroke-width="2" stroke-linecap="round" stroke-dasharray=".5 4.500"/><path d="M13 37L31 17" stroke="#121416" stroke-width="4.600" stroke-linecap="round"/><path d="M15.500 34.200l3-3.300" stroke="#fff" stroke-width="1.400" stroke-linecap="round" opacity=".7"/><circle cx="34" cy="14" r="8" fill="#F2B544" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 11a5 5 0 0 1 3.500-2.300" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>'],
  '/fitness/mobility-and-yoga': ['#ECE6FB', '<path d="M9 19c7 0 11.500 3.500 14.500 11.500-8 1-13.500-3.500-14.500-11.500z" fill="#B9A6F2" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M39 19c-7 0-11.500 3.500-14.500 11.500 8 1 13.500-3.500 14.500-11.500z" fill="#B9A6F2" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 9c5 6 6 12 0 21.500-6-9.500-5-15.500 0-21.500z" fill="#8E6FE0" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 36c8.500 3.500 17.500 3.500 26 0" fill="none" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="6" r="1.400" fill="#121416"/>'],
  '/fitness/reformer-pilates': ['#DDF3EF', '<path d="M9 34v4M39 34v4" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="5" y="28" width="38" height="6" rx="2.500" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M29 31h2l1.500-1.800 2 3.600 1.500-1.800h2" fill="none" stroke="#2FB3A3" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/><rect x="10" y="21" width="18" height="7" rx="2.500" fill="#2FB3A3" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="10.500" y="15" width="4" height="6" rx="1.500" fill="#121416"/><path d="M38 28V15h4.500" fill="none" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 24.500h8" stroke="#fff" stroke-width="1.700" stroke-linecap="round" opacity=".8"/>'],
  '/fitness/yoga-and-pilates': ['#DDF3EF', '<rect x="14" y="27" width="28" height="9" rx="2.500" fill="#9ADBD2" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15" cy="27" r="9.500" fill="#2FB3A3" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 27m-4.500 0a4.500 4.500 0 1 0 4.500-4.500" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round"/><path d="M24 12c2.500 3 2.500 5.500 0 9-2.500-3.500-2.500-6 0-9z" fill="#8E6FE0" stroke="#121416" stroke-width="1.700" stroke-linejoin="round" transform="translate(9 -3)"/>'],
  '/fitness/personal-training': ['#FFE9E1', '<rect x="20.500" y="5" width="7" height="6" rx="2" fill="#121416"/><path d="M35 14l3-3" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="27" r="14" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 27V13a14 14 0 0 1 12.200 7.200z" fill="#FF8A6B"/><circle cx="24" cy="27" r="14" fill="none" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 27l6.500-7" stroke="#121416" stroke-width="2.600" stroke-linecap="round"/><circle cx="24" cy="27" r="2.200" fill="#121416"/>'],
  '/fitness/guides/near-me': ['#DDF3EF', '<path d="M6 15l11-3.500 14 3.500 11-3.500v23L31 38l-14-3.500L6 38z" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 11.500v23M31 15v23" stroke="#121416" stroke-width="1.400" opacity=".3"/><path d="M24 9a7.500 7.500 0 0 1 7.500 7.500c0 5.500-7.500 13-7.500 13s-7.500-7.500-7.500-13A7.500 7.500 0 0 1 24 9z" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="16.500" r="2.600" fill="#fff"/>'],
  '/fitness/boxing': ['#FFE9E1', '<path d="M15 19c-4.500 0-7 2.700-7 6s2.700 5.800 7 5.800" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 8h10c7.500 0 12 5.500 12 12s-4.500 12-12 12h-8.500A3.500 3.500 0 0 1 14 28.500V10a2 2 0 0 1 2-2z" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="15.500" y="32" width="15" height="9" rx="2.500" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.500 36.500h7" stroke="#121416" stroke-width="1.700" stroke-linecap="round"/><path d="M20 12.500h6.500c3 0 5 1.200 6.300 3" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round" opacity=".85"/><path d="M14 19h6" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
  '/fitness/kickboxing': ['#DDF3EF', '<rect x="37" y="11" width="7" height="26" rx="3.500" fill="#2FB3A3" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 13l17 10.500" stroke="#121416" stroke-width="8" stroke-linecap="round"/><path d="M23 23.500l11 1.500" stroke="#121416" stroke-width="6.500" stroke-linecap="round"/><path d="M9 14.800l12 7.400" stroke="#FF8A6B" stroke-width="4" stroke-linecap="round"/><path d="M33.500 15.500l-2.500-3M33 33l-2.500 3M31 24.500h-0" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
  '/fitness/muay-thai': ['#FFE9E1', '<path d="M36 25c4 4.500 3.500 10-.5 15" fill="none" stroke="#121416" stroke-width="6.400" stroke-linecap="round"/><path d="M36 25c4 4.500 3.500 10-.5 15" fill="none" stroke="#FF8A6B" stroke-width="2.400" stroke-linecap="round"/><ellipse cx="23" cy="21" rx="14.500" ry="9.500" fill="none" stroke="#121416" stroke-width="8.400"/><ellipse cx="23" cy="21" rx="14.500" ry="9.500" fill="none" stroke="#FF8A6B" stroke-width="4.200"/><path d="M14 13.500l1.500 4M23 11.500v4.200M32 13.500l-1.500 4M14 28.500l1.500-4M32 28.500l-1.500-4M23 30.500v-4.200" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/>'],
  '/fitness/notes/warm-up': ['#FFE9E1', '<path d="M13 20c-3 20 25 20 22 0" fill="none" stroke="#121416" stroke-width="2.600" stroke-linecap="round"/><rect x="10" y="6" width="6" height="15" rx="3" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-8 13 13)"/><rect x="32" y="6" width="6" height="15" rx="3" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="rotate(8 35 13)"/><path d="M19 41h10" stroke="#121416" stroke-width="2" stroke-linecap="round" opacity=".35"/>'],
  '/fitness/notes/band-workouts': ['#ECE6FB', '<g transform="rotate(-24 24 24)"><ellipse cx="24" cy="24" rx="16" ry="8.500" fill="none" stroke="#121416" stroke-width="8.200"/><ellipse cx="24" cy="24" rx="16" ry="8.500" fill="none" stroke="#8E6FE0" stroke-width="4"/><path d="M12 19.500c3-2.500 7-3.500 11-3.500" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".8"/></g><path d="M7 38l-2.500 3M41 10l2.500-3" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
  '/fitness/notes/ac-joint': ['#FFE9E1', '<path d="M8 40V29c0-8 6-14 14-14h3" fill="none" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 40V30" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27" cy="15" r="6.500" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27" cy="15" r="2" fill="#121416"/><circle cx="34" cy="31" r="9" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 26.500v9M29.500 31h9" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/>'],
  '/fitness/notes/recovery-room': ['#DDF3EF', '<path d="M7 38h34" stroke="#121416" stroke-width="2" stroke-linecap="round" opacity=".3"/><rect x="6" y="17" width="36" height="15" rx="7.500" fill="#2FB3A3" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="12" cy="24.500" rx="4.500" ry="7.500" fill="#9ADBD2" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><g fill="#fff"><circle cx="21" cy="21.500" r="1.400"/><circle cx="27" cy="21.500" r="1.400"/><circle cx="33" cy="21.500" r="1.400"/><circle cx="24" cy="27.500" r="1.400"/><circle cx="30" cy="27.500" r="1.400"/><circle cx="36" cy="27.500" r="1.400"/></g>'],
  '/fitness/coach': ['#FFE9E1', '<circle cx="24" cy="24" r="17.500" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.500 37a12 12 0 0 1 23 0 17.500 17.500 0 0 1-23 0z" fill="#121416"/><circle cx="24" cy="19.500" r="6" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.300 17.500h11.400" stroke="#121416" stroke-width="2.200" stroke-linecap="round"/>'],
  '/fitness/path': ['#DDF3EF', '<path d="M6 40h36V17h-8v7.500h-9V32h-9v8z" fill="#9ADBD2"/><path d="M6 40h10v-8h9v-7.500h9V17h8" fill="none" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 17V6" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 6.500h-9.500l3 3.300-3 3.300H42z" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
  '/fitness/coach#about-faq': ['#FFE9E1', '<path d="M7 12a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5H23l-8.500 7.500V32H12a5 5 0 0 1-5-5z" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.500 16a4.500 4.500 0 1 1 6.300 4.100c-1.200.600-1.800 1.500-1.800 2.700" fill="none" stroke="#FF8A6B" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="27" r="1.900" fill="#FF8A6B"/>'],
  '/fitness/portal': ['#ECE6FB', '<rect x="13" y="5" width="22" height="38" rx="5.500" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 9h6" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="18" r="2.400" fill="#8E6FE0"/><path d="M24 18h6.500" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="26" r="2.400" fill="#8E6FE0"/><path d="M24 26h6.500" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="34" r="2.400" fill="none" stroke="#121416" stroke-width="1.700"/><path d="M24 34h6.500" stroke="#121416" stroke-width="2.200" stroke-linecap="round" opacity=".35"/>'],
  '/fitness/book?loc=brea': ['#FFE9E1', '<path d="M24 6.500a12.500 12.500 0 0 1 12.500 12.500c0 9.500-12.500 22.500-12.500 22.500S11.500 28.500 11.500 19A12.500 12.500 0 0 1 24 6.500z" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="19" r="4.800" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 13.500a8 8 0 0 1 4-3" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>'],
  '/fitness/book?loc=rancho-santa-margarita': ['#DDF3EF', '<path d="M24 6.500a12.500 12.500 0 0 1 12.500 12.500c0 9.500-12.500 22.500-12.500 22.500S11.500 28.500 11.500 19A12.500 12.500 0 0 1 24 6.500z" fill="#2FB3A3" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="19" r="4.800" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 13.500a8 8 0 0 1 4-3" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>'],
  '/fitness/book?loc=corona': ['#ECE6FB', '<path d="M24 6.500a12.500 12.500 0 0 1 12.500 12.500c0 9.500-12.500 22.500-12.500 22.500S11.500 28.500 11.500 19A12.500 12.500 0 0 1 24 6.500z" fill="#8E6FE0" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="19" r="4.800" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 13.500a8 8 0 0 1 4-3" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>'],
  '/fitness/book?loc=in-home': ['#FBEFD0', '<path d="M12 21v19h24V21" fill="#F2B544" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.500 24L24 8l17.500 16" fill="none" stroke="#121416" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="20.500" y="28" width="7" height="12" rx="1.500" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 12V8h3.500v7" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
  '/fitness#focus': ['#FFE9E1', '<circle cx="22" cy="26" r="15" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22" cy="26" r="9" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22" cy="26" r="3" fill="#fff"/><path d="M22 26L38 10" stroke="#121416" stroke-width="2.600" stroke-linecap="round"/><path d="M38 10h-6M38 10v6" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
  '/fitness/book': ['#DDF3EF', '<rect x="7" y="10" width="34" height="30" rx="7" fill="#fff" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 10h20a7 7 0 0 1 7 7v2.500H7V17a7 7 0 0 1 7-7z" fill="#FF8A6B" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 6.500v7M32 6.500v7" stroke="#121416" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.500 29.500l5 5 10-11" fill="none" stroke="#2FB3A3" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>'],
};
const nxArt = (href) => { const n = NX[href]; return n ? '<span class="mn-ico mn-nx" style="--nx:' + n[0] + '"><svg class="nx" viewBox="0 0 48 48" aria-hidden="true">' + n[1] + '</svg></span>' : ''; };
const link = (href, ic, t, s) => '<li><a class="mn-link" href="' + href + '">' + (nxArt(href) || (ic.startsWith('kx-') ? '<span class="mn-ico mn-kx">' + kindJewel(ic.slice(3)) + '</span>' : '<span class="mn-ico gic">' + icon(ic) + '</span>')) + '<span class="mn-txt"><strong>' + esc(t) + '</strong><small>' + esc(s) + '</small></span></a></li>';

function agentsPanel() {
  const tile = (a) => '<div class="mn-cell"><button type="button" class="mn-ag" data-ag="' + a.id + '" aria-pressed="false">' +
    '<span class="mn-face">' + AGENT_FACES[a.id] + '</span><span class="mn-ag-t"><strong>' + esc(a.name.replace(' agent', '')) + '</strong><small>' + esc(a.short) + '</small></span>' +
    '<span class="mn-add" aria-hidden="true"><i></i></span></button>' + (a.page ? '<a class="mn-det" href="' + a.page + '" aria-label="What the ' + esc(a.name) + ' does">Details</a>' : '') + '</div>';
  const cards = AGENT_GROUPS.map(([g, label]) => '<p class="mn-grp">' + esc(label) + '</p>' + CLIENT_AGENTS.filter((a) => a.group === g).map(tile).join('')).join('');
  const yours = '<a class="mn-ag mn-yours" href="/build?call=1" data-carry><span class="mn-face">' + AGENT_FACES.yours + '</span>' +
    '<span class="mn-ag-t"><strong>Your agent here</strong><small>Name the job you repeat every week. I scope an agent for it.</small></span>' + arrow + '</a>';
  return '<div class="mn-in mn-in-agents">' +
    '<div class="mn-main"><p class="mn-hd">Agents I build for your business <span class="mn-new">New</span></p>' +
    '<div class="mn-ags mn-ags-grp">' + cards + yours + '</div>' +
    '<p class="mn-note">Tap to add one to your plan. Each agent keeps a log and has an off switch.</p></div>' +
    '<aside class="mn-feat mn-feat-dark"><p class="mn-kick">How an agent ships</p>' +
    '<ol class="mn-ship"><li><b>Pick or describe it</b><span>Here, or on a call.</span></li><li><b>I scope it in writing</b><span>What it does, what it never does.</span></li><li><b>Built, watched, fixed</b><span>Checked nightly. Changes wait for your OK.</span></li></ol>' +
    '<p class="mn-count" data-mn="ag-count">No agents picked yet.</p>' +
    '<a class="btn btn-lime mn-go" href="/build" data-mn="ag-go">Build my plan</a>' +
    '<a class="mn-sub" href="/crew#agents">See every agent' + arrow + '</a></aside></div>';
}

function plansPanel(catalog) {
  const dep = catalog.flags && catalog.flags.deposit_enabled;
  const cards = catalog.tiers.map((t) => '<button type="button" class="mn-plan mn-plan-' + t.id + '" data-plan="' + t.id + '">' +
    '<span class="mn-plan-ic gic">' + icon('plan_' + t.id) + '</span><span class="mn-plan-k">' + esc(PLAN[t.id].kick) + '</span>' +
    '<strong>' + esc(t.label) + '</strong><small>' + esc(PLAN[t.id].line) + '</small><span class="mn-plan-go">Start with ' + esc(t.label) + arrow + '</span></button>').join('');
  return '<div class="mn-in mn-in-plans"><div class="mn-main"><p class="mn-hd">Three plans. Start with one, change it any time.</p>' +
    '<div class="mn-plans">' + cards + '</div>' +
    '<p class="mn-hd mn-hd-2">Add to any plan</p><ul class="mn-adds">' +
    link('/build#s-extras', 'crm', 'CRM lifecycle', 'Pipelines, follow-up and reviews') +
    link('/build#s-extras', 'tag', 'Offer landing pages', 'A page per offer, tracked to bookings') +
    link('/build#s-extras', 'search', 'Client acquisition', 'Ads and search set up for leads') +
    '</ul></div>' +
    '<div class="mn-side"><aside class="mn-feat"><p class="mn-kick">How paying works</p><ol class="mn-pay">' +
    '<li><b>Written plan and quote</b><span>Free. You see the scope before you pay anything.</span></li>' +
    '<li><b>Audit deposit</b><span>' + esc(catalog.deposit.label) + '.' + (dep ? '' : ' <em class="mn-soon">Opens soon</em>') + '</span></li>' +
    '<li><b>Care, month to month</b><span>Cancel any time. The site stays yours.</span></li></ol>' +
    '<a class="mn-sub" href="/care">Compare care plans' + arrow + '</a><a class="mn-sub" href="/plans">See full plans' + arrow + '</a></aside>' +
    mini('/build?call=1', 'cal', 'Not sure which?', 'Request a call', 'Twenty minutes, no pitch deck', ' data-carry') + '</div></div>';
}

function buildPanel() {
  const steps = STEPS.map(([id, t, ic, sub], i) => '<li><a class="mn-link mn-step" href="/build#' + id + '" data-step="' + id + '"><span class="mn-ico gic">' + icon(ic) + '</span><span class="mn-txt"><strong><span class="mn-n">' + String(i + 1).padStart(2, '0') + '</span>' + esc(t) + '</strong><small>' + esc(sub) + '</small></span></a></li>').join('') +
    '<li><a class="mn-link mn-step mn-step-call" href="/build?call=1" data-carry><span class="mn-ico gic">' + icon('cal') + '</span><span class="mn-txt"><strong>Rather talk it through?</strong><small>Twenty minutes, no pitch deck</small></span></a></li>';
  const tpl = TEMPLATES.map(([href, th, t, sub]) => '<a class="mn-tcard" href="' + href + '"><span class="mn-thumb">' + THUMB[th] + '</span><strong>' + esc(t) + '</strong><small>' + esc(sub) + '</small></a>').join('');
  return '<div class="mn-in mn-in-build"><div class="mn-main"><p class="mn-hd">Seven steps, about three minutes</p><ol class="mn-steps">' + steps + '</ol>' +
    '<p class="mn-hd mn-hd-2">Funnel build templates <a class="mn-hd-link" href="/funnels">All templates' + arrow + '</a></p><div class="mn-tcards">' + tpl + '</div></div>' +
    '<div class="mn-side"><aside class="mn-feat"><p class="mn-kick">Your plan so far</p><div class="mn-so" data-mn="so"></div>' +
    '<a class="btn btn-lime mn-go" href="/build" data-carry>Continue my plan</a></aside>' +
    mini('/funnels/memorial/builder', 'pages', 'New', 'Build a landing page', 'Nine starting pages, live preview') +
    mini('/funnels/memorial/behind', 'bolt', 'See it wired', 'Meta, Zapier, GoHighLevel', 'One lead, traced end to end') +
    mini('/work', 'mark', 'Proof', 'Delivered work', 'Live projects, each with its scope') +
    mini('/plans#faq', 'msg', 'Before you start', 'Questions, answered', 'Scope, payment and who owns what') + '</div></div>';
}

function workPanel(projects) {
  const rows = projects.projects.map((p) => {
    const t = ticketTier(p);
    const mark = p.logo ? '<img src="' + esc(p.logo) + '" alt="" width="40" height="40" loading="lazy">' : '<b style="background:' + esc(p.color) + '">' + esc(p.mono) + '</b>';
    return '<li><a class="mn-case" href="/work#p-' + p.id + '"><span class="mn-logo">' + mark + '</span><span class="mn-txt"><strong>' + esc(p.name) + ' <span class="mn-tier mn-tier-' + t.id + '">' + esc(t.name) + '</span></strong><small>' + esc(p.job) + '</small></span></a></li>';
  }).join('');
  return '<div class="mn-in mn-in-work"><div class="mn-main"><p class="mn-hd">Delivered projects</p><ul class="mn-cases">' + rows + '</ul></div>' +
    '<div class="mn-side"><aside class="mn-feat"><p class="mn-kick">Every case shows its scope</p><p class="mn-p">What was delivered, the results, and which plan it maps to.</p>' +
    '<a class="btn mn-go" href="/work">See all work</a></aside>' +
    mini('/build', 'plan_launch', 'Start', 'A project like these', 'Pick the closest case and its plan', ' data-carry') +
    mini('/funnels', 'crm', 'Templates', 'Funnel build templates', 'Intake and growth funnels') + '</div></div>';
}

// ===== Fitness panels (2026-11-23). Same parts as the Business panels. Link lines reuse the approved
// focus lines from partials/fitness/focus.json and the note titles; regions only, no gym names.
// Fitness mega nav (2026-11-27). Five tabs, never more: Personal training, What I teach, Nathan's guide,
// Practice free, About. Three of the panels are interactive on desktop (hover, focus or tap swaps a pane and plays
// a small scene); the phone drawer shows the same links as plain lists. The voice is first person and generous:
// Jay teaches, and he hands over the map, the guides and the free tools without holding anything back.
const FIT = {
  'f-pt': [
    ['Build', [['/fitness/muscle-building', 'fitness', 'Muscle building', 'Get stronger and add size where you want it'], ['/fitness/fat-loss', 'chart', 'Fat loss', 'Lose fat and keep the muscle you have'], ['/fitness/conditioning', 'bolt', 'Conditioning', 'Rounds and intervals that raise your engine'], ['/fitness/shoulder-strength', 'mark', 'Shoulder strength', 'Strong, mobile shoulders'], ['/fitness/athletes', 'team', 'Meet the roster', 'The athletes I coach, session by session']]],
    ['Move', [['/fitness/mobility-and-yoga', 'loop', 'Mobility and yoga', 'Hips, back and shoulders that move freely'], ['/fitness/reformer-pilates', 'star', 'Reformer Pilates', "Core strength on the reformer. I'm in certification"], ['/fitness/yoga-and-pilates', 'team', 'Yoga and Pilates', 'Private sessions, on the mat or the reformer'], ['/fitness/personal-training', 'user', 'Personal training', 'One goal at a time, coached rep by rep'], ['/fitness/guides/near-me', 'pin', 'Studios near you', 'Yoga, Pilates and intervals for your own days']]],
  ],
  // Athletes: who is on the roster first (from athletes.json, through athfeat.js), then sponsoring. Joining is the
  // last, quiet link: this tab is for people who want to back an athlete, not a sign-up form.
  'f-ath': [
    [ATH_NAV.length ? 'On the roster' : 'The roster', ATH_NAV.map(([h, n, t]) => [h, 'user', n, t]).concat([['/fitness/athletes', 'team', ATH_NAV.length ? 'See everyone' : 'Browse the roster', 'Swipe through the athletes I coach']])],
    ['Sponsor', [['/fitness/athletes#sponsor', 'star', 'Sponsor a first session', 'Put someone you believe in on my roster'], ['/fitness/athletes#rewards', 'msg', 'What a sponsor gets', 'A photo, a video, or you call the session'], ['/fitness/athletes#how', 'chart', 'How sponsoring works', 'Pick, send a request, get the reward'], ['/fitness/book', 'cal', 'Join the roster', 'Training with me? Your page starts here']]],
  ],
  'f-about': [
    ['The coach', [['/fitness/coach', 'user', 'About Nathan', 'Functional mobility, dynamic striking, clubs and maces'], ['/fitness/path', 'chart', 'The path', 'Strength, engine, mobility, control and skill'], ['/fitness/coach#about-faq', 'msg', 'Quick answers', 'Who I am, where I train, how I work'], ['/fitness/watch', 'bolt', 'Watch me coach', 'Sessions and combinations, from my Instagram'], ['/fitness/portal', 'user', 'Client portal', 'Homework and feedback between sessions. A preview for now']]],
    ['Where I train', [['/fitness/book?loc=brea', 'pin', 'Brea', 'North OC'], ['/fitness/book?loc=rancho-santa-margarita', 'pin', 'Rancho Santa Margarita', 'South OC'], ['/fitness/book?loc=corona', 'pin', 'Corona', 'Inland Empire'], ['/fitness/book?loc=in-home', 'home', 'In-home training', 'At your residence in Southern California']]],
  ],
};
// What I teach: three hubs. [id, hub page, name, line, kind jewel or icon, pages]
const HUBS = [
  ['strike', '/fitness/striking', 'Striking', 'Boxing, kickboxing and Muay Thai', 'kx-strike', [['/fitness/boxing', 'fist', 'Boxing', 'Footwork, a clean jab, combinations on mitts'], ['/fitness/kickboxing', 'fist', 'Kickboxing', 'Punches and kicks on Thai pads'], ['/fitness/muay-thai', 'fist', 'Muay Thai', 'Teeps, knees, elbows and the clinch'], ['/fitness/boxing#combo-lab', 'kx-strike', 'Try it: Combo Lab', 'Throw each combo, one shot per tap']]],
  ['clubs', '/fitness/clubs-and-maces', 'Clubs and maces', 'Steel clubs and steel maces', 'mark', [['/fitness/clubs-and-maces', 'mark', 'Clubs and maces', 'Steel club and steel mace training'], ['/fitness/shoulder-strength', 'fitness', 'Shoulder strength', 'Strong, mobile shoulders'], ['/fitness/clubs-and-maces#swing-lab', 'mark', 'Try it: Swing Lab', 'Eighteen club and mace swings']]],
  ['flow', '/fitness/yoga-and-pilates', 'Yoga and Pilates', 'On the mat and on the reformer', 'kx-yoga', [['/fitness/mobility-and-yoga', 'kx-yoga', 'Mobility and yoga', 'Hips, back and shoulders that move freely'], ['/fitness/reformer-pilates', 'kx-pilates', 'Reformer Pilates', "Core strength on the reformer. I'm in certification"], ['/fitness/mobility-and-yoga#breath-lab', 'kx-yoga', 'Try it: yoga breath game', 'Sixteen poses, on the breath'], ['/fitness/reformer-pilates#breath-lab', 'kx-pilates', 'Try it: Pilates breath game', 'Six reformer moves, on the breath']]],
];
// Nathan's guide: what a week can be missing, and the kind of studio that adds it. [id, name, kind, colour, studio, guides]
const ADDS = [
  ['mobility', 'Mobility', 'yoga', '#7A5BD0', 'a yoga studio', [['/fitness/guides/yoga-studios-socal', 'Yoga studios', 'Hot and not heated']]],
  ['control', 'Control', 'pilates', '#1F8A7D', 'a reformer Pilates studio', [['/fitness/guides/reformer-pilates-studios-socal', 'Reformer Pilates studios', 'Across LA, OC and the IE']]],
  ['engine', 'Engine', 'run', '#2E6BE6', 'a run or interval studio', []],
  ['skill', 'Skill', 'strike', '#E0563A', 'a boxing or Muay Thai gym', [['/fitness/guides/boxing-gyms-socal', 'Boxing gyms', 'Across LA, OC and the IE'], ['/fitness/guides/kickboxing-gyms-socal', 'Kickboxing and Muay Thai gyms', 'Across LA, OC and the IE']]],
];
const HOMES = [['Brea', 'Brea', 'North OC'], ['Rancho+Santa+Margarita', 'Rancho Santa Margarita', 'South OC'], ['Corona', 'Corona', 'Inland Empire']];
// Practice free: the six labs. [href, scene, name, line]
const LABS = [
  ['/fitness/boxing#combo-lab', 'box', 'Combo Lab: boxing', 'Throw each combo, one shot per tap'],
  ['/fitness/kickboxing#combo-lab', 'kick', 'Combo Lab: kickboxing', 'Punches, kicks and knees'],
  ['/fitness/muay-thai#combo-lab', 'knee', 'Combo Lab: Muay Thai', 'Teeps, elbows, knees and the clinch'],
  ['/fitness/clubs-and-maces#swing-lab', 'clubs', 'Swing Lab', 'Eighteen club and mace swings'],
  ['/fitness/mobility-and-yoga#breath-lab', 'yoga', 'Yoga breath game', 'Sixteen poses, on the breath'],
  ['/fitness/reformer-pilates#breath-lab', 'reformer', 'Pilates breath game', 'Six reformer moves, on the breath'],
];
const NOTES = [['/fitness/notes/warm-up', 'check', 'Warm-up', 'Ten minutes, four parts'], ['/fitness/notes/band-workouts', 'pages', 'A full band workout', 'Six moves, head to toe'], ['/fitness/notes/ac-joint', 'search', 'A sore AC joint', 'What helps, and when to train'], ['/fitness/notes/recovery-room', 'star', 'The recovery room', "What's worth it, ranked by evidence"]];

// Small scenes (Goldsmith): plain SVG that moves only while its card is live. The yoga and reformer scenes are the
// Breath Lab figures themselves, drawn by breathrigs.js.
const SC = 'viewBox="0 0 240 150" aria-hidden="true"';
const bag = '<g class="fx-bag"><path d="M172 0v30" stroke="#16181C" stroke-width="3"/><rect x="150" y="30" width="44" height="92" rx="20" fill="#16181C"/><rect x="150" y="48" width="44" height="8" fill="#E0563A"/><rect x="150" y="96" width="44" height="8" fill="#E0563A"/></g>';
const pow = (y) => '<path class="fx-pow" transform="translate(146 ' + y + ')" d="M0-17l5 9 11-5-5 11 9 5-10 3 3 11-10-6-8 9-1-12-11-2 9-7-6-10 11 2z" fill="#FFD166" stroke="#16181C" stroke-width="2.5" stroke-linejoin="round"/>';
const SCENE = {
  box: '<svg class="fx-sc" ' + SC + '><rect width="240" height="150" rx="16" fill="#FCEDE8"/><ellipse cx="172" cy="136" rx="34" ry="5" fill="#E9D5CC"/>' + bag + '<g class="fx-hit fx-jab"><rect x="14" y="66" width="62" height="16" rx="8" fill="#16181C"/><circle cx="88" cy="74" r="17" fill="#E0563A" stroke="#16181C" stroke-width="3"/><path d="M80 66q8-5 15 1" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/></g>' + pow(74) + '</svg>',
  kick: '<svg class="fx-sc" ' + SC + '><rect width="240" height="150" rx="16" fill="#FCEDE8"/><ellipse cx="172" cy="136" rx="34" ry="5" fill="#E9D5CC"/>' + bag + '<g class="fx-hit fx-kick"><path d="M30 132L70 96" stroke="#16181C" stroke-width="18" stroke-linecap="round"/><path d="M70 96L116 86" stroke="#16181C" stroke-width="15" stroke-linecap="round"/><path d="M112 86l22-4" stroke="#E0563A" stroke-width="13" stroke-linecap="round"/></g>' + pow(86) + '</svg>',
  knee: '<svg class="fx-sc" ' + SC + '><rect width="240" height="150" rx="16" fill="#FCEDE8"/><ellipse cx="172" cy="136" rx="34" ry="5" fill="#E9D5CC"/>' + bag + '<g class="fx-hit fx-knee"><path d="M66 138L84 100" stroke="#16181C" stroke-width="15" stroke-linecap="round"/><path d="M56 62L84 100" stroke="#E0563A" stroke-width="20" stroke-linecap="round"/><circle cx="86" cy="101" r="12" fill="#16181C"/></g>' + pow(98) + '</svg>',
  clubs: '<svg class="fx-sc" ' + SC + '><rect width="240" height="150" rx="16" fill="#F1ECE4"/><circle cx="120" cy="72" r="52" fill="none" stroke="#16181C" stroke-opacity=".18" stroke-width="2" stroke-dasharray="3 7"/><g class="fx-mace"><path d="M120 72V28" stroke="#16181C" stroke-width="6" stroke-linecap="round"/><circle cx="120" cy="20" r="12" fill="#16181C"/><circle cx="116" cy="16" r="3.5" fill="#E9D3A0"/></g><g class="fx-club"><path d="M120 72v30" stroke="#16181C" stroke-width="5" stroke-linecap="round"/><path d="M120 98v22" stroke="#B9935A" stroke-width="13" stroke-linecap="round"/></g><circle cx="120" cy="72" r="10" fill="#E9D3A0" stroke="#16181C" stroke-width="3"/></svg>',
  yoga: '<svg class="fx-sc fx-rig" data-rig="yoga" viewBox="0 0 360 225" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg>',
  reformer: '<svg class="fx-sc fx-rig" data-rig="reformer" viewBox="0 0 360 225" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg>',
  // The three home gyms as a triangle; the dots around each take the colour of what was picked.
  map: '<svg class="fx-sc fx-map" ' + SC + '><rect width="240" height="150" rx="16" fill="#F3EFE8"/><path d="M0 50h240M0 100h240M80 0v150M160 0v150" stroke="#16181C" stroke-opacity=".06"/><path d="M66 44L178 58L126 118Z" fill="none" stroke="#16181C" stroke-opacity=".35" stroke-width="1.6" stroke-dasharray="4 5"/>' +
    [[66, 44, 'North OC', -1], [178, 58, 'Inland Empire', -1], [126, 118, 'South OC', 1]].map(([x, y, n, s], i) => '<g class="fx-home" style="--i:' + i + '"><circle class="fx-ring" cx="' + x + '" cy="' + y + '" r="20"/>' +
      [[-22, -9], [19, -15], [24, 10], [-12, 20]].map(([dx, dy], k) => '<circle class="fx-dot" style="--k:' + k + '" cx="' + (x + dx) + '" cy="' + (y + dy) + '" r="4"/>').join('') +
      '<circle cx="' + x + '" cy="' + y + '" r="7" fill="#16181C"/><circle cx="' + x + '" cy="' + y + '" r="2.6" fill="#E9D3A0"/><text x="' + x + '" y="' + (y + (s > 0 ? 25 : -27)) + '" text-anchor="middle">' + n + '</text></g>').join('') + '</svg>',
};
const jewel = (ic) => (ic.startsWith('kx-') ? '<span class="mn-ico mn-kx">' + kindJewel(ic.slice(3)) + '</span>' : '<span class="mn-ico gic">' + icon(ic) + '</span>');
const fitCols = (id) => FIT[id].map(([h, items]) => '<div class="mn-col"><p class="mn-hd">' + esc(h) + '</p><ul>' + items.map((x) => link(...x)).join('') + '</ul></div>').join('');
// The 12-pack card that closes the training panel: once a week is the pack, twice a week is the push.
const packCard = '<aside class="mn-feat mn-pack"><p class="mn-kick">The 12-pack</p><p class="mn-pack-n">12<small>private sessions</small></p>' +
  '<p class="mn-p">Private sessions, one a week, built around the focus you pick. <b>Train with me at a gym</b> and your membership comes with the pack.</p>' +
  '<a class="btn btn-lime mn-go" href="/fitness/book?pack=12">Book your first session</a><p class="mn-fine">No card needed. I confirm by email.</p></aside>';

function teachPanel() {
  return '<div class="mn-in fx fx-teach" data-fx>' +
    '<div class="fx-picks"><p class="mn-hd">Three disciplines, one coach</p>' + HUBS.map(([id, , name, line, ic], i) => '<button type="button" class="fx-pick" data-fx-pick="' + id + '" aria-pressed="' + (i === 0) + '">' + jewel(ic) + '<span class="mn-txt"><strong>' + esc(name) + '</strong><small>' + esc(line) + '</small></span>' + arrow + '</button>').join('') + '</div>' +
    '<div class="fx-panes">' + HUBS.map(([id, href, name, , , pages], i) => '<div class="fx-pane' + (i === 0 ? ' on' : '') + '" data-fx-pane="' + id + '"><p class="mn-hd">' + esc(name) + '</p><ul>' + pages.map((x) => link(...x)).join('') + '</ul><a class="mn-sub fx-open" href="' + href + '">Open the ' + esc(name[0].toLowerCase() + name.slice(1)) + ' hub' + arrow + '</a></div>').join('') + '</div>' +
    '<aside class="fx-stage">' + [['strike', 'box'], ['clubs', 'clubs'], ['flow', 'yoga']].map(([id, sc], i) => '<div class="fx-view' + (i === 0 ? ' on' : '') + '" data-fx-view="' + id + '">' + SCENE[sc] + '</div>').join('') +
    '<p class="mn-kick">From your head coach</p><p class="mn-p"><b>I coach what I practice.</b> Striking, clubs and maces, yoga and Pilates. I train all three, and I build your week from the mix.</p>' +
    '<a class="btn btn-lime mn-go" href="/fitness/book?pack=12">Book your first session</a><p class="mn-fine">No card needed. I confirm by email.</p></aside></div>';
}
function guidePanel() {
  const near = (kind) => HOMES.map(([area, city, region]) => '<li><a class="mn-link" href="/fitness/guides/near-me?show=' + kind + '&area=' + area + '">' + jewel('kx-' + kind) + '<span class="mn-txt"><strong>Near ' + esc(city) + '</strong><small>' + esc(region) + ', by distance</small></span></a></li>').join('');
  return '<div class="mn-in fx fx-guide" data-fx>' +
    '<div class="fx-picks"><p class="mn-hd">What is your week missing?</p>' + ADDS.map(([id, name, kind, , studio], i) => '<button type="button" class="fx-pick" data-fx-pick="' + id + '" aria-pressed="' + (i === 0) + '">' + jewel('kx-' + kind) + '<span class="mn-txt"><strong>' + esc(name) + '</strong><small>Add ' + esc(studio) + '</small></span>' + arrow + '</button>').join('') + '</div>' +
    '<div class="fx-panes">' + ADDS.map(([id, name, kind, , studio, guides], i) => '<div class="fx-pane' + (i === 0 ? ' on' : '') + '" data-fx-pane="' + id + '"><p class="mn-hd">' + esc(name) + ': ' + esc(studio) + '</p><ul>' + near(kind) +
      guides.map(([href, t, s]) => link(href, 'pages', 'Guide: ' + t, s)).join('') + '</ul></div>').join('') +
    '<a class="mn-sub fx-open" href="/fitness/guides/near-me">Open the whole map' + arrow + '</a></div>' +
    '<aside class="fx-stage" style="--fx-c:' + ADDS[0][3] + '"><div class="fx-view on">' + SCENE.map + '</div>' +
    '<p class="mn-kick">From your head coach</p><p class="mn-p"><b>I want you out there exploring.</b> Train with me every week, add what your week is missing, and bring back what you learn. I build it into your plan.</p>' +
    '<a class="btn btn-lime mn-go" href="/fitness/book?pack=12">Check in with me weekly</a>' +
    '<a class="mn-sub" href="/fitness/guides">See every gym guide' + arrow + '</a></aside></div>';
}
function freePanel() {
  return '<div class="mn-in fx fx-free" data-fx>' +
    '<div class="fx-labs-w"><p class="mn-hd">Six labs: tap, swing, breathe</p><div class="fx-labs">' + LABS.map(([href, sc, name, line]) => '<a class="fx-lab" href="' + href + '" data-fx-lab>' + '<span class="fx-thumb">' + SCENE[sc] + '</span><strong>' + esc(name) + '</strong><small>' + esc(line) + '</small></a>').join('') + '</div></div>' +
    '<div class="mn-col"><p class="mn-hd">Coach\'s notes</p><ul>' + NOTES.map((x) => link(...x)).join('') + '</ul></div>' +
    '<div class="mn-side"><aside class="mn-feat"><p class="mn-kick">From your head coach</p><p class="mn-p"><b>Everything here is free. I don\'t gatekeep.</b> Practice between our sessions, then show me on the floor. I fix what a screen can\'t see.</p>' +
    '<a class="mn-sub" href="/fitness/path">See the whole path' + arrow + '</a></aside>' + mini('/fitness/book', 'cal', 'One on one', 'Book your first session', 'No card needed') + '</div></div>';
}
const FIT_FILL = {
  'f-pt': () => '<div class="mn-in mn-in-fit">' + fitCols('f-pt') + '<div class="mn-side">' + packCard + mini('/fitness#focus', 'search', 'Not sure?', 'Pick your focus', 'The two goals that matter most') + '</div></div>',
  'f-teach': teachPanel,
  'f-guide': guidePanel,
  'f-free': freePanel,
  'f-ath': () => '<div class="mn-in mn-in-fit">' + fitCols('f-ath') + '<div class="mn-side">' + ATH_FEAT +
    mini('/fitness/athletes#sponsor', 'star', 'Sponsor', 'Sponsor a first session', 'A request. No card needed') + '</div></div>',
  'f-about': () => '<div class="mn-in mn-in-fit">' + fitCols('f-about') + '<div class="mn-side"><aside class="mn-feat"><p class="mn-kick">Your head coach</p>' +
    '<p class="mn-p"><b>Nathan J. Song.</b> Functional mobility and dynamic striking, with experience in fat loss and muscle building. 400+ hours of yoga training. Strong mind, strong body.</p>' +
    '<a class="mn-sub" href="/fitness/coach">Read my story' + arrow + '</a></aside>' +
    mini('/fitness/book', 'cal', 'Start', 'Book your first session', 'No card needed') + '</div></div>',
};
const FIT_GROUPS = [['f-about', 'Meet Nathan', '/fitness/coach'], ['f-pt', 'Train with me', '/fitness/personal-training'], ['f-teach', 'What I teach', '/fitness#focus'], ['f-ath', 'Athletes', '/fitness/athletes'], ['f-guide', 'Studio guide', '/fitness/guides'], ['f-free', 'Practice free', '/fitness/notes']];

// The interactive panels. A pick swaps its pane and its scene; a lab card plays while it is hovered or focused.
// Scenes move only while their panel is open, and not at all for visitors who ask for reduced motion.
function mountFitFx(list) {
  const calm = reduced();
  const pick = (b) => { const fx = b.closest('[data-fx]'); const id = b.dataset.fxPick; if (b.getAttribute('aria-pressed') === 'true') return;
    $$('.fx-pick', fx).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('.fx-pane', fx).forEach((x) => x.classList.toggle('on', x.dataset.fxPane === id));
    $$('.fx-view[data-fx-view]', fx).forEach((x) => x.classList.toggle('on', x.dataset.fxView === id));
    const add = ADDS.find((a) => a[0] === id); const stage = $('.fx-stage', fx);
    if (add && stage) { stage.style.setProperty('--fx-c', add[3]); const m = $('.fx-map', stage); if (m) { m.classList.remove('go'); void m.getBoundingClientRect(); m.classList.add('go'); } } };
  list.addEventListener('pointerover', (e) => { const b = e.target.closest('.fx-pick'); if (b && e.pointerType === 'mouse') pick(b); });
  list.addEventListener('focusin', (e) => { const b = e.target.closest('.fx-pick'); if (b) pick(b); });
  list.addEventListener('click', (e) => { const b = e.target.closest('.fx-pick'); if (b) pick(b); });
  // The breath figures: one slow breath in and out, then the next move.
  const rigs = {}; const plays = { yoga: ['warrior-two', 'down-dog', 'triangle', 'cat-and-cow'], reformer: ['footwork', 'bridge', 'long-stretch'] };
  const rig = (k) => rigs[k] || (rigs[k] = RIGS[k]());
  const paintRig = (svg, t) => { const r = rig(svg.dataset.rig); const ids = plays[svg.dataset.rig]; const n = Math.floor(t / 3.6) % ids.length; const m = r.moves.find((x) => x.id === ids[n]) || r.moves[0];
    const u = (1 - Math.cos(((t % 3.6) / 3.6) * Math.PI * 2)) / 2; svg.innerHTML = '<g transform="translate(0 12)">' + r.draw(m, u, 0, true) + '</g>'; };
  $$('.fx-rig', list).forEach((svg) => paintRig(svg, 0.9));
  if (calm) return;
  let raf = 0; const t0 = performance.now();
  const live = () => $$('.fx-rig', list).filter((s) => s.closest('.mn-panel:not([hidden])') && (s.closest('.fx-view.on') || s.closest('.fx-lab.live')));
  const loop = (now) => { const on = live(); on.forEach((s) => paintRig(s, (now - t0) / 1000)); raf = on.length ? requestAnimationFrame(loop) : 0; };
  const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
  list.addEventListener('pointerover', (e) => { const c = e.target.closest('.fx-lab'); $$('.fx-lab.live', list).forEach((x) => { if (x !== c) x.classList.remove('live'); }); if (c) c.classList.add('live'); wake(); });
  list.addEventListener('pointerleave', () => $$('.fx-lab.live', list).forEach((x) => x.classList.remove('live')));
  list.addEventListener('focusin', (e) => { const c = e.target.closest('.fx-lab'); $$('.fx-lab.live', list).forEach((x) => x.classList.remove('live')); if (c) c.classList.add('live'); wake(); });
  list.addEventListener('click', wake);
}

function studioPanel() {
  return '<div class="mn-in mn-in-studio">' + STUDIO.map(([h, items]) => '<div class="mn-col"><p class="mn-hd">' + esc(h) + '</p><ul>' + items.map((x) => link(...x)).join('') + '</ul></div>').join('') +
    '<div class="mn-side"><aside class="mn-feat mn-who"><span class="mn-port">' + (CREW_ART.nathan || '') + '</span><p class="mn-kick">Who builds it</p><p class="mn-p">Nathan J. Song. AI writes most of the code, and I check every change before it ships.</p>' +
    '<a class="mn-sub" href="/crew">Meet the crew' + arrow + '</a></aside>' +
    mini('/build?call=1', 'cal', 'Twenty minutes', 'Request a call', 'Talk it through, no pitch deck', ' data-carry') + '</div></div>';
}

export function mountMegaNav(store) {
  const list = $('#mn-list');
  if (!list) return;
  const { catalog, projects, actions } = store;
  const picks = agentPicks(store);
  const fit = list.dataset.mnSet === 'fit';
  const fill = fit ? FIT_FILL : { agents: agentsPanel, plans: () => plansPanel(catalog), build: buildPanel, work: () => workPanel(projects), studio: studioPanel };
  const items = $$('.mn-item', list);
  items.forEach((li) => {
    const panel = $('.mn-panel', li);
    if (panel && fill[li.dataset.nav]) panel.innerHTML = '<div class="wrap">' + fill[li.dataset.nav]() + '</div>';
  });

  // Open and close. One panel at a time; hover intent so a mouse passing over doesn't flash panels.
  let open = null; let tOpen = 0; let tClose = 0;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const set = (li) => {
    if (open === li) return;
    if (open) { open.classList.remove('open'); $('.mn-caret', open).setAttribute('aria-expanded', 'false'); $('.mn-panel', open).hidden = true; }
    open = li;
    if (li) { li.classList.add('open'); $('.mn-caret', li).setAttribute('aria-expanded', 'true'); $('.mn-panel', li).hidden = false; }
    document.body.classList.toggle('mn-open', !!li);
  };
  items.forEach((li) => {
    if (!$('.mn-panel', li)) return;
    li.addEventListener('mouseenter', () => { if (!fine.matches) return; clearTimeout(tClose); clearTimeout(tOpen); tOpen = setTimeout(() => set(li), open ? 0 : 90); });
    li.addEventListener('mouseleave', () => { if (!fine.matches) return; clearTimeout(tOpen); tClose = setTimeout(() => { if (open === li) set(null); }, 180); });
    $('.mn-caret', li).addEventListener('click', () => { set(open === li ? null : li); haptic('tap'); });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { const c = $('.mn-caret', open); set(null); c.focus(); } });
  document.addEventListener('click', (e) => { if (open && !e.target.closest('#mn-list')) set(null); });
  // Tabbing out closes the panel. A null target means focus was dropped (a panel hid, or a click
  // elsewhere, which the click handler covers), so that case is left alone.
  list.addEventListener('focusout', (e) => { if (open && e.relatedTarget && !list.contains(e.relatedTarget)) set(null); });
  addEventListener('resize', () => { if (innerWidth < 860 && open) set(null); }, { passive: true });

  // Panel actions.
  const goBuild = (anchor) => {
    if (document.body.dataset.page === 'build') {
      set(null);
      const s = document.getElementById(anchor || 'build');
      if (s) s.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    location.href = '/build' + (location.hash.length > 2 ? location.hash : '');
  };
  document.addEventListener('click', (e) => {
    const ag = e.target.closest('button.mn-ag');
    if (ag) { picks.toggle(ag.dataset.ag); haptic('select'); return; }
    const pl = e.target.closest('[data-plan]');
    if (pl) {
      const id = pl.dataset.plan;
      haptic('select');
      actions.setTab(id);
      actions.setCarePlan(PLAN[id].care);
      picks.reapply();
      goBuild('s-features');
      return;
    }
    const st = e.target.closest('a[data-step]');
    if (st && document.body.dataset.page === 'build') { e.preventDefault(); goBuild(st.dataset.step); return; }
    const go = e.target.closest('[data-mn="ag-go"]');
    if (go) {
      e.preventDefault();
      const { quote: q } = store.get();
      if (q.tier && q.tier.id === 'run') actions.setCarePlan('run');
      goBuild('s-features');
    }
  });

  function paint() {
    const { sel, quote: q } = store.get();
    const n = picks.size;
    $$('button.mn-ag').forEach((b) => { const on = picks.has(b.dataset.ag); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    $$('[data-mn="ag-count"]').forEach((el) => { el.textContent = n ? plural(n, 'agent', 'agents') + ' in your plan' + (q.tier ? ', a ' + q.tier.label + ' build.' : '.') : 'No agents picked yet.'; });
    $$('[data-mn="ag-go"]').forEach((el) => { el.textContent = n ? 'Build my plan with ' + plural(n, 'agent', 'agents') : 'Build my plan'; });
    $$('.mn-plan').forEach((b) => b.classList.toggle('cur', !!q.tier && q.tier.id === b.dataset.plan));
    const nf = sel.features.length;
    $$('[data-mn="so"]').forEach((el) => {
      el.innerHTML = q.tier
        ? '<p class="mn-so-t"><span class="mn-plan-ic gic">' + icon('plan_' + q.tier.id) + '</span><b>' + esc(q.tier.label) + '</b></p><ul><li><b>' + nf + '</b> ' + (nf === 1 ? 'feature' : 'features') + '</li><li><b>' + n + '</b> ' + (n === 1 ? 'agent' : 'agents') + '</li>' + (q.weeks ? '<li><b>' + esc(weeksText(q.weeks)) + '</b> weeks</li>' : '') + '</ul>'
        : '<p class="mn-p">Nothing picked yet. Start with your business and I fill in the rest.</p>';
    });
    $$('.mn-badge').forEach((el) => { el.textContent = n; el.hidden = !n; });
  }
  store.subscribe(paint);
  picks.subscribe(paint);
  paint();
  mountPhoneMap(fill, fit);
  trackUrl(store);
  if (!fit) mountThumbBar();
  if (fit) mountFitFx(list);
}

// Phones: the drawer becomes an accordion of the same panels, with agents up top.
function mountPhoneMap(fill, fit) {
  const menu = $('#m-menu');
  if (!menu) return;
  const groups = fit ? FIT_GROUPS : [['agents', 'AI agents', '/crew#agents'], ['plans', 'Plans', '/plans'], ['build', 'Build a project', '/build'], ['work', 'Delivered', '/work'], ['studio', 'Studio', '/care']];
  const cta = menu.querySelector('.btn');
  // Fitness keeps a link home at the top of the drawer. The Business or Fitness switch stays in the header at every
  // width, so the drawer does not repeat it.
  const home = fit;
  menu.innerHTML = groups.map(([id, label, href]) => '<details class="mm-g mm-' + id + '"><summary>' + esc(label) + (id === 'agents' ? ' <span class="mn-new">New</span>' : '') + caret + '</summary>' +
    '<div class="mm-body">' + fill[id]() + '<a class="mm-all" href="' + href + '">Open ' + esc(label) + arrow + '</a></div></details>').join('');
  if (home) menu.insertAdjacentHTML('afterbegin', '<a class="mm-home" href="/fitness">Fitness home</a>');
  if (cta) menu.appendChild(cta);
  menu.addEventListener('toggle', (e) => {
    if (e.target.open) $$('details.mm-g', menu).forEach((d) => { if (d !== e.target) d.open = false; });
  }, true);
  menu.addEventListener('click', (e) => { if (e.target.closest('summary')) haptic('tick'); });
  phoneSheet(menu);
}

// The drawer behaves as a sheet (2026-11-30). main.js opens and closes it by flipping `hidden`; this watches that
// flip and adds what a sheet needs: the page behind stops scrolling and goes inert, Tab and Shift+Tab stay
// inside the sheet and its Menu button, and opening it gives a light tap. Closing is still Esc, the button, an
// outside tap, or widening past 860px (all in main.js).
function phoneSheet(menu) {
  const btn = $('#menu-btn');
  const root = document.documentElement;
  const header = menu.closest('header');
  let behind = [];
  const focusables = () => [btn, ...$$('summary, a[href], button:not([disabled]), input:not([type="hidden"]), select, textarea', menu)]
    .filter((el) => el && el.getClientRects().length && !el.closest('[inert]'));
  const open = () => {
    root.classList.add('mm-lock');
    behind = [...document.body.children].filter((el) => el !== header && !el.contains(menu) && !/^(SCRIPT|STYLE|DIALOG|TEMPLATE)$/.test(el.tagName) && !el.inert);
    behind.forEach((el) => { el.inert = true; });
    menu.scrollTop = 0;
    haptic('tap');
    overlayOpened('menu', () => btn.click());
  };
  const close = () => {
    overlayClosed('menu');
    root.classList.remove('mm-lock');
    behind.forEach((el) => { el.inert = false; });
    behind = [];
  };
  new MutationObserver(() => (menu.hidden ? close() : open())).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('keydown', (e) => {
    if (menu.hidden || e.key !== 'Tab') return;
    const f = focusables();
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (i === -1) { e.preventDefault(); f[0].focus(); return; }
    if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
}

// Back closes the top overlay first (2026-11-30), as it does in a native app. Opening an overlay pushes a history
// entry with the same URL; Back pops it and closes only the overlay on top. Closing any other way (Esc, the
// button, a tap outside) steps back over that entry itself. The plan selection lives in the hash and the store
// rewrites it with replaceState, so the latest URL is carried over after the step back and no pick is lost.
const overlays = [];
let liveUrl = null;
let ownBack = 0;
function fixUrl() { if (liveUrl && liveUrl !== location.href) { try { history.replaceState(history.state, '', liveUrl); } catch (_) { /* file:// */ } } }
if (typeof window !== 'undefined') {
  addEventListener('popstate', () => {
    if (ownBack) { ownBack--; fixUrl(); return; }
    const top = overlays.pop();
    if (!top) return;
    fixUrl();
    top.close();
  });
}
export function overlayOpened(id, close) {
  if (overlays.some((o) => o.id === id)) return;
  liveUrl = location.href;
  try { history.pushState({ njsOverlay: id }, '', location.href); } catch (_) { return; }
  overlays.push({ id, close });
}
export function overlayClosed(id) {
  const i = overlays.findIndex((o) => o.id === id);
  if (i === -1) return;
  overlays.splice(i, 1);
  liveUrl = location.href;
  ownBack++;
  history.back();
}
export function trackUrl(store) { if (store && store.subscribe) store.subscribe(() => queueMicrotask(() => { liveUrl = location.href; })); }

// Thumb bar on phones (partials/studio/thumb.html, thumb-route.html). Shows once the first screen is behind the
// visitor; hides while the plan bar, the final section, the menu or a dialog is up. Transform only, no layout.
export function mountThumbBar() {
  const tb = document.querySelector('[data-tb]');
  if (!tb) return;
  tb.hidden = false;
  const fin = document.getElementById('final');
  let finIn = false;
  if (fin && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => { finIn = e.isIntersecting; paint(); }).observe(fin);
  const paint = () => {
    const pb = document.getElementById('pbar');
    const busy = (pb && pb.classList.contains('show')) || document.body.classList.contains('menu-open') || document.querySelector('dialog[open]');
    const on = scrollY > innerHeight * 0.9 && !finIn && !busy;
    tb.classList.toggle('on', on);
    tb.inert = !on;
  };
  let tick = false;
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; paint(); }); } }, { passive: true });
  const mo = new MutationObserver(paint);
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const pb = document.getElementById('pbar');
  if (pb) mo.observe(pb, { attributes: true, attributeFilter: ['class'] });
  document.querySelectorAll('dialog').forEach((d) => mo.observe(d, { attributes: true, attributeFilter: ['open'] }));
  paint();
}
