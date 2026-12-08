import { PrismaClient, Difficulty, Direction } from '@prisma/client';
import type { Prisma } from '@prisma/client';

const prisma = new PrismaClient();

type DoorColor = 'GOLD' | 'SILVER' | 'BLUE';
type AllowedBlock =
  | 'MOVE_FORWARD'
  | 'TURN_LEFT'
  | 'TURN_RIGHT'
  | 'JUMP'
  | 'COLLECT'
  | 'REPEAT'
  | 'WHILE'
  | 'IF'
  | 'IF_ELSE';

interface ObstacleEntity {
  id: string;
  type: 'WALL' | 'WATER' | 'DOOR';
  x: number;
  y: number;
  properties?: {
    doorColor: DoorColor;
  };
}

interface CollectibleEntity {
  id: string;
  type: 'KEY';
  color: DoorColor;
  x: number;
  y: number;
}

interface MapLayoutPayload {
  obstacles: ObstacleEntity[];
  collectibles?: CollectibleEntity[];
}

interface StartConfigPayload {
  x: number;
  y: number;
  direction: Direction;
}

interface GoalConfigPayload {
  x: number;
  y: number;
}

interface ChapterSeedInput {
  title: string;
  slug: string;
  description: string;
  order: number;
  isPublished?: boolean;
}

interface LevelSeedInput {
  title: string;
  slug: string;
  description: string;
  order: number;
  difficulty: Difficulty;
  gridWidth: number;
  gridHeight: number;
  startConfig: StartConfigPayload;
  goalConfig: GoalConfigPayload;
  mapLayout: MapLayoutPayload;
  allowedBlocks: AllowedBlock[];
  maxBlocks: number;
  targetBlocks: number;
  rewardXp: number;
  isOfficial?: boolean;
  isPublished?: boolean;
}

const wall = (id: string, x: number, y: number): ObstacleEntity => ({
  id,
  type: 'WALL',
  x,
  y,
});

const water = (id: string, x: number, y: number): ObstacleEntity => ({
  id,
  type: 'WATER',
  x,
  y,
});

const door = (id: string, x: number, y: number, doorColor: DoorColor): ObstacleEntity => ({
  id,
  type: 'DOOR',
  x,
  y,
  properties: { doorColor },
});

const key = (id: string, color: DoorColor, x: number, y: number): CollectibleEntity => ({
  id,
  type: 'KEY',
  color,
  x,
  y,
});

const wallCoords = (prefix: string, coords: ReadonlyArray<readonly [number, number]>): ObstacleEntity[] =>
  coords.map(([x, y], idx) => wall(`${prefix}-${idx + 1}`, x, y));

const waterCoords = (prefix: string, coords: ReadonlyArray<readonly [number, number]>): ObstacleEntity[] =>
  coords.map(([x, y], idx) => water(`${prefix}-${idx + 1}`, x, y));

async function upsertChapter(input: ChapterSeedInput) {
  const payload = {
    title: input.title,
    slug: input.slug,
    description: input.description,
    order: input.order,
    isPublished: input.isPublished ?? true,
  };

  return prisma.chapter.upsert({
    where: { order: payload.order },
    update: { ...payload },
    create: { ...payload },
  });
}

async function upsertLevel(chapterId: number, input: LevelSeedInput) {
  const payload = {
    title: input.title,
    slug: input.slug,
    description: input.description,
    chapterId,
    order: input.order,
    difficulty: input.difficulty,
    isOfficial: input.isOfficial ?? true,
    gridWidth: input.gridWidth,
    gridHeight: input.gridHeight,
    startConfig: input.startConfig as unknown as Prisma.InputJsonValue,
    goalConfig: input.goalConfig as unknown as Prisma.InputJsonValue,
    mapLayout: input.mapLayout as unknown as Prisma.InputJsonValue,
    allowedBlocks: input.allowedBlocks,
    maxBlocks: input.maxBlocks,
    targetBlocks: input.targetBlocks,
    rewardXp: input.rewardXp,
    isPublished: input.isPublished ?? true,
  };

  return prisma.level.upsert({
    where: { slug: payload.slug },
    update: { ...payload },
    create: { ...payload },
  });
}

const CHAPTER_1_LEVELS: LevelSeedInput[] = [
  {
    title: 'Courtyard Vectors',
    slug: 'courtyard-vectors',
    description:
      'Traverse the open pillar courtyard to the northeast flag. Multiple paths exist, but minimizing turns is the key to a 3-star route.',
    order: 1,
    difficulty: Difficulty.BEGINNER,
    gridWidth: 6,
    gridHeight: 6,
    startConfig: { x: 0, y: 4, direction: Direction.EAST },
    goalConfig: { x: 5, y: 0 },
    mapLayout: {
      obstacles: wallCoords('wall', [
        [2, 1],
        [1, 2],
        [5, 2],
        [4, 3],
        [4, 4],
      ]),
      collectibles: [],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT'],
    maxBlocks: 18,
    targetBlocks: 11,
    rewardXp: 75,
  },
  {
    title: 'Parity Archipelago',
    slug: 'parity-archipelago',
    description:
      'Two deep rivers divide the islands. Align your 2-tile JUMP parity to clear both channels and compress straight stretches across dry land.',
    order: 2,
    difficulty: Difficulty.BEGINNER,
    gridWidth: 7,
    gridHeight: 6,
    startConfig: { x: 0, y: 4, direction: Direction.EAST },
    goalConfig: { x: 6, y: 1 },
    mapLayout: {
      obstacles: [
        ...waterCoords('water-west', [
          [2, 0],
          [2, 1],
          [2, 2],
          [2, 3],
          [2, 4],
          [2, 5],
        ]),
        ...waterCoords('water-east', [
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 3],
          [4, 4],
          [4, 5],
        ]),
        ...wallCoords('wall', [
          [3, 3],
          [3, 4],
          [5, 0],
          [5, 2],
        ]),
      ],
      collectibles: [],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'JUMP'],
    maxBlocks: 16,
    targetBlocks: 8,
    rewardXp: 100,
  },
  {
    title: 'The Gilded Vault',
    slug: 'the-gilded-vault',
    description:
      'The finish flag is sealed inside the north vault. Roam the open hall to COLLECT the Gold Key, then unlock the Gold Door.',
    order: 3,
    difficulty: Difficulty.BEGINNER,
    gridWidth: 7,
    gridHeight: 6,
    startConfig: { x: 1, y: 4, direction: Direction.NORTH },
    goalConfig: { x: 5, y: 0 },
    mapLayout: {
      obstacles: [
        door('door-gold', 5, 1, 'GOLD'),
        ...wallCoords('vault', [
          [4, 0],
          [6, 0],
        ]),
        ...wallCoords('pillar', [
          [0, 2],
          [2, 2],
          [3, 3],
          [5, 4],
        ]),
      ],
      collectibles: [key('key-gold', 'GOLD', 1, 1)],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'COLLECT'],
    maxBlocks: 18,
    targetBlocks: 11,
    rewardXp: 125,
  },
  {
    title: 'Double-Lock Atrium',
    slug: 'double-lock-atrium',
    description:
      'Solve the key dependency chain: claim the Gold Key in the open atrium to breach the Silver Chamber, then unlock the eastern vault.',
    order: 4,
    difficulty: Difficulty.INTERMEDIATE,
    gridWidth: 7,
    gridHeight: 6,
    startConfig: { x: 1, y: 4, direction: Direction.EAST },
    goalConfig: { x: 6, y: 1 },
    mapLayout: {
      obstacles: [
        door('door-gold', 3, 2, 'GOLD'),
        door('door-silver', 5, 1, 'SILVER'),
        ...wallCoords('vault', [
          [2, 0],
          [2, 1],
          [2, 2],
          [4, 2],
          [5, 2],
          [6, 2],
          [5, 0],
          [6, 0],
        ]),
        ...wallCoords('pillar', [
          [0, 1],
          [1, 1],
          [5, 4],
        ]),
      ],
      collectibles: [key('key-gold', 'GOLD', 3, 4), key('key-silver', 'SILVER', 4, 1)],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'COLLECT'],
    maxBlocks: 20,
    targetBlocks: 12,
    rewardXp: 140,
  },
  {
    title: 'Moat of Two Seals',
    slug: 'moat-of-two-seals',
    description:
      'Combine 2-tile water leaps with sequential key unlocking: grab the Gold Key across the pond, vault the central moat, and breach the Blue Sanctum.',
    order: 5,
    difficulty: Difficulty.INTERMEDIATE,
    gridWidth: 8,
    gridHeight: 7,
    startConfig: { x: 0, y: 5, direction: Direction.EAST },
    goalConfig: { x: 6, y: 1 },
    mapLayout: {
      obstacles: [
        ...waterCoords('pond', [
          [1, 4],
          [1, 5],
        ]),
        ...waterCoords('moat', [
          [3, 0],
          [3, 1],
          [3, 2],
          [3, 3],
          [3, 4],
          [3, 5],
          [3, 6],
        ]),
        door('door-gold', 5, 3, 'GOLD'),
        door('door-blue', 6, 2, 'BLUE'),
        ...wallCoords('vault', [
          [5, 0],
          [6, 0],
          [7, 0],
          [4, 1],
          [5, 1],
          [7, 1],
          [4, 2],
          [7, 2],
          [6, 3],
          [7, 3],
          [5, 4],
          [6, 4],
          [5, 5],
        ]),
        ...wallCoords('pillar', [[1, 1]]),
      ],
      collectibles: [key('key-gold', 'GOLD', 2, 5), key('key-blue', 'BLUE', 5, 2)],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'JUMP', 'COLLECT'],
    maxBlocks: 22,
    targetBlocks: 14,
    rewardXp: 150,
  },
];

const CHAPTER_2_LEVELS: LevelSeedInput[] = [
  {
    title: 'Rhythmic Stepping Stones',
    slug: 'rhythmic-stepping-stones',
    description:
      'Four parallel rivers split the stepped archipelago. Find the repeating diagonal loop invariant with REPEAT and JUMP to cross in just 7 blocks.',
    order: 1,
    difficulty: Difficulty.INTERMEDIATE,
    gridWidth: 9,
    gridHeight: 7,
    startConfig: { x: 0, y: 6, direction: Direction.EAST },
    goalConfig: { x: 8, y: 0 },
    mapLayout: {
      obstacles: [
        ...waterCoords('river-1', [
          [1, 0],
          [1, 1],
          [1, 2],
          [1, 3],
          [1, 4],
          [1, 5],
          [1, 6],
        ]),
        ...waterCoords('river-2', [
          [3, 0],
          [3, 1],
          [3, 2],
          [3, 3],
          [3, 4],
          [3, 5],
          [3, 6],
        ]),
        ...waterCoords('river-3', [
          [5, 0],
          [5, 1],
          [5, 2],
          [5, 3],
          [5, 4],
          [5, 5],
          [5, 6],
        ]),
        ...waterCoords('river-4', [
          [7, 0],
          [7, 1],
          [7, 2],
          [7, 3],
          [7, 4],
          [7, 5],
          [7, 6],
        ]),
        ...wallCoords('step', [
          [2, 0],
          [2, 1],
          [2, 2],
          [4, 0],
          [4, 1],
          [4, 5],
          [4, 6],
          [6, 0],
          [6, 4],
          [6, 5],
          [6, 6],
          [8, 3],
          [8, 4],
          [8, 5],
          [8, 6],
        ]),
      ],
      collectibles: [],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'JUMP', 'REPEAT'],
    maxBlocks: 20,
    targetBlocks: 7,
    rewardXp: 175,
  },
  {
    title: 'Spiral Key Harvest',
    slug: 'spiral-key-harvest',
    description:
      'Three keys sit at symmetric corners of a wide plaza guarding a triple-sealed vault. Nest REPEAT loops to sweep all three keys cleanly.',
    order: 2,
    difficulty: Difficulty.INTERMEDIATE,
    gridWidth: 9,
    gridHeight: 8,
    startConfig: { x: 1, y: 6, direction: Direction.NORTH },
    goalConfig: { x: 3, y: 6 },
    mapLayout: {
      obstacles: [
        door('door-gold', 6, 6, 'GOLD'),
        door('door-silver', 5, 6, 'SILVER'),
        door('door-blue', 4, 6, 'BLUE'),
        ...wallCoords('vault', [
          [2, 5],
          [3, 5],
          [4, 5],
          [5, 5],
          [6, 5],
          [2, 6],
          [2, 7],
          [3, 7],
          [4, 7],
          [5, 7],
          [6, 7],
        ]),
        ...wallCoords('pillar', [
          [3, 2],
          [5, 2],
          [3, 3],
          [5, 3],
        ]),
      ],
      collectibles: [
        key('key-gold', 'GOLD', 1, 0),
        key('key-silver', 'SILVER', 7, 0),
        key('key-blue', 'BLUE', 7, 6),
      ],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'COLLECT', 'REPEAT'],
    maxBlocks: 18,
    targetBlocks: 7,
    rewardXp: 200,
  },
  {
    title: 'Moat Vault Relay',
    slug: 'moat-vault-relay',
    description:
      'Canals space out the islands with a step-and-leap cadence. Use nested REPEAT loops to collect Gold and Silver keys, then breach the northern island vault.',
    order: 3,
    difficulty: Difficulty.INTERMEDIATE,
    gridWidth: 8,
    gridHeight: 8,
    startConfig: { x: 0, y: 6, direction: Direction.EAST },
    goalConfig: { x: 3, y: 2 },
    mapLayout: {
      obstacles: [
        ...waterCoords('canal-w', [
          [2, 0],
          [2, 1],
          [2, 2],
          [2, 3],
          [2, 4],
          [2, 5],
          [2, 6],
          [2, 7],
        ]),
        ...waterCoords('canal-e', [
          [5, 0],
          [5, 1],
          [5, 2],
          [5, 3],
          [5, 4],
          [5, 5],
          [5, 6],
          [5, 7],
        ]),
        ...waterCoords('canal-ne', [
          [6, 1],
          [7, 1],
          [6, 4],
          [7, 4],
        ]),
        door('door-gold', 4, 1, 'GOLD'),
        door('door-silver', 3, 1, 'SILVER'),
        ...wallCoords('vault', [
          [3, 0],
          [4, 2],
          [3, 3],
          [4, 3],
          [3, 4],
          [1, 1],
          [1, 2],
        ]),
      ],
      collectibles: [key('key-silver', 'SILVER', 6, 6), key('key-gold', 'GOLD', 6, 0)],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'JUMP', 'COLLECT', 'REPEAT'],
    maxBlocks: 22,
    targetBlocks: 13,
    rewardXp: 225,
  },
  {
    title: 'Radial Key Sweep',
    slug: 'radial-key-sweep',
    description:
      'Three open wings radiate from the central rotunda while the triple-locked vault lies west. Write an O(n²) nested REPEAT sweep to collect all three keys and return to center.',
    order: 4,
    difficulty: Difficulty.INTERMEDIATE,
    gridWidth: 9,
    gridHeight: 9,
    startConfig: { x: 4, y: 4, direction: Direction.NORTH },
    goalConfig: { x: 0, y: 4 },
    mapLayout: {
      obstacles: [
        door('door-gold', 3, 4, 'GOLD'),
        door('door-silver', 2, 4, 'SILVER'),
        door('door-blue', 1, 4, 'BLUE'),
        ...wallCoords('vault', [
          [0, 3],
          [1, 3],
          [2, 3],
          [3, 3],
          [0, 5],
          [1, 5],
          [2, 5],
          [3, 5],
        ]),
        ...wallCoords('pillar', [
          [2, 1],
          [6, 1],
          [7, 2],
          [6, 6],
          [7, 7],
          [2, 7],
        ]),
      ],
      collectibles: [
        key('key-gold', 'GOLD', 4, 1),
        key('key-silver', 'SILVER', 7, 4),
        key('key-blue', 'BLUE', 4, 7),
      ],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'COLLECT', 'REPEAT'],
    maxBlocks: 22,
    targetBlocks: 11,
    rewardXp: 250,
  },
  {
    title: 'Concentric Bastion',
    slug: 'concentric-bastion',
    description:
      'Leap the flooded outer circuit with nested REPEAT loops to claim all three keys, then vault the moat and spiral through the triple-door inner sanctum.',
    order: 5,
    difficulty: Difficulty.ADVANCED,
    gridWidth: 9,
    gridHeight: 9,
    startConfig: { x: 0, y: 8, direction: Direction.NORTH },
    goalConfig: { x: 4, y: 4 },
    mapLayout: {
      obstacles: [
        ...waterCoords('moat-ring', [
          [2, 2],
          [3, 2],
          [4, 2],
          [5, 2],
          [6, 2],
          [7, 2],
          [2, 7],
          [3, 7],
          [4, 7],
          [5, 7],
          [6, 7],
          [7, 7],
          [2, 3],
          [2, 4],
          [2, 5],
          [2, 6],
          [7, 3],
          [7, 4],
          [7, 5],
          [7, 6],
        ]),
        ...waterCoords('outer-pool', [
          [0, 5],
          [0, 3],
          [3, 0],
          [5, 0],
          [8, 3],
          [8, 5],
        ]),
        door('door-gold', 5, 6, 'GOLD'),
        door('door-silver', 5, 5, 'SILVER'),
        door('door-blue', 4, 5, 'BLUE'),
        ...wallCoords('vault', [
          [4, 3],
          [5, 3],
          [3, 4],
          [5, 4],
          [6, 4],
          [3, 5],
          [6, 5],
          [3, 6],
          [4, 6],
          [5, 8],
        ]),
      ],
      collectibles: [
        key('key-gold', 'GOLD', 0, 0),
        key('key-silver', 'SILVER', 8, 0),
        key('key-blue', 'BLUE', 8, 8),
      ],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'JUMP', 'COLLECT', 'REPEAT'],
    maxBlocks: 24,
    targetBlocks: 13,
    rewardXp: 275,
  },
];

const CHAPTER_3_LEVELS: LevelSeedInput[] = [
  {
    title: 'Hydro-Sensor Courtyard',
    slug: 'hydro-sensor-courtyard',
    description:
      'Build an autonomous 3-branch reactive solver using WHILE and nested IF-ELSE: leap water hazards, advance on clear tiles, and turn right at walls to reach the central island.',
    order: 1,
    difficulty: Difficulty.INTERMEDIATE,
    gridWidth: 8,
    gridHeight: 8,
    startConfig: { x: 0, y: 7, direction: Direction.NORTH },
    goalConfig: { x: 4, y: 4 },
    mapLayout: {
      obstacles: [
        ...waterCoords('stream', [
          [0, 5],
          [0, 2],
          [2, 0],
          [5, 0],
          [7, 3],
          [5, 7],
        ]),
        ...waterCoords('sanctuary-moat', [
          [3, 3],
          [4, 3],
          [3, 4],
          [5, 4],
          [4, 5],
        ]),
        ...wallCoords('bastion', [
          [2, 2],
          [3, 2],
          [4, 2],
          [5, 2],
          [2, 3],
          [5, 3],
          [2, 4],
          [2, 5],
          [3, 5],
          [5, 5],
          [2, 6],
          [3, 6],
          [2, 7],
          [3, 7],
        ]),
      ],
      collectibles: [],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'JUMP', 'WHILE', 'IF', 'IF_ELSE'],
    maxBlocks: 24,
    targetBlocks: 6,
    rewardXp: 300,
  },
  {
    title: 'Key-Seeking Automaton',
    slug: 'key-seeking-automaton',
    description:
      'Design a 2-phase finite state machine: patrol with WHILE (NOT HAS_KEY) until acquiring the Gold Key, then transition into a direct assault through the Gold Vault.',
    order: 2,
    difficulty: Difficulty.ADVANCED,
    gridWidth: 8,
    gridHeight: 8,
    startConfig: { x: 0, y: 7, direction: Direction.NORTH },
    goalConfig: { x: 2, y: 3 },
    mapLayout: {
      obstacles: [
        door('door-gold', 3, 3, 'GOLD'),
        ...wallCoords('vault', [
          [1, 3],
          [2, 2],
          [3, 2],
          [2, 4],
          [3, 4],
        ]),
        ...wallCoords('deflector', [
          [7, 4],
          [5, 6],
          [4, 1],
        ]),
      ],
      collectibles: [key('key-gold', 'GOLD', 5, 3)],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'COLLECT', 'WHILE', 'IF', 'IF_ELSE'],
    maxBlocks: 20,
    targetBlocks: 7,
    rewardXp: 350,
  },
  {
    title: 'Twin-Vault State Machine',
    slug: 'twin-vault-state-machine',
    description:
      'Two asymmetric chambers guard the Gold and Silver doors. Wrap a reactive WHILE (NOT HAS_KEY) state machine inside REPEAT so one adaptive algorithm cracks both rooms.',
    order: 3,
    difficulty: Difficulty.ADVANCED,
    gridWidth: 9,
    gridHeight: 7,
    startConfig: { x: 0, y: 5, direction: Direction.NORTH },
    goalConfig: { x: 8, y: 5 },
    mapLayout: {
      obstacles: [
        door('door-gold', 3, 5, 'GOLD'),
        door('door-silver', 7, 5, 'SILVER'),
        ...wallCoords('divider-1', [
          [3, 0],
          [3, 1],
          [3, 2],
          [3, 3],
          [3, 4],
          [3, 6],
        ]),
        ...wallCoords('divider-2', [
          [7, 0],
          [7, 1],
          [7, 2],
          [7, 3],
          [7, 4],
          [7, 6],
          [8, 4],
          [8, 6],
        ]),
        ...wallCoords('room-shape', [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 5],
          [1, 6],
          [5, 5],
          [5, 6],
        ]),
      ],
      collectibles: [key('key-gold', 'GOLD', 2, 5), key('key-silver', 'SILVER', 6, 5)],
    },
    allowedBlocks: [
      'MOVE_FORWARD',
      'TURN_LEFT',
      'TURN_RIGHT',
      'COLLECT',
      'REPEAT',
      'WHILE',
      'IF',
      'IF_ELSE',
    ],
    maxBlocks: 24,
    targetBlocks: 10,
    rewardXp: 400,
  },
  {
    title: 'Binary Beacon Labyrinth',
    slug: 'binary-beacon-labyrinth',
    description:
      'Without JUMP, water pools act as directional beacons. Program a dual-sensor state machine that turns left at water and right at walls to navigate the multi-room arena.',
    order: 4,
    difficulty: Difficulty.ADVANCED,
    gridWidth: 9,
    gridHeight: 9,
    startConfig: { x: 0, y: 8, direction: Direction.NORTH },
    goalConfig: { x: 5, y: 6 },
    mapLayout: {
      obstacles: [
        ...waterCoords('beacon', [
          [3, 4],
          [7, 3],
        ]),
        ...wallCoords('divider', [
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 4],
          [5, 4],
          [6, 4],
          [7, 4],
          [4, 5],
          [4, 6],
          [4, 7],
          [4, 8],
        ]),
      ],
      collectibles: [],
    },
    allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'REPEAT', 'WHILE', 'IF', 'IF_ELSE'],
    maxBlocks: 24,
    targetBlocks: 6,
    rewardXp: 450,
  },
  {
    title: 'Grand Automaton Nexus',
    slug: 'grand-automaton-nexus',
    description:
      'Final trial: combine a hydro-reactive key-hunting phase with a key-consuming return march across southern water channels to breach the sealed Gold Citadel.',
    order: 5,
    difficulty: Difficulty.ADVANCED,
    gridWidth: 9,
    gridHeight: 9,
    startConfig: { x: 0, y: 0, direction: Direction.EAST },
    goalConfig: { x: 1, y: 6 },
    mapLayout: {
      obstacles: [
        ...waterCoords('outer-moat', [
          [2, 0],
          [5, 0],
          [8, 2],
          [6, 5],
          [7, 5],
          [8, 5],
          [6, 7],
          [3, 7],
        ]),
        ...waterCoords('inner-moat', [
          [3, 5],
          [4, 5],
          [3, 6],
          [4, 6],
        ]),
        door('door-gold', 1, 7, 'GOLD'),
        ...wallCoords('citadel', [
          [0, 4],
          [1, 4],
          [2, 4],
          [3, 4],
          [4, 4],
          [5, 4],
          [0, 5],
          [1, 5],
          [2, 5],
          [5, 5],
          [0, 6],
          [2, 6],
          [5, 6],
          [0, 7],
          [0, 8],
          [1, 8],
          [2, 8],
          [8, 8],
        ]),
        ...wallCoords('pillar', [
          [3, 2],
          [5, 2],
        ]),
      ],
      collectibles: [key('key-gold', 'GOLD', 8, 7)],
    },
    allowedBlocks: [
      'MOVE_FORWARD',
      'TURN_LEFT',
      'TURN_RIGHT',
      'JUMP',
      'COLLECT',
      'REPEAT',
      'WHILE',
      'IF',
      'IF_ELSE',
    ],
    maxBlocks: 25,
    targetBlocks: 14,
    rewardXp: 500,
  },
];

const CAMPAIGN_CHAPTERS: ReadonlyArray<{
  chapter: ChapterSeedInput;
  levels: LevelSeedInput[];
}> = [
  {
    chapter: {
      title: 'Citadel of Sequence',
      slug: 'citadel-of-sequence',
      description:
        'Master turn minimization, 2-tile jump parity across water moats, and multi-key vault dependencies in open arenas.',
      order: 1,
    },
    levels: CHAPTER_1_LEVELS,
  },
  {
    chapter: {
      title: 'Sanctum of Iteration',
      slug: 'sanctum-of-iteration',
      description:
        'Compress repetitive paths into loop invariants, rhythmic jump patterns, and nested O(n²) sweeps with REPEAT.',
      order: 2,
    },
    levels: CHAPTER_2_LEVELS,
  },
  {
    chapter: {
      title: 'Automata of the Frontier',
      slug: 'automata-of-the-frontier',
      description:
        'Architect autonomous reactive state machines using WHILE, IF, and IF-ELSE sensors to conquer adaptive vaults.',
      order: 3,
    },
    levels: CHAPTER_3_LEVELS,
  },
];

async function main() {
  console.log('Seeding campaign chapters and 15 puzzle levels...');

  for (const { chapter: chapterInput, levels } of CAMPAIGN_CHAPTERS) {
    const chapter = await upsertChapter(chapterInput);
    console.log(`Chapter ${chapter.order}: ${chapter.title} (ID: ${chapter.id})`);

    for (const levelInput of levels) {
      const level = await upsertLevel(chapter.id, levelInput);
      console.log(
        `  - [${chapter.order}.${level.order}] ${level.title} (${level.slug}) — ${level.gridWidth}x${level.gridHeight}, par ${level.targetBlocks}/${level.maxBlocks}`,
      );
    }
  }

  console.log('Seeding completed successfully (3 chapters, 15 levels)!');
}

main()
  .catch((error) => {
    console.error('Error during seeding:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
