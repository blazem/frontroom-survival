const games = [
  [
    "Zombie Apocalypse",
    "☣",
    "#c1fa65",
    "cricket bat|chainsaw|frying pan|crowbar",
    "barricaded the DJ booth|led the horde into a silent disco|escaped on the last night bus",
    "got bitten while taking requests|tried to teach the horde to beatmatch|forgot to lock the back door",
    "zombies",
  ],
  [
    "Alien Invasion",
    "👽",
    "#b59aff",
    "plasma rifle|signal jammer|laser pointer|satellite dish",
    "hijacked the mothership|jammed the tractor beam with a rewind|sent the fleet to the wrong planet",
    "got beamed up mid-drop|was mistaken for a rare Earth specimen|accepted a lift from a UFO",
    "drones",
  ],
  [
    "Nuclear Fallout",
    "☢",
    "#ffae55",
    "Geiger counter|lead shield|hazmat suit|duct tape",
    "sealed the bunker just in time|found a clean route through the wasteland|patched the shelter with a record sleeve",
    "missed the last bunker bus|followed a glowing rat into the fog|opened the hatch too early",
    "mutants",
  ],
];
function createGame(send, random = Math.random) {
  let score;
  const pick = (s) => {
    let a = s.split("|");
    return a[Math.floor(random() * a.length)];
  };
  let n = 0,
    active = false,
    players = new Map(),
    board = new Map();
  function top() {
    return [...board.values()].sort(
      (a, b) => b.points - a.points || b.wins - a.wins,
    );
  }
  function start() {
    if (active) return false;
    const selected = nextEnabled(n);
    if (selected < 0) return false;
    n = selected;
    score = settingsFor(n);
    const windowText =
      score.seconds % 60 === 0
        ? score.seconds / 60 + (score.seconds === 60 ? " minute" : " minutes")
        : score.seconds + " seconds";
    active = true;
    send(games[n][0] + " • Type !fight within " + windowText + " to join!");
    return true;
  }
  function join(id, name) {
    if (!active || players.has(id) || !id || !name) return;
    let gear = pick(games[n][3]);
    players.set(id, { name, gear });
    send("@" + name + " joined with a " + gear + "!");
  }
  function finish() {
    if (!active) return;
    let g = games[n];
    active = false;
    n = (n + 1) % 3;
    for (let [id, { name, gear }] of players) {
      let won = random() * 100 < score.chance,
        kills = Math.floor(random() * (score.maxKills + 1));
      let points = score.entry + kills * score.kill + (won ? score.survive : 0);
      let p = board.get(id) || { points: 0, wins: 0, rounds: 0, kills: 0 };
      p.name = name;
      p.rounds++;
      p.kills += kills;
      p.points += points;
      if (won) p.wins++;
      board.set(id, p);
      send(
        (won ? "SURVIVED" : "OUT") +
          " • @" +
          name +
          " " +
          pick(g[won ? 4 : 5]) +
          " • " +
          gear +
          " • " +
          kills +
          " " +
          g[6] +
          " • +" +
          points +
          " pts (" +
          p.points +
          " total)",
      );
    }
    if (players.size) {
      if (score.announce) leaders();
    } else {
      const next = nextEnabled(n);
      send(
        "No entries this round." +
          (next < 0 ? "" : " Next up • " + games[next][0]),
      );
    }
    players.clear();
  }
  function leaders() {
    send(
      "Tonight • " +
        (top()
          .slice(0, 5)
          .map((p, i) => i + 1 + ". " + p.name + " " + p.points)
          .join(" / ") || "No scores yet"),
    );
  }
  return {
    start,
    join,
    finish,
    top,
    leaders,
    get rules() {
      return score;
    },
    get index() {
      return n;
    },
    get active() {
      return active;
    },
    get count() {
      return players.size;
    },
    command(id, name, msg) {
      if (msg === "!fight") join(id, name);
      if (msg === "!ztop") leaders();
      if (msg === "!zscore")
        send(
          "@" + name + " • " + (board.get(id)?.points || 0) + " pts tonight",
        );
    },
  };
}
const mod = require("@crowbartools/firebot-types"),
  api = mod.default || mod;
const fs = require("fs"),
  path = require("path");
const ids = ["zombie", "alien", "fallout"];
const flag = (name, title) => ({
  name,
  title,
  type: "boolean",
  useSwitch: true,
  default: true,
});
const field = (name, title, value, min, max) => ({
  name,
  title,
  type: "number",
  default: value,
  description:
    "Whole number from " + min + " to " + max + ". Default " + value + ".",
  min,
  max,
});
const gameplay = [
  ...ids.flatMap((id, i) => [
    flag(id + "Enabled", "Enable " + games[i][0]),
    field(id + "Chance", games[i][0] + " survival (%)", 50, 0, 100),
  ]),
  field("entryPoints", "Points for entering a round", 5, 0, 10000),
  field("killPoints", "Points per kill", 2, 0, 10000),
  field("survivalPoints", "Bonus points for surviving", 25, 0, 10000),
  field("maxKills", "Maximum kills per player per round", 8, 0, 100),
  field("entrySeconds", "Time to join (seconds)", 120, 10, 600),
  flag("announceTop", "Post the top five after each played round"),
  flag("showTitles", "Show game titles"),
];
function enabled(key) {
  return ![false, "false", 0, "0"].includes(opts[key]);
}
function number(key) {
  const spec = gameplay.find((f) => f.name === key),
    raw = opts[key];
  if (raw == null || String(raw).trim() === "" || !Number.isFinite(Number(raw)))
    return spec.default;
  return Math.min(spec.max, Math.max(spec.min, Math.round(Number(raw))));
}
function nextEnabled(n) {
  for (let step = 0; step < ids.length; step++) {
    const i = (n + step) % ids.length;
    if (enabled(ids[i] + "Enabled")) return i;
  }
  return -1;
}
function settingsFor(i) {
  return {
    entry: number("entryPoints"),
    kill: number("killPoints"),
    survive: number("survivalPoints"),
    chance: number(ids[i] + "Chance"),
    maxKills: number("maxKills"),
    seconds: number("entrySeconds"),
    announce: enabled("announceTop"),
    titles: enabled("showTitles"),
  };
}
let game,
  off,
  timer,
  pump,
  queue = [],
  lastOffline = 0;
function send(s) {
  if (queue.length < 200) queue.push(s);
}
function publish() {
  const folder = String(opts.tickerFolder || "").trim();
  if (!path.isAbsolute(folder)) return;
  const file = path.join(folder, "survival.json");
  try {
    fs.writeFileSync(
      file + ".tmp",
      JSON.stringify({
        time: Date.now(),
        offline: !!lastOffline,
        rows: game
          .top()
          .slice(0, 5)
          .map(({ name, points }) => ({ name, points })),
      }),
    );
    fs.renameSync(file + ".tmp", file);
  } catch (e) {
    api.logger.warn("Survival ticker update failed " + e.message);
  }
}
function reset() {
  clearTimeout(timer);
  queue = [];
  game = createGame(send);
  publish();
}
const titleFields = ["zombieTitle", "alienTitle", "falloutTitle"];
// Firebot reads the schema when inspecting the plugin.
function overlayNames() {
  try {
    const names = api.settings.getSetting("OverlayInstances");
    return Array.isArray(names)
      ? names.filter((n) => typeof n === "string" && n.trim())
      : [];
  } catch {
    return [];
  }
}
const destinations = Object.fromEntries([
  ["default", "Default overlay"],
  ...overlayNames().map((n) => ["instance:" + n, n]),
  ["custom", "Other named overlay"],
]);
const parametersSchema = [
  {
    name: "overlayTarget",
    title: "Game title overlay",
    type: "enum",
    options: destinations,
    default: "default",
    description: "Choose the Firebot overlay that carries the game title.",
  },
  {
    name: "customOverlay",
    title: "Other overlay name",
    type: "string",
    default: "",
    description:
      "Only used for Other named overlay. Enter the exact Firebot instance name.",
  },
  {
    name: "botLogin",
    title: "Twitch bot login",
    type: "string",
    default: "",
    description:
      "Required. Enter the Twitch username of your Firebot bot account.",
  },
  {
    name: "tickerFolder",
    title: "Optional ticker export folder",
    type: "string",
    default: "",
    description:
      "Existing absolute directory. The plugin writes survival.json here. Leave blank to disable.",
  },
  ...gameplay,
  ...titleFields.map((name, i) => ({
    name,
    type: "string",
    title: games[i][0] + " title",
    default: games[i][0].toUpperCase(),
    description: "Use | for a line break. Leave blank to hide.",
  })),
  {
    name: "titleColour",
    type: "hexcolor",
    title: "Title colour",
    default: "#9b4dff",
  },
  {
    name: "titleSize",
    type: "number",
    title: "Font size in pixels at 1280 wide",
    default: 86,
    description: "Long titles shrink automatically to fit.",
  },
  {
    name: "titleY",
    type: "number",
    title: "Vertical centre (% from top)",
    default: 50,
    description: "50 centres the title. Smaller numbers move it up.",
  },
];
let opts = {};
function titleEffect(i, seconds) {
  const target = opts.overlayTarget || "default";
  const instance =
    target === "custom"
      ? String(opts.customOverlay || "").trim()
      : target.slice(9);
  if (
    target !== "default" &&
    (!instance || !overlayNames().includes(instance))
  ) {
    api.logger.warn("Select an existing game title overlay in Configure.");
    return null;
  }
  const raw = String(opts[titleFields[i]] ?? games[i][0].toUpperCase()).trim();
  if (!raw) return null;
  const lines = raw
    .split("|")
    .slice(0, 2)
    .map((s) => s.trim().slice(0, 48));
  const size = Math.min(
    Math.max(20, Number(opts.titleSize) || 86),
    200,
    ...lines.map(
      (s) =>
        1170 /
        Math.max(
          1,
          Array.from(s).reduce(
            (n, c) =>
              n + ("Iil ".includes(c) ? 0.4 : "WM".includes(c) ? 1.15 : 0.84),
            0,
          ),
        ),
    ),
  );
  const y = Math.max(15, Math.min(85, Number(opts.titleY) || 50));
  const color = /^#[a-f0-9]{6}$/i.test(opts.titleColour)
    ? opts.titleColour
    : "#9b4dff";
  const text = lines
    .map((s) => s.replace(/[&<>"'$]/g, (c) => "&#" + c.charCodeAt(0) + ";"))
    .join("<br>");
  const html =
    '<div style="position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none"><div style="position:absolute;top:' +
    y +
    "%;left:50%;transform:translate(-50%,-50%);white-space:nowrap;text-align:center;line-height:1.03;font-family:Serpentine,&quot;Serpentine Bold&quot;,sans-serif;font-weight:bold;font-size:" +
    size / 12.8 +
    "vw;color:" +
    color +
    ';text-shadow:15px 5px 8px rgba(0,0,0,.8)">' +
    text +
    "</div></div>";
  return {
    id: require("crypto").randomUUID(),
    type: "firebot:html",
    active: true,
    ...(target === "default" ? {} : { overlayInstance: instance }),
    html,
    length: String(seconds),
    enterAnimation: i === 1 ? "zoomIn" : "bounceInUp",
    exitAnimation: i === 1 ? "fadeOut" : "bounceOutDown",
    enterDuration: "0.5s",
    exitDuration: "0.5s",
    inbetweenAnimation: i === 1 ? "tada" : "jello",
    inbetweenDuration: i === 1 ? "3s" : "10s",
    inbetweenDelay: "0s",
    inbetweenRepeat: 0,
  };
}
async function showTitle(i, seconds) {
  try {
    const effect = titleEffect(i, seconds - 1);
    if (effect)
      await api.effects.processEffects({
        trigger: { type: "api", metadata: { username: "Frontroom Survival" } },
        effects: {
          id: require("crypto").randomUUID(),
          list: [effect],
          runMode: "all",
        },
      });
  } catch (e) {
    api.logger.warn("Survival title failed " + e.message);
  }
}
module.exports = {
  parametersSchema,
  onParameterUpdate(ctx) {
    opts = ctx.parameters || {};
  },
  manifest: {
    name: "Frontroom Survival",
    author: "bLazem",
    description: "Three rotating chat games",
    version: "1.2.1",
    icon: { type: "font-awesome", name: "fa-skull", color: "#acdd55" },
  },
  onLoad(ctx = {}) {
    opts = ctx.parameters || {};
    reset();
    pump = setInterval(async () => {
      if (queue.length)
        try {
          await api.twitch.api.chat.sendChatMessage(queue.shift(), null, true);
        } catch (e) {
          api.logger.warn("Survival chat delivery failed");
        }
    }, 1750);
    off = api.events.onTriggered((e) => {
      if (e.source.id !== "twitch" || e.isSimulation) return;
      if (e.event.id === "stream-offline") {
        lastOffline = Date.now();
        clearTimeout(timer);
        queue = [];
        publish();
        return;
      }
      if (e.event.id === "stream-online") {
        let gap = Date.now() - lastOffline;
        lastOffline = 0;
        if (gap > 600000) reset();
        else {
          if (game.active)
            timer = setTimeout(finish, game.rules.seconds * 1000);
          publish();
        }
        return;
      }
      if (e.event.id !== "chat-message" || lastOffline) return;
      const { messageText, username, userId } = e.meta;
      if (!username || !userId || !messageText) return;
      const msg = messageText.trim().toLowerCase();
      if (
        msg === "!outbreak" &&
        username.toLowerCase() ===
          String(opts.botLogin || "")
            .trim()
            .replace(/^@/, "")
            .toLowerCase() &&
        game.start()
      ) {
        timer = setTimeout(finish, game.rules.seconds * 1000);
        if (game.rules.titles) void showTitle(game.index, game.rules.seconds);
      } else game.command(userId, username, msg);
    });
    api.logger.info(
      "Survival 1.2 ready - " + parametersSchema.length + " settings",
    );
  },
  onUnload() {
    if (off) off();
    clearInterval(pump);
    clearTimeout(timer);
    queue = [];
    lastOffline = Date.now();
    publish();
  },
};
function finish() {
  game.finish();
  publish();
}
