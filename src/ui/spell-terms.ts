import { MARKED } from '../content/jobs/warden/spells';
import {
  BLIND,
  BLIND_MISS,
  BURN,
  BURN_SHARE,
  CHILL,
  FREEZE,
  PETRIFY,
  SHOCK,
  STUN,
} from '../sim/statuses';

/** A word a tooltip uses, and one line on what it means in play. */
export interface Term {
  name: string;
  // Finds the word in a tooltip's text and row labels
  match: RegExp;
  text: string;
}

// Numbers come from the status definitions, so the glossary cannot drift
const TERMS: readonly Term[] = [
  {
    name: 'Buildup',
    match: /\bbuild/i,
    text: 'Fills a status bar on the target. The status lands when the bar is full: about 100, more on sturdy targets.',
  },
  { name: 'Stun', match: /\bstun/i, text: `Cannot act for ${STUN.duration} s.` },
  {
    name: 'Shock',
    match: /\bshock/i,
    text: `Cannot act for ${SHOCK.duration} s. Storm hits build it.`,
  },
  {
    name: 'Petrify',
    match: /\bpetrif/i,
    text: `Cannot act for ${PETRIFY.duration} s. Earth hits build it.`,
  },
  {
    name: 'Chill',
    match: /\bchill/i,
    text: `${Math.round((1 - (CHILL.slow ?? 1)) * 100)}% slower for ${CHILL.duration} s. Filled again while Chilled, it becomes Freeze: cannot act for ${FREEZE.duration} s.`,
  },
  {
    name: 'Burn',
    match: /\bburn/i,
    text: `Loses ${BURN_SHARE * 100}% of max health a second for ${BURN.duration} s.`,
  },
  {
    name: 'Blind',
    match: /\bblind/i,
    text: `Its physical hits miss ${BLIND_MISS}% more often, for ${BLIND.duration} s.`,
  },
  {
    name: 'Marked',
    match: /\bmark/i,
    text: `An enemy that hit the bearer or sprang a Tripwire, for ${MARKED.duration} s. Pursue and Execute need it.`,
  },
  { name: 'Rooted', match: /\broot/i, text: 'Cannot move, but can still attack.' },
  { name: 'Taunted', match: /\btaunt/i, text: 'Must attack whoever taunted it.' },
  { name: 'Ward', match: /\bward\b/i, text: 'Absorbs magical damage before health does.' },
];

/** The terms a tooltip mentions, in glossary order. */
export function findTerms(words: readonly string[]): Term[] {
  const all = words.join('\n');
  const found: Term[] = [];
  for (const term of TERMS) {
    if (term.match.test(all)) {
      found.push(term);
    }
  }
  return found;
}
