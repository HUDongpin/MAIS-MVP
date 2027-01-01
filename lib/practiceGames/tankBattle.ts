// Rules for Mighty Tank Battle: turn the turret through an angle, then fire paint.
// Angles are in degrees, measured from the right and turning left.

export type TankTurn = { degrees: number; direction: "left" | "right" };
export type TankRound = {
  /** Where the turret points before the turn. */
  start: number;
  /** Where the robot stands. With `robots`, they stand evenly all the way around instead. */
  target: number;
  ways: 1 | 2;
  /** The child may turn either way. */
  bothDirections?: true;
  /** Fog hides the dial. This angle between the robot and the straight line is given. */
  fogAngle?: number;
  /** The same turn is repeated once for each robot. */
  robots?: number;
};
export type TankOutcome = "hit" | "before" | "past" | "missed-some";

export const tankStep = 5;
export const tankMaxTurn = 355;

export const tankRounds: readonly TankRound[] = [
  { start: 0, target: 60, ways: 1 },
  { start: 0, target: 135, ways: 1 },
  { start: 40, target: 130, ways: 1 },
  { start: 0, target: 145, ways: 1, fogAngle: 35 },
  { start: 0, target: 120, ways: 2, bothDirections: true },
  { start: 0, target: 0, ways: 2, robots: 8 }
];

const around = (degrees: number) => ((degrees % 360) + 360) % 360;

export function tankMaxTurnFor(round: number) {
  const { bothDirections, robots, start } = tankRounds[round];
  return bothDirections || robots ? tankMaxTurn : 180 - start;
}

export function isTankTurn(value: unknown): value is TankTurn {
  const { degrees, direction } = (value ?? {}) as Partial<TankTurn>;
  return Number.isInteger(degrees) && degrees! % tankStep === 0 && degrees! >= tankStep && degrees! <= tankMaxTurn
    && (direction === "left" || direction === "right");
}

/** Where each shot goes: one, or one after every repeat of the turn. */
export function tankShots(round: number, { degrees, direction }: TankTurn): number[] {
  const { start, robots = 1 } = tankRounds[round];
  const turn = direction === "left" ? degrees : -degrees;
  return Array.from({ length: robots }, (_, shot) => around(start + turn * (shot + 1)));
}

export const tankRobots = (round: number) => {
  const { robots, target } = tankRounds[round];
  return robots ? Array.from({ length: robots }, (_, index) => (360 / robots) * index) : [target];
};

export function tankRobotsHit(round: number, turn: TankTurn): number[] {
  const shots = new Set(tankShots(round, turn));
  return tankRobots(round).filter((robot) => shots.has(robot));
}

export function tankOutcome(round: number, turn: TankTurn): TankOutcome {
  const { start, target, robots } = tankRounds[round];
  if (robots) return tankRobotsHit(round, turn).length === robots ? "hit" : "missed-some";
  const needed = turn.direction === "left" ? around(target - start) : around(start - target);
  return turn.degrees === needed ? "hit" : turn.degrees < needed ? "before" : "past";
}

export const tankWay = ({ degrees, direction }: TankTurn, round: number) =>
  tankRounds[round].robots ? String(Math.min(degrees, 360 - degrees)) : `${direction}:${degrees}`;
