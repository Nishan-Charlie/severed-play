// Every number of Ren's own attacks, in one place. With ?debug they are sliders.
export const REN_DEFAULT = Object.freeze({
  // quick cut: the first two swings
  cutDmg: 4,
  cutReach: 3.1, // metres
  cutArc: 2.3, // width of the swing in radians
  cutHit: 0.08, // seconds before it lands
  cutTime: 0.3, // whole move
  cutCancel: 0.2, // earliest next move
  cutLunge: 6, // step forward, m/s
  // the third swing
  endDmg: 7,
  endReach: 3.6,
  endArc: 1.7,
  endTime: 0.42,
  // passing cut
  dashDmg: 9,
  dashWind: 0.13, // seconds before he moves
  dashTime: 0.19, // seconds he travels, safe all the way
  dashSpeed: 33,
  dashReach: 1.35, // how close he must pass
  // sheathe
  burstTime: 0.72, // seconds to sheathe
  burstDmg: 11, // for each mark
  // chain kunai
  kunaiDmg: 10,
  kunaiSpeed: 34,
  kunaiLife: 0.38, // seconds in the air
});
export const REN = { ...REN_DEFAULT };
export const REN_RANGE = {
  cutDmg: [0, 60, 1],
  cutReach: [1, 8, 0.1],
  cutArc: [0.3, 6, 0.1],
  cutHit: [0.02, 0.5, 0.01],
  cutTime: [0.1, 1.2, 0.01],
  cutCancel: [0.05, 1, 0.01],
  cutLunge: [0, 20, 0.5],
  endDmg: [0, 90, 1],
  endReach: [1, 8, 0.1],
  endArc: [0.3, 6, 0.1],
  endTime: [0.1, 1.5, 0.01],
  dashDmg: [0, 90, 1],
  dashWind: [0.02, 0.6, 0.01],
  dashTime: [0.05, 0.6, 0.01],
  dashSpeed: [5, 60, 1],
  dashReach: [0.5, 4, 0.05],
  burstTime: [0.1, 2, 0.01],
  burstDmg: [0, 60, 1],
  kunaiDmg: [0, 90, 1],
  kunaiSpeed: [10, 70, 1],
  kunaiLife: [0.1, 1.5, 0.01],
};
