// Every number of the ?duel test chamber (docs/planning/GAME_DESIGN.md, section 18). With ?duel&tune they are sliders.
// Health, posture and damage here are final: the normal game's difficulty multipliers are not applied on top.
export const DUEL_DEFAULT = Object.freeze({
  hostHp: 1500, // from the next restart; at 300 or 900 damage alone could kill it before it broke
  hostPost: 100, // from the next restart
  followers: 8, // from the next restart
  followerHp: 20, // from the next restart
  guard: 0.08, // posture damage to the Host held back by each living Follower
  guardMax: 0.6, // and the most they hold back together
  heavyPost: 8, // posture damage of a heavy attack to the Host; at 22 heavies alone broke it faster than parries
  lightPost: 1, // posture damage of a light cut to the Host; they come fast, so at 3 they broke it by themselves
  recover: 4, // Host posture recovered a second
  recoverWait: 3, // seconds without posture damage before it recovers
  recoverHalf: 0.5, // share of health under which it stops recovering
  orderEvery: 8, // seconds between Orders
  orderWarn: 0.9, // seconds of warning
  orderMin: 3, // fewest Followers in an Order
  orderMax: 4, // most Followers in an Order
  orderPost: 20, // posture damage to the Host for a parried Order, past all protection
  orderStun: 2.2, // seconds its Followers are stunned by the parry
  rushBeat: 0.6, // seconds between one Follower and the next in a Rush
  rushDmg: 10,
  rushLen: 10, // metres a Rush carries
  rushTime: 0.45, // seconds it takes
  ringDmg: 20,
  ringR: 2.2, // metres each slam covers
  ringOut: 1.2, // metres from your feet to the middle of each slam
  ringLock: 0.6, // share of the warning during which the circles still follow you
  breath: 1, // seconds after an Order before the Host attacks again
  stay: 7.5, // metres Followers keep from the hero between Orders
  lines: 0, // 1 draws the threads between the Host and its Followers
  helpUnder: 3, // the Host calls for help with fewer Followers than this
  helpWait: 4, // seconds before it does
  helpCount: 2, // how many come
  helpTimes: 2, // how often in one fight
  burstWait: 0.25, // seconds from the Sever to the first burst
  burstGap: 0.12, // seconds between bursts
  coinAlone: 1,
  coinCut: 2,
  coinHost: 10,
  coinReach: 2.6, // metres from which a coin on the ground comes to you
  xpFollower: 2,
  xpHost: 30,
  flasks: 3, // from the next restart
});
export const DUEL = { ...DUEL_DEFAULT };
// slider ranges: [min, max, step]
export const DUEL_RANGE = {
  hostHp: [50, 3000, 50],
  hostPost: [40, 250, 5],
  followers: [0, 10, 1],
  followerHp: [5, 100, 1],
  guard: [0, 0.2, 0.01],
  guardMax: [0, 0.95, 0.05],
  heavyPost: [0, 60, 1],
  lightPost: [0, 10, 0.5],
  recover: [0, 20, 0.5],
  recoverWait: [0, 8, 0.1],
  recoverHalf: [0, 1, 0.05],
  orderEvery: [2, 20, 0.5],
  orderWarn: [0.4, 2, 0.05],
  orderMin: [1, 6, 1],
  orderMax: [1, 8, 1],
  orderPost: [0, 60, 1],
  orderStun: [0, 5, 0.1],
  rushBeat: [0, 1.5, 0.05],
  rushDmg: [0, 60, 1],
  rushLen: [5, 16, 0.5],
  rushTime: [0.2, 1, 0.05],
  ringDmg: [0, 60, 1],
  ringR: [1, 4, 0.1],
  ringOut: [0, 3, 0.1],
  ringLock: [0, 0.95, 0.05],
  breath: [0, 4, 0.1],
  stay: [3, 12, 0.5],
  lines: [0, 1, 1],
  helpUnder: [0, 8, 1],
  helpWait: [0, 12, 0.5],
  helpCount: [0, 4, 1],
  helpTimes: [0, 5, 1],
  burstWait: [0, 1.5, 0.05],
  burstGap: [0.02, 0.5, 0.01],
  coinAlone: [0, 5, 1],
  coinCut: [0, 6, 1],
  coinHost: [0, 30, 1],
  coinReach: [0.5, 8, 0.1],
  xpFollower: [0, 10, 1],
  xpHost: [0, 100, 5],
  flasks: [0, 5, 1],
};
