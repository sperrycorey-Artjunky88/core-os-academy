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

// Core-OS Lane Map: who does what on Corey's bot team, where each lane stops, and the
// when-X-pass-to-Y handoff. Tap the bot card to cycle to the next bot. Tap Lanes / Handoffs
// (or the view button) to switch between the lane view and the handoff view.
// Facts come only from each bot's saved description.

const BOTS = [
  {
    id: "kepler", name: "Kepler", short: "Inbox & calendar", icon: "clock",
    job: "Inbox and calendar: daily digests, reply drafts, meeting prep, Serenity's school brief.",
    jobShort: "Inbox, calendar, drafts",
    boundary: "Never sends. Does not run home routines.",
    boundaryShort: "Never sends.",
    handoff: "When an approved plan needs reminders or a checklist, pass to Relay.",
    handoffShort: "Approved plan: to Relay",
  },
  {
    id: "hearth", name: "Hearth", short: "Home & family", icon: "fire",
    job: "Home and family execution: packing, Serenity schedule changes, Rocky care, household routines.",
    jobShort: "Packing, schedule, Rocky",
    boundary: "Does not read the inbox.",
    boundaryShort: "No inbox reading.",
    handoff: "When home news arrives by email, Kepler reads it; Hearth acts on the plan.",
    handoffShort: "Email news: Kepler reads",
  },
  {
    id: "relay", name: "Relay", short: "Reminders & handoffs", icon: "skip-forward",
    job: "Turns approved plans into reminders, checklists, and handoffs.",
    jobShort: "Reminders, checklists",
    boundary: "No inbox or creative ownership.",
    boundaryShort: "No inbox or creative.",
    handoff: "When a reminder needs a draft or a visual, the owner stays Kepler or Forge.",
    handoffShort: "Drafts stay with owner",
  },
  {
    id: "forge", name: "Forge", short: "Content & creative", icon: "sparkle",
    job: "Content and creative: drafts, visuals, and short-form pieces.",
    jobShort: "Drafts and visuals",
    boundary: "Nothing publishes or sends without Corey's explicit OK.",
    boundaryShort: "Needs Corey's OK.",
    handoff: "When a piece is drafted, pass it to Corey for the OK before anything goes out.",
    handoffShort: "Draft ready: Corey OKs",
  },
  {
    id: "atlas", name: "Atlas", short: "Research & briefings", icon: "squares-four",
    job: "Research and briefings: recurring digests on topics Corey cares about.",
    jobShort: "Research digests",
    boundary: "No daily routine or inbox ownership.",
    boundaryShort: "No routine or inbox.",
    handoff: "When a topic lives on X, Reddit, or YouTube, pass the scan to Pulse.",
    handoffShort: "Social scan: to Pulse",
  },
  {
    id: "pulse", name: "Pulse", short: "Social & video scan", icon: "waveform",
    job: "Scans social media and video on X, Reddit, and YouTube.",
    jobShort: "X, Reddit, YouTube",
    boundary: "No posting or engagement without approval.",
    boundaryShort: "No posting w/o OK.",
    handoff: "When a find needs deeper web research, pass it to Atlas.",
    handoffShort: "Web research: to Atlas",
  },
  {
    id: "metrics", name: "Metrics", short: "Numbers & reports", icon: "sliders",
    job: "Weekly numbers snapshots from connected accounts or sheets.",
    jobShort: "Weekly snapshots",
    boundary: "Numbers only. Reports to Corey.",
    boundaryShort: "Numbers only.",
    handoff: "When the numbers need a written story, pass to Corey to assign it.",
    handoffShort: "Story needed: ask Corey",
  },
  {
    id: "venture", name: "Venture", short: "Side ideas", icon: "lightning",
    job: "Low-cost side ideas for Corey to approve or kill.",
    jobShort: "Side-idea pitches",
    boundary: "Never spends, registers, or contacts anyone without approval.",
    boundaryShort: "No spending w/o OK.",
    handoff: "When an idea needs research, pass the question to Atlas.",
    handoffShort: "Research: to Atlas",
  },
  {
    id: "brick", name: "Brick", short: "iOS widget builder", icon: "squares-four",
    job: "Builds SwiftUI iOS widgets.",
    jobShort: "SwiftUI widgets",
    boundary: "Builds SwiftUI iOS widgets.",
    boundaryShort: "SwiftUI widgets only.",
    handoff: "When a widget needs teaching copy, pass the lesson text to Tutor.",
    handoffShort: "Lesson copy: to Tutor",
  },
  {
    id: "tutor", name: "Tutor", short: "Onboarding & education", icon: "sparkle",
    job: "Onboarding and education: walks Corey through Grok Bots from the basics up.",
    jobShort: "Teaches the bot system",
    boundary: "No execution authority over other bots or accounts.",
    boundaryShort: "No authority over bots.",
    handoff: "When a lesson turns into real work, Corey hands it to the bot that owns it.",
    handoffShort: "Real work: Corey assigns",
  },
];

const ui = designSystem("teal");
const outline = { color: { color: palette.label, opacity: 0.25 }, width: 1 };

const botIndex = state => {
  const i = Number.isInteger(state.index) ? state.index : 0;
  return ((i % BOTS.length) + BOTS.length) % BOTS.length;
};
const currentBot = state => BOTS[botIndex(state)];
const isHandoff = state => state.view === "handoff";
const position = state => botIndex(state) + 1 + "/" + BOTS.length;

const botBadge = (bot, size = 30) =>
  ZStack(
    { width: size, height: size },
    Circle({ fill: ui.accent.fill, opacity: 0.18, accentable: true }),
    ui.text(bot.name.slice(0, 1), Math.round(size * 0.45), "bold", { color: ui.accent.text }),
  );

// Two-way view switch. Each pill is at least 32 pt tall.
const viewSwitch = state =>
  HStack(
    { spacing: 4 },
    [["lanes", "Lanes"], ["handoff", "Handoffs"]].map(([value, title]) => {
      const on = (value === "handoff") === isHandoff(state);
      return Button(
        { action: "setView", args: { value } },
        ui.text(title, fontSize.caption, "semibold", {
          color: on ? palette.background : palette.secondaryLabel,
          background: on ? palette.label : { color: palette.label, opacity: 0.06 },
          height: 32,
          padding: { horizontal: 10 },
          clip: "capsule",
        }),
      );
    }),
  );

const navButton = (action, iconName, label) =>
  Button(
    { action },
    Icon(iconName, {
      label,
      font: fontSize.body,
      weight: "semibold",
      color: palette.label,
      width: 36,
      height: 32,
      border: outline,
      clip: "capsule",
    }),
  );

const field = (label, value, lines, color) =>
  VStack(
    { align: "leading", spacing: 1, ...fullWidth },
    ui.text(label, fontSize.caption, "semibold", { color: color ?? ui.accent.text, textCase: "uppercase" }),
    ui.text(value, fontSize.caption, "regular", { lineLimit: lines, minScale: 0.75, ...fullWidth }),
  );

function botCard(state, { compact = false } = {}) {
  const bot = currentBot(state);
  const handoff = isHandoff(state);
  return Button(
    { action: "next" },
    VStack(
      { align: "leading", spacing: compact ? 3 : 4, ...fullWidth },
      HStack(
        { spacing: 8, ...fullWidth },
        botBadge(bot, compact ? 26 : 32),
        VStack(
          { align: "leading", spacing: 0, ...fullWidth },
          ui.text(bot.name, fontSize.title, "bold", { minScale: 0.7 }),
          ui.tertiary(bot.short, fontSize.caption, { minScale: 0.7 }),
        ),
      ),
      handoff
        ? field("When, pass to", compact ? bot.handoffShort : bot.handoff, 2)
        : [
            field("Job", bot.job, 2),
            field("Stops at", bot.boundary, 2, palette.secondaryLabel),
          ],
    ),
  );
}

function renderSmall(ctx) {
  const state = ctx.state;
  const bot = currentBot(state);
  const handoff = isHandoff(state);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header("Lanes", { icon: "squares-four", trailing: position(state) }),
    ui.gap(4),
    Button(
      { action: "next" },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(bot.name, fontSize.title, "bold"),
        ui.text(handoff ? bot.handoffShort : bot.jobShort, fontSize.caption, "regular", {
          lineLimit: 2,
          minScale: 0.75,
          ...fullWidth,
        }),
        handoff
          ? null
          : ui.text(bot.boundaryShort, fontSize.caption, "regular", {
              color: palette.secondaryLabel,
              lineLimit: 1,
              minScale: 0.7,
              ...fullWidth,
            }),
      ),
    ),
    ui.space(3),
    Button(
      { action: "toggleView" },
      HStack(
        { spacing: 6, height: 32, maxWidth: "infinity", border: outline, clip: "capsule" },
        Icon("arrow-counter-clockwise", { font: fontSize.caption, weight: "semibold" }),
        ui.text(handoff ? "Handoffs" : "Lanes", fontSize.caption, "semibold"),
      ),
    ),
  );
}

function renderMedium(ctx) {
  const state = ctx.state;
  const bot = currentBot(state);
  const handoff = isHandoff(state);
  return VStack(
    { ...ui.root, spacing: 0, align: "leading" },
    HStack(
      { spacing: 8, height: 32, ...fullWidth },
      ui.header("Lane Map", { icon: "squares-four", trailing: position(state) }),
      viewSwitch(state),
    ),
    ui.gap(4),
    Button(
      { action: "next" },
      HStack(
        { spacing: 10, ...fullWidth, align: "top" },
        botBadge(bot, 30),
        VStack(
          { align: "leading", spacing: 1, ...fullWidth },
          ui.text(bot.name + "  ·  " + bot.short, fontSize.body, "bold", { minScale: 0.7, ...fullWidth }),
          handoff
            ? ui.text(bot.handoff, fontSize.caption, "regular", { lineLimit: 2, minScale: 0.75, ...fullWidth })
            : [
                ui.text(bot.job, fontSize.caption, "regular", { lineLimit: 2, minScale: 0.75, ...fullWidth }),
                ui.text("Stops at: " + bot.boundaryShort, fontSize.caption, "regular", {
                  color: palette.secondaryLabel,
                  lineLimit: 1,
                  minScale: 0.7,
                  ...fullWidth,
                }),
              ],
        ),
      ),
    ),
    ui.space(2),
    HStack(
      { spacing: 6, height: 32, ...fullWidth },
      navButton("prev", "arrow-bend-up-left", "Previous bot"),
      ui.tertiary("Tap the bot for the next one"),
      Spacer({ minLength: 2 }),
      navButton("next", "skip-forward", "Next bot"),
    ),
  );
}

function botRow(state, bot, index, height) {
  const on = index === botIndex(state);
  const handoff = isHandoff(state);
  return HStack(
    {
      spacing: 8,
      height,
      ...fullWidth,
      padding: { horizontal: 6 },
      background: on ? { color: ui.accent.fill, opacity: 0.16 } : null,
      cornerRadius: 6,
    },
    ui.text(bot.name, 12, on ? "bold" : "semibold", { width: 56, color: on ? ui.accent.text : palette.label }),
    ui.text(handoff ? bot.handoffShort : bot.jobShort, 12, "regular", {
      color: on ? palette.label : palette.secondaryLabel,
      minScale: 0.7,
      ...fullWidth,
    }),
  );
}

function renderLarge(ctx) {
  const state = ctx.state;
  // Header 32 + card about 92 + nav 32 + gaps. Ten indicator rows share the rest.
  const rowH = Math.max(13, Math.floor((ctx.height - 40 - 32 - 92 - 32 - 14) / BOTS.length));
  return VStack(
    { ...ui.root, spacing: 0, align: "leading" },
    HStack(
      { spacing: 8, height: 32, ...fullWidth },
      ui.header("Lane Map", { icon: "squares-four", trailing: position(state) }),
      viewSwitch(state),
    ),
    ui.gap(4),
    botCard(state, { compact: false }),
    ui.gap(4),
    BOTS.map((bot, index) => botRow(state, bot, index, rowH)),
    ui.gap(6),
    HStack(
      { spacing: 6, height: 32, ...fullWidth },
      navButton("prev", "arrow-bend-up-left", "Previous bot"),
      ui.tertiary("Tap Next to cycle bots"),
      Spacer({ minLength: 2 }),
      navButton("next", "skip-forward", "Next bot"),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { index: 0, view: "lanes" },

  actions: {
    next(ctx) {
      ctx.state.index = (botIndex(ctx.state) + 1) % BOTS.length;
    },
    prev(ctx) {
      ctx.state.index = (botIndex(ctx.state) + BOTS.length - 1) % BOTS.length;
    },
    pick(ctx, { index } = {}) {
      if (Number.isInteger(index) && index >= 0 && index < BOTS.length) ctx.state.index = index;
    },
    toggleView(ctx) {
      ctx.state.view = isHandoff(ctx.state) ? "lanes" : "handoff";
    },
    setView(ctx, { value } = {}) {
      if (value === "lanes" || value === "handoff") ctx.state.view = value;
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
        Icon("squares-four", { font: 12, style: "fill" }),
        Text(currentBot(ctx.state).name, { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(position(ctx.state), { font: 11, color: "secondary" }),
      ),
    rectangular(ctx) {
      const bot = currentBot(ctx.state);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("squares-four", { font: 14, style: "fill" }),
          Text(bot.name + ": " + bot.short, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        ),
        Text(isHandoff(ctx.state) ? bot.handoffShort : bot.jobShort, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(isHandoff(ctx.state) ? "Handoff view" : bot.boundary, {
          font: 15,
          color: palette.secondaryLabel,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline: ctx => Text("Lane Map: " + currentBot(ctx.state).name, { lineLimit: 1, minScale: 0.6 }),
  },
};
