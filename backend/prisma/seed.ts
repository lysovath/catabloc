import { PrismaClient, Difficulty, Direction } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding campaign chapters and levels...');

  // 1. Upsert Chapter 1
  const chapter1 = await prisma.chapter.upsert({
    where: { slug: 'forest-of-logic' },
    update: {
      title: 'Forest of Logic',
      description: 'Learn sequence, rotation, obstacle jumping, and puzzle keys.',
      order: 1,
      isPublished: true,
    },
    create: {
      title: 'Forest of Logic',
      slug: 'forest-of-logic',
      description: 'Learn sequence, rotation, obstacle jumping, and puzzle keys.',
      order: 1,
      isPublished: true,
    },
  });

  console.log(`Chapter created/updated: ${chapter1.title} (ID: ${chapter1.id})`);

  // 2. Upsert Level 1: First Steps
  await prisma.level.upsert({
    where: { slug: 'first-steps' },
    update: {
      title: 'First Steps',
      slug: 'first-steps',
      description: 'Program the robot to move straight ahead to the finish flag.',
      chapterId: chapter1.id,
      order: 1,
      difficulty: Difficulty.BEGINNER,
      isOfficial: true,
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 2, direction: Direction.EAST },
      goalConfig: { x: 3, y: 2 },
      mapLayout: { obstacles: [] },
      allowedBlocks: ['MOVE_FORWARD'],
      maxBlocks: 5,
      targetBlocks: 3,
      rewardXp: 50,
      isPublished: true,
    },
    create: {
      title: 'First Steps',
      slug: 'first-steps',
      description: 'Program the robot to move straight ahead to the finish flag.',
      chapterId: chapter1.id,
      order: 1,
      difficulty: Difficulty.BEGINNER,
      isOfficial: true,
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 2, direction: Direction.EAST },
      goalConfig: { x: 3, y: 2 },
      mapLayout: { obstacles: [] },
      allowedBlocks: ['MOVE_FORWARD'],
      maxBlocks: 5,
      targetBlocks: 3,
      rewardXp: 50,
      isPublished: true,
    },
  });

  // 3. Upsert Level 2: Turning Corners
  await prisma.level.upsert({
    where: { slug: 'turning-corners' },
    update: {
      title: 'Turning Corners',
      slug: 'turning-corners',
      description: 'Navigate around stone barriers using turns and forward movement.',
      chapterId: chapter1.id,
      order: 2,
      difficulty: Difficulty.BEGINNER,
      isOfficial: true,
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 1, y: 3, direction: Direction.NORTH },
      goalConfig: { x: 3, y: 1 },
      mapLayout: {
        obstacles: [
          { id: 'wall-1', type: 'WALL', x: 2, y: 2 },
          { id: 'wall-2', type: 'WALL', x: 1, y: 2 },
        ],
      },
      allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT'],
      maxBlocks: 8,
      targetBlocks: 5,
      rewardXp: 75,
      isPublished: true,
    },
    create: {
      title: 'Turning Corners',
      slug: 'turning-corners',
      description: 'Navigate around stone barriers using turns and forward movement.',
      chapterId: chapter1.id,
      order: 2,
      difficulty: Difficulty.BEGINNER,
      isOfficial: true,
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 1, y: 3, direction: Direction.NORTH },
      goalConfig: { x: 3, y: 1 },
      mapLayout: {
        obstacles: [
          { id: 'wall-1', type: 'WALL', x: 2, y: 2 },
          { id: 'wall-2', type: 'WALL', x: 1, y: 2 },
        ],
      },
      allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT'],
      maxBlocks: 8,
      targetBlocks: 5,
      rewardXp: 75,
      isPublished: true,
    },
  });

  // 4. Upsert Level 3: Leap of Faith
  await prisma.level.upsert({
    where: { slug: 'leap-of-faith' },
    update: {
      title: 'Leap of Faith',
      slug: 'leap-of-faith',
      description: 'Water streams block your path. Use JUMP to safely clear the hazard!',
      chapterId: chapter1.id,
      order: 3,
      difficulty: Difficulty.INTERMEDIATE,
      isOfficial: true,
      gridWidth: 6,
      gridHeight: 5,
      startConfig: { x: 0, y: 2, direction: Direction.EAST },
      goalConfig: { x: 4, y: 2 },
      mapLayout: {
        obstacles: [
          { id: 'water-1', type: 'WATER', x: 1, y: 2 },
          { id: 'water-2', type: 'WATER', x: 3, y: 2 },
        ],
      },
      allowedBlocks: ['MOVE_FORWARD', 'JUMP'],
      maxBlocks: 6,
      targetBlocks: 3,
      rewardXp: 100,
      isPublished: true,
    },
    create: {
      title: 'Leap of Faith',
      slug: 'leap-of-faith',
      description: 'Water streams block your path. Use JUMP to safely clear the hazard!',
      chapterId: chapter1.id,
      order: 3,
      difficulty: Difficulty.INTERMEDIATE,
      isOfficial: true,
      gridWidth: 6,
      gridHeight: 5,
      startConfig: { x: 0, y: 2, direction: Direction.EAST },
      goalConfig: { x: 4, y: 2 },
      mapLayout: {
        obstacles: [
          { id: 'water-1', type: 'WATER', x: 1, y: 2 },
          { id: 'water-2', type: 'WATER', x: 3, y: 2 },
        ],
      },
      allowedBlocks: ['MOVE_FORWARD', 'JUMP'],
      maxBlocks: 6,
      targetBlocks: 3,
      rewardXp: 100,
      isPublished: true,
    },
  });

  // 5. Upsert Level 4: The Ancient Vault
  await prisma.level.upsert({
    where: { slug: 'the-ancient-vault' },
    update: {
      title: 'The Ancient Vault',
      slug: 'the-ancient-vault',
      description: 'Collect the Golden Key to unlock the door and claim the relic!',
      chapterId: chapter1.id,
      order: 4,
      difficulty: Difficulty.INTERMEDIATE,
      isOfficial: true,
      gridWidth: 6,
      gridHeight: 6,
      startConfig: { x: 1, y: 4, direction: Direction.NORTH },
      goalConfig: { x: 4, y: 1 },
      mapLayout: {
        collectibles: [
          { id: 'key-gold', type: 'KEY', color: 'GOLD', x: 1, y: 1 },
        ],
        obstacles: [
          { id: 'door-gold', type: 'DOOR', x: 3, y: 1, properties: { doorColor: 'GOLD' } },
          { id: 'wall-1', type: 'WALL', x: 2, y: 1 },
          { id: 'wall-2', type: 'WALL', x: 2, y: 2 },
          { id: 'wall-3', type: 'WALL', x: 2, y: 3 },
        ],
      },
      allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'COLLECT'],
      maxBlocks: 12,
      targetBlocks: 7,
      rewardXp: 150,
      isPublished: true,
    },
    create: {
      title: 'The Ancient Vault',
      slug: 'the-ancient-vault',
      description: 'Collect the Golden Key to unlock the door and claim the relic!',
      chapterId: chapter1.id,
      order: 4,
      difficulty: Difficulty.INTERMEDIATE,
      isOfficial: true,
      gridWidth: 6,
      gridHeight: 6,
      startConfig: { x: 1, y: 4, direction: Direction.NORTH },
      goalConfig: { x: 4, y: 1 },
      mapLayout: {
        collectibles: [
          { id: 'key-gold', type: 'KEY', color: 'GOLD', x: 1, y: 1 },
        ],
        obstacles: [
          { id: 'door-gold', type: 'DOOR', x: 3, y: 1, properties: { doorColor: 'GOLD' } },
          { id: 'wall-1', type: 'WALL', x: 2, y: 1 },
          { id: 'wall-2', type: 'WALL', x: 2, y: 2 },
          { id: 'wall-3', type: 'WALL', x: 2, y: 3 },
        ],
      },
      allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'COLLECT'],
      maxBlocks: 12,
      targetBlocks: 7,
      rewardXp: 150,
      isPublished: true,
    },
  });

  // 6. Upsert Level 5: The Smart Pathfinder (Control Flow & Conditionals)
  await prisma.level.upsert({
    where: { slug: 'the-smart-pathfinder' },
    update: {
      title: 'The Smart Pathfinder',
      slug: 'the-smart-pathfinder',
      description:
        'A hazardous trail! Program an autonomous solver using WHILE loops and IF-ELSE hazard detection.',
      chapterId: chapter1.id,
      order: 5,
      difficulty: Difficulty.INTERMEDIATE,
      isOfficial: true,
      gridWidth: 7,
      gridHeight: 5,
      startConfig: { x: 0, y: 2, direction: Direction.EAST },
      goalConfig: { x: 6, y: 2 },
      mapLayout: {
        obstacles: [
          { id: 'water-1', type: 'WATER', x: 2, y: 2 },
          { id: 'water-2', type: 'WATER', x: 4, y: 2 },
          { id: 'wall-top-1', type: 'WALL', x: 1, y: 1 },
          { id: 'wall-top-2', type: 'WALL', x: 2, y: 1 },
          { id: 'wall-top-3', type: 'WALL', x: 3, y: 1 },
          { id: 'wall-top-4', type: 'WALL', x: 4, y: 1 },
          { id: 'wall-top-5', type: 'WALL', x: 5, y: 1 },
          { id: 'wall-bot-1', type: 'WALL', x: 1, y: 3 },
          { id: 'wall-bot-2', type: 'WALL', x: 2, y: 3 },
          { id: 'wall-bot-3', type: 'WALL', x: 3, y: 3 },
          { id: 'wall-bot-4', type: 'WALL', x: 4, y: 3 },
          { id: 'wall-bot-5', type: 'WALL', x: 5, y: 3 },
        ],
      },
      allowedBlocks: [
        'MOVE_FORWARD',
        'TURN_LEFT',
        'TURN_RIGHT',
        'JUMP',
        'REPEAT',
        'WHILE',
        'IF',
        'IF_ELSE',
      ],
      maxBlocks: 8,
      targetBlocks: 4,
      rewardXp: 200,
      isPublished: true,
    },
    create: {
      title: 'The Smart Pathfinder',
      slug: 'the-smart-pathfinder',
      description:
        'A hazardous trail! Program an autonomous solver using WHILE loops and IF-ELSE hazard detection.',
      chapterId: chapter1.id,
      order: 5,
      difficulty: Difficulty.INTERMEDIATE,
      isOfficial: true,
      gridWidth: 7,
      gridHeight: 5,
      startConfig: { x: 0, y: 2, direction: Direction.EAST },
      goalConfig: { x: 6, y: 2 },
      mapLayout: {
        obstacles: [
          { id: 'water-1', type: 'WATER', x: 2, y: 2 },
          { id: 'water-2', type: 'WATER', x: 4, y: 2 },
          { id: 'wall-top-1', type: 'WALL', x: 1, y: 1 },
          { id: 'wall-top-2', type: 'WALL', x: 2, y: 1 },
          { id: 'wall-top-3', type: 'WALL', x: 3, y: 1 },
          { id: 'wall-top-4', type: 'WALL', x: 4, y: 1 },
          { id: 'wall-top-5', type: 'WALL', x: 5, y: 1 },
          { id: 'wall-bot-1', type: 'WALL', x: 1, y: 3 },
          { id: 'wall-bot-2', type: 'WALL', x: 2, y: 3 },
          { id: 'wall-bot-3', type: 'WALL', x: 3, y: 3 },
          { id: 'wall-bot-4', type: 'WALL', x: 4, y: 3 },
          { id: 'wall-bot-5', type: 'WALL', x: 5, y: 3 },
        ],
      },
      allowedBlocks: [
        'MOVE_FORWARD',
        'TURN_LEFT',
        'TURN_RIGHT',
        'JUMP',
        'REPEAT',
        'WHILE',
        'IF',
        'IF_ELSE',
      ],
      maxBlocks: 8,
      targetBlocks: 4,
      rewardXp: 200,
      isPublished: true,
    },
  });

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
