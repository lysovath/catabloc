import { Direction } from '@prisma/client';
import {
  BlockInstruction,
  Collectible,
  ConditionType,
  GoalConfig,
  MapLayout,
  SimulationResult,
  SimulationStepTrace,
  StartConfig,
} from './simulation.types.js';

const DIRECTION_ORDER: Direction[] = [
  Direction.NORTH,
  Direction.EAST,
  Direction.SOUTH,
  Direction.WEST,
];

const DIRECTION_VECTORS: Record<Direction, { dx: number; dy: number }> = {
  [Direction.NORTH]: { dx: 0, dy: -1 },
  [Direction.EAST]: { dx: 1, dy: 0 },
  [Direction.SOUTH]: { dx: 0, dy: 1 },
  [Direction.WEST]: { dx: -1, dy: 0 },
};

export class SimulationEngine {
  private static readonly MAX_STEPS = 500;

  static simulate(params: {
    gridWidth: number;
    gridHeight: number;
    startConfig: StartConfig;
    goalConfig: GoalConfig;
    mapLayout: MapLayout;
    instructions: BlockInstruction[];
  }): SimulationResult {
    const { gridWidth, gridHeight, startConfig, goalConfig, mapLayout, instructions } = params;

    let currentX = startConfig.x;
    let currentY = startConfig.y;
    let currentDir = startConfig.direction;
    let stepsCount = 0;
    let isTerminated = false;
    let failureReason: string | undefined;

    const inventory: string[] = [];
    const collectedItemIds = new Set<string>();
    const openedDoorIds = new Set<string>();
    const traces: SimulationStepTrace[] = [];

    // Helper to log initial position
    traces.push({
      step: 0,
      action: 'START',
      x: currentX,
      y: currentY,
      direction: currentDir,
      inventory: [...inventory],
      event: 'MOVED',
      message: 'Started level simulation',
    });

    // Auto-collect any item on start tile
    this.collectTileItems(
      currentX,
      currentY,
      mapLayout.collectibles || [],
      collectedItemIds,
      inventory,
    );

    const evaluateCondition = (
      condition?: ConditionType,
      negate = false,
    ): boolean => {
      if (!condition) return false;

      const vector = DIRECTION_VECTORS[currentDir];
      const aheadX = currentX + vector.dx;
      const aheadY = currentY + vector.dy;
      const isAheadInBounds =
        aheadX >= 0 && aheadX < gridWidth && aheadY >= 0 && aheadY < gridHeight;

      const obstacleAhead = isAheadInBounds
        ? (mapLayout.obstacles || []).find((obs) => obs.x === aheadX && obs.y === aheadY)
        : null;

      let isTrue = false;

      switch (condition) {
        case 'PATH_AHEAD': {
          if (!isAheadInBounds) {
            isTrue = false;
          } else if (!obstacleAhead) {
            isTrue = true;
          } else if (obstacleAhead.type === 'DOOR' && openedDoorIds.has(obstacleAhead.id)) {
            isTrue = true;
          } else if (obstacleAhead.type === 'PORTAL' || obstacleAhead.type === 'ICE') {
            isTrue = true;
          } else {
            isTrue = false;
          }
          break;
        }

        case 'OBSTACLE_AHEAD': {
          if (!isAheadInBounds) {
            isTrue = true;
          } else if (!obstacleAhead) {
            isTrue = false;
          } else if (obstacleAhead.type === 'DOOR' && openedDoorIds.has(obstacleAhead.id)) {
            isTrue = false;
          } else {
            isTrue = true;
          }
          break;
        }

        case 'WATER_AHEAD': {
          isTrue = isAheadInBounds && obstacleAhead?.type === 'WATER';
          break;
        }

        case 'SPIKE_AHEAD': {
          isTrue = isAheadInBounds && obstacleAhead?.type === 'SPIKE';
          break;
        }

        case 'ITEM_PRESENT': {
          isTrue = (mapLayout.collectibles || []).some(
            (c) => c.x === currentX && c.y === currentY && !collectedItemIds.has(c.id),
          );
          break;
        }

        case 'HAS_KEY': {
          isTrue = inventory.some((item) => item.startsWith('KEY'));
          break;
        }

        case 'NOT_AT_GOAL': {
          isTrue = currentX !== goalConfig.x || currentY !== goalConfig.y;
          break;
        }

        case 'AT_GOAL': {
          isTrue = currentX === goalConfig.x && currentY === goalConfig.y;
          break;
        }

        default:
          isTrue = false;
      }

      return negate ? !isTrue : isTrue;
    };

    const executeInstruction = (inst: BlockInstruction): void => {
      if (isTerminated) return;

      if (stepsCount >= SimulationEngine.MAX_STEPS) {
        isTerminated = true;
        failureReason = 'Execution exceeded safety limit (500 steps). Check for infinite loops.';
        traces.push({
          step: stepsCount,
          action: inst.type,
          blockId: inst.id,
          x: currentX,
          y: currentY,
          direction: currentDir,
          inventory: [...inventory],
          event: 'FAILED',
          message: failureReason,
        });
        return;
      }

      switch (inst.type) {
        case 'TURN_LEFT': {
          stepsCount++;
          const idx = DIRECTION_ORDER.indexOf(currentDir);
          currentDir = DIRECTION_ORDER[(idx + 3) % 4];
          traces.push({
            step: stepsCount,
            action: 'TURN_LEFT',
            blockId: inst.id,
            x: currentX,
            y: currentY,
            direction: currentDir,
            inventory: [...inventory],
            event: 'TURNED',
            message: `Turned left to face ${currentDir}`,
          });
          break;
        }

        case 'TURN_RIGHT': {
          stepsCount++;
          const idx = DIRECTION_ORDER.indexOf(currentDir);
          currentDir = DIRECTION_ORDER[(idx + 1) % 4];
          traces.push({
            step: stepsCount,
            action: 'TURN_RIGHT',
            blockId: inst.id,
            x: currentX,
            y: currentY,
            direction: currentDir,
            inventory: [...inventory],
            event: 'TURNED',
            message: `Turned right to face ${currentDir}`,
          });
          break;
        }

        case 'MOVE_FORWARD': {
          stepsCount++;
          const vector = DIRECTION_VECTORS[currentDir];
          const nextX = currentX + vector.dx;
          const nextY = currentY + vector.dy;

          // Boundary check
          if (nextX < 0 || nextX >= gridWidth || nextY < 0 || nextY >= gridHeight) {
            isTerminated = true;
            failureReason = `Fell off the grid at (${nextX}, ${nextY})!`;
            traces.push({
              step: stepsCount,
              action: 'MOVE_FORWARD',
              blockId: inst.id,
              x: nextX,
              y: nextY,
              direction: currentDir,
              inventory: [...inventory],
              event: 'FAILED',
              message: failureReason,
            });
            return;
          }

          // Obstacle check on target tile
          const obstacle = (mapLayout.obstacles || []).find(
            (obs) => obs.x === nextX && obs.y === nextY,
          );

          if (obstacle) {
            if (obstacle.type === 'WALL') {
              isTerminated = true;
              failureReason = `Ran into a wall at (${nextX}, ${nextY})!`;
              traces.push({
                step: stepsCount,
                action: 'MOVE_FORWARD',
                blockId: inst.id,
                x: nextX,
                y: nextY,
                direction: currentDir,
                inventory: [...inventory],
                event: 'FAILED',
                message: failureReason,
              });
              return;
            }

            if (obstacle.type === 'DOOR' && !openedDoorIds.has(obstacle.id)) {
              const reqColor = obstacle.properties?.doorColor;
              const keyIdx = inventory.findIndex((k) =>
                reqColor ? k === `KEY_${reqColor}` || k === 'KEY' : k.startsWith('KEY'),
              );

              if (keyIdx !== -1) {
                // Key found, open door
                inventory.splice(keyIdx, 1);
                openedDoorIds.add(obstacle.id);
              } else {
                isTerminated = true;
                failureReason = `Door at (${nextX}, ${nextY}) is locked. Find a key first!`;
                traces.push({
                  step: stepsCount,
                  action: 'MOVE_FORWARD',
                  blockId: inst.id,
                  x: nextX,
                  y: nextY,
                  direction: currentDir,
                  inventory: [...inventory],
                  event: 'FAILED',
                  message: failureReason,
                });
                return;
              }
            }

            if (obstacle.type === 'WATER') {
              isTerminated = true;
              failureReason = `Fell into water at (${nextX}, ${nextY})!`;
              traces.push({
                step: stepsCount,
                action: 'MOVE_FORWARD',
                blockId: inst.id,
                x: nextX,
                y: nextY,
                direction: currentDir,
                inventory: [...inventory],
                event: 'FAILED',
                message: failureReason,
              });
              return;
            }

            if (obstacle.type === 'SPIKE') {
              isTerminated = true;
              failureReason = `Stepped on spikes at (${nextX}, ${nextY})!`;
              traces.push({
                step: stepsCount,
                action: 'MOVE_FORWARD',
                blockId: inst.id,
                x: nextX,
                y: nextY,
                direction: currentDir,
                inventory: [...inventory],
                event: 'FAILED',
                message: failureReason,
              });
              return;
            }

            if (obstacle.type === 'PORTAL') {
              const targetX = obstacle.properties?.portalTargetX;
              const targetY = obstacle.properties?.portalTargetY;
              if (
                targetX !== undefined &&
                targetY !== undefined &&
                targetX >= 0 &&
                targetX < gridWidth &&
                targetY >= 0 &&
                targetY < gridHeight
              ) {
                currentX = targetX;
                currentY = targetY;
                traces.push({
                  step: stepsCount,
                  action: 'MOVE_FORWARD',
                  blockId: inst.id,
                  x: currentX,
                  y: currentY,
                  direction: currentDir,
                  inventory: [...inventory],
                  event: 'TELEPORTED',
                  message: `Teleported through portal to (${currentX}, ${currentY})`,
                });
                this.checkCollectAndGoal(
                  currentX,
                  currentY,
                  goalConfig,
                  mapLayout.collectibles || [],
                  collectedItemIds,
                  inventory,
                );
                return;
              }
            }
          }

          // Normal advance
          currentX = nextX;
          currentY = nextY;
          this.collectTileItems(
            currentX,
            currentY,
            mapLayout.collectibles || [],
            collectedItemIds,
            inventory,
          );

          const isAtGoal = currentX === goalConfig.x && currentY === goalConfig.y;
          traces.push({
            step: stepsCount,
            action: 'MOVE_FORWARD',
            blockId: inst.id,
            x: currentX,
            y: currentY,
            direction: currentDir,
            inventory: [...inventory],
            event: isAtGoal ? 'GOAL_REACHED' : 'MOVED',
            message: isAtGoal ? 'Reached the goal!' : `Moved forward to (${currentX}, ${currentY})`,
          });
          break;
        }

        case 'JUMP': {
          stepsCount++;
          const vector = DIRECTION_VECTORS[currentDir];
          const landX = currentX + vector.dx * 2;
          const landY = currentY + vector.dy * 2;

          // Boundary check on landing
          if (landX < 0 || landX >= gridWidth || landY < 0 || landY >= gridHeight) {
            isTerminated = true;
            failureReason = `Jumped off the grid at (${landX}, ${landY})!`;
            traces.push({
              step: stepsCount,
              action: 'JUMP',
              blockId: inst.id,
              x: landX,
              y: landY,
              direction: currentDir,
              inventory: [...inventory],
              event: 'FAILED',
              message: failureReason,
            });
            return;
          }

          // Check obstacles at landing spot
          const obstacle = (mapLayout.obstacles || []).find(
            (obs) => obs.x === landX && obs.y === landY,
          );

          if (obstacle && (obstacle.type === 'WALL' || obstacle.type === 'WATER' || obstacle.type === 'SPIKE')) {
            isTerminated = true;
            failureReason = `Jump landed on ${obstacle.type.toLowerCase()} at (${landX}, ${landY})!`;
            traces.push({
              step: stepsCount,
              action: 'JUMP',
              blockId: inst.id,
              x: landX,
              y: landY,
              direction: currentDir,
              inventory: [...inventory],
              event: 'FAILED',
              message: failureReason,
            });
            return;
          }

          currentX = landX;
          currentY = landY;
          this.collectTileItems(
            currentX,
            currentY,
            mapLayout.collectibles || [],
            collectedItemIds,
            inventory,
          );

          const isAtGoal = currentX === goalConfig.x && currentY === goalConfig.y;
          traces.push({
            step: stepsCount,
            action: 'JUMP',
            blockId: inst.id,
            x: currentX,
            y: currentY,
            direction: currentDir,
            inventory: [...inventory],
            event: isAtGoal ? 'GOAL_REACHED' : 'JUMPED',
            message: isAtGoal ? 'Jumped onto the goal!' : `Jumped to (${currentX}, ${currentY})`,
          });
          break;
        }

        case 'COLLECT': {
          stepsCount++;
          const collected = this.collectTileItems(
            currentX,
            currentY,
            mapLayout.collectibles || [],
            collectedItemIds,
            inventory,
          );
          traces.push({
            step: stepsCount,
            action: 'COLLECT',
            blockId: inst.id,
            x: currentX,
            y: currentY,
            direction: currentDir,
            inventory: [...inventory],
            event: 'COLLECTED',
            message: collected.length > 0 ? `Collected: ${collected.join(', ')}` : 'Nothing to collect here',
          });
          break;
        }

        case 'REPEAT': {
          const count = Math.max(0, Math.min(inst.count ?? 1, 50));
          const body = inst.body || [];
          for (let i = 0; i < count; i++) {
            for (const childInst of body) {
              executeInstruction(childInst);
              if (isTerminated) return;
            }
          }
          break;
        }

        case 'IF': {
          const satisfied = evaluateCondition(inst.condition, inst.negateCondition);
          if (satisfied) {
            const branch = inst.thenBody || inst.body || [];
            for (const child of branch) {
              executeInstruction(child);
              if (isTerminated) return;
            }
          }
          break;
        }

        case 'IF_ELSE': {
          const satisfied = evaluateCondition(inst.condition, inst.negateCondition);
          const branch = satisfied
            ? inst.thenBody || inst.body || []
            : inst.elseBody || [];
          for (const child of branch) {
            executeInstruction(child);
            if (isTerminated) return;
          }
          break;
        }

        case 'WHILE': {
          const maxLoopIterations = 200;
          let loopCount = 0;
          while (evaluateCondition(inst.condition, inst.negateCondition)) {
            loopCount++;
            if (loopCount > maxLoopIterations || stepsCount >= SimulationEngine.MAX_STEPS) {
              isTerminated = true;
              failureReason = 'Execution exceeded safety limit in WHILE loop. Check condition for infinite loop.';
              traces.push({
                step: stepsCount,
                action: 'WHILE',
                blockId: inst.id,
                x: currentX,
                y: currentY,
                direction: currentDir,
                inventory: [...inventory],
                event: 'FAILED',
                message: failureReason,
              });
              return;
            }

            const body = inst.body || [];
            for (const child of body) {
              executeInstruction(child);
              if (isTerminated) return;
            }
          }
          break;
        }

        default: {
          // Unsupported instruction - skip or ignore safely
          break;
        }
      }
    };

    for (const inst of instructions) {
      executeInstruction(inst);
      if (isTerminated) break;
    }

    const reachedGoal = currentX === goalConfig.x && currentY === goalConfig.y;
    const isSuccess = !isTerminated && reachedGoal;

    if (!isSuccess && !failureReason) {
      failureReason = `Execution finished without reaching goal (${goalConfig.x}, ${goalConfig.y}). Stopped at (${currentX}, ${currentY}).`;
    }

    return {
      isSuccess,
      stepsTaken: stepsCount,
      finalPosition: { x: currentX, y: currentY, direction: currentDir },
      errorReason: isSuccess ? undefined : failureReason,
      traces,
      collectedItems: Array.from(collectedItemIds),
    };
  }

  private static collectTileItems(
    x: number,
    y: number,
    collectibles: Collectible[],
    collectedSet: Set<string>,
    inventory: string[],
  ): string[] {
    const newlyCollected: string[] = [];
    for (const item of collectibles) {
      if (item.x === x && item.y === y && !collectedSet.has(item.id)) {
        collectedSet.add(item.id);
        const itemTag = item.color ? `${item.type}_${item.color}` : item.type;
        inventory.push(itemTag);
        newlyCollected.push(itemTag);
      }
    }
    return newlyCollected;
  }

  private static checkCollectAndGoal(
    x: number,
    y: number,
    _goalConfig: GoalConfig,
    collectibles: Collectible[],
    collectedSet: Set<string>,
    inventory: string[],
  ) {
    this.collectTileItems(x, y, collectibles, collectedSet, inventory);
  }
}
