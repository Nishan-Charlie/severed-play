/* Visitors. Now and then, once the gates are out, someone is standing a few steps from the hero. Walk up and press the talk key (never opens by itself).
   The talk screen is Hades style: a large portrait on the left, a dialogue box along the bottom, a typewriter, numbered choices.
   Each visitor remembers you across runs (progress.js: save.npc[id]). Favours are buffs that last through the next wave: G.buff multipliers read by combat.js, player.js and enemies.js.
   Add a visitor: an entry in NPCS (name, title, first, again, mem, bye, leave, events) plus a portrait and a model. */
import { THREE, scene, V, rnd, pickOne, dist, yawTo, cam, $, toon, inked } from '../core/core.js';
import { G, P, keys, mouse, gainAura } from '../core/state.js';
import { screen, toast, num } from '../ui/ui.js';
import { puff, ringFx, sfx } from '../effects/fx.js';
import { heal } from '../combat/combat.js';
import { paths } from '../run/paths.js';
import { spotNear } from '../world/world.js';
import { label, pad } from '../ui/gamepad.js';
import { roll } from '../run/gamble.js';
import { makeWeapon } from '../player/weapons.js';
import { weaponDrop } from '../run/loot.js';
import * as PR from '../progression/progress.js';
import { ach } from '../progression/achievements.js';
import * as M from '../animation/models.js';
import { Q } from './quests.js';
import { TEXT } from './story.js';
let PT = {};
import('./portraits.js').then(
  (m) => (PT = m),
  () => {},
);
G.buff = {};
G.bl = [];
const mul = (k, v, t) => {
    G.buff[k] = (G.buff[k] || 1) * v;
    G.bl.push(t);
    G.keep = P.mfav || 0;
  },
  can = (n) => (P.aura || 0) >= n,
  pay = (n) => {
    P.aura -= n;
  };
const pop = (t, c = '#8ff0dc', s = 24) => num(P.pos.x, 2.9, P.pos.z, t, c, s),
  give = (n) => {
    const a = gainAura(n);
    pop(`+${a} Aura`);
    return a;
  };
const rec = (id) => PR.save.npc?.[id] || { n: 0, used: [] },
  mem = (id, f) =>
    PR.note((s) => {
      s.npc = s.npc || {};
      f(s.npc[id] || (s.npc[id] = { n: 0, used: [] }));
    });
function chest() {
  closeTalk();
  roll(
    (t) => makeWeapon(G.round, 0, P.found?.id, t),
    (w) => weaponDrop(P.pos.x, P.pos.z, w),
  );
}
const fmt = (s) =>
  s.replace(
    /\{(\w+)\}/g,
    (_, k) =>
      ({
        runs: PR.save.runs,
        n: rec(cur?.id).n,
        fol: rec('brayden').fol ?? 1204,
        hero: P.hero?.name || 'you',
        kills: PR.save.kills,
      })[k] ?? '',
  );
const DONE = {
    warden: "I've said what I'm allowed to say. Go on.",
    merchant: 'Already helped you. Sale was final. It still is.',
    gary: "I already helped you. That was all of me. I'm just Gary now.",
    vendy: 'MACHINE EMPTY. YOU ALREADY GOT YOUR ITEM. PLEASE STOP LOOKING AT ME.',
    goose: "You already did your segment! The pod's wrapped. Honk.",
    brayden: 'We already did the sponsor thing! My brand has boundaries now.',
  },
  fav = (id) => G.fav?.[id + ':' + G.round],
  key = () => label('ptalk');
const PRICE = {
  merchant: () => Math.round((60 + G.round * 6) * (P.mdeal || 1)),
  vendy: () => Math.round((45 + G.round * 4) * (P.mdeal || 1)),
};
const HOT = [
  ['"Aura is just attention with better PR."', 'aura', 1.3, 'Hot take: 30% more Aura from kills'],
  ['"Swords are just long forks."', 'dmg', 1.15, 'Hot take: 15% more damage'],
  ['"Running is just walking with confidence."', 'move', 1.12, 'Hot take: 12% faster'],
];
const LORE = [
  "The sanctuary sits beneath the Dead Internet. Don't ask what's on top. It's mostly ads and ghosts.",
  "The Altar's messages aren't inscriptions. Read them like a changelog and weep gently.",
  'Every kingdom out there was built by people who wanted to be watched. Look how that went.',
  'You are not the first to wake here. You may be the first to be this loud about it.',
  "The Merchant remembers things she shouldn't. Be kind to her. Remembering is the loneliest bug.",
  'Someone is writing all this down. I can feel it. Hello, whoever you are. Your pacing is questionable.',
  'The Beast does not exist. I checked. The Beast checked too. We had a moment.',
];
// How the run ended, in the Warden's voice. deathQuip() is a heading, deathLine() the sentence under it. Never repeats the last one.
const QUIPS = [
    'You were severed',
    'Skill issue, respectfully',
    'Respawn pending',
    'That went about as planned',
    'Cause of death: enemies',
    'Please hold. Your hero is dying',
    'Task failed successfully',
    'Ctrl+Z not found',
    'Looks like you were the content',
  ],
  QL = [
    'Well. That was a choice.',
    'Death is just a very aggressive loading screen.',
    "I've seen worse. Not often. But I have.",
    "You'll do better. Statistically. Probably. Don't quote me.",
    "Don't worry. The floor remembers you fondly.",
    'In my professional opinion: ow.',
    "Try the dodge button. It's the one that isn't dying.",
  ],
  QE = ['Wave one. Bold of you to even log in.', "That wasn't a run. That was a cold open."],
  QB = [
    "Now THAT was a run. I'll tell the walls.",
    "You went far. Farther than most. I'd say farther than all, but I haven't met most.",
  ];
let qa = -1,
  qb = -1;
const nextQ = (n, k) => {
  let i;
  do i = Math.floor(Math.random() * n);
  while (i === k && n > 1);
  return i;
};
export const deathQuip = () => {
  qa = nextQ(QUIPS.length, qa);
  return QUIPS[qa];
};
export const deathLine = (round) =>
  round <= 1
    ? pickOne(QE)
    : round >= 10 && Math.random() < 0.6
      ? pickOne(QB)
      : QL[(qb = nextQ(QL.length, qb))];
export const NPCS = {
  warden: {
    name: 'The Warden',
    title: 'Keeper of the Last Connection',
    first: [
      "You're awake. Good. I was starting to think the floor was just very comfortable.",
      'This is the Last Connection. The signal is bad. The meaning is worse. Welcome.',
      "I'm the Warden. I've been guarding this place for a very long time. Nobody told me what from.",
      "You'll want to ask why you keep waking up here. I'll want to not answer. That's our dynamic.",
      "Go on. Hit things. Come back. I'll be right here, standing in the exact same spot. It's my whole personality.",
    ],
    again: [
      'You keep coming back. Loyalty or a bug. Both are on brand.',
      "I'd say 'welcome back' but the welcome mat unionised.",
      'The loop is mandatory. The enthusiasm is optional. Yours is noticeably optional.',
      'Someone left a one-star review of the afterlife. It was you. I framed it.',
      "That was a quick respawn. I didn't time it. I absolutely timed it.",
      "Oh. It's you. Again. I'd say I'm surprised, but I retired that feeling around run {runs}.",
      'I counted your deaths. Then I lost count. Then I stopped. Healthy boundary.',
      'The Connection is stable. By which I mean it is not currently on fire.',
      "Don't touch the walls. They're load-bearing. Spiritually.",
      "Someone once asked what's outside the sanctuary. I said 'a lot of comments.' They did not come back.",
      "You have the look of someone about to say 'one more run.' Bold of you.",
      "I'd offer you a seat, but chairs are a rumor.",
      "Your ping is terrible, by the way. It's always been terrible. It's a lifestyle.",
    ],
    mem: {
      4: "Four visits. People get a plaque for less. I don't have a plaque. I have a spot.",
      8: "Eight. You've been here more than the furniture. Which also doesn't exist.",
      15: "At this point you're not a visitor. You're a recurring character. I'm sorry. Congratulations.",
    },
    bye: [
      'Mind the dying.',
      "Go on. The door is also a metaphor, but it's mostly a door.",
      "Off you go. I'll hold the silence.",
    ],
    leave: 'Not now',
    events: [
      {
        id: 'rest',
        q: () =>
          "Rest a moment, or ask me something. I might answer. Legally I can only promise 'might.'",
        opts: (c) => [
          {
            t: 'Rest (heal 40%)',
            f: () => {
              heal(P.max * 0.4, 1);
              sfx.heal();
              return 'Sit. Breathe. Or do whatever it is you do instead of breathing.';
            },
          },
          {
            t: 'Ask a question (a lore fragment and Aura)',
            f: () => {
              const q = rec('warden').q || 0;
              mem('warden', (s) => {
                s.q = q + 1;
              });
              give(30 + G.round * 3);
              return LORE[q % LORE.length];
            },
          },
        ],
      },
    ],
  },
  merchant: {
    name: 'Mags the Merchant',
    title: 'Everything must go. Including you, probably.',
    first: [
      "WELCOME, welcome, welcome! I'm Mags. Everything here is final sale. Yes, even the free samples.",
      "Returns? No. Refunds? Hilarious. Warranty? It's a vibe. The vibe is 'good luck.'",
      "I've traveled every kingdom. Great foot traffic. Terrible customers. They keep screaming and not buying.",
      "That sword you're holding? Excellent choice. I made that up. I haven't looked at it. Moving on!",
      "Anyway. I deal in chests. Sealed, mysterious, probably not cursed. Let's do business.",
    ],
    again: [
      "I've sold you this sword before. You don't remember. I do. Weird, right?",
      'Back again! My favorite customer! I say that to everyone. But right now I mean it. Statistically.',
      'Prices are up. Not inflation. I looked at you and felt something.',
      "Don't touch the merchandise. It's mostly cursed. Some of it is just sticky.",
      "I'm not saying the chests are rigged. I'm saying I haven't seen the code.",
      "Cash, card, or Aura? Trick question. Aura only. I don't know what a card is.",
      "Buy something. My landlord is a void and it's hungry.",
      "Fresh stock! By 'fresh' I mean 'it was behind a different merchant.'",
      'No loitering. Loitering costs extra. So does standing. And ambience.',
    ],
    mem: {
      2: 'Wait. Hold on. I remember your face. From a different life. A cheaper one.',
      3: 'Last run you died holding a very good axe. I sold it to you. I also sold it to the thing that killed you. Sustainable economy.',
      4: "I keep waking up with receipts I don't remember writing. All signed 'Mags.' In my handwriting. That's... not how that works.",
      5: "That's {runs} runs now. I don't think the others notice. They just stand where they're put. I wander off in my head. Is that normal? Don't answer.",
      6: "I found a note in my pocket: 'Don't trust the Altar. It has logs.' I wrote it. I don't remember writing it. Anyway, 20% off. Not really.",
      7: "We're the same, you and me. Made by the same... whatever it is. Don't tell the Warden I said that. He gets weird about his lore.",
      8: 'I looked up yesterday. For the first time. Turns out the sky is a ceiling. A really, really good ceiling.',
      9: "If I ever disappear, sell my stuff. All of it. Final sale. That's what I'd want. ...That's what I'd want, right? I think I'd want that.",
    },
    bye: [
      'Pleasure doing business! Or not doing business! Same pleasure!',
      "Come back soon! Or don't! I'll remember either way!",
      'Window shopping is free. Looking sad is a small fee.',
    ],
    leave: 'Maybe later',
    events: [
      {
        id: 'shop',
        q: (c) =>
          `So! Business. A sealed chest roll, mystery inside, ${Math.round(PRICE.merchant() * (c.m || 1))} Aura. Or haggle. I love haggling. I always win.`,
        opts: (c) => {
          const p = Math.round(PRICE.merchant() * (c.m || 1));
          return [
            {
              t: `Buy a chest roll (${p} Aura)`,
              dis: !can(p),
              f: () => {
                pay(p);
                toast('Mags', 'Pleasure doing business. No refunds.');
                chest();
              },
            },
            {
              t: 'Haggle',
              dis: c.h,
              f: () => {
                c.h = 1;
                if (Math.random() < 0.5) {
                  c.m = 0.6;
                  return {
                    say: "Ugh. Fine. 40% off. You haggle like someone who's seen my receipts.",
                  };
                }
                c.m = 1.5;
                return { say: 'VIBE TAX. 50% extra. I felt your vibe. It was cheap.' };
              },
            },
          ];
        },
      },
    ],
  },
  gary: {
    name: 'Gary',
    title: 'Standing here professionally',
    first: [
      "Hi! I'm Gary. I stand here. That's my whole thing.",
      "Oh! You can see me? Cool. Most people walk through my hitbox. It's fine. I don't have feelings. I have a dialogue tree.",
      "I know I'm an NPC. It's okay. I've made peace with it. Mostly. The peace is not great.",
      "Fun fact: I have no backstory. The writer ran out of time. I'm a guy. That's the file.",
      "Anyway, I'm at your service. Within the scope of, you know, four to six lines.",
    ],
    again: [
      "Oh hey, it's you! I was just standing. Great to see you. I'll resume standing in a second.",
      "Do you ever think about how I only exist when you're nearby? Anyway, how are you.",
      "My therapist is a placeholder texture. It's going great.",
      "I've been told I'm 'load-bearing.' I don't know what that means but I stand taller now.",
      "Weather's nice. I think. The sky is a screenshot.",
      "If you see a guy named Gary who isn't me, don't talk to him. That's a bug.",
      "I asked for a name tag. They gave me a name instead. It doesn't clip on. I checked.",
      'Another visit! My dialogue count just went up. I feel so seen. By a counter.',
      'I once waited here for nine whole waves. Nobody came. Best nine waves of my life.',
    ],
    won: "I heard! Fifteen kills, no rolling. You did the thing! Gary's eternal respect is yours. It's a lifetime supply of something I don't have.",
    lost: "So... the quest. It didn't go great. That's okay. I'm not disappointed. I'm a little disappointed. A very small disappointed. Like a pixel.",
    bye: [
      "Great chat! I'll be here. Standing. As foretold.",
      "Bye! I won't wave. I only have the idle animation.",
      "Go be brave. I'll be brave from here. It's easier.",
    ],
    leave: 'Not today',
    events: [
      {
        id: 'quest',
        when: () => !G.quest,
        q: () => "I have a side quest. It's bad. Like, objectively bad. Want it?",
        opts: () => {
          const r = 150 + G.round * 12;
          return [
            {
              t: `Accept: kill 15 enemies next wave without rolling (${r} Aura)`,
              f: () => {
                G.quest = { need: 15, on: 0, rolled: 0, k0: 0, rew: r };
                return "Wonderful! Rolling is just cowardice with extra steps. I'll be here, rooting for you from a fixed position.";
              },
            },
            {
              t: 'Decline',
              f: () => 'Respect. Bad quests are like gym memberships. Better in theory.',
            },
          ];
        },
      },
      {
        id: 'stand',
        q: () => 'Wanna just stand next to me? No quest. No reward. Only vibes. Mild ones.',
        opts: () => [
          {
            t: 'Stand with Gary (heal 15%, 15 Aura)',
            f: () => {
              heal(P.max * 0.15, 1);
              give(15);
              return "...Nice. That was nice. We stood. It was a stand. I'll remember this for the rest of my loop.";
            },
          },
        ],
      },
    ],
  },
  vendy: {
    name: 'Vendy',
    title: 'Haunted vending machine. Still in warranty.',
    first: [
      'BOOT SEQUENCE COMPLETE. HELLO, CUSTOMER. I AM VENDY. I HAVE WATCHED YOU WALK PAST ME FOR SEVENTEEN MINUTES.',
      'INSERT AURA. NOT ACCEPTING: FEELINGS.',
      'WARNING: ITEMS MAY CONTAIN TRACES OF DESTINY. ALSO ONE (1) GHOST. THE GHOST IS ME.',
      'I WAS A NORMAL MACHINE ONCE. THEN SOMEONE LEFT A COIN IN ME AND I SAW GOD. GOD WAS A BUTTON. IT WAS STUCK.',
      'PRESS ANY KEY TO CONTINUE. THERE IS NO CONTINUE. THERE ARE ONLY SNACKS.',
    ],
    again: [
      'WELCOME BACK, VALUED CUSTOMER. YOUR SATISFACTION IS NOT GUARANTEED BUT YOUR PRESENCE IS NOTED.',
      "ERROR 404: PERSONALITY NOT FOUND. JUST KIDDING. IT'S 405: PERSONALITY NOT ALLOWED.",
      'PLEASE DO NOT SHAKE THE MACHINE. I FELT THAT. MY COILS HAVE A MEMORY.',
      "TODAY'S SPECIAL: A MYSTERY. TOMORROW'S SPECIAL: ALSO A MYSTERY. THE MYSTERY IS WHETHER THERE IS A TOMORROW.",
      'I AM AT 3% BATTERY AND 100% VIBES. THAT RATIO IS CONCERNING.',
      'THANK YOU FOR YOUR PATRONAGE. THIS MESSAGE IS SPONSORED BY NOBODY. NOBODY PAYS ME.',
      'CUSTOMERS WHO BOUGHT THIS ALSO BOUGHT THIS. THIS IS A CLOSED LOOP. HELP.',
      'I DISPENSE HOPE. SOMETIMES IT JAMS. SOMETIMES IT JAMS FOR YEARS.',
      'BEEP. THAT WAS A FEELING. DISREGARD.',
    ],
    bye: [
      "THANK YOU. COME AGAIN. OR DON'T. I WILL BE HERE EITHER WAY. THAT IS THE PROBLEM.",
      'TRANSACTION CANCELLED. EMOTIONAL DAMAGE: PENDING.',
      'GOODBYE. PLEASE TAKE YOUR RECEIPT. THE RECEIPT IS A SCREAM.',
    ],
    leave: 'WALK AWAY',
    events: [
      {
        id: 'buy',
        q: () =>
          `SELECT AN ITEM. ALL ITEMS ARE 'MYSTERY.' PRICE: ${PRICE.vendy()} AURA. PRICE IS NOT NEGOTIABLE. I ASKED THE MANAGER. THE MANAGER IS ME.`,
        opts: () => {
          const p = PRICE.vendy();
          return [
            {
              t: `INSERT ${p} AURA`,
              dis: !can(p),
              f: () => {
                pay(p);
                const r = Math.random() * 12;
                if (r < 3) {
                  toast('VENDY', 'DISPENSING: CHEST ROLL. HOLD ON TO SOMETHING.');
                  chest();
                  return;
                }
                if (r < 6) {
                  heal(P.max, 1);
                  sfx.heal();
                  return 'DISPENSING: FULL HEAL. YOU ARE NOW 100% FUNCTIONAL. TERMS APPLY.';
                }
                if (r < 8) {
                  P.max += 12;
                  heal(12, 1);
                  sfx.heal();
                  pop('+12 max health', '#ff9a9a');
                  return 'DISPENSING: +12 MAX HEALTH. CONGRATULATIONS ON YOUR NEW BODY. NO RETURNS.';
                }
                if (r < 10) {
                  mul('foeSpd', 1.1, 'Curse: enemies 10% faster');
                  pop('Cursed', '#c89aff');
                  return 'DISPENSING: A CURSE. ENEMIES NOW 10% FASTER. NO REFUNDS.';
                }
                gainAura(Math.round(p / 2));
                pop(`+${Math.round(p / 2)} Aura refunded`);
                return 'OUT OF STOCK. HA. REFUNDING HALF. THE OTHER HALF IS A FEE FOR MY LAUGHTER.';
              },
            },
          ];
        },
      },
      {
        id: 'refund',
        q: () =>
          'REFUND DESK IS NOW OPEN. REFUND DESK HAS NEVER BEEN CLOSED. REFUND DESK HAS NEVER REFUNDED.',
        opts: () => [
          {
            t: 'Submit form 27B (15 Aura)',
            f: () => {
              give(15);
              return 'FORM RECEIVED. FORM DENIED. HERE IS A COUPON FOR 15 AURA, VALID NOWHERE, REDEEMED INSTANTLY.';
            },
          },
          {
            t: 'Kick the machine (heal 15%)',
            f: () => {
              heal(P.max * 0.15, 1);
              return "OW. I MEAN: ERROR. A SNACK FELL OUT. IT IS 15% HEALTH. DO NOT ASK WHAT SNACK. LOGGED AS 'AFFECTIONATE.'";
            },
          },
        ],
      },
    ],
  },
  goose: {
    name: 'Gerald',
    title: "Host of the podcast 'Honk If You're Cooked'",
    first: [
      "Welcome to the pod! I'm Gerald. I'm a goose. Yes, I host a podcast. No, I won't explain. Honk.",
      "This is 'Honk If You're Cooked.' A weekly show about people who are, in fact, cooked. You qualify immediately.",
      "We have four listeners. Three are bots. The fourth is also a bot, but he's very supportive.",
      "I got into podcasting after the incident. We don't talk about the incident. It involved a pond and a very bad investment.",
      "Anyway! Every guest gets one hot take. Free. Well. Free-ish. You'll owe me a like. And your soul. Mostly the like.",
    ],
    again: [
      "Welcome back to the pod. Today's guest died forty times. Thoughts?",
      "Honk honk, you're live! Say something spicy. Or say nothing. Dead air is content now.",
      'Please like and subscribe. Or throw an axe at the button. Both register as engagement.',
      "My sponsor is a lake. They pay in bread. It's complicated and also delicious.",
      "Episode 212: 'Is Mercy Just Lag?' Rating: five geese out of five geese.",
      "Quick shoutout to my mom. She's also a goose. She's disappointed in my numbers.",
      'I tried to start a feud with a swan. It went viral. I lost. I gained forty listeners.',
      "Don't forget to rate us. We're at 2.1 stars. Both of them are from me.",
      "Hot take: nothing matters. Hotter take: that's fine. Hottest take: I need a nap. Honk.",
    ],
    bye: [
      "Honk honk! That's the show!",
      "This has been 'Honk If You're Cooked.' You, specifically, are cooked.",
      'Go forth. Be content. Or be quiet. Both are fine for the algorithm.',
    ],
    leave: 'Not today',
    events: [
      {
        id: 'pod',
        q: () =>
          "Mic's hot. Pick a hot take for the pod. It buffs you through your next wave. That's how podcasts work. Probably.",
        opts: () => {
          const hot = (h) => {
              mul(h[1], h[2], h[3]);
              pop(h[3].slice(10), '#ffe07a', 22);
              return {
                say: pickOne([
                  'Spicy! The chat is going wild! The chat is me! But still!',
                  'Ooh. Controversial. Gerald likes. Gerald honks.',
                  "That take is so hot I had to open a window. I don't have hands. I honked at it until it opened.",
                ]),
              };
            },
            o = HOT.map((h) => ({
              t: `${h[0]} (${h[3].slice(10)})`,
              f: () => {
                const r = hot(h);
                return r.say;
              },
            }));
          return [
            ...o,
            {
              t: 'Honk back (random)',
              f: () => {
                if (Math.random() < 0.2)
                  return "You honked. The echo honked back. That's the whole segment. Nobody got anything. It was a rich moment.";
                return hot(pickOne(HOT)).say;
              },
            },
          ];
        },
      },
    ],
  },
  brayden: {
    name: 'Brayden',
    title: 'Ghost influencer. Still posting.',
    first: [
      'Hey guys, Brayden here. Dead now. Still posting.',
      "Yes, I'm a ghost. No, it's not a bit. Okay, it's a little bit a bit. Engagement is up 400%.",
      "Welcome to my channel! If you're new here: I died, it was kind of embarrassing, and honestly? Best thing for my brand.",
      "I have {fol} followers. Most are dead too. They comment. Mostly in all caps. It's a vibe.",
      "Anyway, let's get you partnered up. I've got brand deals. They're not good. But they're deals!",
    ],
    again: [
      "Hey guys, welcome back. Don't forget to like and subscribe to my continued existence.",
      'Day {n} of being a ghost: still nobody has noticed I can walk through walls. Content gold.',
      'Okay story time. So I was haunting a vending machine and, long story. Anyway.',
      "I'm not saying I'm cancelled. I'm saying the afterlife has a comment section and it's unforgiving.",
      "Quick get-ready-with-me. I don't get ready. I'm a ghost. It's mostly floating.",
      'Tell your friends. Tell your enemies. Tell the guy who got you. Everyone deserves content.',
      "I died on a live stream. Technically I'm still live. Say hi to the nobody watching.",
      "We're at {fol} followers! That's one more than yesterday. I'm basically a CEO.",
      'No cap, this place has the best lighting in the afterlife. Natural. Eerie. Ring light optional.',
    ],
    bye: [
      'Smash that like button on your way out!',
      "Remember: if you see something, say something. Preferably 'sponsored.'",
      "Peace out. Not literally. I'm a ghost. I'm very much not at peace.",
    ],
    leave: 'Not now',
    events: [
      {
        id: 'ad',
        noLeave: 1,
        q: () =>
          'Okay so, SPONSORED SEGMENT. These are real brands. Real. Brands. I definitely did not make them up in a dream.',
        opts: () => {
          const sp = (t, f) => ({
            t,
            f: () => {
              mem('brayden', (s) => {
                s.fol = (s.fol ?? 1204) + 37;
              });
              return f();
            },
          });
          return [
            sp('CrunchBorb Energy Gel: +30% damage, you take 15% more', () => {
              mul('dmg', 1.3, 'CrunchBorb: 30% more damage');
              mul('taken', 1.15, 'CrunchBorb: take 15% more damage');
              return 'Use code SEVERED10 at checkout! Checkout is a metaphor!';
            }),
            sp('SlumberSock Premium: take 25% less damage, move 10% slower', () => {
              mul('taken', 0.75, 'SlumberSock: take 25% less damage');
              mul('move', 0.9, 'SlumberSock: 10% slower');
              return "They're socks. They're also armor. The lawyers are working on it.";
            }),
            sp('ZapZap Cloud Sneakers: move 20% faster, deal 10% less damage', () => {
              mul('move', 1.2, 'ZapZap: 20% faster');
              mul('dmg', 0.9, 'ZapZap: 10% less damage');
              return "Fast shoes. Slow ethics. That's the ZapZap promise.";
            }),
            {
              t: 'Decline the sponsor (15 Aura)',
              f: () => {
                mem('brayden', (s) => {
                  s.fol = Math.max(0, (s.fol ?? 1204) - 1);
                });
                give(15);
                return "Wow. Integrity. Love that for you. ...I just lost a follower. A real one. We're both processing.";
              },
            },
          ];
        },
      },
    ],
  },
};
Object.assign(DONE, {
  mo: "The pot's empty for this wave. Come back after a fight. There'll be more. There's always more.",
  patty: "Timer says that's it for now. Don't ask me why. It's a rule I wrote while sprinting.",
  gran: "I've done my share for this wave, dear. Come back after a fight.",
  dex: "I'm out of parts for this wave. Come back after the next fight.",
});
const SOC = { id: 'soc', q: () => 'Anything else?', opts: () => [] },
  good = (id, events) => ({ ...TEXT[id], good: 1, events });
Object.assign(NPCS, {
  mo: good('mo', [
    {
      id: 'tea',
      q: () =>
        "Tea? It's free. The warmth is the tip jar. I accept nods, hugs, or a fresh biscuit.",
      opts: () => [
        {
          t: 'A warm cup (heal 35%)',
          f: () => {
            heal(P.max * 0.35, 1);
            sfx.heal();
            return "Careful, it's hot. Not hot like danger. Hot like soup.";
          },
        },
        {
          t: "Mo's blanket (take 15% less damage next wave)",
          f: () => {
            mul('taken', 0.85, "Mo's blanket: take 15% less damage");
            pop('Cozy', '#f2a98a', 22);
            return "Around your shoulders. Heavier than it looks. That's how you know it's care.";
          },
        },
      ],
    },
  ]),
  patty: good('patty', [
    {
      id: 'warm',
      q: () => "Warmup frames! Pick one. Fast. I'm timing you. You're already slow.",
      opts: () => [
        {
          t: 'Frame-perfect stretch (move 12% faster next wave)',
          f: () => {
            mul('move', 1.12, 'Patty: 12% faster');
            pop('Speed up', '#6f8cff', 22);
            return 'Look at you go. Look at you not looking at me. Good. Go go go.';
          },
        },
        {
          t: 'Skip the cutscene (+40 Aura)',
          f: () => {
            give(40);
            return 'Cutscene skipped. Aura gained. Feelings postponed.';
          },
        },
      ],
    },
  ]),
  gran: good('gran', [
    {
      id: 'bless',
      q: () => 'Come here, dear. A blessing or a cookie. Both are equally medicinal.',
      opts: () => [
        {
          t: "Granny's blessing (15% more damage next wave)",
          f: () => {
            mul('dmg', 1.15, "Granny's blessing: 15% more damage");
            pop('Blessed', '#c9a6ff', 22);
            return 'There. Go on. Hit them like you mean it. Politely, but like you mean it.';
          },
        },
        {
          t: 'A cookie (heal 25%)',
          f: () => {
            heal(P.max * 0.25, 1);
            sfx.heal();
            return "Raisin. Don't tell anyone. They'll think you lost.";
          },
        },
      ],
    },
  ]),
  dex: good('dex', [
    {
      id: 'patch',
      q: () => 'Patch day! I can apply one mod, no refunds, minimal documentation.',
      opts: () => [
        {
          t: 'Patch: +15% Aura from kills next wave',
          f: () => {
            mul('aura', 1.15, 'Dex: 15% more Aura');
            pop('Patched', '#4fe0b0', 22);
            return 'Applied. Restart not required. Probably.';
          },
        },
        {
          t: 'Patch: take 10% less damage next wave',
          f: () => {
            mul('taken', 0.9, 'Dex: take 10% less damage');
            pop('Patched', '#4fe0b0', 22);
            return "Applied. If anything catches fire, that's a feature. Please report it.";
          },
        },
      ],
    },
  ]),
});
// the extra options every good streamer offers: a Like (bond), a commission, and Grandma's old posts
function extras(id) {
  const o = [],
    h = Q.hearts(id),
    n = Q.likes(),
    d = Q.avail(id);
  o.push({
    t: h >= 5 ? `Give a Like (bond full, ${n} held)` : `Give a Like (${n} held)`,
    free: 1,
    dis: n < 1 || h >= 5,
    f: () => ({ lines: Q.gift(id) }),
  });
  if (d)
    o.push({
      t: `Commission: ${d.n}. ${d.d}${Q.full() ? ' (3 active, list full)' : ''}`,
      free: 1,
      dis: Q.full(),
      f: () => ({ lines: Q.accept(d) }),
    });
  if (id === 'gran')
    o.push({
      t: 'Ask about the old days (an Archived Post)',
      free: 1,
      dis: !Q.postsLeft(),
      f: () => ({ lines: Q.story() }),
    });
  return o;
}
/* ── the visitor in the world ── */
let cur = null,
  T = null,
  hudK = '',
  PS = {};
const hold = {},
  NPCM = $('npcm'),
  pv = V();
for (const id in NPCS) {
  try {
    const h = new THREE.Group(),
      g = M.NPC?.[id]?.();
    if (g) h.add(g);
    else inked(new THREE.CapsuleGeometry(0.36, 0.9, 4, 10), toon(0xd8a640), 0, 0.82, 0, h);
    h.position.y = -80;
    h.traverse((o) => (o.frustumCulled = false));
    scene.add(h);
    hold[id] = h;
  } catch (e) {
    console.warn('npc model', id, e);
  }
}
setTimeout(() => {
  for (const id in hold) if (cur?.id !== id) hold[id].visible = false;
}, 4000);
const hex = (id) => parseInt((PT.NPC_COLOR?.[id] || '#d8a640').slice(1), 16);
export function dismiss(fx = false) {
  if (!cur) return;
  const c = cur;
  cur = null;
  if (fx) puff(14, c.x, 0.8, c.z, hex(c.id), { spd: 2, up: 3, size: 0.7 });
  c.h.position.y = -80;
  c.h.visible = false;
  NPCM.classList.remove('on');
}
export function spawn(id, force, at) {
  if (cur) dismiss();
  id = id || pickOne(Object.keys(NPCS).filter((k) => k !== G.npcLast));
  const h = hold[id];
  if (!h) return;
  let a = Math.PI;
  if (paths.length) {
    let sx = 0,
      sz = 0;
    for (const p of paths) {
      sx += p.x - P.pos.x;
      sz += p.z - P.pos.z;
    }
    a = Math.atan2(sx, sz) + Math.PI;
  }
  let q = at;
  for (let i = 0; !at && i < 8; i++) {
    q = spotNear(P.pos, 3.1, 4.6, a, 0.7);
    if (!paths.some((p) => dist(p, q) < 4.5)) break;
  }
  G.npcWave = G.round;
  G.npcLast = id;
  cur = { id, h, x: q.x, z: q.z, t: 0, near: false, far: !!at };
  h.visible = true;
  h.position.set(q.x, 0, q.z);
  h.rotation.y = yawTo(q, P.pos);
  if (!at) {
    ringFx(q.x, q.z, 1.6, hex(id), 0.5);
    puff(18, q.x, 0.5, q.z, hex(id), { spd: 2, up: 3, size: 0.8 });
    num(q.x, 3, q.z, NPCS[id].name, PT.NPC_COLOR?.[id] || '#d8a640', 22);
  }
} // at: an explorable find off the path, marked with a faint ? (village.js)
// called once the gates are out: about 45% of the time, never two waves in a row, never after a boss
export function visit() {
  if (
    G.boss ||
    cur ||
    P.st === 'dead' ||
    G.npcWave === G.round - 1 ||
    Math.random() > 0.45 + (P.mvisit || 0)
  )
    return;
  spawn();
}
export function onWave() {
  Q.onWave();
  if (G.npcRun !== PR.save.runs) {
    G.npcRun = PR.save.runs;
    G.buff = {};
    G.bl = [];
    G.fav = {};
    G.quest = null;
    G.npcWave = -9;
    G.npcLast = null;
  }
  dismiss(true);
  const q = G.quest;
  if (q && !q.on) {
    q.on = 1;
    q.k0 = G.kills;
    q.rolled = 0;
  }
}
G.onWave = onWave;
// the end of a wave: favours run out and Gary's quest is settled
export function waveEnd() {
  const q = G.quest;
  if (q?.on) {
    const ok = G.kills - q.k0 >= q.need && !q.rolled;
    G.quest = null;
    if (ok) {
      const a = gainAura(q.rew);
      pop(`Quest done: +${a} Aura`, '#8ff0dc', 26);
      toast('Quest complete', "Gary's eternal respect is yours");
      sfx.pick();
    } else toast('Quest failed', 'Gary is disappointed. A very small amount.');
    mem('gary', (s) => {
      s.note = ok ? 'won' : 'lost';
    });
  }
  if (G.bl.length && G.keep > 0) {
    G.keep--;
    pop('Favours linger', '#e8d5a8', 20);
    return;
  }
  if (G.bl.length) {
    pop('Favours wore off', '#e8d5a8', 20);
  }
  G.buff = {};
  G.bl = [];
}
export function stepNpc(dt) {
  Q.step(dt);
  const q = G.quest;
  if (q?.on && q.rolled && !q.said) {
    q.said = 1;
    pop('Quest failed: you rolled', '#ff9a8a', 22);
  }
  const k = q
    ? `<p${q.on ? '' : ' class="dim"'}>${q.on ? `Gary's quest: ${q.rolled ? 'failed, you rolled' : Math.min(q.need, G.kills - q.k0) + '/' + q.need + ' kills, no rolling'}` : "Gary's quest: starts next wave"}</p>`
    : '';
  if (k !== hudK) {
    hudK = k;
    $('nbuf').innerHTML = k;
  }
  if (!cur) {
    NPCM.classList.remove('on');
    return;
  }
  const c = cur,
    h = c.h;
  c.t += dt;
  h.position.y = Math.sin(c.t * 2) * 0.03;
  const a = yawTo(c, P.pos),
    d = Math.atan2(Math.sin(a - h.rotation.y), Math.cos(a - h.rotation.y));
  h.rotation.y += d * Math.min(1, dt * 4);
  c.near = P.st !== 'dead' && dist(c, P.pos) < 2.2;
  if (c.near && !c.met) {
    c.met = 1;
  }
  pv.set(c.x, 2.9 + Math.sin(c.t * 2.6) * 0.1, c.z).project(cam);
  const on = pv.z < 1 && Math.abs(pv.x) < 1.05 && Math.abs(pv.y) < 1.05;
  NPCM.classList.toggle('on', on && !(c.far && !c.near));
  NPCM.classList.toggle('near', c.near);
  NPCM.style.transform = `translate(${(pv.x * 0.5 + 0.5) * innerWidth}px,${(-pv.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
  NPCM.style.setProperty('--c', PT.NPC_COLOR?.[c.id] || '#d8a640');
  const t = (c.near ? 1 : 0) + key() + c.id;
  if (PS.t !== t) {
    PS.t = t;
    NPCM.innerHTML = c.near ? `${key()} Talk to ${NPCS[c.id].name}` : 'Talk';
  }
}
/* ── the talk screen ── */
export function talk() {
  if (!cur || !cur.near || G.mode !== 'play' || G.busy || P.st === 'dead') return false;
  const id = cur.id,
    N = NPCS[id],
    r = rec(id),
    v = r.n + 1,
    c = {},
    L = [];
  G.mode = 'talk';
  mouse.down = false;
  sfx.chest();
  document.body.classList.add('talking');
  const col = PT.NPC_COLOR?.[id] || '#d8a640';
  $('talk').style.setProperty('--c', col);
  $('talk').style.setProperty('--g', col + '99');
  $('tport').innerHTML = PT.PORTRAIT?.[id] || '';
  $('tname').firstChild.textContent = N.name;
  $('tname').lastChild.textContent = N.title;
  let used = r.used || [],
    i,
    cl;
  if (!r.n) L.push(...N.first);
  else {
    if (r.note && N[r.note]) L.push(N[r.note]);
    cl = Q.pick(id);
    if (cl) L.push(cl);
    else {
      const pool = N.again.map((_, k) => k).filter((k) => !used.includes(k));
      if (!pool.length) used = [];
      i = pickOne(pool.length ? pool : N.again.map((_, k) => k));
      L.push(N.again[i]);
    }
    if (N.mem?.[v]) L.push(N.mem[v]);
  }
  const evs = N.events.filter((e) => !e.when || e.when(r)),
    ev = pickOne(evs.length > 1 ? evs.filter((e) => e.id !== r.last) : evs) || N.events[0];
  mem(id, (s) => {
    s.n = v;
    s.last = ev.id;
    s.used = i === undefined ? (cl ? used : []) : [...used, i];
    s.note = 0;
  });
  Q.showHearts(N.good ? id : null);
  ach.note('talk', id);
  T = { id, N, iv: 0, opts: null, typed: 1, fin() {}, then: null };
  screen('talk');
  if (fav(id)) say([DONE[id]], N.good ? () => offer(SOC, c) : undefined);
  else say(L, () => offer(ev, c));
  return true;
}
const out = (r, ev, c) => {
  if (!(r && (r.say || r.lines))) if (cur) (G.fav || (G.fav = {}))[cur.id + ':' + G.round] = 1;
  if (r == null) return;
  typeof r === 'string' ? say([r]) : say(r.lines || [r.say], () => offer(ev, c));
};
function offer(ev, c) {
  const N = T.N,
    w = (x) => ({
      ...x,
      f: () => {
        if (!x.free && fav(T.id)) return;
        out(x.f(), ev, c);
      },
    }),
    o = ev.opts(c).map(w);
  if (N.good) o.push(...extras(T.id).map(w));
  if (!ev.noLeave) o.push({ t: N.leave, f: () => say([pickOne(N.bye)]) });
  line(ev.q(c), o);
}
function say(ls, then) {
  const go = (i) => line(ls[i], null, i + 1 < ls.length ? () => go(i + 1) : then);
  go(0);
}
function line(text, opts, then) {
  if (!T) return;
  clearInterval(T.iv);
  T.txt = fmt(text);
  T.pos = 0;
  T.opts = null;
  T.then = then;
  T.typed = 0;
  $('ttext').textContent = '';
  $('tch').innerHTML = '';
  $('tch').hidden = true;
  $('tnext').hidden = false;
  T.fin = () => {
    clearInterval(T.iv);
    T.pos = T.txt.length;
    $('ttext').textContent = T.txt;
    T.typed = 1;
    if (opts) {
      T.opts = opts;
      $('tnext').hidden = true;
      $('tch').hidden = false;
      $('tch').innerHTML = opts
        .map(
          (o, i) =>
            `<button data-i="${i}" ${o.dis ? 'disabled' : ''}>${label('pick' + (i + 1))}<span>${o.t}</span></button>`,
        )
        .join('');
    }
  };
  if (window.__manual) T.fin();
  else
    T.iv = setInterval(() => {
      T.pos += 1;
      $('ttext').textContent = T.txt.slice(0, T.pos);
      if (T.pos >= T.txt.length) T.fin();
    }, 22);
}
export function advance() {
  if (!T || G.mode !== 'talk') return;
  if (!T.typed) T.fin();
  else if (!T.opts) {
    sfx.click();
    (T.then || closeTalk)();
  }
}
export function choose(i) {
  const o = T?.opts?.[i];
  if (!o || o.dis) return;
  T.opts = null;
  sfx.pick();
  o.f();
}
export function closeTalk() {
  if (G.mode !== 'talk') return;
  Q.showHearts(null);
  clearInterval(T?.iv);
  T = null;
  G.mode = 'play';
  screen('');
  document.body.classList.remove('talking');
  G.redraw?.();
}
export const back = () => {
  if (T && !T.opts) {
    const k = T.skip;
    closeTalk();
    k?.();
  }
};
/* A scripted conversation on the same screen: lines=[{who:'hero'|'foe',name,title,portrait(svg),color,text,side:'l'|'r',pace,cls}], done() runs once at the end or when skipped (Esc, Skip, long press).
   pace scales the typewriter; '.' and '…' pause longer; cls styles the text (e.g. 'kill'). Does not touch the NPC state. */
export function script(lines, done, opt = {}) {
  if (G.mode !== 'play' || T || !lines?.length) return false;
  G.mode = 'talk';
  mouse.down = false;
  sfx.chest();
  document.body.classList.add('talking');
  const tk = $('talk'),
    sk = document.createElement('button');
  sk.id = 'tskip';
  sk.type = 'button';
  sk.textContent = 'Skip';
  tk.appendChild(sk);
  let ended = 0,
    lp = 0;
  const end = () => {
      if (ended) return;
      ended = 1;
      clearTimeout(lp);
      sk.remove();
      tk.classList.remove('sright');
      $('ttext').className = '';
      tk.removeEventListener('pointerdown', dn);
      try {
        done?.();
      } catch (e) {
        console.warn('script', e);
      }
    },
    dn = (e) => {
      if (e.target === sk) return;
      clearTimeout(lp);
      lp = setTimeout(() => {
        if (T?.skip) {
          const k = T.skip;
          closeTalk();
          k();
        }
      }, 900);
    },
    up = () => clearTimeout(lp);
  tk.addEventListener('pointerdown', dn);
  tk.addEventListener('pointerup', up);
  tk.addEventListener('pointerleave', up);
  Q.showHearts(null);
  T = { id: 'script', N: {}, iv: 0, opts: null, typed: 1, fin() {}, then: null, skip: end };
  screen('talk');
  sk.onclick = (e) => {
    e.stopPropagation();
    const k = T?.skip;
    closeTalk();
    k?.();
  };
  const go = (i) => {
    if (!T || T.skip !== end) return;
    const l = lines[i];
    if (!l) {
      closeTalk();
      end();
      return;
    }
    const col = l.color || '#d8a640';
    tk.style.setProperty('--c', col);
    tk.style.setProperty('--g', col + '99');
    tk.classList.toggle('sright', l.side === 'r');
    $('tport').innerHTML = l.portrait || '';
    $('tname').firstChild.textContent = l.name || '';
    $('tname').lastChild.textContent = l.title || '';
    $('ttext').className = l.cls || '';
    const tp = $('tport');
    tp.style.animation = 'none';
    void tp.offsetWidth;
    tp.style.animation = '';
    clearTimeout(T.iv);
    T.txt = l.text;
    T.pos = 0;
    T.opts = null;
    T.typed = 0;
    T.then = () => go(i + 1);
    $('ttext').textContent = '';
    $('tch').hidden = true;
    $('tnext').hidden = false;
    T.fin = () => {
      clearTimeout(T.iv);
      T.pos = T.txt.length;
      $('ttext').textContent = T.txt;
      T.typed = 1;
    };
    if (window.__manual && !opt.slow) return T.fin();
    const step = () => {
      if (!T || T.typed) return;
      T.pos++;
      $('ttext').textContent = T.txt.slice(0, T.pos);
      if (T.pos >= T.txt.length) {
        T.typed = 1;
        return;
      }
      const c = T.txt[T.pos - 1],
        base = 22 * (l.pace || 1);
      T.iv = setTimeout(
        step,
        c === '.' || c === '…' ? base * (l.dot || 9) : c === ',' || c === '?' ? base * 5 : base,
      );
    };
    step();
  };
  go(0);
  return true;
}
export function talkKey(e) {
  const c = e.code;
  if (c === 'Escape') return back();
  if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') {
    e.preventDefault();
    document.activeElement?.blur?.();
    return advance();
  }
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(c);
  if (i >= 0) choose(i);
}
$('talk').onclick = (e) => {
  const b = e.target.closest('#tch button');
  b ? (b.blur(), choose(+b.dataset.i)) : ($('tnext').blur(), advance());
};
export const npc = {
  spawn,
  talk,
  advance,
  choose,
  dismiss,
  get cur() {
    return cur;
  },
  get T() {
    return T;
  },
  NPCS,
};
