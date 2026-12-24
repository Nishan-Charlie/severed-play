// ?duel&tune: a slider for every number of the test chamber, beside the feel panel.
import { DUEL, DUEL_DEFAULT, DUEL_RANGE } from './duelTune.js';
import { tuning, panel } from '../ui/tunePanel.js';
if (tuning)
  panel({
    title: 'Duel',
    id: 'tuneduel',
    store: 'severed-tune-duel',
    values: DUEL,
    defaults: DUEL_DEFAULT,
    ranges: DUEL_RANGE,
    side: 'right',
  });
