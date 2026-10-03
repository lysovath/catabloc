# Catabloc Game Elements & Obstacle Specification

This document provides the complete reference for all **Grid Entities, Obstacles, Collectibles, and Block Commands** supported by the Catabloc game engine. Both Frontend developers building the Game Player / Teacher Level Creator and Teachers creating custom levels should use this specification.

---

## 1. Grid Coordinate & Heading System

- **Coordinate System**:
  - Origin `(0, 0)` is at the **top-left** tile.
  - `x` increases going **right** (columns: `0` to `gridWidth - 1`).
  - `y` increases going **down** (rows: `0` to `gridHeight - 1`).
  - Grid size can range from `3x3` up to `20x20` (default: `5x5`).

- **Directions & Vectors**:
  | Direction | Description | Direction Vector `(dx, dy)` |
  |---|---|---|
  | `NORTH` | Facing Up | `(0, -1)` |
  | `EAST` | Facing Right | `(+1, 0)` |
  | `SOUTH` | Facing Down | `(0, +1)` |
  | `WEST` | Facing Left | `(-1, 0)` |

- **Rotations**:
  - `TURN_LEFT`: `NORTH -> WEST -> SOUTH -> EAST -> NORTH`
  - `TURN_RIGHT`: `NORTH -> EAST -> SOUTH -> WEST -> NORTH`

---

## 2. Obstacles Catalog (`mapLayout.obstacles`)

Obstacles are stored in `mapLayout.obstacles` as polymorphic JSON objects.

### 1. `WALL` (Stone Wall / Barrier)
- **Visual**: Solid stone block or brick wall.
- **Behavior**: Impassable barrier.
  - Walking into a wall triggers collision failure (`Ran into a wall at (x, y)!`).
  - Jumping into a wall triggers collision failure.
- **Schema**:
```json
{
  "id": "wall-1",
  "type": "WALL",
  "x": 2,
  "y": 1
}
```

---

### 2. `WATER` (Water Stream / River)
- **Visual**: Animated blue water tile.
- **Behavior**: Lethal liquid hazard.
  - Moving forward directly onto water triggers failure (`Fell into water at (x, y)!`).
  - Can be safely cleared using the `JUMP` block (leaping over the water tile to land on the tile beyond).
  - Jumping and landing directly on water triggers failure.
- **Schema**:
```json
{
  "id": "water-1",
  "type": "WATER",
  "x": 3,
  "y": 2
}
```

---

### 3. `SPIKE` (Floor Trap / Spikes)
- **Visual**: Retractable metal floor spikes.
- **Behavior**: Lethal mechanical hazard.
  - Stepping directly onto spikes triggers failure (`Stepped on spikes at (x, y)!`).
  - Can be safely cleared using the `JUMP` block.
- **Schema**:
```json
{
  "id": "spike-1",
  "type": "SPIKE",
  "x": 1,
  "y": 2,
  "properties": {
    "isActive": true
  }
}
```

---

### 4. `DOOR` (Locked Gate / Vault Door)
- **Visual**: Heavy locked gate or wooden door with keyhole, color-coded.
- **Behavior**: Blocked doorway requiring a matching `KEY` collectible.
  - If the player holds a matching `KEY` in inventory, entering the tile automatically consumes the key, opens the door permanently, and allows passage.
  - If the player has no matching key, movement is blocked with error (`Door at (x, y) is locked. Find a key first!`).
- **Properties**:
  - `doorColor` *(optional, string)*: e.g. `"GOLD"`, `"SILVER"`, `"RED"`, `"BLUE"`. Matches collectible key color.
- **Schema**:
```json
{
  "id": "door-vault",
  "type": "DOOR",
  "x": 4,
  "y": 1,
  "properties": {
    "doorColor": "GOLD"
  }
}
```

---

### 5. `PORTAL` (Wormhole / Teleporter)
- **Visual**: Swirling cosmic vortex with color aura.
- **Behavior**: Instant spatial teleportation.
  - Stepping into the portal tile instantly relocates the player to `(portalTargetX, portalTargetY)`.
  - Maintains the player's current orientation heading after teleportation.
- **Properties**:
  - `portalTargetX` *(number, required)*: Destination column.
  - `portalTargetY` *(number, required)*: Destination row.
- **Schema**:
```json
{
  "id": "portal-a",
  "type": "PORTAL",
  "x": 1,
  "y": 0,
  "properties": {
    "portalTargetX": 3,
    "portalTargetY": 3
  }
}
```

---

### 6. `ICE` (Slippery Ice Patch)
- **Visual**: Frosty, shimmering ice surface.
- **Behavior**: Reduced friction tile.
  - Stepping on ice causes the player to slide continuously in their movement direction until they hit an obstacle or exit onto a solid ground tile.
- **Schema**:
```json
{
  "id": "ice-1",
  "type": "ICE",
  "x": 2,
  "y": 3
}
```

---

## 3. Collectibles Catalog (`mapLayout.collectibles`)

Collectibles are items placed on the grid for the character to pick up.

### 1. `KEY` (Door Key)
- **Visual**: Shiny metal key (Gold, Silver, Red, Blue).
- **Behavior**: Automatically collected when entering or jumping onto the tile (or via explicit `COLLECT` block). Added to inventory (`KEY` or `KEY_<color>`) to unlock matching `DOOR` obstacles.
- **Schema**:
```json
{
  "id": "key-gold",
  "type": "KEY",
  "color": "GOLD",
  "x": 1,
  "y": 1
}
```

---

### 2. `COIN` / `GEM` / `STAR` (Score Items)
- **Visual**: Rotating gold coin, sparkling diamond gem, or bonus star.
- **Behavior**: Collected when stepped on. Can be used for bonus stars or secondary objectives.
- **Schema**:
```json
{
  "id": "coin-1",
  "type": "COIN",
  "x": 2,
  "y": 0
}
```

---

## 4. Block Commands Catalog (`allowedBlocks`)

Teachers can configure which blocks are accessible in each level toolbox.

### Action & Loop Blocks

| Block Command | Description | Parameters | Visual Representation |
|---|---|---|---|
| `MOVE_FORWARD` | Move 1 tile in the direction the robot is facing. | None | Forward Arrow Block |
| `TURN_LEFT` | Rotate 90° counter-clockwise in place. | None | Turn Left Arrow Block |
| `TURN_RIGHT` | Rotate 90° clockwise in place. | None | Turn Right Arrow Block |
| `JUMP` | Leap over 1 tile ahead, landing 2 tiles in front. Safe over water/spikes. | None | Curved Leap Arrow Block |
| `COLLECT` | Explicit action to collect item on current tile. | None | Hand / Magnet Icon Block |
| `REPEAT` | Counted loop block executing nested instructions `count` times. | `count` (1-50), `body` (Child instructions) | Loop Container Bracket `[count times]` |

---

### Conditional & While Loop Blocks

| Block Command | Description | Parameters | Visual Representation |
|---|---|---|---|
| `IF` | Conditional branch executing nested blocks only when condition evaluates to true. | `condition` (`ConditionType`), `negateCondition` (optional boolean), `thenBody` or `body` | `if <condition> then [...]` |
| `IF_ELSE` | Dual-branch conditional executing `thenBody` if true, or `elseBody` if false. | `condition` (`ConditionType`), `thenBody`, `elseBody` | `if <condition> then [...] else [...]` |
| `WHILE` | Conditional loop continuously executing `body` while condition remains true (safety limit: 200 iterations or 500 steps). | `condition` (`ConditionType`), `negateCondition` (optional boolean), `body` | `while <condition> do [...]` |

---

### Condition & Sensor Types (`condition`)

These conditions can be dropped into the sensor slot of `IF`, `IF_ELSE`, or `WHILE` blocks:

| Condition Identifier | Meaning / Evaluation | Common Use Cases |
|---|---|---|
| **`PATH_AHEAD`** | Returns `true` if the tile 1 step ahead is within bounds and free of fatal hazards/barriers (no walls, no closed doors, no water, no spikes). | `WHILE PATH_AHEAD: MOVE_FORWARD` |
| **`OBSTACLE_AHEAD`** | Returns `true` if the tile ahead is outside the grid boundary, a wall, closed door, water, or spikes. | `IF OBSTACLE_AHEAD: TURN_RIGHT` |
| **`WATER_AHEAD`** | Returns `true` if the tile directly ahead is water. | `IF WATER_AHEAD: JUMP ELSE: MOVE_FORWARD` |
| **`SPIKE_AHEAD`** | Returns `true` if the tile directly ahead contains active floor spikes. | `IF SPIKE_AHEAD: JUMP ELSE: MOVE_FORWARD` |
| **`ITEM_PRESENT`** | Returns `true` if an uncollected collectible item (e.g. key, coin) exists on the robot's current tile. | `IF ITEM_PRESENT: COLLECT` |
| **`HAS_KEY`** | Returns `true` if the player currently holds at least one key in their inventory. | `IF HAS_KEY: MOVE_FORWARD` |
| **`NOT_AT_GOAL`** | Returns `true` as long as current position `(x, y)` has not reached `(goal.x, goal.y)`. | `WHILE NOT_AT_GOAL: [...]` (Autonomous goal seeker) |
| **`AT_GOAL`** | Returns `true` when the robot has arrived at the destination goal tile. | Goal confirmation |

---

### Conditional Code Examples (JSON AST)

#### 1. Autonomous Path Traverser with While Loop
Keep moving forward until reaching the goal flag:
```json
{
  "type": "WHILE",
  "condition": "NOT_AT_GOAL",
  "body": [
    {
      "type": "MOVE_FORWARD"
    }
  ]
}
```

#### 2. Adaptive Hazard Navigation with If / Else
Move towards the goal, leaping over water hazards automatically:
```json
{
  "type": "WHILE",
  "condition": "NOT_AT_GOAL",
  "body": [
    {
      "type": "IF_ELSE",
      "condition": "WATER_AHEAD",
      "thenBody": [
        { "type": "JUMP" }
      ],
      "elseBody": [
        { "type": "MOVE_FORWARD" }
      ]
    }
  ]
}
```

#### 3. Wall Following / Maze Turn
If path is blocked by a wall, turn right:
```json
{
  "type": "WHILE",
  "condition": "NOT_AT_GOAL",
  "body": [
    {
      "type": "IF_ELSE",
      "condition": "PATH_AHEAD",
      "thenBody": [
        { "type": "MOVE_FORWARD" }
      ],
      "elseBody": [
        { "type": "TURN_RIGHT" }
      ]
    }
  ]
}
```

---

## 5. Complete Level JSON Example

Here is a complete JSON payload representing a level with obstacles, collectibles, and block rules:

```json
{
  "title": "The Ancient Vault",
  "slug": "the-ancient-vault",
  "description": "Collect the Golden Key to unlock the door and claim the relic!",
  "difficulty": "INTERMEDIATE",
  "gridWidth": 6,
  "gridHeight": 6,
  "startConfig": {
    "x": 1,
    "y": 4,
    "direction": "NORTH"
  },
  "goalConfig": {
    "x": 4,
    "y": 1
  },
  "mapLayout": {
    "obstacles": [
      {
        "id": "door-gold",
        "type": "DOOR",
        "x": 3,
        "y": 1,
        "properties": { "doorColor": "GOLD" }
      },
      { "id": "wall-1", "type": "WALL", "x": 2, "y": 1 },
      { "id": "wall-2", "type": "WALL", "x": 2, "y": 2 },
      { "id": "wall-3", "type": "WALL", "x": 2, "y": 3 },
      { "id": "water-1", "type": "WATER", "x": 1, "y": 2 }
    ],
    "collectibles": [
      {
        "id": "key-gold",
        "type": "KEY",
        "color": "GOLD",
        "x": 1,
        "y": 1
      }
    ]
  },
  "allowedBlocks": [
    "MOVE_FORWARD",
    "TURN_LEFT",
    "TURN_RIGHT",
    "JUMP",
    "COLLECT",
    "REPEAT"
  ],
  "maxBlocks": 12,
  "targetBlocks": 7,
  "rewardXp": 150,
  "isPublished": true
}
```

---

## 6. Simulation Step Trace Format (`POST /levels/:id/submit`)

When students run or submit their solution, the backend simulation engine returns a detailed chronological trace array. The frontend can step through this array with timed intervals to animate the cat character smoothly:

```json
{
  "isSuccess": true,
  "stars": 3,
  "xpAwarded": 150,
  "stepsTaken": 6,
  "finalPosition": { "x": 4, "y": 1, "direction": "EAST" },
  "collectedItems": ["key-gold"],
  "nextLevelId": 5,
  "traces": [
    {
      "step": 0,
      "action": "START",
      "x": 1,
      "y": 4,
      "direction": "NORTH",
      "inventory": [],
      "event": "MOVED",
      "message": "Started level simulation"
    },
    {
      "step": 1,
      "action": "MOVE_FORWARD",
      "x": 1,
      "y": 3,
      "direction": "NORTH",
      "inventory": [],
      "event": "MOVED",
      "message": "Moved forward to (1, 3)"
    },
    {
      "step": 2,
      "action": "JUMP",
      "x": 1,
      "y": 1,
      "direction": "NORTH",
      "inventory": ["KEY_GOLD"],
      "event": "JUMPED",
      "message": "Jumped to (1, 1)"
    },
    {
      "step": 3,
      "action": "TURN_RIGHT",
      "x": 1,
      "y": 1,
      "direction": "EAST",
      "inventory": ["KEY_GOLD"],
      "event": "TURNED",
      "message": "Turned right to face EAST"
    },
    {
      "step": 4,
      "action": "MOVE_FORWARD",
      "x": 2,
      "y": 1,
      "direction": "EAST",
      "inventory": ["KEY_GOLD"],
      "event": "MOVED",
      "message": "Moved forward to (2, 1)"
    },
    {
      "step": 5,
      "action": "MOVE_FORWARD",
      "x": 3,
      "y": 1,
      "direction": "EAST",
      "inventory": [],
      "event": "MOVED",
      "message": "Unlocked door with KEY_GOLD"
    },
    {
      "step": 6,
      "action": "MOVE_FORWARD",
      "x": 4,
      "y": 1,
      "direction": "EAST",
      "inventory": [],
      "event": "GOAL_REACHED",
      "message": "Reached the goal!"
    }
  ]
}
```
