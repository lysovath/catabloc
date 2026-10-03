import { describe, it, expect } from 'vitest';
import { Direction } from '@prisma/client';
import { SimulationEngine } from './simulation.engine.js';
import { BlockInstruction } from './simulation.types.js';

describe('SimulationEngine', () => {
  it('should successfully navigate straight to the goal', () => {
    const instructions: BlockInstruction[] = [
      { type: 'MOVE_FORWARD' },
      { type: 'MOVE_FORWARD' },
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 2, y: 0 },
      mapLayout: { obstacles: [] },
      instructions,
    });

    expect(result.isSuccess).toBe(true);
    expect(result.stepsTaken).toBe(2);
    expect(result.finalPosition).toEqual({ x: 2, y: 0, direction: Direction.EAST });
    expect(result.errorReason).toBeUndefined();
  });

  it('should turn right and navigate in an L-shape to goal', () => {
    const instructions: BlockInstruction[] = [
      { type: 'MOVE_FORWARD' },
      { type: 'TURN_RIGHT' },
      { type: 'MOVE_FORWARD' },
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 1, y: 1 },
      mapLayout: { obstacles: [] },
      instructions,
    });

    expect(result.isSuccess).toBe(true);
    expect(result.finalPosition).toEqual({ x: 1, y: 1, direction: Direction.SOUTH });
  });

  it('should fail when running into a wall', () => {
    const instructions: BlockInstruction[] = [
      { type: 'MOVE_FORWARD' },
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 4, y: 0 },
      mapLayout: {
        obstacles: [{ id: 'wall-1', type: 'WALL', x: 1, y: 0 }],
      },
      instructions,
    });

    expect(result.isSuccess).toBe(false);
    expect(result.errorReason).toContain('Ran into a wall');
  });

  it('should fail when walking off the grid boundary', () => {
    const instructions: BlockInstruction[] = [
      { type: 'TURN_LEFT' },
      { type: 'MOVE_FORWARD' },
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST }, // facing East, turning Left -> North
      goalConfig: { x: 0, y: 0 },
      mapLayout: { obstacles: [] },
      instructions,
    });

    expect(result.isSuccess).toBe(false);
    expect(result.errorReason).toContain('Fell off the grid');
  });

  it('should jump over water obstacle and reach goal', () => {
    const instructions: BlockInstruction[] = [
      { type: 'JUMP' }, // jumps over (1, 0) to land at (2, 0)
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 2, y: 0 },
      mapLayout: {
        obstacles: [{ id: 'water-1', type: 'WATER', x: 1, y: 0 }],
      },
      instructions,
    });

    expect(result.isSuccess).toBe(true);
    expect(result.finalPosition).toEqual({ x: 2, y: 0, direction: Direction.EAST });
  });

  it('should unlock door when key was collected', () => {
    // Path: start at (0, 0) facing SOUTH
    // Step 1: move forward to (0, 1) -> collects KEY
    // Step 2: turn left -> facing EAST
    // Step 3: move forward to (1, 1) -> opens DOOR
    // Goal is at (1, 1)
    const instructions: BlockInstruction[] = [
      { type: 'MOVE_FORWARD' },
      { type: 'TURN_LEFT' },
      { type: 'MOVE_FORWARD' },
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.SOUTH },
      goalConfig: { x: 1, y: 1 },
      mapLayout: {
        collectibles: [{ id: 'key-1', type: 'KEY', x: 0, y: 1 }],
        obstacles: [{ id: 'door-1', type: 'DOOR', x: 1, y: 1 }],
      },
      instructions,
    });

    expect(result.isSuccess).toBe(true);
    expect(result.collectedItems).toContain('key-1');
  });

  it('should fail if trying to enter door without key', () => {
    const instructions: BlockInstruction[] = [
      { type: 'MOVE_FORWARD' },
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 1, y: 0 },
      mapLayout: {
        obstacles: [{ id: 'door-1', type: 'DOOR', x: 1, y: 0 }],
      },
      instructions,
    });

    expect(result.isSuccess).toBe(false);
    expect(result.errorReason).toContain('Door at (1, 0) is locked');
  });

  it('should support REPEAT loop', () => {
    const instructions: BlockInstruction[] = [
      {
        type: 'REPEAT',
        count: 3,
        body: [{ type: 'MOVE_FORWARD' }],
      },
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 3, y: 0 },
      mapLayout: { obstacles: [] },
      instructions,
    });

    expect(result.isSuccess).toBe(true);
    expect(result.stepsTaken).toBe(3);
    expect(result.finalPosition).toEqual({ x: 3, y: 0, direction: Direction.EAST });
  });

  it('should teleport through portal', () => {
    const instructions: BlockInstruction[] = [
      { type: 'MOVE_FORWARD' }, // enters portal at (1, 0), teleports to (3, 3)
      { type: 'MOVE_FORWARD' }, // from (3, 3) facing EAST to (4, 3)
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 4, y: 3 },
      mapLayout: {
        obstacles: [
          {
            id: 'portal-1',
            type: 'PORTAL',
            x: 1,
            y: 0,
            properties: { portalTargetX: 3, portalTargetY: 3 },
          },
        ],
      },
      instructions,
    });

    expect(result.isSuccess).toBe(true);
    expect(result.finalPosition).toEqual({ x: 4, y: 3, direction: Direction.EAST });
  });

  it('should support WHILE loop with NOT_AT_GOAL condition', () => {
    // Start at (0, 0) facing EAST, goal at (4, 0)
    const instructions: BlockInstruction[] = [
      {
        type: 'WHILE',
        condition: 'NOT_AT_GOAL',
        body: [{ type: 'MOVE_FORWARD' }],
      },
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 4, y: 0 },
      mapLayout: { obstacles: [] },
      instructions,
    });

    expect(result.isSuccess).toBe(true);
    expect(result.stepsTaken).toBe(4);
    expect(result.finalPosition).toEqual({ x: 4, y: 0, direction: Direction.EAST });
  });

  it('should support IF_ELSE branching based on WATER_AHEAD condition', () => {
    // Start at (0, 0) facing EAST, goal at (3, 0)
    // At x=1 there is WATER, so jumping over (1, 0) lands at (2, 0)
    // Then normal move forward from (2, 0) lands at (3, 0)
    const instructions: BlockInstruction[] = [
      {
        type: 'WHILE',
        condition: 'NOT_AT_GOAL',
        body: [
          {
            type: 'IF_ELSE',
            condition: 'WATER_AHEAD',
            thenBody: [{ type: 'JUMP' }],
            elseBody: [{ type: 'MOVE_FORWARD' }],
          },
        ],
      },
    ];

    const result = SimulationEngine.simulate({
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 3, y: 0 },
      mapLayout: {
        obstacles: [{ id: 'water-1', type: 'WATER', x: 1, y: 0 }],
      },
      instructions,
    });

    expect(result.isSuccess).toBe(true);
    expect(result.finalPosition).toEqual({ x: 3, y: 0, direction: Direction.EAST });
  });
});
