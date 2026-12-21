// Design system for Claude widgets on iPhone and iPad.
// A widget runs as one file with no imports, so every widget.js starts with an exact copy
// of this file. Edit it here, then run `pnpm sync`.
/* exported designSystem */

const both = (light, dark) => ({ light, dark });

const palette = {
  background: both("#FFFFFF", "#000000"),
  label: both("#000000", "#FFFFFF"),
  secondaryLabel: both("#000000B3", "#FFFFFFB3"),
  tertiaryLabel: both("#0000009E", "#FFFFFF8C"),
};

// One accent per widget. `fill` is the iOS system colour, for shapes. `text` is the same hue,
// deepened in light mode so words and icons keep 4.5:1 contrast on white.
const accents = {
  blue: { fill: "blue", text: both("#0062CC", "#0A84FF") },
  green: { fill: "green", text: both("#1A7F37", "#30D158") },
  orange: { fill: "orange", text: both("#A84E00", "#FF9F0A") },
  pink: { fill: "pink", text: both("#C2185B", "#FF375F") },
  purple: { fill: "purple", text: both("#8E3FB8", "#BF5AF2") },
  red: { fill: "red", text: both("#C8102E", "#FF453A") },
  teal: { fill: "teal", text: both("#00727F", "#40C8E0") },
  yellow: { fill: "yellow", text: both("#7D6200", "#FFD60A") },
};

// The order in which `accentSeries` hands out accents after the widget's own.
const SERIES_ORDER = ["blue", "orange", "green", "purple", "pink", "teal", "yellow", "red"];

const fontSize = { caption: 13, body: 15, title: 17, number: 28, hero: 34 };

const stretch = { maxWidth: "infinity", maxHeight: "infinity" };
const fullWidth = { maxWidth: "infinity", frameAlign: "leading" };
const toShare = value => Math.min(1, Math.max(0, Number(value) || 0));
const plain = { monospacedDigit: true, fixedSize: true };

function designSystem(accentName) {
  const accent = accents[accentName];
  // Empty parts of rings, bars and columns: the accent at 20%, as in Apple's Fitness rings.
  const track = { color: accent.fill, opacity: 0.2 };
  const outline = { color: { color: palette.label, opacity: 0.25 }, width: 1 };
  // Colours for parts that sit side by side (coins, stages, rings): the accent first, then the
  // other accents in a fixed order, so neighbours never share a colour.
  const accentSeries = [accentName, ...SERIES_ORDER.filter(name => name !== accentName)];
  const tone = name => accents[name] ?? accent;
  const trackOf = name => ({ color: tone(name).fill, opacity: 0.2 });

  const text = (value, size = fontSize.body, weight = "regular", props = {}) =>
    Text(String(value), { font: size, weight, color: palette.label, lineLimit: 1, ...props });
  const secondary = (value, size = fontSize.body, props = {}) =>
    text(value, size, "regular", { color: palette.secondaryLabel, ...props });
  const tertiary = (value, size = fontSize.caption, props = {}) =>
    text(value, size, "regular", { color: palette.tertiaryLabel, ...props });

  // The host pads the root by 16 pt. 4 more gives the 20 pt margin of Apple's widgets.
  const root = {
    containerBackground: palette.background,
    tint: accent.text,
    color: palette.label,
    padding: 4,
    ...stretch,
  };

  // A big number under its label, with an optional status line.
  const hero = (label, value, status) =>
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      secondary(label),
      text(value, fontSize.number, "bold", {
        contentTransition: "numericText",
        minScale: 0.8,
        accentable: true,
      }),
      status ? secondary(status, fontSize.body, { padding: { top: 2 } }) : null,
    );

  // A thick ring with round ends. The line is 13% of the diameter.
  const ring = (
    diameter,
    share,
    center,
    { lineWidth = Math.round(diameter * 0.13), color } = {},
  ) => {
    const size = diameter - lineWidth;
    return ZStack(
      { width: diameter, height: diameter },
      Circle({ stroke: trackOf(color), lineWidth, width: size, height: size }),
      Circle({
        stroke: tone(color).fill,
        lineWidth,
        lineCap: "round",
        trim: [0, toShare(share)],
        rotation: -90,
        width: size,
        height: size,
        accentable: true,
      }),
      center ?? null,
    );
  };

  // A capsule per value, bottom aligned. `current` marks one in full colour; the rest are dimmed.
  // `labels` go under the capsules and `names` are what VoiceOver reads for each one.
  const columns = (values, { max, height, width = 12, current, labels, names }) =>
    HStack(
      { spacing: 0, align: "bottom", maxWidth: "infinity" },
      values.map((value, index) => [
        index > 0 ? Spacer({ minLength: 2 }) : null,
        VStack(
          { spacing: 6 },
          ZStack(
            { align: "bottom", width, height },
            Capsule({
              fill: value > 0 ? accent.fill : track,
              opacity: value > 0 && index !== current ? 0.45 : 1,
              width,
              height: Math.max(width, height * toShare(value / max)),
              accentable: value > 0,
            }),
          ),
          text(labels[index], fontSize.caption, index === current ? "semibold" : "regular", {
            color: index === current ? palette.label : palette.tertiaryLabel,
            label: `${names[index]}, ${value}`,
          }),
        ),
      ]),
    );

  // The main action: filled with the label colour, 40 pt tall, as wide as it is given.
  const primaryButton = (action, { icon, title, label }) =>
    Button(
      { action },
      HStack(
        {
          spacing: 6,
          height: 40,
          maxWidth: "infinity",
          padding: { horizontal: 16 },
          background: palette.label,
          clip: "capsule",
        },
        Icon(icon, { font: fontSize.title, weight: "semibold", color: palette.background, label }),
        title ? text(title, fontSize.body, "semibold", { color: palette.background }) : null,
      ),
    );

  // A round outlined button with an icon only. `enabled: false` keeps its place but dims it.
  const iconButton = (action, { icon, label, enabled = true }) =>
    Button(
      { action, hidden: !enabled },
      Icon(icon, {
        label,
        font: fontSize.title,
        weight: "semibold",
        color: palette.label,
        width: 40,
        height: 40,
        border: outline,
        clip: "circle",
      }),
    );

  const icon = (name, size, label) =>
    Icon(name, { font: size, style: "fill", color: accent.text, label });

  // Layout. A fixed gap, a gap that grows, and how many rows of a height fit in a room.
  const gap = size => Spacer({ minLength: size, maxHeight: size });
  const space = (size = 0) => Spacer({ minLength: size });
  const rowsThatFit = (room, rowHeight, count = Infinity) =>
    Math.max(0, Math.min(count, Math.floor(room / rowHeight)));

  // A small title row: icon and title in the accent, with something at the trailing end.
  const header = (title, { icon: name, trailing } = {}) =>
    HStack(
      { spacing: 6, ...fullWidth },
      name ? Icon(name, { font: fontSize.caption, style: "fill", color: accent.text }) : null,
      text(title, fontSize.caption, "semibold", { color: accent.text, textCase: "uppercase" }),
      Spacer({ minLength: 4 }),
      typeof trailing === "string" ? tertiary(trailing) : (trailing ?? null),
    );

  // A round mark at the start of a row: an icon or one or two letters on a tinted circle.
  // `done` greys it out for rows that are finished or past.
  const mark = (content, { size = 30, done = false } = {}) =>
    ZStack(
      { width: size, height: size },
      Circle({ fill: done ? palette.label : accent.fill, opacity: done ? 0.08 : 0.18 }),
      content,
    );
  const badge = (name, label, { size = 30, done = false } = {}) =>
    mark(
      Icon(name, {
        font: Math.round(size * 0.5),
        style: "fill",
        color: done ? palette.tertiaryLabel : accent.text,
        label,
      }),
      { size, done },
    );
  const letter = (value, { size = 30, done = false, label } = {}) =>
    mark(
      text(String(value).slice(0, 2), Math.round(size * 0.45), "bold", {
        color: done ? palette.tertiaryLabel : accent.text,
        label: label ?? String(value),
      }),
      { size, done },
    );

  // A list row: a lead mark, a title with an optional detail line, and a value at the end.
  const row = (title, { lead, detail, value, height = 44 } = {}) =>
    HStack(
      { spacing: 10, height, ...fullWidth },
      lead ?? null,
      VStack(
        { align: "leading", spacing: 1, ...fullWidth },
        text(title, fontSize.body, "semibold"),
        detail ? secondary(detail, fontSize.caption) : null,
      ),
      value === undefined || value === null ? null : text(value, fontSize.body, "semibold", plain),
    );

  // A short tag in a tinted capsule.
  const chip = (value, props = {}) =>
    text(value, fontSize.caption, "semibold", {
      color: accent.text,
      background: { color: accent.fill, opacity: 0.18 },
      padding: { horizontal: 8, vertical: 3 },
      clip: "capsule",
      fixedSize: true,
      ...props,
    });

  // A horizontal bar filled to `share` (0 to 1), with the rest as the track.
  const bar = (share, { height = 8, color } = {}) =>
    ZStack(
      { align: "leading", height, maxWidth: "infinity", clip: "capsule" },
      Rectangle({ fill: trackOf(color) }),
      Path({
        d: [["M", 0, 0], ["L", toShare(share), 0], ["L", toShare(share), 1], ["L", 0, 1], ["Z"]],
        fill: tone(color).fill,
        accentable: true,
        maxWidth: "infinity",
        maxHeight: "infinity",
      }),
    );

  // A labelled bar: name and value on one line, the bar under them.
  const barRow = (name, value, share, { color } = {}) =>
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      HStack(
        { spacing: 8, ...fullWidth },
        text(name, fontSize.body, "semibold", { minScale: 0.8 }),
        Spacer({ minLength: 4 }),
        secondary(value, fontSize.body, plain),
      ),
      bar(share, { color }),
    );

  // Rings inside each other, one per share, from the outside in.
  // Every ring has the same width and its own colour from `accentSeries`, unless `colors` names them.
  const rings = (diameter, shares, center, colors = accentSeries) => {
    const lineWidth = Math.round(diameter * 0.11);
    return ZStack(
      { width: diameter, height: diameter },
      shares.map((share, index) =>
        ring(diameter - index * 2 * (lineWidth + 2), share, null, {
          lineWidth,
          color: colors[index % colors.length],
        }),
      ),
      center ?? null,
    );
  };

  // A smooth line over values, with a soft fill under it.
  const curve = (values, { height } = {}) =>
    Chart({
      type: "line",
      data: values,
      color: accent.fill,
      smooth: true,
      lineWidth: 3,
      fill: { from: 0.3, to: 0 },
      // No axis labels: a widget is too small for them, and the words beside say the values.
      xAxis: false,
      yAxis: false,
      ...(height ? { height } : {}),
      maxWidth: "infinity",
    });

  // A live clock that the iPhone moves on its own. With `start`, a count from start to end.
  const timer = (end, { start, size = fontSize.hero } = {}) =>
    Text(start === undefined ? { date: end, style: "timer" } : { timerInterval: [start, end] }, {
      font: size,
      weight: "bold",
      color: accent.text,
      accentable: true,
      ...plain,
    });

  // A quiet panel for grouped content.
  const panel = (props, ...children) =>
    VStack(
      {
        align: "leading",
        spacing: 4,
        padding: 10,
        background: { color: palette.label, opacity: 0.06 },
        cornerRadius: 12,
        ...fullWidth,
        ...props,
      },
      children,
    );

  // What to show when there is nothing to show: an icon, a line and an optional note.
  const empty = (name, title, note) =>
    VStack(
      { spacing: 6, ...stretch },
      Icon(name, { font: fontSize.number, style: "fill", color: palette.tertiaryLabel }),
      text(title, fontSize.body, "semibold", { textAlign: "center", lineLimit: 2 }),
      note ? secondary(note, fontSize.caption, { textAlign: "center", lineLimit: 2 }) : null,
    );

  // A second action: an outlined capsule with a title and an optional icon.
  const quietButton = (action, { icon: name, title, label, args } = {}) =>
    Button(
      { action, ...(args ? { args } : {}) },
      HStack(
        { spacing: 6, height: 32, padding: { horizontal: 12 }, border: outline, clip: "capsule" },
        name ? Icon(name, { font: fontSize.caption, weight: "semibold", label }) : null,
        title ? text(title, fontSize.caption, "semibold") : null,
      ),
    );

  // The same capsule as a link that opens a web address.
  const linkButton = (url, title, { icon: name } = {}) =>
    Link(
      url,
      HStack(
        { spacing: 6, height: 32, padding: { horizontal: 12 }, border: outline, clip: "capsule" },
        name ? Icon(name, { font: fontSize.caption, weight: "semibold" }) : null,
        text(title, fontSize.caption, "semibold"),
      ),
    );

  // Tabs: one capsule per option; the selected one is filled. Each tap calls
  // `action` with { value }.
  const tabs = (options, selected, action) =>
    HStack(
      { spacing: 4, ...fullWidth },
      options.map(([value, title]) =>
        Button(
          { action, args: { value } },
          text(title, fontSize.caption, "semibold", {
            color: value === selected ? palette.background : palette.secondaryLabel,
            background:
              value === selected ? palette.label : { color: palette.label, opacity: 0.06 },
            height: 28,
            padding: { horizontal: 10 },
            clip: "capsule",
          }),
        ),
      ),
    );

  return {
    accent,
    track,
    accentSeries,
    tone,
    root,
    text,
    secondary,
    tertiary,
    hero,
    ring,
    columns,
    primaryButton,
    iconButton,
    icon,
    gap,
    space,
    rowsThatFit,
    header,
    badge,
    letter,
    row,
    chip,
    bar,
    barRow,
    rings,
    curve,
    timer,
    panel,
    empty,
    quietButton,
    linkButton,
    tabs,
  };
}
// End of design system.

// Core-OS Quickstart: a 4-stage onboarding progress tracker for Corey's bot curriculum.
// Tap a step row to check it off. Tap the ring or the "Next" button to check off the next
// open step. Tap a stage chip to look at another stage. The tip line always names the next step.

const STAGES = [
  {
    id: "basics",
    name: "Four Basics",
    short: "Basics",
    steps: [
      { id: "basics.hired", label: "Bot as a hired person", tip: "Give each bot one clear job, like a hire." },
      { id: "basics.memory", label: "Memory", tip: "Tell a bot a preference once; it remembers." },
      { id: "basics.routines", label: "Routines", tip: "Put repeat work on a schedule or trigger." },
      { id: "basics.connectors", label: "Connectors", tip: "Connect the apps a bot needs to read." },
    ],
  },
  {
    id: "lanes",
    name: "Lanes & Handoffs",
    short: "Lanes",
    steps: [
      { id: "lanes.owns", label: "One lane per bot", tip: "Write what each bot owns." },
      { id: "lanes.not", label: "Write the not-lines", tip: "Add what each bot does NOT do." },
      { id: "lanes.trigger", label: "Handoff triggers", tip: "Write handoffs as when X, pass to Y." },
    ],
  },
  {
    id: "advanced",
    name: "Advanced Patterns",
    short: "Advanced",
    steps: [
      { id: "advanced.orchestration", label: "Multi-step orchestration", tip: "Chain steps in order across bots." },
      { id: "advanced.parallel", label: "Parallel lanes", tip: "Split only work that is independent." },
      { id: "advanced.fallback", label: "Escalation & fallback", tip: "Write the backup plan before you need it." },
      { id: "advanced.context", label: "Context passing", tip: "Pass what, why, deadline, and limits." },
    ],
  },
  {
    id: "chain",
    name: "Live Multi-Bot Chain",
    short: "Chain",
    steps: [
      { id: "chain.pick", label: "Pick a real job", tip: "Choose one job that crosses two lanes." },
      { id: "chain.run", label: "Run the chain", tip: "Let each bot do only its own part." },
      { id: "chain.approve", label: "Approve at the checkpoint", tip: "You give the OK before anything is sent." },
    ],
  },
];

const ALL_STEPS = STAGES.flatMap(stage => stage.steps);
const ui = designSystem("blue");
const outline = { color: { color: palette.label, opacity: 0.25 }, width: 1 };

const doneSet = state => new Set(Array.isArray(state.done) ? state.done : []);
const doneCount = state => ALL_STEPS.filter(step => doneSet(state).has(step.id)).length;
const stageDone = (state, stage) => stage.steps.filter(step => doneSet(state).has(step.id)).length;
const stageIndexOf = step => STAGES.findIndex(stage => stage.steps.includes(step));
const nextStep = state => ALL_STEPS.find(step => !doneSet(state).has(step.id)) ?? null;
const nextTip = state => {
  const step = nextStep(state);
  return step ? step.tip : "All stages done. Nice work!";
};
const progressText = state => doneCount(state) + " of " + ALL_STEPS.length;
const percent = state => Math.round((doneCount(state) / ALL_STEPS.length) * 100);

// Which stage is on screen: the one tapped, else the stage of the next open step.
function viewIndex(state) {
  if (Number.isInteger(state.view) && state.view >= 0 && state.view < STAGES.length) return state.view;
  const step = nextStep(state);
  return step ? stageIndexOf(step) : STAGES.length - 1;
}

// A round check box, 22 pt drawn, inside a row that is at least 32 pt tall.
const tickMark = (done, size = 22) =>
  done
    ? ZStack(
        { width: size, height: size },
        Circle({ fill: ui.accent.fill, accentable: true, width: size, height: size }),
        Icon("check", { font: Math.round(size * 0.55), weight: "bold", color: "#FFFFFF", label: "Done" }),
      )
    : Circle({ stroke: { color: palette.label, opacity: 0.3 }, lineWidth: 2, width: size - 2, height: size - 2, label: "Not done" });

// One step row. The whole row toggles the step.
const stepRow = (state, step, height) => {
  const done = doneSet(state).has(step.id);
  return Button(
    { action: "toggle", args: { id: step.id } },
    HStack(
      { spacing: 10, height: Math.max(32, height), ...fullWidth },
      tickMark(done, height >= 36 ? 22 : 20),
      ui.text(step.label, fontSize.body, done ? "regular" : "semibold", {
        color: done ? palette.tertiaryLabel : palette.label,
        minScale: 0.75,
        ...fullWidth,
      }),
    ),
  );
};

// Stage chips 1 to 4. The viewed stage is filled; finished stages show a check.
const stageChips = (state, size = 32) => {
  const view = viewIndex(state);
  return HStack(
    { spacing: 6 },
    STAGES.map((stage, index) => {
      const complete = stageDone(state, stage) === stage.steps.length;
      const active = index === view;
      return Button(
        { action: "view", args: { index } },
        ZStack(
          { width: size, height: size },
          Circle({
            fill: active ? palette.label : complete ? ui.accent.fill : { color: palette.label, opacity: 0.08 },
            opacity: !active && complete ? 0.22 : 1,
            accentable: complete && !active,
          }),
          complete && !active
            ? Icon("check", { font: 13, weight: "bold", color: ui.accent.text })
            : ui.text(String(index + 1), fontSize.caption, "semibold", {
                color: active ? palette.background : palette.secondaryLabel,
              }),
        ),
      );
    }),
  );
};

// Small: four stage dots (indicators, not buttons) showing each stage's progress.
const progressDots = state =>
  HStack(
    { spacing: 6, ...fullWidth },
    STAGES.map(stage => {
      const share = stageDone(state, stage) / stage.steps.length;
      const complete = share === 1;
      return HStack(
        { spacing: 3 },
        ZStack(
          { width: 12, height: 12 },
          Circle({ stroke: ui.track, lineWidth: 3, width: 10, height: 10 }),
          share > 0
            ? Circle({ stroke: ui.accent.fill, lineWidth: 3, trim: [0, share], rotation: -90, width: 10, height: 10, accentable: true })
            : null,
          complete ? Circle({ fill: ui.accent.fill, width: 5, height: 5, accentable: true }) : null,
        ),
        ui.tertiary(stage.short, 11),
      );
    }),
  );

const progressRing = (state, size) =>
  Button(
    { action: "next" },
    ui.ring(
      size,
      doneCount(state) / ALL_STEPS.length,
      ui.text(doneCount(state) + "/" + ALL_STEPS.length, size >= 80 ? fontSize.title : fontSize.caption, "bold", plain),
    ),
  );

const tipLine = (state, lines = 2) =>
  ui.text("Next: " + nextTip(state), fontSize.caption, "regular", {
    color: palette.secondaryLabel,
    lineLimit: lines,
    minScale: 0.8,
    ...fullWidth,
  });

function renderSmall(ctx) {
  const state = ctx.state;
  const step = nextStep(state);
  const stageIdx = step ? stageIndexOf(step) : STAGES.length - 1;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header("Start", { icon: "sparkle", trailing: stageIdx + 1 + "/4" }),
    ui.gap(6),
    HStack(
      { spacing: 10, ...fullWidth },
      progressRing(state, 50),
      VStack(
        { align: "leading", spacing: 1, ...fullWidth },
        ui.text(STAGES[stageIdx].short, fontSize.body, "semibold", { minScale: 0.7 }),
        ui.tertiary("Stage " + (stageIdx + 1), fontSize.caption),
      ),
    ),
    ui.gap(6),
    Button(
      { action: "next" },
      HStack(
        { spacing: 8, height: 40, ...fullWidth, padding: { horizontal: 8 }, background: { color: palette.label, opacity: 0.06 }, cornerRadius: 10 },
        tickMark(false, 18),
        ui.text(step ? step.label : "All done", fontSize.caption, "semibold", { lineLimit: 2, minScale: 0.75, ...fullWidth }),
      ),
    ),
  );
}

function renderMedium(ctx) {
  const state = ctx.state;
  const view = viewIndex(state);
  const stage = STAGES[view];
  const open = stage.steps.filter(step => !doneSet(state).has(step.id));
  const focus = open[0] ?? stage.steps[stage.steps.length - 1];
  const complete = open.length === 0;
  return HStack(
    { ...ui.root, spacing: 14, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 92, maxHeight: "infinity" },
      ui.header("Start", { icon: "sparkle" }),
      ui.space(4),
      progressRing(state, 58),
      ui.space(3),
      ui.tertiary(progressText(state) + " steps"),
      ui.space(0),
    ),
    VStack(
      { align: "leading", spacing: 4, ...stretch },
      HStack(
        { spacing: 6, height: 32, ...fullWidth },
        ui.text(stage.name, fontSize.body, "semibold", { minScale: 0.7, ...fullWidth }),
        Button(
          { action: "view", args: { index: (view + 1) % STAGES.length } },
          ui.text("Stage " + (view + 1) + "/4", fontSize.caption, "semibold", {
            height: 32,
            padding: { horizontal: 10 },
            border: outline,
            clip: "capsule",
            fixedSize: true,
          }),
        ),
      ),
      Button(
        { action: "toggle", args: { id: focus.id } },
        HStack(
          { spacing: 10, height: 40, ...fullWidth, padding: { horizontal: 8 }, background: { color: palette.label, opacity: 0.06 }, cornerRadius: 10 },
          tickMark(complete, 20),
          ui.text(focus.label, fontSize.body, "semibold", { lineLimit: 2, minScale: 0.75, ...fullWidth }),
        ),
      ),
      ui.space(0),
      ui.tertiary(stageDone(state, stage) + " of " + stage.steps.length + " done in this stage"),
      tipLine(state, 1),
    ),
  );
}

function renderLarge(ctx) {
  const state = ctx.state;
  const view = viewIndex(state);
  const stage = STAGES[view];
  const rowH = 32;
  return VStack(
    { ...ui.root, spacing: 0, align: "leading" },
    HStack(
      { spacing: 14, ...fullWidth },
      progressRing(state, 60),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.header("Core-OS Quickstart", { icon: "sparkle" }),
        ui.text(progressText(state) + " steps", fontSize.number, "bold", { ...plain, accentable: true }),
        ui.secondary("Stage " + (view + 1) + " of 4: " + stage.name, fontSize.caption, { minScale: 0.7 }),
      ),
    ),
    ui.gap(6),
    HStack(
      { spacing: 6, ...fullWidth },
      stageChips(state, 32),
      Spacer({ minLength: 4 }),
      ui.tertiary(stageDone(state, stage) + " of " + stage.steps.length + " in stage"),
    ),
    ui.gap(4),
    stage.steps.map(step => stepRow(state, step, rowH)),
    ui.space(4),
    HStack(
      { spacing: 8, ...fullWidth, padding: { horizontal: 10, vertical: 7 }, background: { color: palette.label, opacity: 0.06 }, cornerRadius: 12 },
      ui.text("Tip", fontSize.caption, "semibold", { color: ui.accent.text, textCase: "uppercase" }),
      ui.text(nextTip(state), fontSize.caption, "regular", { lineLimit: 2, minScale: 0.8, ...fullWidth }),
    ),
    ui.gap(6),
    HStack(
      { spacing: 8, ...fullWidth },
      Button(
        { action: "next" },
        HStack(
          { spacing: 6, height: 40, maxWidth: "infinity", background: palette.label, clip: "capsule" },
          Icon("check", { font: fontSize.title, weight: "semibold", color: palette.background }),
          ui.text(nextStep(state) ? "Check next step" : "All steps done", fontSize.body, "semibold", {
            color: palette.background,
          }),
        ),
      ),
      ui.iconButton("reset", { icon: "arrow-counter-clockwise", label: "Reset progress" }),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { done: [], view: null },

  actions: {
    toggle(ctx, { id } = {}) {
      if (!ALL_STEPS.some(step => step.id === id)) return;
      const done = doneSet(ctx.state);
      if (done.has(id)) done.delete(id);
      else done.add(id);
      ctx.state.done = ALL_STEPS.filter(step => done.has(step.id)).map(step => step.id);
      ctx.state.view = null;
    },
    next(ctx) {
      const step = nextStep(ctx.state);
      if (step) widget.actions.toggle(ctx, { id: step.id });
    },
    view(ctx, { index } = {}) {
      if (Number.isInteger(index) && index >= 0 && index < STAGES.length) ctx.state.view = index;
    },
    reset(ctx) {
      ctx.state.done = [];
      ctx.state.view = null;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: doneCount(ctx.state),
        max: ALL_STEPS.length,
        valueLabel: String(doneCount(ctx.state)),
        label: "Steps",
        style: "circularCapacity",
      }),
    rectangular(ctx) {
      const step = nextStep(ctx.state);
      const stageIdx = step ? stageIndexOf(step) : STAGES.length - 1;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("graduation-cap", { font: 14, style: "fill" }),
          Text("Quickstart " + progressText(ctx.state), { font: 15, weight: "semibold" }),
        ),
        Text("Stage " + (stageIdx + 1) + ": " + STAGES[stageIdx].name, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(step ? "Next: " + step.label : "All steps done", {
          font: 15,
          color: palette.secondaryLabel,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline: ctx => Text("Core-OS Quickstart: " + progressText(ctx.state), { lineLimit: 1, minScale: 0.6 }),
  },
};
