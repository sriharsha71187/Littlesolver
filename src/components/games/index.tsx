"use client";
// Renders any of the newer games by id, with a puzzle built from its seed and the child's level.
import { useMemo } from "react";
import { makeGame, type NewGameId } from "@/lib/games";
import type { Done } from "./kit";
import { CoinsGame, FillGame, FlashGame, FrogGame, LineGame, RibbonGame, TargetGame, WallGame } from "./numbers";
import { CubesGame, GardenGame, HeavyGame, LightsGame, MirrorGame, RouteGame, SequenceGame, TurnGame } from "./shapes";
import { ChangesGame, EchoGame, InkGame, MissingGame, PairsGame, PlacesGame, SwitchGame, TrailGame } from "./minds";
import { BusGame, FenceGame, PartyGame, PicnicGame, RecipeGame, SaveGame } from "./solve";
import { BagsGame, BestBuyGame, BreakGame, BridgeGame, ChangeGame, ChartGame, ChoresGame, FermiGame, FlagsGame, ForwardGame, JarsGame, MorningGame, PackGame, PlaneGame, PromptGame, SourceGame, SpinnerGame, TallyGame, TorchGame, TrickGame } from "./real";
import { BillGame, ClubsGame, DinnerGame, JugsGame, LaundryGame, LemonadeGame, LostGame, MapGame, PaintGame, RidesGame, RiverGame, SeatsGame, TicketsGame, WaterGame } from "./solve2";
import { FairDataGame, LabelsGame, LearnGame, NextWordGame, PixelsGame, PredictGame, RedFlagsGame, SlipGame, SuggestGame, SumsGame, SummaryGame, ToolGame, TreeGame } from "./ai2";
import { ClockGame, DigitsGame, FoldGame, GearsGame, LiarsGame, MagicGame, MatchGame, NetGame, ShadeGame, StackGame, TraceGame, WeighGame } from "./challenge";
import { ChainGame, ChefGame, FloatGame, IsAiGame, RampGame, ShadowGame, ShareGame, TeachGame } from "./world";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const VIEWS: Record<NewGameId, React.ComponentType<{ p: any; onDone: Done }>> = {
  line: LineGame, ribbon: RibbonGame, flash: FlashGame, fill: FillGame,
  target: TargetGame, coins: CoinsGame, wall: WallGame, frog: FrogGame,
  garden: GardenGame, lights: LightsGame, sequence: SequenceGame, heavy: HeavyGame,
  mirror: MirrorGame, turn: TurnGame, route: RouteGame, cubes: CubesGame,
  missing: MissingGame, pairs: PairsGame, places: PlacesGame, echo: EchoGame,
  changes: ChangesGame, ink: InkGame, switch: SwitchGame, trail: TrailGame,
  float: FloatGame, shadow: ShadowGame, chain: ChainGame, ramp: RampGame,
  teach: TeachGame, chef: ChefGame, isai: IsAiGame, share: ShareGame,
  picnic: PicnicGame, bus: BusGame, fence: FenceGame, save: SaveGame, party: PartyGame, recipe: RecipeGame,
  bestbuy: BestBuyGame, change: ChangeGame, jars: JarsGame, fermi: FermiGame, howlong: FermiGame,
  chart: ChartGame, tally: TallyGame, trick: TrickGame, spinner: SpinnerGame, bags: BagsGame, chores: ChoresGame,
  morning: MorningGame, pack: PackGame, plane: PlaneGame, bridge: BridgeGame, torch: TorchGame,
  flags: FlagsGame, source: SourceGame, forward: ForwardGame, prompt: PromptGame, breakdown: BreakGame,
  lemonade: LemonadeGame, seats: SeatsGame, clubs: ClubsGame, jugs: JugsGame, river: RiverGame, water: WaterGame, paint: PaintGame,
  rides: RidesGame, townmap: MapGame, bill: BillGame, dinner: DinnerGame, tickets: TicketsGame, lost: LostGame, laundry: LaundryGame,
  slip: SlipGame, sums: SumsGame, labels: LabelsGame, fairdata: FairDataGame, nextword: NextWordGame, suggest: SuggestGame, predict: PredictGame,
  tree: TreeGame, redflags: RedFlagsGame, summary: SummaryGame, tool: ToolGame, pixels: PixelsGame, learn: LearnGame,
  magic: MagicGame, matches: MatchGame, cubenet: NetGame, weigh: WeighGame, liars: LiarsGame, clock: ClockGame,
  trace: TraceGame, digits: DigitsGame, fold: FoldGame, stack: StackGame, gears: GearsGame, shade: ShadeGame,
};

export default function GameView({ id, seed, level, onDone }: { id: NewGameId; seed: string; level: number; onDone: Done }) {
  const p = useMemo(() => makeGame(id, seed, level), [id, seed, level]);
  const View = VIEWS[id];
  return <View key={seed} p={p} onDone={onDone} />;
}
