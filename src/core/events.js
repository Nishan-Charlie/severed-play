/* A tiny event bus for game moments other modules want to hear about without reaching into combat code.
   bus.on(name,fn) returns an unsubscribe function; bus.emit(name,...args) calls every listener (a throwing listener is logged, not fatal).
   Emitted today: 'sever'(e) and 'weak'(e) and 'posture-break'(e) from enemies.js, 'parry'(e) and 'boss-down'(e) from combat.js. */
const ls = {};
export const bus = {
  on(k, f) {
    (ls[k] || (ls[k] = [])).push(f);
    return () => {
      const a = ls[k],
        i = a.indexOf(f);
      if (i >= 0) a.splice(i, 1);
    };
  },
  emit(k, ...a) {
    for (const f of ls[k] || [])
      try {
        f(...a);
      } catch (e) {
        console.warn('bus', k, e);
      }
  },
};
