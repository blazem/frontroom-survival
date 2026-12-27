const fs = require("fs"),
  assert = require("assert/strict");
let delay,
  pump,
  msgs = [];
let handler,
  tick,
  rows,
  now = 1000000;
let fx = [];
let stub = {
  settings: { getSetting: () => ["Stage", "Camera"] },
  effects: { processEffects: (x) => fx.push(x.effects.list[0]) },
  events: { onTriggered: (f) => (handler = f) },
  logger: { warn: console.error, info: () => {} },
  twitch: {
    api: {
      chat: {
        sendChatMessage: (s, r, b) => {
          assert(b);
          msgs.push(s);
        },
      },
    },
  },
};
let mod = {};
new Function(
  "module",
  "require",
  "setTimeout",
  "setInterval",
  "Date",
  fs.readFileSync(
    require("path").join(__dirname, "FrontroomSurvival.js"),
    "utf8",
  ),
)(
  mod,
  (k) =>
    k === "fs"
      ? {
          writeFileSync: (f, s) => (rows = JSON.parse(s)),
          renameSync: () => {},
        }
      : ["crypto", "path"].includes(k)
        ? require(k)
        : stub,
  (f, t) => {
    delay = t;
    tick = f;
  },
  (f) => (pump = f),
  { now: () => now },
);
mod.exports.onLoad();
function chat(username, messageText, id = "chat-message") {
  handler({
    source: { id: "twitch" },
    event: { id },
    meta: { username, messageText, userId: username },
  });
}
const cfg = (parameters) =>
  mod.exports.onParameterUpdate({
    parameters: {
      botLogin: "example_bot",
      tickerFolder: __dirname,
      ...parameters,
    },
  });
const start = () => chat("example_bot", "!outbreak");
const drain = () => {
  for (let i = 0; i < 35; i++) pump();
  return msgs.splice(0);
};
start();
assert(!tick);
cfg({});
chat("stranger", "!outbreak");
assert(!tick);
const names = ["Zombie Apocalypse", "Alien Invasion", "Nuclear Fallout"];
for (let mask = 0; mask < 8; mask++) {
  const options = {
    zombieEnabled: !!(mask & 1),
    alienEnabled: !!(mask & 2),
    falloutEnabled: !!(mask & 4),
  };
  cfg(options);
  chat("", "", "stream-online");
  tick = null;
  const list = names.filter((n, i) => mask & (1 << i));
  for (let j = 0; j < 6; j++) {
    start();
    if (!mask) {
      assert(!tick);
      assert.deepEqual(drain(), []);
      continue;
    }
    assert(drain()[0].startsWith(list[j % list.length]));
    tick();
    assert(drain()[0].includes(list[(j + 1) % list.length]));
  }
}
for (const chance of [0, 100]) {
  chat("", "", "stream-online");
  cfg({
    zombieChance: chance,
    entryPoints: 0,
    killPoints: 0,
    survivalPoints: 80,
    entrySeconds: 45,
    maxKills: 0,
    announceTop: false,
  });
  start();
  assert.equal(delay, 45000);
  assert.equal(fx.at(-1).length, "44");
  chat("user", "!fight");
  cfg({});
  tick();
  let m = drain();
  assert.equal(m.length, 3);
  assert(m[0].includes("45 seconds"));
  assert.equal(rows.rows[0].points, chance ? 80 : 0);
}
cfg({
  alienChance: 100,
  entrySeconds: 5000,
  showTitles: false,
  entryPoints: 7,
  killPoints: 4,
  survivalPoints: 10,
  maxKills: 3,
});
let count = fx.length;
start();
assert.equal(delay, 600000);
assert.equal(fx.length, count);
chat("user", "!fight");
tick();
let out = drain()[2];
assert.equal(
  rows.rows[0].points,
  97 + 4 * Number(out.match(/(\d+) drones/)[1]),
);
console.log(
  "PASS 8 rotation combinations, 0/100%, duration, title sync, shared points, mid-round changes",
);

assert.equal(fx[0].overlayInstance, undefined);
assert.equal(
  mod.exports.parametersSchema.find((p) => p.name === "overlayTarget").options[
    "instance:Stage"
  ],
  "Stage",
);
for (const [target, expected] of [
  ["instance:Stage", "Stage"],
  ["custom", "Camera"],
  ["default", undefined],
]) {
  cfg({ overlayTarget: target, customOverlay: "Camera" });
  start();
  assert.equal(fx.at(-1).overlayInstance, expected);
  tick();
}
console.log("PASS default, named and custom overlay routing");
