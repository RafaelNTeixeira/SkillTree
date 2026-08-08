/**
 * quest-templates.ts
 * ---------------------------------------------------------------------------
 * This file is the ONLY place you should touch to add new quests or entire
 * skill trees. Nothing here talks to the database — it is pure data plus
 * types. `seedQuestTemplate()` (in `seed-quest-template.ts`) reads a template
 * from `QUEST_TEMPLATES` and inserts it for a given user.
 *
 * To add a new quest tree:
 *   1. Pick a unique `id`.
 *   2. Add local node ids (any string, unique within the template) and wire
 *      up `edges` using those local ids.
 *   3. Push the template into `QUEST_TEMPLATES`.
 * That's it — the seeding utility and the UI don't need any changes.
 * ---------------------------------------------------------------------------
 */

// ----------------------------------------------------------------------------
// Core strict types
// ----------------------------------------------------------------------------

/** The six RPG attributes a node can award XP toward. */
export type StatType = 'STR' | 'AGI' | 'INT' | 'WIS' | 'CHA' | 'END';

/** Visual/organizational theme for a tree — drives icon set & accent color in the UI. */
export type QuestTheme =
  | 'fitness'
  | 'academic'
  | 'social'
  | 'career'
  | 'creative'
  | 'mindfulness'
  | 'default';

/**
 * A single quest node, defined with a *local* id (`localId`) that only needs
 * to be unique within its own template. The seeding function maps these
 * local ids to real database UUIDs when it inserts the rows.
 */
export interface QuestNodeTemplate {
  /** Unique within this template only — used to wire up edges below. */
  localId: string;
  title: string;
  description: string;
  /** XP granted to `stat_category` when this node is marked Completed. */
  xpReward: number;
  statCategory: StatType;
  /** Human-readable goal shown to the user, e.g. "Run 5km without stopping". */
  targetMetric: string;
  /** Boss nodes are the capstone of a branch — usually higher XP, styled distinctly. */
  isBossNode?: boolean;
  /** Optional cached layout hint for React Flow; auto-layout is used if omitted. */
  position?: { x: number; y: number };
}

/** A prerequisite relationship: `from` must be Completed to unlock `to`. */
export interface QuestEdgeTemplate {
  from: string; // localId of the prerequisite node
  to: string;   // localId of the node it unlocks
}

/** The full definition of one seedable skill tree. */
export interface QuestTemplate {
  /** Unique key used everywhere to reference this template (e.g. in URLs, seeding calls). */
  id: string;
  title: string;
  description: string;
  theme: QuestTheme;
  nodes: QuestNodeTemplate[];
  edges: QuestEdgeTemplate[];
}

// ----------------------------------------------------------------------------
// Template: The Iron Runner Campaign (AGI / END)
// ----------------------------------------------------------------------------
const ironRunnerCampaign: QuestTemplate = {
  id: 'iron-runner-campaign',
  title: 'The Iron Runner Campaign',
  description:
    'A running progression from your first jog to a half-marathon finish line.',
  theme: 'fitness',
  nodes: [
    {
      localId: 'first-mile',
      title: 'First Mile',
      description: 'Complete a single continuous mile at any pace.',
      xpReward: 100,
      statCategory: 'AGI',
      targetMetric: 'Run 1 mile without stopping',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'five-k-finisher',
      title: '5K Finisher',
      description: 'Build on your base mileage to finish a full 5K.',
      xpReward: 200,
      statCategory: 'END',
      targetMetric: 'Run 5km without stopping',
      position: { x: 0, y: 150 },
    },
    {
      localId: 'tempo-training',
      title: 'Tempo Training',
      description: 'Introduce faster tempo runs to sharpen your pace.',
      xpReward: 150,
      statCategory: 'AGI',
      targetMetric: 'Complete 4 tempo runs at target pace',
      position: { x: 220, y: 150 },
    },
    {
      localId: 'ten-k-milestone',
      title: '10K Milestone',
      description: 'Double your distance and hold pace for a full 10K.',
      xpReward: 300,
      statCategory: 'END',
      targetMetric: 'Run 10km without stopping',
      position: { x: 0, y: 300 },
    },
    {
      localId: 'half-marathon-boss',
      title: 'Half-Marathon',
      description: 'The campaign finale: cross the line at 21.1km.',
      xpReward: 750,
      statCategory: 'END',
      targetMetric: 'Finish a half-marathon (21.1km)',
      isBossNode: true,
      position: { x: 110, y: 450 },
    },
  ],
  edges: [
    { from: 'first-mile', to: 'five-k-finisher' },
    { from: 'first-mile', to: 'tempo-training' },
    { from: 'five-k-finisher', to: 'ten-k-milestone' },
    { from: 'ten-k-milestone', to: 'half-marathon-boss' },
    { from: 'tempo-training', to: 'half-marathon-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: Scholar's Ascent (INT / WIS)
// ----------------------------------------------------------------------------
const scholarsAscent: QuestTemplate = {
  id: 'scholars-ascent',
  title: "Scholar's Ascent",
  description: 'A deep-work and reading progression for building real expertise.',
  theme: 'academic',
  nodes: [
    {
      localId: 'daily-reading-habit',
      title: 'Daily Reading Habit',
      description: 'Establish a consistent daily reading block.',
      xpReward: 100,
      statCategory: 'WIS',
      targetMetric: 'Read for 20 minutes, 14 days in a row',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'first-book-finished',
      title: 'First Book Finished',
      description: 'Carry the habit through to a completed book.',
      xpReward: 150,
      statCategory: 'INT',
      targetMetric: 'Finish 1 non-fiction book',
      position: { x: 0, y: 150 },
    },
    {
      localId: 'notes-and-synthesis',
      title: 'Notes & Synthesis',
      description: 'Practice turning raw reading into structured notes.',
      xpReward: 150,
      statCategory: 'WIS',
      targetMetric: 'Write structured notes for 3 books',
      position: { x: 220, y: 150 },
    },
    {
      localId: 'deep-work-block',
      title: 'Deep Work Block',
      description: 'Protect a distraction-free block for focused study.',
      xpReward: 200,
      statCategory: 'INT',
      targetMetric: 'Complete 10 sessions of 90-minute deep work',
      position: { x: 0, y: 300 },
    },
    {
      localId: 'masters-thesis-boss',
      title: 'Field Mastery Project',
      description: 'Synthesize everything into one substantial capstone project.',
      xpReward: 800,
      statCategory: 'INT',
      targetMetric: 'Complete a capstone project or long-form essay',
      isBossNode: true,
      position: { x: 110, y: 450 },
    },
  ],
  edges: [
    { from: 'daily-reading-habit', to: 'first-book-finished' },
    { from: 'daily-reading-habit', to: 'notes-and-synthesis' },
    { from: 'first-book-finished', to: 'deep-work-block' },
    { from: 'deep-work-block', to: 'masters-thesis-boss' },
    { from: 'notes-and-synthesis', to: 'masters-thesis-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: Iron Body Protocol (STR / END)
// ----------------------------------------------------------------------------
const ironBodyProtocol: QuestTemplate = {
  id: 'iron-body-protocol',
  title: 'Iron Body Protocol',
  description: 'A strength-training progression from bodyweight basics to a full barbell lift.',
  theme: 'fitness',
  nodes: [
    {
      localId: 'form-check',
      title: 'Form Check',
      description: 'Master bodyweight squat, push-up, and hinge patterns.',
      xpReward: 100,
      statCategory: 'STR',
      targetMetric: 'Perform 3 lifting sessions with clean form',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'consistency-streak',
      title: 'Consistency Streak',
      description: 'Show up on a fixed training schedule for a full month.',
      xpReward: 150,
      statCategory: 'END',
      targetMetric: 'Train 3x/week for 4 consecutive weeks',
      position: { x: 220, y: 0 },
    },
    {
      localId: 'bodyweight-squat',
      title: 'Bodyweight Squat',
      description: 'Hit a barbell back squat equal to your bodyweight.',
      xpReward: 250,
      statCategory: 'STR',
      targetMetric: 'Squat 1x bodyweight for 1 rep',
      position: { x: 0, y: 150 },
    },
    {
      localId: 'deadlift-double-boss',
      title: 'Double Bodyweight Deadlift',
      description: 'The protocol finale: pull twice your bodyweight off the floor.',
      xpReward: 900,
      statCategory: 'STR',
      targetMetric: 'Deadlift 2x bodyweight for 1 rep',
      isBossNode: true,
      position: { x: 110, y: 300 },
    },
  ],
  edges: [
    { from: 'form-check', to: 'consistency-streak' },
    { from: 'form-check', to: 'bodyweight-squat' },
    { from: 'bodyweight-squat', to: 'deadlift-double-boss' },
    { from: 'consistency-streak', to: 'deadlift-double-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: The Silver Tongue Path (CHA)
// ----------------------------------------------------------------------------
const silverTonguePath: QuestTemplate = {
  id: 'silver-tongue-path',
  title: 'The Silver Tongue Path',
  description: 'Build real confidence and skill in public speaking and networking.',
  theme: 'social',
  nodes: [
    {
      localId: 'small-talk-reps',
      title: 'Small Talk Reps',
      description: 'Practice low-stakes conversations with strangers.',
      xpReward: 100,
      statCategory: 'CHA',
      targetMetric: 'Initiate 10 casual conversations',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'first-toast',
      title: 'First Toast',
      description: 'Speak in front of a small group without notes.',
      xpReward: 150,
      statCategory: 'CHA',
      targetMetric: 'Give a 2-minute unscripted toast or update',
      position: { x: 0, y: 150 },
    },
    {
      localId: 'networking-event',
      title: 'Networking Night',
      description: 'Attend an event and make lasting professional connections.',
      xpReward: 200,
      statCategory: 'CHA',
      targetMetric: 'Attend 1 networking event and follow up with 3 people',
      position: { x: 220, y: 150 },
    },
    {
      localId: 'keynote-boss',
      title: 'Keynote Speech',
      description: 'The finale: deliver a prepared talk to a real audience.',
      xpReward: 700,
      statCategory: 'CHA',
      targetMetric: 'Deliver a 15+ minute talk to an audience of 20+',
      isBossNode: true,
      position: { x: 110, y: 300 },
    },
  ],
  edges: [
    { from: 'small-talk-reps', to: 'first-toast' },
    { from: 'small-talk-reps', to: 'networking-event' },
    { from: 'first-toast', to: 'keynote-boss' },
    { from: 'networking-event', to: 'keynote-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: The Mindful Mind (WIS)
// ----------------------------------------------------------------------------
const theMindfulMind: QuestTemplate = {
  id: 'the-mindful-mind',
  title: 'The Mindful Mind',
  description: 'A meditation and self-reflection progression for lasting calm.',
  theme: 'mindfulness',
  nodes: [
    {
      localId: 'first-sit',
      title: 'First Sit',
      description: 'Complete your very first guided meditation.',
      xpReward: 75,
      statCategory: 'WIS',
      targetMetric: 'Complete 1 guided 10-minute session',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'seven-day-streak',
      title: '7-Day Streak',
      description: 'Meditate every day for a full week.',
      xpReward: 150,
      statCategory: 'WIS',
      targetMetric: 'Meditate 7 days in a row',
      position: { x: 0, y: 150 },
    },
    {
      localId: 'journaling-habit',
      title: 'Journaling Habit',
      description: 'Pair meditation with reflective journaling.',
      xpReward: 150,
      statCategory: 'WIS',
      targetMetric: 'Journal 3x/week for 4 weeks',
      position: { x: 220, y: 150 },
    },
    {
      localId: 'silent-retreat-boss',
      title: 'Silent Retreat',
      description: 'The capstone: a full day of silent, unguided practice.',
      xpReward: 600,
      statCategory: 'WIS',
      targetMetric: 'Complete a full day silent retreat',
      isBossNode: true,
      position: { x: 110, y: 300 },
    },
  ],
  edges: [
    { from: 'first-sit', to: 'seven-day-streak' },
    { from: 'first-sit', to: 'journaling-habit' },
    { from: 'seven-day-streak', to: 'silent-retreat-boss' },
    { from: 'journaling-habit', to: 'silent-retreat-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: The Builder's Guild (career / creative — mixed stats)
// ----------------------------------------------------------------------------
const buildersGuild: QuestTemplate = {
  id: 'builders-guild',
  title: "The Builder's Guild",
  description: 'Ship a real side project from idea to public launch.',
  theme: 'career',
  nodes: [
    {
      localId: 'idea-validated',
      title: 'Idea Validated',
      description: 'Talk to 5 potential users about the problem you want to solve.',
      xpReward: 100,
      statCategory: 'INT',
      targetMetric: 'Interview 5 potential users',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'first-prototype',
      title: 'First Prototype',
      description: 'Build a rough, functional prototype.',
      xpReward: 200,
      statCategory: 'INT',
      targetMetric: 'Ship a working prototype',
      position: { x: 0, y: 150 },
    },
    {
      localId: 'feedback-loop',
      title: 'Feedback Loop',
      description: 'Get the prototype in front of real users and iterate.',
      xpReward: 200,
      statCategory: 'CHA',
      targetMetric: 'Collect feedback from 10 users and ship 2 iterations',
      position: { x: 220, y: 150 },
    },
    {
      localId: 'public-launch-boss',
      title: 'Public Launch',
      description: 'The finale: launch publicly and land your first real users.',
      xpReward: 850,
      statCategory: 'CHA',
      targetMetric: 'Launch publicly and reach 100 users',
      isBossNode: true,
      position: { x: 110, y: 300 },
    },
  ],
  edges: [
    { from: 'idea-validated', to: 'first-prototype' },
    { from: 'first-prototype', to: 'feedback-loop' },
    { from: 'feedback-loop', to: 'public-launch-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: Acrobatics — Handstand & Backflip (AGI)
// ----------------------------------------------------------------------------
const acrobaticsMastery: QuestTemplate = {
  id: 'acrobatics-mastery',
  title: 'Acrobatics: Handstand & Backflip',
  description: 'Go from a wall-assisted handstand to landing a solo standing backflip.',
  theme: 'fitness',
  nodes: [
    {
      localId: 'wall-handstand',
      title: 'Wall Handstand Hold',
      description: 'Build the shoulder strength and balance basics against a wall.',
      xpReward: 100,
      statCategory: 'AGI',
      targetMetric: 'Hold a wall-assisted handstand for 30 seconds',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'freestanding-handstand',
      title: 'Freestanding Handstand',
      description: 'Take the wall away and find your balance point.',
      xpReward: 250,
      statCategory: 'AGI',
      targetMetric: 'Hold an unsupported handstand for 10 seconds',
      position: { x: -110, y: 150 },
    },
    {
      localId: 'standing-backtuck-prep',
      title: 'Back Tuck Prep',
      description: 'Learn the rotation and landing mechanics on a soft surface first.',
      xpReward: 200,
      statCategory: 'AGI',
      targetMetric: 'Complete 10 back rolls and jump-backs on a mat or trampoline',
      position: { x: 110, y: 150 },
    },
    {
      localId: 'spotted-backflip',
      title: 'Spotted Backflip',
      description: 'Land the full rotation with a spotter guiding you.',
      xpReward: 300,
      statCategory: 'AGI',
      targetMetric: 'Land a standing backflip with a spotter, 3 times in a row',
      position: { x: 110, y: 300 },
    },
    {
      localId: 'backflip-boss',
      title: 'Solo Standing Backflip',
      description: 'The finale: no wall, no spotter, no mat — just you and flat ground.',
      xpReward: 800,
      statCategory: 'AGI',
      targetMetric: 'Land a solo standing backflip on flat ground',
      isBossNode: true,
      position: { x: 0, y: 450 },
    },
  ],
  edges: [
    { from: 'wall-handstand', to: 'freestanding-handstand' },
    { from: 'wall-handstand', to: 'standing-backtuck-prep' },
    { from: 'freestanding-handstand', to: 'backflip-boss' },
    { from: 'standing-backtuck-prep', to: 'spotted-backflip' },
    { from: 'spotted-backflip', to: 'backflip-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: Calisthenics Ascension — Pull-Ups to Muscle-Ups (STR)
// ----------------------------------------------------------------------------
const calisthenicsAscension: QuestTemplate = {
  id: 'calisthenics-ascension',
  title: 'Calisthenics Ascension',
  description: 'Build from a dead hang all the way up to a clean bar muscle-up.',
  theme: 'fitness',
  nodes: [
    {
      localId: 'dead-hang',
      title: 'Dead Hang',
      description: 'Build grip and shoulder stability before pulling any weight up.',
      xpReward: 75,
      statCategory: 'STR',
      targetMetric: 'Hold a dead hang on the bar for 30 seconds',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'first-pull-up',
      title: 'First Pull-Up',
      description: 'The first rep is the hardest — get one clean strict pull-up.',
      xpReward: 150,
      statCategory: 'STR',
      targetMetric: 'Complete 1 strict pull-up with full range of motion',
      position: { x: 0, y: 150 },
    },
    {
      localId: 'ten-pull-ups',
      title: '10 Pull-Ups',
      description: 'Build volume and endurance in the movement pattern.',
      xpReward: 250,
      statCategory: 'STR',
      targetMetric: 'Complete 10 consecutive strict pull-ups',
      position: { x: -110, y: 300 },
    },
    {
      localId: 'explosive-pull-ups',
      title: 'Explosive Pull-Ups',
      description: 'Add power — you need to clear the bar with your chest to transition later.',
      xpReward: 250,
      statCategory: 'STR',
      targetMetric: 'Complete 5 chest-to-bar pull-ups',
      position: { x: 110, y: 300 },
    },
    {
      localId: 'muscle-up-boss',
      title: 'Muscle-Up',
      description: 'The finale: pull, transition, and push all in one fluid rep.',
      xpReward: 900,
      statCategory: 'STR',
      targetMetric: 'Complete 1 clean bar muscle-up',
      isBossNode: true,
      position: { x: 0, y: 450 },
    },
  ],
  edges: [
    { from: 'dead-hang', to: 'first-pull-up' },
    { from: 'first-pull-up', to: 'ten-pull-ups' },
    { from: 'first-pull-up', to: 'explosive-pull-ups' },
    { from: 'ten-pull-ups', to: 'muscle-up-boss' },
    { from: 'explosive-pull-ups', to: 'muscle-up-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: The Guitarist's Path (INT / AGI / CHA)
// ----------------------------------------------------------------------------
const guitaristsPath: QuestTemplate = {
  id: 'guitarists-path',
  title: "The Guitarist's Path",
  description: 'From your first open chords to performing live in front of an audience.',
  theme: 'creative',
  nodes: [
    {
      localId: 'first-chords',
      title: 'First Chords',
      description: 'Learn the handful of chords that unlock hundreds of songs.',
      xpReward: 100,
      statCategory: 'INT',
      targetMetric: 'Cleanly switch between G, C, D, and Em',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'first-song',
      title: 'First Song',
      description: 'Put the chords to work on a real song, start to finish.',
      xpReward: 150,
      statCategory: 'INT',
      targetMetric: 'Play a full song at tempo without stopping',
      position: { x: -110, y: 150 },
    },
    {
      localId: 'barre-chords',
      title: 'Barre Chords',
      description: 'The classic wall for beginners — full-strength finger strength and technique.',
      xpReward: 200,
      statCategory: 'AGI',
      targetMetric: 'Play a clean F barre chord across all six strings',
      position: { x: 110, y: 150 },
    },
    {
      localId: 'improvisation',
      title: 'Improvisation Basics',
      description: 'Move from playing what\u2019s written to playing what you hear.',
      xpReward: 250,
      statCategory: 'WIS',
      targetMetric: 'Improvise a 30-second solo over a backing track using the pentatonic scale',
      position: { x: 110, y: 300 },
    },
    {
      localId: 'live-performance-boss',
      title: 'Live Performance',
      description: 'The finale: take it out of the bedroom and onto a stage.',
      xpReward: 750,
      statCategory: 'CHA',
      targetMetric: 'Perform a song live in front of an audience',
      isBossNode: true,
      position: { x: 0, y: 450 },
    },
  ],
  edges: [
    { from: 'first-chords', to: 'first-song' },
    { from: 'first-chords', to: 'barre-chords' },
    { from: 'first-song', to: 'live-performance-boss' },
    { from: 'barre-chords', to: 'improvisation' },
    { from: 'improvisation', to: 'live-performance-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: The Pianist's Path (AGI / INT / WIS / CHA)
// ----------------------------------------------------------------------------
const pianistsPath: QuestTemplate = {
  id: 'pianists-path',
  title: "The Pianist's Path",
  description: 'From basic hand independence to performing a memorized piece at a recital.',
  theme: 'creative',
  nodes: [
    {
      localId: 'hand-independence',
      title: 'Hand Independence',
      description: 'Train each hand to do something different at the same time.',
      xpReward: 100,
      statCategory: 'AGI',
      targetMetric: 'Play a simple piece with a different rhythm in each hand',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'first-piece',
      title: 'First Piece',
      description: 'Learn a complete beginner piece well enough to play it from memory.',
      xpReward: 150,
      statCategory: 'INT',
      targetMetric: 'Perform a beginner piece entirely from memory',
      position: { x: -110, y: 150 },
    },
    {
      localId: 'scales-and-arpeggios',
      title: 'Scales & Arpeggios',
      description: 'The unglamorous foundation that makes everything else easier.',
      xpReward: 200,
      statCategory: 'WIS',
      targetMetric: 'Play all 12 major scales and arpeggios at a steady tempo',
      position: { x: 110, y: 150 },
    },
    {
      localId: 'sight-reading',
      title: 'Sight Reading',
      description: 'Read music you have never seen before and play it in real time.',
      xpReward: 250,
      statCategory: 'INT',
      targetMetric: 'Sight-read a new piece of intermediate difficulty',
      position: { x: 110, y: 300 },
    },
    {
      localId: 'recital-boss',
      title: 'Recital Performance',
      description: 'The finale: perform from memory, in front of other people, no do-overs.',
      xpReward: 750,
      statCategory: 'CHA',
      targetMetric: 'Perform a piece from memory at a recital or in front of others',
      isBossNode: true,
      position: { x: 0, y: 450 },
    },
  ],
  edges: [
    { from: 'hand-independence', to: 'first-piece' },
    { from: 'hand-independence', to: 'scales-and-arpeggios' },
    { from: 'first-piece', to: 'recital-boss' },
    { from: 'scales-and-arpeggios', to: 'sight-reading' },
    { from: 'sight-reading', to: 'recital-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Template: The Drummer's Path (AGI / END / CHA)
// ----------------------------------------------------------------------------
const drummersPath: QuestTemplate = {
  id: 'drummers-path',
  title: "The Drummer's Path",
  description: 'From a steady basic beat to playing a live set with a full band.',
  theme: 'creative',
  nodes: [
    {
      localId: 'basic-rhythm',
      title: 'Basic Rock Beat',
      description: 'The foundation groove nearly every song is built on.',
      xpReward: 100,
      statCategory: 'AGI',
      targetMetric: 'Play a steady basic rock beat for 2 minutes without drifting tempo',
      position: { x: 0, y: 0 },
    },
    {
      localId: 'rudiments',
      title: 'Stick Control Rudiments',
      description: 'The vocabulary of drumming — build it into muscle memory.',
      xpReward: 150,
      statCategory: 'AGI',
      targetMetric: 'Master 5 basic rudiments (single stroke, double stroke, paradiddle, etc.)',
      position: { x: -110, y: 150 },
    },
    {
      localId: 'fills-and-transitions',
      title: 'Fills & Transitions',
      description: 'Learn to bridge sections of a song without losing the groove.',
      xpReward: 200,
      statCategory: 'AGI',
      targetMetric: 'Improvise fills between sections of a song, 4 songs in a row',
      position: { x: 110, y: 150 },
    },
    {
      localId: 'playing-with-a-band',
      title: 'Playing With Others',
      description: 'Everything changes when you have to lock in with other musicians.',
      xpReward: 250,
      statCategory: 'END',
      targetMetric: 'Play a full song with a band or backing track without losing time',
      position: { x: 0, y: 300 },
    },
    {
      localId: 'live-show-boss',
      title: 'Live Show',
      description: 'The finale: a real set, a real audience, no clicking pause.',
      xpReward: 750,
      statCategory: 'CHA',
      targetMetric: 'Perform a live set with a band',
      isBossNode: true,
      position: { x: 0, y: 450 },
    },
  ],
  edges: [
    { from: 'basic-rhythm', to: 'rudiments' },
    { from: 'basic-rhythm', to: 'fills-and-transitions' },
    { from: 'rudiments', to: 'playing-with-a-band' },
    { from: 'fills-and-transitions', to: 'playing-with-a-band' },
    { from: 'playing-with-a-band', to: 'live-show-boss' },
  ],
};

// ----------------------------------------------------------------------------
// Registry — add new templates to this array and they're instantly seedable.
// ----------------------------------------------------------------------------
export const QUEST_TEMPLATES: QuestTemplate[] = [
  ironRunnerCampaign,
  scholarsAscent,
  ironBodyProtocol,
  silverTonguePath,
  theMindfulMind,
  buildersGuild,
  acrobaticsMastery,
  calisthenicsAscension,
  guitaristsPath,
  pianistsPath,
  drummersPath,
];

/** Look up a single template by its `id`. Returns `undefined` if not found. */
export function getQuestTemplateById(templateId: string): QuestTemplate | undefined {
  return QUEST_TEMPLATES.find((t) => t.id === templateId);
}

/** Lightweight metadata list — handy for a "choose your quest" gallery UI. */
export function listQuestTemplateSummaries() {
  return QUEST_TEMPLATES.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    theme: t.theme,
    nodeCount: t.nodes.length,
  }));
}
