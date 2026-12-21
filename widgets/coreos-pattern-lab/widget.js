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

// Core-OS Pattern Lab: the 4 advanced patterns, each with a short Core-OS team example.
// Tap Next (or the pattern card) to step forward, Back to step back, or a dot to jump.

const PATTERNS = [
  {
    id: "orchestration",
    name: "Multi-step orchestration",
    short: "Orchestration",
    idea: "One job moves through bots in order, each doing only its part.",
    example: "Kepler drafts a school reply, Corey approves, Relay sets the reminder.",
    exampleShort: "Kepler drafts, Corey OKs, Relay reminds.",
    rule: "Keep the order fixed and name who owns each step.",
  },
  {
    id: "parallel",
    name: "Parallel lanes",
    short: "Parallel",
    idea: "Independent parts run at the same time, then one place joins them.",
    example: "Atlas researches kids' events while Pulse scans X, Reddit, YouTube.",
    exampleShort: "Atlas and Pulse work side by side.",
    rule: "Split only work that does not depend on another part.",
  },
  {
    id: "fallback",
    name: "Escalation and fallback",
    short: "Fallback",
    idea: "Decide the backup plan before something goes wrong.",
    example: "If a source is down, the bot says so and flags it for Corey.",
    exampleShort: "Source down: say so, flag Corey.",
    rule: "If unsure, flag it for Corey instead of guessing.",
  },
  {
    id: "context",
    name: "Context passing",
    short: "Context",
    idea: "Every handoff carries what was decided, why, the deadline, and limits.",
    example: "Hearth gets the approved plan with the date and what not to change.",
    exampleShort: "Hearth gets plan, date, and limits.",
    rule: "A stranger should be able to finish without asking you.",
  },
];

const ui = designSystem("purple");
const outline = { color: { color: palette.label, opacity: 0.25 }, width: 1 };

const stepIndex = state => {
  const i = Number.isInteger(state.step) ? state.step : 0;
  return ((i % PATTERNS.length) + PATTERNS.length) % PATTERNS.length;
};
const current = state => PATTERNS[stepIndex(state)];
const position = state => stepIndex(state) + 1 + "/" + PATTERNS.length;

// Indicator dots (not buttons): the card itself is the tap target on small.
const stepDots = state =>
  HStack(
    { spacing: 5, ...fullWidth },
    PATTERNS.map((pattern, index) =>
      Capsule({
        fill: index === stepIndex(state) ? ui.accent.fill : { color: palette.label, opacity: 0.18 },
        width: index === stepIndex(state) ? 16 : 6,
        height: 6,
        accentable: index === stepIndex(state),
      }),
    ),
    Spacer({ minLength: 2 }),
    ui.tertiary("Tap to step", 11),
  );

const dots = (state, size = 32) =>
  HStack(
    { spacing: 4 },
    PATTERNS.map((pattern, index) => {
      const on = index === stepIndex(state);
      const seen = index < stepIndex(state);
      return Button(
        { action: "jump", args: { index } },
        ZStack(
          { width: size, height: size },
          Circle({
            fill: on ? palette.label : seen ? ui.accent.fill : { color: palette.label, opacity: 0.08 },
            opacity: !on && seen ? 0.25 : 1,
            accentable: seen && !on,
          }),
          ui.text(String(index + 1), fontSize.caption, "semibold", { color: on ? palette.background : palette.secondaryLabel }),
        ),
      );
    }),
  );

const navButton = (action, iconName, title, label) =>
  Button(
    { action },
    HStack(
      { spacing: 6, height: 32, padding: { horizontal: 12 }, border: outline, clip: "capsule" },
      Icon(iconName, { font: fontSize.caption, weight: "semibold", label }),
      title ? ui.text(title, fontSize.caption, "semibold") : null,
    ),
  );

const patternCard = (state, { lines = 2, showRule = true } = {}) => {
  const p = current(state);
  return Button(
    { action: "next" },
    VStack(
      { align: "leading", spacing: 3, ...fullWidth },
      ui.text(p.name, fontSize.body, "bold", { minScale: 0.7, ...fullWidth }),
      ui.text(p.idea, fontSize.caption, "regular", { lineLimit: lines, minScale: 0.75, ...fullWidth }),
      showRule
        ? ui.text(p.example, fontSize.caption, "semibold", {
            color: ui.accent.text,
            lineLimit: lines,
            minScale: 0.75,
            accentable: true,
            ...fullWidth,
          })
        : null,
    ),
  );
};

function renderSmall(ctx) {
  const state = ctx.state;
  const p = current(state);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header("Lab", { icon: "sparkle", trailing: position(state) }),
    ui.gap(4),
    Button(
      { action: "next" },
      VStack(
        { align: "leading", spacing: 3, ...fullWidth },
        ui.text(p.name, fontSize.body, "bold", { lineLimit: 2, minScale: 0.7, ...fullWidth }),
        ui.text(p.exampleShort, fontSize.caption, "semibold", {
          color: ui.accent.text,
          lineLimit: 2,
          minScale: 0.7,
          accentable: true,
          ...fullWidth,
        }),
      ),
    ),
    ui.space(3),
    stepDots(state),
  );
}

function renderMedium(ctx) {
  const state = ctx.state;
  const p = current(state);
  return HStack(
    { ...ui.root, spacing: 14, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 150, maxHeight: "infinity" },
      ui.header("Lab", { icon: "sparkle", trailing: position(state) }),
      ui.space(4),
      Button(
        { action: "next" },
        VStack(
          { align: "leading", spacing: 3, ...fullWidth },
          ui.text(p.name, fontSize.title, "bold", { lineLimit: 2, minScale: 0.7, ...fullWidth }),
          ui.text(p.idea, fontSize.caption, "regular", {
            color: palette.secondaryLabel,
            lineLimit: 3,
            minScale: 0.75,
            ...fullWidth,
          }),
        ),
      ),
      ui.space(0),
    ),
    VStack(
      { align: "leading", spacing: 4, maxWidth: "infinity" },
      VStack(
        { align: "leading", spacing: 3, padding: 8, background: { color: palette.label, opacity: 0.06 }, cornerRadius: 12, ...fullWidth },
        ui.text("Core-OS example", fontSize.caption, "semibold", { color: ui.accent.text }),
        ui.text(p.exampleShort, fontSize.caption, "regular", { lineLimit: 3, minScale: 0.75, ...fullWidth }),
      ),
      ui.space(0),
      HStack(
        { spacing: 6, ...fullWidth },
        navButton("prev", "arrow-bend-up-left", "Back", "Back"),
        Spacer({ minLength: 2 }),
        navButton("next", "skip-forward", "Next", "Next pattern"),
      ),
    ),
  );
}

function renderLarge(ctx) {
  const state = ctx.state;
  const p = current(state);
  return VStack(
    { ...ui.root, spacing: 0, align: "leading" },
    HStack(
      { spacing: 8, height: 32, ...fullWidth },
      ui.header("Pattern Lab", { icon: "sparkle", trailing: position(state) }),
      dots(state, 32),
    ),
    ui.gap(10),
    ui.text(p.name, 24, "bold", { minScale: 0.7, lineLimit: 2, accentable: true, ...fullWidth }),
    ui.gap(6),
    ui.text(p.idea, fontSize.body, "regular", { lineLimit: 3, minScale: 0.8, ...fullWidth }),
    ui.gap(12),
    ui.panel(
      { padding: 12 },
      ui.text("Core-OS team example", fontSize.caption, "semibold", { color: ui.accent.text, textCase: "uppercase" }),
      ui.text(p.example, fontSize.body, "semibold", { lineLimit: 3, minScale: 0.8, ...fullWidth }),
    ),
    ui.gap(8),
    ui.panel(
      { padding: 12 },
      ui.text("Rule of thumb", fontSize.caption, "semibold", { color: ui.accent.text, textCase: "uppercase" }),
      ui.text(p.rule, fontSize.body, "regular", { lineLimit: 2, minScale: 0.8, ...fullWidth }),
    ),
    ui.space(8),
    HStack(
      { spacing: 8, ...fullWidth },
      navButton("prev", "arrow-bend-up-left", "Back", "Previous pattern"),
      Spacer({ minLength: 4 }),
      Button(
        { action: "next" },
        HStack(
          { spacing: 6, height: 40, padding: { horizontal: 18 }, background: palette.label, clip: "capsule" },
          ui.text(stepIndex(state) === PATTERNS.length - 1 ? "Start over" : "Next pattern", fontSize.body, "semibold", {
            color: palette.background,
          }),
          Icon("skip-forward", { font: fontSize.body, weight: "semibold", color: palette.background }),
        ),
      ),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { step: 0 },

  actions: {
    next(ctx) {
      ctx.state.step = (stepIndex(ctx.state) + 1) % PATTERNS.length;
    },
    prev(ctx) {
      ctx.state.step = (stepIndex(ctx.state) + PATTERNS.length - 1) % PATTERNS.length;
    },
    jump(ctx, { index } = {}) {
      if (Number.isInteger(index) && index >= 0 && index < PATTERNS.length) ctx.state.step = index;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Text(String(stepIndex(ctx.state) + 1), { font: 22, weight: "bold" }),
        Text("of 4", { font: 11, color: "secondary" }),
      ),
    rectangular(ctx) {
      const p = current(ctx.state);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("squares-four", { font: 14, style: "fill" }),
          Text("Pattern " + position(ctx.state), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        ),
        Text(p.name, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(p.rule, { font: 15, color: palette.secondaryLabel, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => Text("Pattern Lab: " + current(ctx.state).short, { lineLimit: 1, minScale: 0.6 }),
  },
};
