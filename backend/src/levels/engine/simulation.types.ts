import { Direction } from '@prisma/client';

export type ObstacleType = 'WALL' | 'WATER' | 'SPIKE' | 'DOOR' | 'PORTAL' | 'ICE';

export interface Obstacle {
  id: string;
  type: ObstacleType;
  x: number;
  y: number;
  properties?: {
    doorColor?: string;
    portalTargetX?: number;
    portalTargetY?: number;
    isActive?: boolean;
    [key: string]: any;
  };
}

export interface Collectible {
  id: string;
  type: 'KEY' | 'COIN' | 'STAR';
  x: number;
  y: number;
  color?: string;
}

export interface StartConfig {
  x: number;
  y: number;
  direction: Direction;
}

export interface GoalConfig {
  x: number;
  y: number;
}

export interface MapLayout {
  obstacles: Obstacle[];
  collectibles?: Collectible[];
}

export type ConditionType =
  | 'PATH_AHEAD'
  | 'OBSTACLE_AHEAD'
  | 'WATER_AHEAD'
  | 'SPIKE_AHEAD'
  | 'ITEM_PRESENT'
  | 'HAS_KEY'
  | 'NOT_AT_GOAL'
  | 'AT_GOAL';

export type BlockType =
  | 'MOVE_FORWARD'
  | 'TURN_LEFT'
  | 'TURN_RIGHT'
  | 'JUMP'
  | 'COLLECT'
  | 'REPEAT'
  | 'IF'
  | 'IF_ELSE'
  | 'WHILE';

export interface BlockInstruction {
  id?: string;
  type: BlockType;
  count?: number; // for REPEAT
  condition?: ConditionType; // for IF, IF_ELSE, WHILE
  negateCondition?: boolean; // for NOT (condition)
  body?: BlockInstruction[]; // for REPEAT, WHILE, IF
  thenBody?: BlockInstruction[]; // for IF, IF_ELSE
  elseBody?: BlockInstruction[]; // for IF_ELSE
}

export interface SimulationStepTrace {
  step: number;
  action: string;
  blockId?: string;
  x: number;
  y: number;
  direction: Direction;
  inventory?: string[];
  event?: 'MOVED' | 'TURNED' | 'COLLECTED' | 'TELEPORTED' | 'JUMPED' | 'GOAL_REACHED' | 'FAILED';
  message?: string;
}

export interface SimulationResult {
  isSuccess: boolean;
  stepsTaken: number;
  finalPosition: { x: number; y: number; direction: Direction };
  errorReason?: string;
  traces: SimulationStepTrace[];
  collectedItems: string[];
}
