// Every game, by kind (room in the code). Each kind has a pool; gameFor walks through each pool
// in a shuffled order (a new shuffle every lap), so a room shows a different game each time it opens.
import type { GalleryId } from "./daily";
import { rng, shuffle } from "./rand";

export type GameInfo = { id: string; name: string; room: GalleryId; img: string; line: string; isNew?: boolean };

const g = (room: GalleryId, list: [string, string, string, string][], isNew = false): GameInfo[] =>
  list.map(([id, name, img, line]) => ({ id, name, room, img, line, isNew }));

export const GAMES: GameInfo[] = [
  // Problem solving: one real-world problem, several steps, more than one way in.
  ...g("solve", [
    ["picnic", "Picnic on a budget", "basket", "Feed everyone, don't overspend"],
    ["bus", "Catch the bus", "alarm-clock", "Read the timetable, work backwards"],
    ["fence", "Fence the rabbit pen", "rabbit", "Most room for the fence you have"],
    ["save", "Saving up", "coin", "How many weeks until you can buy it?"],
    ["party", "Party planner", "gift", "Tables and cups for everyone"],
    ["recipe", "Cook for more", "egg", "Scale the recipe"],
    ["morning", "Ready on time", "alarm-clock", "Plan the morning backwards"],
    ["pack", "Pack for the trip", "umbrella", "What to bring, what to leave"],
  ], true),
  ...g("solve", [
    ["lemonade", "Lemonade stand", "lemon", "Which price makes the most?"],
    ["seats", "Seat the guests", "teddy-bear", "Who sits where?"],
    ["clubs", "Club timetable", "bell", "No clashes allowed"],
    ["jugs", "Exactly right", "droplet", "Measure with two jugs"],
    ["river", "Across the river", "fox", "Get everyone over safely"],
    ["water", "Holiday watering", "seedling", "Fewest visits, no dry plants"],
    ["paint", "Paint the room", "crayon", "How many tins?"],
    ["rides", "Theme park day", "rocket", "Most fun before closing"],
    ["townmap", "Shortest way", "compass", "Fastest route across town"],
    ["bill", "Split the bill", "pizza", "Everyone pays their share"],
    ["dinner", "Dinner at six", "spoon", "Everything ready together"],
    ["tickets", "Cheapest tickets", "coin", "Get the family in for less"],
    ["lost", "Find the lost dog", "dog", "Clues on a map"],
    ["laundry", "Laundry line-up", "sponge", "Which load goes first?"],
  ], true),
  // Money and choices: real prices, real trade-offs.
  ...g("money", [
    ["bestbuy", "Best buy", "basket", "Which pack is the better deal?"],
    ["change", "Change please", "coin", "Count back the change"],
    ["jars", "Spend, save, share", "gift", "Split your pocket money"],
  ], true),
  ...g("warm", [["jar", "Guess the jar", "magnifier", "Estimate it"], ["tray", "The busy tray", "seedling", "Estimate it"]]),
  ...g("warm", [
    ["line", "Where does it go?", "compass", "Find the spot on the line"],
    ["ribbon", "How long is the ribbon?", "paperclip", "Measure with your eyes"],
    ["flash", "Quick look", "glowing-star", "How many did you see?"],
    ["fill", "Fill the glass", "droplet", "Pour to just the right level"],
    ["fermi", "How many would fit?", "ball", "Big guesses in small steps"],
    ["howlong", "How long would it take?", "alarm-clock", "Break it into parts"],
  ], true),
  // Data detective: read charts, make them, and catch the misleading ones.
  ...g("data", [
    ["chart", "Read the chart", "books", "What does the chart say?"],
    ["tally", "Make the chart", "crayon", "Count the votes, draw the bars"],
    ["trick", "Is the graph fair?", "magnifier", "Spot the sneaky chart"],
  ], true),
  // Fair or not?: chance and fairness in everyday games and share-outs.
  ...g("fair", [
    ["spinner", "Make it fair", "dice", "Fix the spinner"],
    ["bags", "Pick a bag", "basket", "Best chance of a red one"],
    ["chores", "Share the chores", "tool", "Fair jobs for everyone"],
  ], true),
  // Build and fix: test, change one thing, test again.
  ...g("build", [
    ["plane", "Paper plane lab", "kite", "Change one thing at a time"],
    ["bridge", "Bridge test", "tool", "Strong enough, cheap enough"],
    ["torch", "Fix the torch", "bolt", "Find what's broken"],
  ], true),
  // Real or fake?: think before you believe or share.
  ...g("fake", [
    ["flags", "Warning signs", "magnifier", "Spot the tricks in a message"],
    ["source", "Who would know?", "books", "Pick the best place to check"],
    ["forward", "Before you share", "speech-balloon", "Stop, check, then decide"],
  ], true),
  ...g("core", [["shares", "Fair shares", "pizza", "Share it fairly"], ["balance", "Level the scale", "balance-scale", "Balance it"]]),
  ...g("core", [
    ["target", "Make the number", "dice", "Hit the target number"],
    ["coins", "Pay exactly", "coin", "The right coins, no change"],
    ["wall", "The number wall", "puzzle", "Each brick adds the two below"],
    ["frog", "Frog hops", "frog", "Reach the lily pad"],
  ], true),
  ...g("logic", [["rules", "The rule machine", "gear", "Crack the rule"], ["pets", "Who has which pet?", "dog", "Use the clues"]]),
  ...g("logic", [
    ["garden", "Garden rows", "herb", "One of each in every row"],
    ["lights", "Switch them on", "light-bulb", "Light every bulb"],
    ["sequence", "What comes next?", "star", "Find the pattern"],
    ["heavy", "Lightest to heaviest", "balance-scale", "Read the scales"],
  ], true),
  ...g("space", [["crate", "Pack the crate", "basket", "No gaps allowed"]]),
  ...g("space", [
    ["mirror", "Mirror it", "crown", "Finish the picture"],
    ["turn", "Turn it", "kite", "Turn the shape in your head"],
    ["route", "Robot route", "robot", "Program the path"],
    ["cubes", "Count the cubes", "dice", "Count the ones you can't see"],
  ], true),
  ...g("memory", [["path", "Remember the path", "brain", "Watch, then repeat"]]),
  ...g("memory", [
    ["missing", "What's missing?", "magnifier", "Spot what went away"],
    ["pairs", "Find the pairs", "teddy-bear", "Remember where they hide"],
    ["places", "Put them back", "basket", "Remember where things were"],
    ["echo", "Number echo", "bell", "Hold the numbers in your head"],
  ], true),
  ...g("attention", [["spot", "Find them all", "fish", "Don't miss one"]]),
  ...g("attention", [
    ["changes", "Spot the changes", "magnifier", "Look twice"],
    ["ink", "Say the colour", "crayon", "Don't read, look"],
    ["switch", "Rule switch", "light-bulb", "Watch the colour, switch the rule"],
    ["trail", "Join the dots", "kite", "In order, fast and careful"],
  ], true),
  ...g("world", [["melt", "The melting race", "ice-cube", "Which melts first?"], ["dry", "The drying race", "droplet", "Which dries first?"], ["sprout", "The sprouting race", "seedling", "Which sprouts first?"]]),
  ...g("world", [
    ["float", "Sink or float", "duck", "Guess, then test"],
    ["shadow", "Shadow catcher", "sun", "Move the sun"],
    ["chain", "Who eats whom?", "fox", "Build a food chain"],
    ["ramp", "Ramp roll", "car", "Park the car on the spot"],
  ], true),
  ...g("ai", [["plan", "Who should do it?", "robot", "Me, AI or a grown-up?"], ["ask", "Ask it well", "speech-balloon", "Get AI to draw it"]]),
  ...g("ai", [
    ["teach", "Teach the robot", "robot", "AI learns from your examples"],
    ["chef", "Robot chef", "bread", "Give exact instructions"],
    ["isai", "Spot the AI", "light-bulb", "Which things use AI?"],
    ["share", "Safe to share?", "key", "What to tell a chatbot"],
    ["prompt", "Build the prompt", "speech-balloon", "Say what you want clearly"],
    ["breakdown", "Break it down", "puzzle", "Big job, small asks"],
  ], true),
  ...g("ai", [
    ["slip", "Spot the slip", "magnifier", "Catch the AI's mistakes"],
    ["sums", "Check its working", "coin", "Find the step that went wrong"],
    ["labels", "Fix the labels", "robot", "Bad examples teach it wrong"],
    ["fairdata", "Train it fairly", "robot", "Teach it every kind"],
    ["nextword", "Next word machine", "speech-balloon", "How chat AI picks words"],
    ["suggest", "Make it suggest", "light-bulb", "What you watch steers what you see"],
    ["predict", "Learn from data", "thermometer", "Spot the pattern, predict"],
    ["tree", "Yes or no robot", "puzzle", "Fewest questions to tell them apart"],
    ["redflags", "Chatbot red flags", "key", "When a chatbot crosses the line"],
    ["summary", "Check the summary", "books", "What did the AI leave out?"],
    ["tool", "Right tool for the job", "tool", "AI, calculator, search or a grown-up?"],
    ["pixels", "How a computer sees", "glowing-star", "A picture is just numbers"],
    ["learn", "Learn, don't copy", "brain", "AI that helps you think"],
  ], true),
  // Challenge: contest-style puzzles for older kids (about 10 to 14). Answers are built, never typed.
  ...g("challenge", [
    ["magic", "Magic shapes", "star", "Every line adds up the same"],
    ["matches", "Matchstick maths", "candle", "Move one stick to fix the sum"],
    ["cubenet", "Fold the cube", "dice", "Which faces end up opposite?"],
    ["weigh", "Find the heavy coin", "balance-scale", "Few weighings, no guessing"],
    ["liars", "Truth or fib island", "speech-balloon", "Who's telling the truth?"],
    ["clock", "Clock puzzle", "alarm-clock", "Mirrors and minutes"],
    ["trace", "One-line drawing", "crayon", "Every line once, pencil down"],
    ["digits", "Digit tiles", "dice", "Place the digits to make it true"],
    ["fold", "Fold and punch", "paperclip", "Where are the holes?"],
    ["stack", "Build from views", "puzzle", "Front and side must match"],
    ["gears", "Which way?", "gear", "Follow the gears"],
    ["shade", "Shade the fraction", "pizza", "Exactly the right amount"],
  ], true),
];

export const GAME: Record<string, GameInfo> = Object.fromEntries(GAMES.map((x) => [x.id, x]));
export const poolOf = (room: GalleryId) => GAMES.filter((x) => x.room === room);

// The game shown in a room on a given day: walk the room's pool in a seeded shuffle, one step per day.
export function gameFor(room: GalleryId, dayNo: number): string {
  const pool = poolOf(room).map((x) => x.id);
  const lap = Math.floor(dayNo / pool.length);
  return shuffle(rng(`${room}:lap:${lap}`), pool)[dayNo % pool.length];
}

// The real-world problem behind each game: who needs help, and why it matters. Shown on every placard
// so a game reads as a problem to solve, not a drill.
export const STORY: Record<string, string> = {
  // Estimating
  jar: "The school fair runs a guess-the-jar stall. Closest guess wins the jar.",
  tray: "The baker spilled a tray of toppings and needs to know if there's enough left for one more cake.",
  line: "The bus stops along a straight road. The driver needs to know where each stop goes.",
  ribbon: "You're wrapping a present and have one paper clip to measure with. Is the ribbon long enough?",
  flash: "A flock of birds flies past the window. The bird club wants to know how many.",
  fill: "A recipe needs the glass filled to just the right level, and the glass has no marks.",
  // Numbers
  shares: "Friends are sharing food after the game. Nobody wants a smaller share.",
  balance: "The market stall's scale has to balance before anything can be sold.",
  target: "The baker has number cards for her trays and must make exactly the right number of cookies.",
  coins: "The corner shop has run out of change. You must pay the exact amount.",
  wall: "The builder left some bricks blank. Each brick must hold the two bricks under it added up.",
  frog: "A frog has to get home to its lily pad, but it can only make two kinds of jumps.",
  // Logic
  rules: "A machine at the post office changes every number it is fed. Crack its rule before the parcels pile up.",
  pets: "The pet show mixed up the name tags. Use the clues to give every pet back to the right child.",
  garden: "The gardener wants every row and every column to have one of each plant.",
  lights: "The street lights are wired together and the town is getting dark. Turn every light on.",
  sequence: "Buses leave on a pattern. The timetable got torn, so work out what comes next.",
  heavy: "The post office only has a see-saw scale. Line up the parcels from lightest to heaviest.",
  // Space
  crate: "Moving day. Every piece has to fit in the crate with no gaps, or the lid won't close.",
  mirror: "The butterfly painting got smudged on one side. Paint it back so both wings match.",
  turn: "The sofa has to be turned to fit through the door. Picture it turned before you lift it.",
  route: "A delivery robot has to reach the star without hitting rocks. It only does what you program.",
  cubes: "The warehouse needs a count of boxes, including the ones hidden at the back.",
  // Memory
  path: "The tour guide shows you a route once. Lead the group the same way.",
  missing: "Packing for a trip: something didn't make it into the bag. What's missing?",
  pairs: "The laundry got mixed up. Match every sock with its twin.",
  places: "Someone moved everything in the toy room. Put each thing back where it was.",
  echo: "The locker code is read out once. Remember it to open the locker.",
  // Focus
  spot: "Some animals got out of the pet shop. Find every single one before closing time.",
  changes: "Overnight, someone swapped things on the shop shelf. Spot every change.",
  ink: "The paint pots have the wrong labels. Sort them by the colour you see, not the word.",
  switch: "You're the ticket checker. The card colour tells you which rule to use.",
  trail: "Follow the treasure map's stops in order before the tide comes in.",
  // World
  melt: "Ice for the picnic is melting. Which spot keeps it frozen longest?",
  dry: "The laundry has to be dry by tonight. Which place dries it fastest?",
  sprout: "The class wants the fastest-growing beans for the fair.",
  float: "You're building a raft. Which things will help it float?",
  shadow: "The park needs shade. Work out where the shadow falls at different times of day.",
  chain: "Foxes are disappearing from the woods. To see what changes, first work out who eats whom.",
  ramp: "Make the toy car park in the spot. A good test changes one thing at a time.",
  // AI
  plan: "A real project with jobs to share out. Some jobs need you, some suit AI, some need a grown-up.",
  ask: "You want AI to draw something for you. It only knows what you tell it.",
  teach: "You're training a robot to sort monsters. It learns only from the examples you choose.",
  chef: "A robot helper follows instructions exactly, even silly ones. Write steps it can't get wrong.",
  isai: "Lots of things around you claim to be 'smart'. Which ones really use AI?",
  share: "Before you type into a chatbot, decide what's OK to share and what stays private.",
  morning: "School starts soon and there's a lot to do first. Plan it so nobody is late.",
  pack: "A weekend trip with one small bag. Bring what you'll really need.",
  bestbuy: "At the shop, the bigger pack isn't always the cheaper one. Work out which is the better deal.",
  change: "You're running the class bake sale till. Give every customer the right change.",
  jars: "Pocket money day. Some to spend, some to save, some to share. Make a plan that reaches your goal.",
  fermi: "Nobody can count it, but you can still make a smart guess, one step at a time.",
  howlong: "Big jobs feel endless. Break one into parts and work out how long it would really take.",
  chart: "The class did a survey. The chart has the answers if you read it carefully.",
  tally: "You asked everyone a question. Turn the votes into a chart people can read at a glance.",
  trick: "An advert shows a chart. Charts can tell the truth in a misleading way.",
  spinner: "A game is only fun if it's fair. Fix the spinner so everyone has the same chance.",
  bags: "At the fair, a red marble wins a prize. You choose a bag, then pull one out with your eyes shut.",
  chores: "Jobs at home take different amounts of time. Share them so it's fair for everyone.",
  plane: "Make the paper plane land on the target. Change one thing at a time to find out what works.",
  bridge: "The toy cars need a bridge over the river. It must hold them without costing too much.",
  torch: "The torch won't turn on. Test one part at a time to find what's wrong.",
  flags: "A message says you've won a prize. Real or a trick? Look for the warning signs.",
  source: "You need to check something. Who would really know?",
  forward: "A friend sends you something shocking. Check before you pass it on.",
  prompt: "You want help from an AI. The clearer you ask, the better the answer.",
  breakdown: "AI helps most with one clear step at a time. Split a big job into small asks.",
  // More problem solving
  lemonade: "You're running a lemonade stand at the fair. Charge too much and nobody buys; too little and you earn nothing.",
  seats: "It's a birthday lunch and some guests have asked to sit with friends, or away from someone.",
  clubs: "The school is planning after-school clubs. Lots of kids are in two clubs, so they can't be on the same day.",
  jugs: "You need an exact amount, but the only jugs you have are plain ones with no marks on them.",
  river: "You have to get everything across the river in a tiny boat, without anyone getting eaten.",
  water: "You're going away and a neighbour will water your plants. Each visit is a favour, so ask as few times as you can.",
  paint: "Your room is getting a new colour. Buy too little paint and you'll have a patchy wall; too much wastes money.",
  rides: "The theme park closes soon and the queues are long. Plan the most fun in the time left.",
  townmap: "You're walking to school. The quickest way isn't always the one with the fewest roads.",
  bill: "Friends had pizza together. Now the bill has come, and everyone should pay their fair share.",
  dinner: "Family dinner is at six. Every dish takes a different time, but it all has to be hot at once.",
  tickets: "The family is going on a day out. The ticket desk has lots of deals. Which is cheapest for you?",
  lost: "A dog ran off in the park. People saw it and left clues. Find it before it gets dark.",
  laundry: "It's laundry day with one washer and one dryer. The order you do the loads changes when you finish.",
  // More AI
  slip: "AI sounds confident even when it's wrong. Check its answer before you use it.",
  sums: "An AI showed its working for a problem. One step is wrong, and everything after it is too.",
  labels: "A robot learns from labelled photos. If the labels are wrong, the robot learns wrong.",
  fairdata: "A door camera learns faces from photos. If it only sees one kind of face, it locks out everyone else.",
  nextword: "Chat AIs pick each next word by what usually came next in everything they read. See it in action.",
  suggest: "Video apps choose what to show you from what you've watched. You can steer them.",
  predict: "AI learns patterns from past data, then predicts. You can too.",
  tree: "A guessing robot can only ask yes-or-no questions. Good questions find the answer fast.",
  redflags: "Most chatbots are helpful. Some messages are warning signs to stop and tell a grown-up.",
  summary: "AI summaries save time, but they can change facts or drop the part that matters.",
  tool: "AI is one tool among many. Picking the right one is a skill.",
  pixels: "When a computer looks at a picture, it sees numbers. Paint by numbers to see what it sees.",
  learn: "AI can help you learn or do your work for you. Only one of those makes you smarter.",
  // Challenge
  magic: "A puzzle-maker's favourite: numbers that add up the same along every line.",
  matches: "Someone laid out a sum in matchsticks and got it wrong. One stick can fix it.",
  cubenet: "A cardboard box, unfolded flat. Fold it in your head.",
  weigh: "A bag of coins hides one fake. The old balance scale can be used only a few times.",
  liars: "On this island, everyone always tells the truth or always fibs. Work out who's who.",
  clock: "Clocks can be tricky: seen in mirrors, running fast, or counting across the hour.",
  trace: "Can you draw it without lifting your pencil or going over a line twice?",
  digits: "Some digits fell off the sum. Put them back where they belong.",
  fold: "Fold a sheet of paper, punch holes, and open it. Where are the holes?",
  stack: "A builder drew the stack from the front and the side. Build it to match.",
  gears: "Turn the handle on the first gear. Which way do the others go?",
  shade: "A shape needs exactly the right amount coloured in.",
};
