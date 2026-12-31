# ShapeShift Gym — Draft PRD

## 1. Overview

- **Working title:** ShapeShift Gym
- **Genre:** 2D physics platformer / metroidvania / roguelite
- **Platform:** Desktop web browser; no download required
- **Theme:** SHAPE UP
- **Elevator pitch:** A momentum-driven platformer where the player morphs between a circle, square, and triangle to traverse a branching gym dungeon, defeat enemies, and unlock new routes.

The player should feel like they are steering a physical object rather than controlling a conventional character. Switching shapes changes how the player moves and fights, but never stops their momentum.

## 2. Design pillars

1. **Momentum is central**
   Shape switching preserves velocity, allowing fast transitions between rolling, jumping, blocking, and attacking.

2. **Every shape has a distinct role**
   Circle traverses and rolls, square jumps and blocks, and triangle attacks.

3. **Physics creates emergent play**
   Players can use slopes, momentum, bouncing, and shape-specific handling to solve encounters creatively.

4. **Short runs with persistent progression**
   Roguelite upgrades provide run-to-run variety, while metroidvania unlocks open new areas and shortcuts.

## 3. Core gameplay loop

1. Enter a procedurally assembled room from a branching map.
2. Traverse the room using the appropriate shape and momentum.
3. Defeat enemies using triangle attacks, square blocks, and circle repositioning.
4. Choose one of several randomized upgrades after completing an encounter.
5. Unlock traversal routes and shortcuts through persistent progression.
6. Defeat a boss and complete the run.
7. On death, retain meta-currency for future unlocks and try a different route.

## 4. Player shapes

| Shape | Movement and traversal | Combat and defense | Handling |
| --- | --- | --- | --- |
| **Circle** | Rolls automatically while moving; fits through small gaps and low passages | No direct attack; relies on speed and evasion | Fast, low-friction, difficult to stop precisely |
| **Square** | Jumps to reach ledges and cross gaps | Blocks bullets from the facing direction | Stable, higher friction, slower acceleration |
| **Triangle** | Moderate traversal ability | Melee attack in a forward arc; can break cracked barriers | Responsive and balanced |

All shapes share the same health pool. Switching shapes is instantaneous and does not pause the game or intentionally reduce velocity.

### Proposed controls

- **Move:** A/D or left/right arrow keys
- **Switch to circle:** 1
- **Switch to square:** 2
- **Switch to triangle:** 3
- **Square jump:** Space
- **Square block:** Hold Shift
- **Triangle attack:** J or left mouse button
- **Circle:** Movement automatically produces rolling

## 5. Physics and morphing rules

### Momentum-preserving morphs

- Switching shapes changes the collider, acceleration, friction, and available action.
- In open space, switching shapes preserves the player’s linear velocity vector.
- The player can switch while airborne, rolling, sliding, or being knocked back.
- The destination collider must have enough clearance; otherwise, the game should reject the switch with clear feedback rather than trapping the player inside geometry.
- Fast movement and projectiles need continuous collision detection or an equivalent anti-tunneling solution.

### Realistic circle rolling

- The circle should roll according to its horizontal velocity and radius rather than simply spinning a sprite.
- While grounded and rolling without slipping, angular velocity should correspond to `linear velocity / radius`.
- One visual revolution should correspond approximately to one circumference of travel.
- Friction should reduce slipping when the circle lands or changes direction.
- Airborne rotation should retain momentum with light angular damping.
- Circle handling should emphasize speed and momentum rather than precise stopping.

### Shape-specific physics

- **Circle:** Low friction, high top speed, small collider, limited steering at high speed.
- **Square:** Higher friction, stable landings, a vertical jump impulse, and frontal bullet blocking.
- **Triangle:** Moderate friction and a short-range forward attack with hit feedback and enemy knockback.

## 6. World and progression

### Roguelite structure

- Each run uses a randomized graph of handcrafted room templates.
- Rooms contain platforming challenges, enemies, hazards, and upgrade choices.
- A boss marks the end of each run.
- Death ends the run but grants persistent meta-currency.

### Metroidvania structure

- All three base shapes are available from the beginning.
- Persistent upgrades and shortcuts open additional routes across runs.
- Room templates use shape-specific traversal gates:
  - Low tunnels require the circle’s smaller collider.
  - High ledges require the square’s jump.
  - Cracked barriers require the triangle’s attack.

This combines authored exploration routes with run-to-run randomization without requiring a large handcrafted world.

## 7. Enemies and upgrades

### Initial enemy types

- **Sentry:** Fires bullets; encourages square blocking or circle evasion.
- **Rusher:** Charges the player; encourages triangle timing or momentum-based repositioning.
- **Hoppler:** Moves between platforms; creates platforming and targeting challenges.
- **Boss:** Combines projectile patterns, charges, and traversal hazards.

### Example upgrades

- **Heavy Triangle:** Increased damage with slower attacks.
- **Reinforced Square:** Wider bullet-blocking arc.
- **Low-Friction Circle:** Higher top speed with reduced steering.
- **Momentum Core:** Improved speed retention after hard landings.
- **Second Wind:** One emergency recovery per run.

Upgrades should involve tradeoffs rather than simply making the player stronger.

## 8. MVP scope

### Included

- Three playable shapes and momentum-preserving switching
- Circle rolling, square jumping/blocking, and triangle attacking
- One gym-themed biome
- Approximately 8–12 rooms in a small branching graph
- Three enemy types and one boss
- Four to six upgrades
- Basic persistent meta-unlocks using browser local storage
- Simple geometric visuals and generated sound effects/music
- A complete start-to-boss run lasting approximately 10–15 minutes

### Stretch goals

- Additional biomes and room templates
- More enemy behaviors and boss phases
- Additional persistent upgrades
- Gamepad support
- More elaborate AI-generated art and audio

### Non-goals for the MVP

- Online multiplayer
- Mobile controls
- A large open world
- Runtime AI gameplay dependencies
- Complex crafting or inventory systems

## 9. Technical direction

Recommended starting stack:

- HTML, CSS, and JavaScript
- Canvas 2D rendering
- A 2D rigid-body physics library such as Matter.js, or an equivalent engine that supports circles, polygons, friction, and angular motion
- Fixed-timestep physics with rendering interpolation
- Local browser storage for persistent progression

AI should be used extensively during development for code, art, audio, and design exploration. The finished game should not require a runtime AI service.

## 10. Acceptance criteria

- A scripted open-space test confirms that shape switching does not intentionally change player velocity.
- The player can switch shapes while moving, airborne, and sliding.
- Circle rotation visually matches rolling distance without obvious slipping.
- Square jump reaches the designed ledge height.
- Square blocking prevents bullet damage from the facing direction.
- Triangle attacks damage enemies and break designated cracked barriers.
- Shape switching does not cause tunneling, stuck colliders, or unrecoverable physics states.
- A complete MVP run can be played from start to boss in a desktop browser.
- Third-party tools and assets are credited, and an AI-assisted development log is available.

## 11. Main risks

- **Collider changes causing physics glitches:** Use clearance checks, fixed timesteps, and anti-tunneling.
- **Too much scope from combining three genres:** Keep the first version to one biome and a small room graph.
- **Shape abilities becoming repetitive:** Playtest encounters that require switching shapes mid-momentum.
- **Inconsistent AI-generated assets:** Use a simple geometric art direction and human-curate the final assets.

## 12. Recommended first milestone

Build a gray-box physics prototype containing only:

1. One room and one floor
2. All three shapes
3. Momentum-preserving switching
4. Circle rolling
5. Square jumping and blocking
6. Triangle attacking
7. One enemy

Validate that the movement feels good before adding procedural generation, metroidvania progression, or polished art.
