import kaplay from "kaplay";
import "kaplay/global";

kaplay({
  width: 1280,
  height: 720,
  letterbox: true,
  debugKey: "1",
  background: [238, 230, 214], // Sketchbook dungeon parchment
  font: "patrick",
});

loadRoot("./");

loadShader(
  "sharp",
  null,
  `
  vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
    vec4 c = def_frag();
    if (c.a < 0.5) discard;
    return vec4(c.rgb, 1.0);
  }
`,
);

loadFont("patrick", "fonts/PatrickHand-Regular.ttf", {
  size: 64,
});

// ==========================================
// SPRITE ASSETS (ALL 60 FINAL PNGS)
// ==========================================
// Core Characters, Cursors, UI & Lighting
// (When you add walk/idle animation frames later, add sliceX & anims right here)
loadSprite("player", "sprites/player.png");
loadSprite("hilt", "sprites/hilt.png");
loadSprite("cursor_pointer", "sprites/cursor_pointer.png");
loadSprite("cursor_sword", "sprites/cursor_sword.png");
loadSprite("light_glow", "sprites/light_glow.png");
loadSprite("mouse_click", "sprites/mouse_click.png");
loadSprite("kaplay", "sprites/kaplay.png");

// Act 1 Weapons, Projectiles & Everything Sword Junk
// (Swapped knife & dagger file paths to match the exported filenames)
loadSprite("knife", "sprites/dagger.png");
loadSprite("dagger", "sprites/knife.png");
loadSprite("gun", "sprites/gun.png");
loadSprite("bullet", "sprites/bullet.png");
loadSprite("brick", "sprites/brick.png");
loadSprite("goblet", "sprites/goblet.png");
loadSprite("shield", "sprites/shield.png");
loadSprite("bone", "sprites/bone.png");

// Dungeon Tiles, Props, Enemies & Boss
loadSprite("dungeon_floor_tile", "sprites/dungeon_floor_tile.png");
loadSprite("dungeon_wall_tile", "sprites/dungeon_wall_tile.png");
loadSprite("door_closed", "sprites/door_closed.png");
loadSprite("door_open", "sprites/door_open.png");
loadSprite("pedestal", "sprites/pedestal.png");
loadSprite("torch", "sprites/torch.png");
loadSprite("floor_crack", "sprites/floor_crack.png");
loadSprite("slime", "sprites/slime.png");
loadSprite("goblin", "sprites/goblin.png");
loadSprite("skeleton", "sprites/skeleton.png");
loadSprite("bat", "sprites/bat.png");
loadSprite("final_goblin", "sprites/final_goblin.png");

// Outside, City & Mountain
loadSprite("dungeon_ext", "sprites/dungeon_ext.png");
loadSprite("grass_tile", "sprites/grass_tile.png");
loadSprite("grass_tuft", "sprites/grass_tuft.png");
loadSprite("road_straight_tile", "sprites/road_straight_tile.png");
loadSprite("road_intersection_tile", "sprites/road_intersection_tile.png");
loadSprite("sidewalk_tile", "sprites/sidewalk_tile.png");
loadSprite("car", "sprites/car.png");
loadSprite("truck", "sprites/truck.png");
loadSprite("streetlight", "sprites/streetlight.png");
loadSprite("building_base_tile", "sprites/building_base_tile.png");
loadSprite("building_mid_tile", "sprites/building_mid_tile.png");
loadSprite("building_roof_tile", "sprites/building_roof_tile.png");
loadSprite("mountain_ground_tile", "sprites/mountain_ground_tile.png");
loadSprite("pine_tree", "sprites/pine_tree.png");
loadSprite("boulder", "sprites/boulder.png");
loadSprite("mountain", "sprites/mountain.png");

// Space Stars & 6 Space Progression Scenes
loadSprite("star_1", "sprites/star_1.png");
loadSprite("star_2", "sprites/star_2.png");
loadSprite("star_3", "sprites/star_3.png");
loadSprite("star_4", "sprites/star_4.png");
loadSprite("asteroid_1", "sprites/asteroid_1.png");
loadSprite("asteroid_2", "sprites/asteroid_2.png");
loadSprite("phobos", "sprites/phobos.png");
loadSprite("moon", "sprites/moon.png");
loadSprite("earth", "sprites/earth.png");
loadSprite("planet_rocky", "sprites/planet_rocky.png");
loadSprite("gas_giant", "sprites/gas_giant.png");
loadSprite("ringed_planet", "sprites/ringed_planet.png");
loadSprite("sun", "sprites/sun.png");
loadSprite("milky_way", "sprites/milky_way.png");
loadSprite("nearby_galaxy", "sprites/nearby_galaxy.png");
loadSprite("galaxy_cluster", "sprites/galaxy_cluster.png");
loadSprite("universe", "sprites/universe.png");

const _text = text;
window.text = (str, opt) => _text(str, { letterSpacing: 3, ...opt });

// Dual cursor: "pointer" for menus/cutscenes, "sword" for combat & swiping
function addPointer(mode = "sword") {
  const isPointer = mode === "pointer";
  return add([
    sprite(isPointer ? "cursor_pointer" : "cursor_sword"),
    scale(1.45),
    pos(),
    anchor(isPointer ? vec2(-0.35, -0.35) : vec2(-0.55, -0.55)),
    fixed(),
    z(120),
    fakeMouse(),
  ]);
}

function spriteWiggle(amount = 0.1, fps = 10) {
  let lastStep = -1;
  let lastPos = vec2(0);
  let lastAngle = 0;
  return {
    id: "spriteWiggle",
    require: ["pos", "rotate"],
    update() {
      const step = Math.floor(time() * fps);
      if (step !== lastStep) {
        lastStep = step;
        const nextPos = vec2(rand(-amount, amount), rand(-amount, amount));
        const nextAngle = rand(-amount * 4, amount * 4);
        this.pos = this.pos.sub(lastPos).add(nextPos);
        this.angle += nextAngle - lastAngle;
        lastPos = nextPos;
        lastAngle = nextAngle;
      }
    },
  };
}

function wiggle(amount = 1, fps = 8) {
  let lastStep = -1;
  const cache = [];
  return {
    id: "wiggle",
    require: ["text"],
    add() {
      this.use(shader("sharp"));
      this.textTransform = (idx) => {
        const step = Math.floor(time() * fps);
        if (step !== lastStep) {
          lastStep = step;
          cache.length = 0;
        }
        if (!cache[idx]) {
          cache[idx] = {
            pos: vec2(rand(-amount, amount), rand(-amount, amount)),
            angle: rand(-amount * 4, amount * 4),
          };
        }
        return cache[idx];
      };
    },
  };
}

function makeButton({
  label = "",
  textSize,
  w = 160,
  h = 65,
  position = vec2(0),
  baseColor = WHITE,
  hoverColor = rgb(220, 240, 255),
  hoverScale = 1.05,
  outlineWidth = 3,
  wiggleArgs = [],
  extra = [],
  onClick,
}) {
  const resolve = (val) => (typeof val === "function" ? val() : val);
  const btn = add([
    color(resolve(baseColor)),
    outline(outlineWidth),
    rect(w, h, { radius: 5 }),
    scale(1),
    pos(position),
    anchor("center"),
    area(),
    rotate(),
    spriteWiggle(...wiggleArgs),
    ...extra,
  ]);

  if (label) {
    const labelExtra = [];
    if (btn.fixed) labelExtra.push(fixed());
    if (btn.z !== undefined) labelExtra.push(z(btn.z + 1));

    btn.add([
      text(label, {
        align: "center",
        ...(textSize ? { size: textSize } : {}),
      }),
      color(BLACK),
      anchor("center"),
      wiggle(0.5),
      ...labelExtra,
    ]);
  }

  btn.onHover(() => {
    btn.scale = vec2(hoverScale);
    const c = resolve(hoverColor);
    if (c) btn.color = c;
  });

  btn.onHoverEnd(() => {
    btn.scale = vec2(1);
    btn.color = resolve(baseColor);
  });

  if (onClick) btn.onClick(onClick);
  return btn;
}

function flashTint(obj, flashColor = WHITE, duration = 0.07) {
  if (!obj.exists() || obj._flashing) return;
  const orig = obj.color;
  obj._flashing = true;
  obj.color = flashColor;
  wait(duration, () => {
    if (obj.exists()) {
      obj.color = orig;
      obj._flashing = false;
    }
  });
}

function fadeToBlack(duration = 1.0, onComplete) {
  let done = false;
  add([
    rect(width(), height()),
    color(0, 0, 0),
    opacity(0),
    fixed(),
    z(200),
    {
      update() {
        if (done) return;
        this.opacity = Math.min(1, this.opacity + dt() / duration);
        if (this.opacity >= 1) {
          done = true;
          if (onComplete) onComplete();
        }
      },
    },
  ]);
}

// ==========================================
// DUNGEON LIGHTING HELPERS (light_glow.png)
// ==========================================
function addDungeonDarknessOverlay(darknessAlpha = 0.24) {
  return add([
    rect(width() + 20, height() + 20),
    pos(center()),
    anchor("center"),
    color(14, 12, 22),
    opacity(darknessAlpha),
    fixed(),
    z(35),
  ]);
}

function attachLightGlow(
  parent,
  {
    glowScale = 0.85,
    tint = [255, 220, 155],
    alpha = 0.3,
    flicker = false,
    offset = vec2(0),
    layerZ = 36,
  } = {},
) {
  const glowComps = [
    sprite("light_glow"),
    pos(offset),
    anchor("center"),
    color(...tint),
    scale(glowScale),
    opacity(alpha),
    z(layerZ),
    {
      baseScale: glowScale,
      baseAlpha: alpha,
      phase: rand(0, 10),
      update() {
        if (!flicker) return;
        const pulse = Math.sin(time() * 5 + this.phase) * 0.03;
        this.scale = vec2(this.baseScale * (1 + pulse));
        this.opacity = clamp(this.baseAlpha * (1 + pulse * 0.5), 0.05, 0.9);
      },
    },
  ];
  if (typeof BlendMode !== "undefined" && BlendMode.Add !== undefined) {
    glowComps.push(blend(BlendMode.Add));
  }
  return parent.add(glowComps);
}

// ==========================================
// FADING INK SWING ARC PARTICLES
// ==========================================
function spawnSwingArcParticles(originPos, aimDir, reach, swingWidth, swingDir = 1) {
  const baseAngle = aimDir.angle();
  const halfSpread = clamp(
    Math.atan2(swingWidth * 0.55, Math.max(40, reach * 0.65)) * (180 / Math.PI),
    24,
    72,
  );
  const steps = Math.min(22, Math.max(10, Math.round(reach / 24)));

  for (let i = 0; i < steps; i++) {
    const t = steps === 1 ? 0.5 : i / (steps - 1);
    const sweepProgress = swingDir > 0 ? t : 1 - t;
    const ang = baseAngle + lerp(-halfSpread, halfSpread, sweepProgress);
    const dir = Vec2.fromAngle(ang);
    const radialDist = reach * rand(0.42, 0.98);
    const spawnPos = originPos.add(dir.scale(radialDist));

    const isInkStroke = i % 2 === 0;
    const strokeLen = clamp(reach * rand(0.11, 0.2), 14, 72);
    const strokeThick = isInkStroke ? rand(3, 6) : rand(4, 9);
    const life = rand(0.14, 0.24);
    let age = 0;

    add([
      rect(strokeLen, strokeThick, { radius: strokeThick / 2 }),
      pos(spawnPos),
      anchor("center"),
      rotate(ang + 90 + rand(-10, 10)),
      color(...(isInkStroke ? [32, 28, 25] : [255, 246, 218])),
      opacity(isInkStroke ? 0.72 : 0.8),
      z(15),
      {
        update() {
          age += dt();
          const ratio = age / life;
          if (ratio >= 1) {
            destroy(this);
            return;
          }
          this.pos = this.pos.add(dir.scale(48 * dt()));
          this.opacity = (isInkStroke ? 0.72 : 0.8) * (1 - ratio);
        },
      },
    ]);
  }
}

const CONFIG = {
  camSpeed: 6,
  camScale: 1.45,
  room: {
    w: 1850,
    h: 1150,
    wallThick: 128,
  },
  corridor: {
    w: 620,
    h: 1150,
    wallThick: 128,
  },
  player: {
    speed: 220,
    corridorSpeed: 375,
    spriteScale: 0.58,
    maxHp: 200,
    radius: 30,
    invulnDuration: 0.6,
  },
  enemy: {
    speed: 110,
    ambushSpeed: 280,
    baseHp: 8,
    radius: 24,
    contactDamage: 15,
  },
  everythingSword: {
    baseLength: 88,
    visualBaseLength: 68,
    baseWidth: 24,
    baseSwingWidth: 96,
    baseDamage: 10,
    baseKnockback: 5,
    firerate: 2.3,
    lengthPerKill: 4.8,
    widthPerKill: 0.95,
    swingWidthPerKill: 2,
    damagePerKill: 2.5,
    enemySpriteChance: 0.25,
    absorbedScaleRatio: 0.26,
    maxVisualChunks: 65,
  },
};

// Centralized player builder (ready for idle/walk animations when you draw them later)
function createPlayer(spawnPos, scaleMult = 1, extraComps = []) {
  const s = CONFIG.player.spriteScale * scaleMult;
  return add([
    sprite("player"),
    scale(s),
    pos(spawnPos),
    anchor("center"),
    "player",
    {
      animState: "idle",
      setAnim(nextAnim) {
        if (this.animState === nextAnim) return;
        this.animState = nextAnim;
        // Uncomment once "player" has sliceX & anims configured in loadSprite:
        // this.play(nextAnim);
      },
    },
    ...extraComps,
  ]);
}

// ==========================================
// ENEMY POOLS (BY ACT / REGION)
// ==========================================
const DUNGEON_ENEMY_POOL = [
  {
    name: "Red Slime",
    sprite: "slime",
    tint: [225, 65, 65],
    scale: 0.55,
    hpMult: 1.0,
    speedMult: 1.0,
  },
  {
    name: "Green Slime",
    sprite: "slime",
    tint: [85, 195, 95],
    scale: 0.52,
    hpMult: 0.95,
    speedMult: 1.05,
  },
  {
    name: "Goblin",
    sprite: "goblin",
    tint: [255, 255, 255],
    scale: 0.54,
    hpMult: 0.9,
    speedMult: 1.2,
  },
  {
    name: "Skeleton",
    sprite: "skeleton",
    tint: [255, 255, 255],
    scale: 0.56,
    hpMult: 1.0,
    speedMult: 1.08,
  },
  {
    name: "Cave Bat",
    sprite: "bat",
    tint: [255, 255, 255],
    scale: 0.48,
    hpMult: 0.75,
    speedMult: 1.35,
  },
];

// ==========================================
// SWORD ABSORPTION CLUTTER / WEAPON POOL
// ==========================================
const DUNGEON_SWORD_JUNK_POOL = [
  { name: "Throwing Knife", sprite: "knife", scale: 0.34, flipX: true },
  { name: "Steel Dagger", sprite: "dagger", scale: 0.34, flipX: true },
  { name: "Flintlock Pistol", sprite: "gun", scale: 0.34, flipX: true },
  { name: "Dungeon Brick", sprite: "brick", scale: 0.5 },
  { name: "Gold Goblet", sprite: "goblet", scale: 0.5 },
  { name: "Wooden Shield", sprite: "shield", scale: 0.52 },
  { name: "Monster Bone", sprite: "bone", scale: 0.36 },
];

function createInitialSwordState() {
  const sCfg = CONFIG.everythingSword;
  return {
    kills: 0,
    tierScale: 1,
    visualTipOverride: null,
    chunks: [
      { ...DUNGEON_SWORD_JUNK_POOL[1], dist: 14, sideOffset: -3, angle: -14 },
      { ...DUNGEON_SWORD_JUNK_POOL[0], dist: 26, sideOffset: 5, angle: 16 },
      { ...DUNGEON_SWORD_JUNK_POOL[2], dist: 38, sideOffset: -4, angle: -10 },
      { ...DUNGEON_SWORD_JUNK_POOL[0], dist: 52, sideOffset: 4, angle: 14 },
      { ...DUNGEON_SWORD_JUNK_POOL[1], dist: 64, sideOffset: -2, angle: -8 },
    ],
    getStats() {
      const baseVisual =
        this.visualTipOverride !== null
          ? this.visualTipOverride
          : sCfg.visualBaseLength + this.kills * sCfg.lengthPerKill;
      return {
        length:
          this.visualTipOverride !== null
            ? Math.max(130, this.visualTipOverride + 26)
            : sCfg.baseLength + this.kills * sCfg.lengthPerKill,
        visualLength: baseVisual,
        bladeWidth: sCfg.baseWidth + this.kills * sCfg.widthPerKill,
        swingWidth: sCfg.baseSwingWidth + this.kills * sCfg.swingWidthPerKill,
        damage: sCfg.baseDamage + this.kills * sCfg.damagePerKill,
        knockback: Math.min(10, sCfg.baseKnockback + this.kills * 0.0625),
      };
    },
  };
}

function cloneSwordState(state) {
  const cloned = createInitialSwordState();
  cloned.kills = state.kills;
  cloned.tierScale = state.tierScale ?? 1;
  cloned.visualTipOverride = state.visualTipOverride ?? null;
  cloned.chunks = state.chunks.map((chunk) => ({
    ...chunk,
    tint: chunk.tint ? [...chunk.tint] : undefined,
  }));
  return cloned;
}

function compressSwordTier(swordState, factor = 0.34, newBaseTip = 140) {
  swordState.tierScale = (swordState.tierScale ?? 1) * factor;
  let maxEdge = 24;

  for (const chunk of swordState.chunks) {
    chunk.dist = Math.max(8, chunk.dist * factor);
    chunk.sideOffset *= factor;
    if (chunk.w) chunk.w = Math.max(5, chunk.w * factor);
    if (chunk.h) chunk.h = Math.max(4, chunk.h * factor);
    if (chunk.circleR) chunk.circleR = Math.max(4, chunk.circleR * factor);
    if (chunk.scale) chunk.scale = Math.max(0.08, chunk.scale * factor);

    const halfSize = Math.max(
      (chunk.w ?? 0) * 0.5,
      chunk.circleR ?? 0,
      (chunk.scale ?? 0) * 32,
    );
    maxEdge = Math.max(maxEdge, chunk.dist + halfSize);
  }

  const cap = CONFIG.everythingSword.maxVisualChunks;
  if (swordState.chunks.length > cap) {
    swordState.chunks = swordState.chunks.slice(swordState.chunks.length - cap);
  }

  swordState.visualTipOverride = Math.max(newBaseTip, maxEdge + 12);
}

// Shared controller for rendering, swinging, and scaling The Everything Sword
function attachEverythingSword(
  player,
  swordState,
  {
    onGrow,
    junkPool = DUNGEON_SWORD_JUNK_POOL,
    hiltScale = 1,
    anchorOffset = vec2(0, 6),
    baseReachBonus = 36,
  } = {},
) {
  const { enemy: eCfg, everythingSword: sCfg } = CONFIG;
  let firewaiting = false;
  let swingTilt = 0;
  let swingDir = 1;
  let lastKillShakeTime = -1;

  const weaponRig = player.add([pos(anchorOffset), rotate(0), scale(1, 1), z(2)]);

  weaponRig.add([
    sprite("hilt"),
    pos(42 * hiltScale, 0),
    anchor("center"),
    rotate(90),
    scale(0.56 * hiltScale),
    z(3),
  ]);

  const chunksLayer = weaponRig.add([pos(54 * hiltScale, 0), z(2)]);

  function renderChunkVisual(chunk, popIn = false) {
    const baseComps = [
      pos(chunk.dist, chunk.sideOffset),
      anchor("center"),
      rotate(chunk.angle ?? 0),
      spriteWiggle(0.5, 8),
      z(chunk.z ?? 2),
    ];

    let obj;
    if (chunk.sprite) {
      const targetScale = chunk.scale ?? sCfg.absorbedScaleRatio;
      obj = chunksLayer.add([
        sprite(chunk.sprite, { flipX: Boolean(chunk.flipX) }),
        ...(chunk.tint ? [color(...chunk.tint)] : []),
        scale(popIn ? targetScale * 2.1 : targetScale),
        ...baseComps,
      ]);
      if (popIn) {
        let t = 0;
        obj.onUpdate(() => {
          if (t >= 1) return;
          t = Math.min(1, t + dt() * 6);
          obj.scale = vec2(lerp(targetScale * 2.1, targetScale, t));
        });
      }
    } else if (chunk.shape === "circle") {
      const r = chunk.circleR ?? 22;
      obj = chunksLayer.add([
        circle(r),
        color(...(chunk.tint ?? [180, 180, 200])),
        outline(
          Math.max(2, chunk.outlineW ?? 3),
          rgb(...(chunk.outlineColor ?? [0, 0, 0])),
        ),
        scale(popIn ? 1.45 : 1),
        ...baseComps,
      ]);
      if (popIn) {
        let t = 0;
        obj.onUpdate(() => {
          if (t >= 1) return;
          t = Math.min(1, t + dt() * 6);
          obj.scale = vec2(lerp(1.45, 1, t));
        });
      }
    } else if (chunk.shape === "triangle") {
      const w = chunk.w ?? 56;
      const h = chunk.h ?? 48;
      obj = chunksLayer.add([
        polygon([vec2(-w / 2, h / 2), vec2(0, -h / 2), vec2(w / 2, h / 2)]),
        color(...(chunk.tint ?? [125, 118, 112])),
        outline(3, BLACK),
        scale(popIn ? 1.4 : 1),
        ...baseComps,
      ]);
      if (popIn) {
        let t = 0;
        obj.onUpdate(() => {
          if (t >= 1) return;
          t = Math.min(1, t + dt() * 6);
          obj.scale = vec2(lerp(1.4, 1, t));
        });
      }
    } else {
      obj = chunksLayer.add([
        rect(chunk.w ?? 26, chunk.h ?? 14, { radius: 3 }),
        color(...(chunk.tint ?? [150, 150, 150])),
        outline(
          Math.max(2, chunk.outlineW ?? 2),
          rgb(...(chunk.outlineColor ?? [0, 0, 0])),
        ),
        scale(popIn ? 1.4 : 1),
        ...baseComps,
      ]);
      if (popIn) {
        let t = 0;
        obj.onUpdate(() => {
          if (t >= 1) return;
          t = Math.min(1, t + dt() * 6);
          obj.scale = vec2(lerp(1.4, 1, t));
        });
      }
    }
  }

  for (const chunk of swordState.chunks) {
    renderChunkVisual(chunk, false);
  }

  function syncDimensions() {
    const st = swordState.getStats();
    if (onGrow) onGrow(st);
  }

  function absorbCustomChunk(killPos, customChunk, growthAdvance = 36) {
    const prevTip = swordState.getStats().visualLength;
    swordState.kills += 1;

    const placedChunk = {
      dist: prevTip + growthAdvance * 0.45,
      sideOffset: rand(-10, 10),
      angle: rand(-22, 22),
      z: 3,
      ...customChunk,
    };

    if (swordState.visualTipOverride !== null) {
      swordState.visualTipOverride = prevTip + growthAdvance;
    }

    swordState.chunks.push(placedChunk);
    renderChunkVisual(placedChunk, true);
    syncDimensions();

    if (time() - lastKillShakeTime >= 0.09) {
      lastKillShakeTime = time();
      shake(4);
    }

    if (killPos) {
      const popText = add([
        text(`+${placedChunk.name}!`, { size: 26 }),
        color(50, 165, 85),
        pos(killPos.x, killPos.y - 28),
        anchor("center"),
        wiggle(1.0),
        z(60),
        {
          update() {
            this.pos.y -= 42 * dt();
          },
        },
      ]);
      wait(0.75, () => destroy(popText));
    }
  }

  function absorbKill(killPos, enemyArchetype = null) {
    const prevVisualLen = swordState.getStats().visualLength;
    swordState.kills += 1;
    const newStats = swordState.getStats();

    if (swordState.visualTipOverride !== null) {
      swordState.visualTipOverride = prevVisualLen + sCfg.lengthPerKill;
    }

    const maxSpread = Math.min(34, newStats.bladeWidth * 0.36);
    const placement = {
      dist: rand(
        Math.max(12, prevVisualLen - 26),
        Math.max(18, newStats.visualLength - 4),
      ),
      sideOffset: rand(-maxSpread, maxSpread),
      angle: rand(-45, 45),
    };

    const stickEnemySprite =
      enemyArchetype && rand() < sCfg.enemySpriteChance;

    const newChunk = stickEnemySprite
      ? {
          name: enemyArchetype.name ?? "Enemy",
          sprite: enemyArchetype.sprite ?? "slime",
          tint: enemyArchetype.tint ?? [255, 255, 255],
          scale: (enemyArchetype.scale ?? 0.55) * 0.62,
          ...placement,
        }
      : {
          ...choose(junkPool),
          ...placement,
        };

    swordState.chunks.push(newChunk);
    renderChunkVisual(newChunk, true);
    syncDimensions();

    if (time() - lastKillShakeTime >= 0.09) {
      lastKillShakeTime = time();
      shake(Math.min(3.5, 1.8 + swordState.kills * 0.015));
    }

    const popText = add([
      text(`+${newChunk.name}!`, { size: 22 }),
      color(50, 130, 65),
      pos(killPos.x, killPos.y - 24),
      anchor("center"),
      wiggle(1.0),
      z(30),
      {
        update() {
          this.pos.y -= 42 * dt();
        },
      },
    ]);
    wait(0.65, () => destroy(popText));
  }

  function swing(aimDir, onHitEnemy, { reachOverride, widthOverride } = {}) {
    if (firewaiting) return;
    const st = swordState.getStats();
    const perpDir = vec2(-aimDir.y, aimDir.x);
    const curSwingDir = swingDir;

    firewaiting = true;
    swingTilt = curSwingDir * 68;
    swingDir *= -1;
    wait(0.16, () => {
      swingTilt = 0;
    });

    const totalReach = reachOverride ?? st.length + baseReachBonus;
    const slashW = widthOverride ?? st.swingWidth;

    spawnSwingArcParticles(
      player.pos.add(aimDir.scale(28 * hiltScale)),
      aimDir,
      totalReach,
      slashW,
      curSwingDir,
    );

    for (const enemy of get("enemy")) {
      const toEnemy = enemy.pos.sub(player.pos);
      const forward = toEnemy.dot(aimDir);
      const side = Math.abs(toEnemy.dot(perpDir));
      const enemyRad = enemy.hitRadius ?? eCfg.radius;

      const inReach = forward >= -25 && forward <= totalReach + enemyRad;
      const inWidth = side <= slashW / 2 + enemyRad;

      if (inReach && inWidth) {
        const pushDir = toEnemy.slen() > 0 ? toEnemy : aimDir;
        onHitEnemy(enemy, st.damage, st.knockback, pushDir);
      }
    }

    wait(1 / sCfg.firerate, () => {
      firewaiting = false;
    });
  }

  function updateAim(aimDir) {
    const facingLeft = aimDir.x < 0;
    weaponRig.scale.y = facingLeft ? -1 : 1;
    weaponRig.angle = aimDir.angle() + (facingLeft ? -swingTilt : swingTilt);
  }

  function setRigScale(s) {
    weaponRig.scale.x = s;
  }

  return {
    swing,
    updateAim,
    absorbKill,
    absorbCustomChunk,
    setRigScale,
    weaponRig,
  };
}

// Helper to spawn a wall-mounted torch with warm light_glow
function addWallTorch(x, y, onLeftWall = false) {
  const torchObj = add([
    sprite("torch", { flipX: onLeftWall }),
    pos(x, y),
    anchor(onLeftWall ? "left" : "right"),
    scale(0.85),
    z(-2),
  ]);
  attachLightGlow(torchObj, {
    glowScale: 0.58,
    tint: [255, 185, 95],
    alpha: 0.34,
    offset: vec2(onLeftWall ? 34 : -34, -14),
  });
  return torchObj;
}

// Renders seam-free overlapping ground tiles with an explicit z-layer
function fillTiledGround(
  spriteName,
  areaCenter,
  areaW,
  areaH,
  tileSize = 128,
  layerZ = -20,
) {
  const cols = Math.ceil(areaW / tileSize);
  const rows = Math.ceil(areaH / tileSize);
  const stepX = areaW / cols;
  const stepY = areaH / rows;
  const startX = areaCenter.x - areaW / 2 + stepX / 2;
  const startY = areaCenter.y - areaH / 2 + stepY / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      add([
        sprite(spriteName, {
          width: Math.ceil(stepX) + 2,
          height: Math.ceil(stepY) + 2,
        }),
        pos(startX + c * stepX, startY + r * stepY),
        anchor("center"),
        z(layerZ),
      ]);
    }
  }
}

function createRoomArena(
  customCamScale = CONFIG.camScale,
  roomDims = CONFIG.room,
  { torchOffsets = [-220, 220] } = {},
) {
  const roomCenter = center();
  const halfW = roomDims.w / 2;
  const halfH = roomDims.h / 2;
  const leftX = roomCenter.x - halfW;
  const rightX = roomCenter.x + halfW;
  const topY = roomCenter.y - halfH;
  const botY = roomCenter.y + halfH;

  let activeCamScale = customCamScale;
  setCamScale(activeCamScale);

  const wallColor = rgb(92, 62, 26);

  // Solid dark-brown void beyond the walls
  add([
    rect(6000, 6000),
    pos(roomCenter),
    anchor("center"),
    color(wallColor),
    z(-20),
  ]);

  // Hand-drawn dungeon floor rendered as overlapping 128px tiles (each tile gets z(-10))
  fillTiledGround(
    "dungeon_floor_tile",
    roomCenter,
    roomDims.w,
    roomDims.h,
    128,
    -10,
  );

  // Upright floor crack decals
  const crackCount = Math.max(4, Math.round((roomDims.w * roomDims.h) / 210000));
  for (let i = 0; i < crackCount; i++) {
    add([
      sprite("floor_crack"),
      pos(rand(leftX + 120, rightX - 120), rand(topY + 120, botY - 120)),
      anchor("center"),
      scale(rand(0.65, 0.95)),
      opacity(0.65),
      z(-9),
    ]);
  }

  // Draws dungeon_wall_tile in 128px segments with z(-5) so doors (-3) & torches (-2) sit on top
  function addWall(x, y, w, h, { rot = 0, mirrorX = false } = {}) {
    const isHorizontal = rot === 90 || rot === -90;
    const wall = add([
      rect(w, h),
      color(wallColor),
      pos(x, y),
      anchor("center"),
      area(),
      body({ isStatic: true }),
      z(-5),
    ]);

    const span = isHorizontal ? w : h;
    const tileSize = roomDims.wallThick;
    const count = Math.ceil(span / tileSize);
    const step = span / count;
    const startOffset = -span / 2 + step / 2;

    for (let i = 0; i < count; i++) {
      const offset = startOffset + i * step;
      wall.add([
        sprite("dungeon_wall_tile", {
          width: tileSize,
          height: Math.ceil(step) + 2,
        }),
        pos(isHorizontal ? offset : 0, isHorizontal ? 0 : offset),
        anchor("center"),
        rotate(rot),
        scale(mirrorX ? -1 : 1, 1),
        z(-5),
      ]);
    }
  }

  // Top & bottom span the inner brick frame (+32px); left & right fit cleanly between them
  addWall(roomCenter.x, topY, roomDims.w + 32, roomDims.wallThick, { rot: 90 });
  addWall(roomCenter.x, botY, roomDims.w + 32, roomDims.wallThick, { rot: -90 });
  addWall(leftX, roomCenter.y, roomDims.wallThick, roomDims.h - roomDims.wallThick, {
    rot: 0,
    mirrorX: false,
  });
  addWall(rightX, roomCenter.y, roomDims.wallThick, roomDims.h - roomDims.wallThick, {
    rot: 0,
    mirrorX: true,
  });

  // Wall-mounted torches flush on the inner wall line
  const innerLeftX = leftX + roomDims.wallThick / 2;
  const innerRightX = rightX - roomDims.wallThick / 2;
  for (const yOff of torchOffsets) {
    addWallTorch(innerLeftX, roomCenter.y + yOff, true);
    addWallTorch(innerRightX, roomCenter.y + yOff, false);
  }

  function setArenaCamScale(newScale) {
    activeCamScale = newScale;
    setCamScale(activeCamScale);
  }

  function getClampedCamPos(targetPos) {
    const viewHalfW = width() / (2 * activeCamScale);
    const viewHalfH = height() / (2 * activeCamScale);
    const outerPad = roomDims.wallThick / 2;

    const minX = leftX - outerPad + viewHalfW;
    const maxX = rightX + outerPad - viewHalfW;
    const minY = topY - outerPad + viewHalfH;
    const maxY = botY + outerPad - viewHalfH;

    return vec2(
      minX > maxX ? roomCenter.x : clamp(targetPos.x, minX, maxX),
      minY > maxY ? roomCenter.y : clamp(targetPos.y, minY, maxY),
    );
  }

  return {
    roomCenter,
    leftX,
    rightX,
    topY,
    botY,
    getClampedCamPos,
    setArenaCamScale,
  };
}

// Locked door sprite aligned flush with the bottom edge of the top wall
function createLockedTopDoor(roomCenter, topY, wallThick) {
  return add([
    sprite("door_closed"),
    pos(roomCenter.x, topY + wallThick / 2 - 28),
    anchor("center"),
    scale(1.0),
    z(-3),
  ]);
}

// Open doorway sprite aligned flush with the bottom edge of the top wall + trigger
function createTopDoorway(roomCenter, topY, wallThick, labelText, onEnter) {
  let triggered = false;
  const wallBottomY = topY + wallThick / 2;

  add([
    sprite("door_open"),
    pos(roomCenter.x, wallBottomY - 28),
    anchor("center"),
    scale(1.0),
    z(-3),
  ]);

  const triggerPos = vec2(roomCenter.x, wallBottomY + 18);

  if (labelText) {
    add([
      text(labelText, { size: 22 }),
      color(35, 95, 50),
      pos(triggerPos.x, wallBottomY + 20),
      anchor("center"),
      wiggle(0.6),
      z(-2),
    ]);
  }

  return {
    doorPos: triggerPos.clone(),
    checkEnter(playerPos, playerRadius) {
      if (triggered) return;
      if (
        Math.abs(playerPos.x - triggerPos.x) <= 75 + playerRadius * 0.5 &&
        Math.abs(playerPos.y - triggerPos.y) <= 36 + playerRadius * 0.5
      ) {
        triggered = true;
        onEnter();
      }
    },
  };
}

// Spawns a directional arrow orbiting the player that points to the unlocked door
function spawnDoorArrow(player, targetPos) {
  return add([
    polygon([vec2(-13, -10), vec2(15, 0), vec2(-13, 10), vec2(-7, 0)]),
    pos(player.pos),
    rotate(0),
    color(90, 215, 115),
    outline(3, BLACK),
    z(45),
    {
      update() {
        const diff = targetPos.sub(player.pos);
        const dir = diff.slen() > 0 ? diff.unit() : UP;
        const bob = Math.sin(time() * 9) * 5;
        this.pos = player.pos.add(dir.scale(62 + bob));
        this.angle = dir.angle();
      },
    },
  ]);
}

// Floor WASD + drawn mouse_click.png guide inside Room 1
function addControlsFloorGuide(roomCenter, botY) {
  const keyTiles = {};
  const wasdBase = vec2(roomCenter.x - 240, botY - 135);
  const keyDefs = [
    { key: "w", label: "W", offset: vec2(0, -56) },
    { key: "a", label: "A", offset: vec2(-56, 0) },
    { key: "s", label: "S", offset: vec2(0, 0) },
    { key: "d", label: "D", offset: vec2(56, 0) },
  ];

  for (const kd of keyDefs) {
    const box = add([
      rect(48, 48, { radius: 8 }),
      pos(wasdBase.add(kd.offset)),
      anchor("center"),
      color(242, 235, 220),
      outline(3, BLACK),
      z(-7),
    ]);
    box.add([
      text(kd.label, { size: 24 }),
      color(BLACK),
      anchor("center"),
      wiggle(0.4),
      z(-6),
    ]);
    keyTiles[kd.key] = box;
  }

  add([
    text("WASD to Move", { size: 24 }),
    color(70, 62, 54),
    pos(wasdBase.x, wasdBase.y + 52),
    anchor("center"),
    wiggle(0.5),
    z(-7),
  ]);

  const clickBase = vec2(roomCenter.x + 240, botY - 155);
  const mouseSprite = add([
    sprite("mouse_click"),
    pos(clickBase),
    anchor("center"),
    scale(0.8),
    rotate(),
    spriteWiggle(0.35, 8),
    z(-7),
  ]);

  add([
    text("Left-Click to Attack", { size: 24 }),
    color(70, 62, 54),
    pos(clickBase.x, clickBase.y + 72),
    anchor("center"),
    wiggle(0.5),
    z(-7),
  ]);

  return {
    updateKeys() {
      for (const k of ["w", "a", "s", "d"]) {
        keyTiles[k].color = isKeyDown(k)
          ? rgb(165, 240, 180)
          : rgb(242, 235, 220);
      }
    },
    flashClick() {
      if (!mouseSprite.exists()) return;
      mouseSprite.scale = vec2(0.92);
      wait(0.14, () => {
        if (mouseSprite.exists()) {
          mouseSprite.scale = vec2(0.8);
        }
      });
    },
  };
}

// Automatic cycle: 3 Knives -> 5 Dagger Slashes -> 7 Gun Shots -> repeat
const WEAPON_CYCLE = [
  {
    id: "knives",
    name: "Knives",
    type: "projectile",
    count: 3,
    firerate: 3.2,
    bulletspeed: 720,
    damage: 3.5,
    knockback: 1.5,
    projSprite: "knife",
    projScale: 0.24,
    projPointsLeft: true,
    hitRadius: 11,
    rig: { sprite: "knife", scale: 0.66, offset: 66, color: [85, 95, 105] },
  },
  {
    id: "dagger",
    name: "Dagger",
    type: "melee",
    count: 5,
    firerate: 2.6,
    reach: 135,
    width: 115,
    offset: 68,
    damage: 4,
    knockback: 3.5,
    rig: { sprite: "dagger", scale: 0.68, offset: 68, color: [140, 145, 155] },
  },
  {
    id: "gun",
    name: "Pistol",
    type: "projectile",
    count: 7,
    firerate: 3.0,
    bulletspeed: 880,
    damage: 5,
    knockback: 2.5,
    projSprite: "bullet",
    projScale: 0.2,
    projPointsUp: true,
    hitRadius: 7,
    rig: { sprite: "gun", scale: 0.68, offset: 68, color: [45, 45, 50] },
  },
];

// Bottom-left HUD showing each weapon in the cycle with N ammo/use rectangles (3, 5, 7)
function createWeaponCycleHud() {
  const pipW = 12;
  const pipH = 24;
  const pipGap = 5;
  const cardH = 72;
  const cardGap = 14;
  const baseY = height() - 22 - cardH;
  let cursorX = 22;

  const cards = WEAPON_CYCLE.map((item) => {
    const pipsRowW = item.count * pipW + (item.count - 1) * pipGap;
    const cardW = Math.max(94, pipsRowW + 24);
    const cardX = cursorX;
    cursorX += cardW + cardGap;

    const card = add([
      rect(cardW, cardH, { radius: 8 }),
      pos(cardX, baseY),
      color(250, 245, 235),
      outline(3, BLACK),
      opacity(1),
      fixed(),
      z(50),
      { baseY },
    ]);

    const label = card.add([
      text(item.name, { size: 20 }),
      color(BLACK),
      pos(cardW / 2, 17),
      anchor("center"),
      fixed(),
      z(51),
      wiggle(0.35),
    ]);

    const startPipX = (cardW - pipsRowW) / 2;
    const pips = [];
    for (let p = 0; p < item.count; p++) {
      const pip = card.add([
        rect(pipW, pipH, { radius: 3 }),
        pos(startPipX + p * (pipW + pipGap) + pipW / 2, 48),
        anchor("center"),
        scale(1),
        color(...item.rig.color),
        outline(2, BLACK),
        opacity(1),
        fixed(),
        z(51),
        {
          update() {
            this.scale = this.scale.lerp(vec2(1), 16 * dt());
          },
        },
      ]);
      pips.push(pip);
    }

    return { item, card, label, pips };
  });

  function refresh(
    activeIdx = 0,
    usesLeft = WEAPON_CYCLE[0].count,
    swapping = false,
    popPipIdx = -1,
  ) {
    cards.forEach((entry, i) => {
      const isActive = i === activeIdx;
      const isUpcoming = i > activeIdx;

      if (isActive) {
        entry.card.pos.y = entry.card.baseY - 4;
        entry.card.color = swapping
          ? rgb(242, 232, 210)
          : rgb(252, 248, 238);
        entry.card.outline.width = 3;
        entry.card.outline.color = BLACK;
        entry.card.opacity = 1;
        entry.label.color = BLACK;

        entry.pips.forEach((pip, p) => {
          const filled = !swapping && p < usesLeft;
          if (filled) {
            pip.color = rgb(...entry.item.rig.color);
            pip.outline.color = BLACK;
            pip.opacity = 1;
          } else {
            pip.color = rgb(216, 207, 190);
            pip.outline.color = rgb(135, 125, 112);
            pip.opacity = 0.55;
          }
          if (p === popPipIdx) {
            pip.scale = vec2(1.38);
          }
        });
      } else {
        entry.card.pos.y = entry.card.baseY;
        entry.card.color = rgb(232, 224, 208);
        entry.card.outline.width = 2;
        entry.card.outline.color = rgb(115, 105, 95);
        entry.card.opacity = 0.72;
        entry.label.color = rgb(85, 76, 68);

        entry.pips.forEach((pip) => {
          if (isUpcoming) {
            pip.color = rgb(...entry.item.rig.color);
            pip.outline.color = rgb(90, 82, 74);
            pip.opacity = 0.5;
          } else {
            pip.color = rgb(210, 200, 184);
            pip.outline.color = rgb(145, 135, 122);
            pip.opacity = 0.35;
          }
        });
      }
    });
  }

  refresh(0, WEAPON_CYCLE[0].count, false);
  return { refresh };
}

// Helper to orient left-drawn hand weapons (knife, dagger, gun) toward aimDir upright
function updateLeftDrawnRig(rigObj, sprObj, aimDir, swingTilt = 0) {
  const facingLeft = aimDir.x < 0;
  sprObj.flipX = true;
  rigObj.scale.y = facingLeft ? -1 : 1;
  rigObj.angle = aimDir.angle() + (facingLeft ? -swingTilt : swingTilt);
}

// Act 1 enemy counts
const ROOM_WAVES = [4, 7];

// Act 4 Everything Sword enemy counts
const SWORD_ROOM_WAVES = [8, 15, 24];

// Extra enemy waves spawned inside the last room before the boss
const FINAL_SWORD_ROOM_EXTRA_WAVES = [30, 38];

// ==========================================
// STARTER MENU (LEFT-ALIGNED UI + KAPLAY BADGE)
// ==========================================
scene("menu", () => {
  setCursor("none");
  setCamScale(1);
  setCamPos(center());

  // Placeholder right-side illustration frame until menu_bg.png is drawn
  add([
    rect(680, 500, { radius: 14 }),
    pos(width() - 390, height() / 2 - 25),
    anchor("center"),
    color(246, 240, 226),
    outline(3, rgb(175, 165, 148)),
    z(-5),
  ]);

  add([
    text("[ MENU ART PLACEHOLDER ]", { size: 28 }),
    color(130, 120, 105),
    pos(width() - 390, height() / 2 - 25),
    anchor("center"),
    wiggle(0.5),
    z(-4),
  ]);

  // Left-aligned title & action buttons
  const leftMargin = 86;

  add([
    text("THE\nEVERYTHING\nSWORD", { size: 64, lineSpacing: 8 }),
    color(BLACK),
    pos(leftMargin, 115),
    anchor("topleft"),
    wiggle(0.5),
  ]);

  add([
    text("Theme: Only One", { size: 26 }),
    color(90, 80, 70),
    pos(leftMargin, 345),
    anchor("topleft"),
    wiggle(0.6),
  ]);

  makeButton({
    label: "Enter Dungeon",
    textSize: 28,
    w: 250,
    h: 74,
    position: vec2(leftMargin + 125, 455),
    baseColor: rgb(252, 248, 238),
    hoverColor: rgb(220, 242, 225),
    onClick: () => go("introCutscene"),
  });

  // Bottom-right "Made with" + kaplay.png badge
  const targetLogoH = 46;
  const madeWithText = add([
    text("Made with", { size: 22 }),
    color(70, 62, 54),
    pos(width() - 165, height() - 30),
    anchor("right"),
    wiggle(0.4),
    z(10),
  ]);

  add([
    sprite("kaplay"),
    pos(width() - 24, height() - 16),
    anchor("botright"),
    scale(0.15),
    z(10),
    {
      update() {
        if (this.height > 0) {
          const s = targetLogoH / this.height;
          this.scale = vec2(s);
          madeWithText.pos.x = this.pos.x - this.width * s - 12;
        }
      },
    },
  ]);

  addPointer("pointer");
});

// ==========================================
// INTRO STORYBOARD PLACEHOLDER (BEFORE ROOM 1)
// ==========================================
scene("introCutscene", () => {
  setCursor("none");
  setCamScale(1);
  setCamPos(center());

  let panelIdx = 0;
  const panels = [
    {
      title: "[ INTRO STORYBOARD — PANEL 1 ]",
      caption:
        "Armed with a trusty knife, dagger, and flintlock pistol,\nan explorer steps into the depths of the sketchbook dungeon...",
    },
    {
      title: "[ INTRO STORYBOARD — PANEL 2 ]",
      caption:
        "Rumors speak of a legendary relic hidden deep inside—\n'THE ONLY WEAPON' you will ever need.",
    },
  ];

  add([
    rect(820, 420, { radius: 12 }),
    pos(width() / 2, height() / 2 - 20),
    anchor("center"),
    color(250, 245, 235),
    outline(4, BLACK),
    rotate(),
    spriteWiggle(0.25, 8),
  ]);

  const titleLabel = add([
    text(panels[0].title, { size: 38 }),
    color(BLACK),
    pos(width() / 2, height() / 2 - 110),
    anchor("center"),
    wiggle(0.9),
  ]);

  const captionLabel = add([
    text(panels[0].caption, { size: 26, align: "center" }),
    color(80, 70, 60),
    pos(width() / 2, height() / 2 - 15),
    anchor("center"),
    wiggle(0.5),
  ]);

  const progressLabel = add([
    text("Panel 1 / 2  (Click or press Space)", { size: 20 }),
    color(115, 105, 92),
    pos(width() / 2, height() / 2 + 150),
    anchor("center"),
  ]);

  function advancePanel() {
    panelIdx += 1;
    if (panelIdx < panels.length) {
      titleLabel.text = panels[panelIdx].title;
      captionLabel.text = panels[panelIdx].caption;
      progressLabel.text = `Panel ${panelIdx + 1} / ${panels.length}  (Click or press Space)`;
    } else {
      go("dungeon", { roomIndex: 0, hp: CONFIG.player.maxHp });
    }
  }

  makeButton({
    label: "Next ->",
    textSize: 25,
    w: 210,
    h: 62,
    position: vec2(width() / 2, height() / 2 + 92),
    baseColor: rgb(225, 242, 220),
    hoverColor: rgb(195, 232, 188),
    onClick: advancePanel,
  });

  onKeyPress("space", advancePanel);
  addPointer("pointer");
});

// ==========================================
// CORRIDOR SCENE (BETWEEN EVERY ROOM)
// ==========================================
scene(
  "corridor",
  ({
    doorHint = "^",
    nextScene = "dungeon",
    nextParams = {},
    swordState = null,
    weaponless = false,
  } = {}) => {
    const { player: pCfg, corridor: cCfg } = CONFIG;
    const zoomOut = swordState
      ? Math.min(0.52, swordState.kills * 0.0025)
      : 0;
    const { roomCenter, topY, botY, getClampedCamPos } = createRoomArena(
      CONFIG.camScale - zoomOut,
      cCfg,
      { torchOffsets: [-340, -115, 115, 340] },
    );

    addDungeonDarknessOverlay(0.24);

    const topDoor = createTopDoorway(
      roomCenter,
      topY,
      cCfg.wallThick,
      doorHint,
      () => {
        go(nextScene, nextParams);
      },
    );

    if (swordState) {
      const st = swordState.getStats();
      add([
        text(
          `THE EVERYTHING SWORD  |  Kills: ${swordState.kills}  |  Length: ${Math.round(st.length)}  |  DMG: ${st.damage.toFixed(1)}`,
          { size: 25 },
        ),
        color(BLACK),
        pos(22, 24),
        fixed(),
        z(50),
        wiggle(0.4),
      ]);
    } else if (weaponless) {
      add([
        text("Weapons: ???", { size: 26 }),
        color(180, 45, 45),
        pos(22, 24),
        fixed(),
        z(50),
        wiggle(0.8),
      ]);
    } else {
      createWeaponCycleHud();
    }

    const player = createPlayer(vec2(roomCenter.x, botY - 110), 1, [
      area({ shape: new Circle(vec2(0), pCfg.radius / pCfg.spriteScale) }),
      body(),
    ]);

    attachLightGlow(player, {
      glowScale: 1.05,
      tint: [255, 225, 170],
      alpha: 0.28,
    });

    setCamPos(getClampedCamPos(player.pos));

    let sword = null;
    let basicRig = null;
    let basicSpr = null;

    if (swordState) {
      sword = attachEverythingSword(player, swordState);
    } else if (!weaponless) {
      basicRig = player.add([pos(0, 6), rotate(0), scale(1, 1), z(2)]);
      basicSpr = basicRig.add([
        sprite("knife", { flipX: true }),
        scale(0.66),
        pos(66, 0),
        anchor("center"),
      ]);
    }

    function getAimDir() {
      const diff = toWorld(mousePos()).sub(player.pos);
      return diff.slen() > 0 ? diff.unit() : RIGHT;
    }

    addPointer("sword");
    setCursor("none");

    onKeyPress("escape", () => go("menu"));

    onMousePress("left", () => {
      if (sword) {
        sword.swing(getAimDir(), () => {});
      }
    });

    onUpdate(() => {
      const aimDir = getAimDir();
      player.flipX = aimDir.x < 0;

      if (sword) {
        sword.updateAim(aimDir);
      } else if (basicRig && basicSpr) {
        updateLeftDrawnRig(basicRig, basicSpr, aimDir, 0);
      }

      setCamPos(
        getCamPos().lerp(getClampedCamPos(player.pos), CONFIG.camSpeed * dt()),
      );

      const dir = vec2(0, 0);
      if (isKeyDown("w")) dir.y -= 1;
      if (isKeyDown("a")) dir.x -= 1;
      if (isKeyDown("s")) dir.y += 1;
      if (isKeyDown("d")) dir.x += 1;

      if (dir.slen() > 0) {
        player.setAnim("walk");
        player.move(dir.unit().scale(pCfg.corridorSpeed));
      } else {
        player.setAnim("idle");
      }

      topDoor.checkEnter(player.pos, pCfg.radius);
    });
  },
);

// ==========================================
// ACT 1: NORMAL WEAPON CYCLE ROOMS
// ==========================================
scene("dungeon", ({ roomIndex = 0, hp = CONFIG.player.maxHp } = {}) => {
  const { room: rCfg, player: pCfg, enemy: eCfg } = CONFIG;
  const { roomCenter, leftX, rightX, topY, botY, getClampedCamPos } =
    createRoomArena();

  addDungeonDarknessOverlay(0.22);

  let cycleIdx = 0;
  let usesLeft = WEAPON_CYCLE[0].count;
  let firewaiting = false;
  let swapping = false;
  let targetRigScaleX = 1;
  let swapBanner = null;
  let swingTilt = 0;
  let swingDir = 1;

  let invulnTimer = 0;
  let roomCleared = false;
  let exitDoor = null;

  const controlsGuide =
    roomIndex === 0 ? addControlsFloorGuide(roomCenter, botY) : null;

  const lockedDoorVisual = createLockedTopDoor(
    roomCenter,
    topY,
    rCfg.wallThick,
  );

  const weaponHud = createWeaponCycleHud();

  function currentWeapon() {
    return WEAPON_CYCLE[cycleIdx];
  }

  function startWeaponSwap() {
    swapping = true;
    targetRigScaleX = 0;
    weaponHud.refresh(cycleIdx, 0, true);

    const nextIdx = (cycleIdx + 1) % WEAPON_CYCLE.length;
    const nextWeapon = WEAPON_CYCLE[nextIdx];

    if (swapBanner && swapBanner.exists()) destroy(swapBanner);
    swapBanner = add([pos(width() / 2, 34), fixed(), z(60)]);
    swapBanner.add([
      text("Changing weapon...", { size: 30 }),
      color(BLACK),
      anchor("center"),
      wiggle(0.8),
    ]);
    swapBanner.add([
      text(`-> ${nextWeapon.name}`, { size: 20 }),
      color(90, 80, 70),
      pos(0, 28),
      anchor("center"),
      wiggle(0.5),
    ]);

    wait(0.75, () => {
      cycleIdx = nextIdx;
      usesLeft = currentWeapon().count;
      updateRigVisual();
      weaponHud.refresh(cycleIdx, usesLeft, false);
      weaponRig.scale.x = 1.5;
      targetRigScaleX = 1;
    });

    wait(1.5, () => {
      swapping = false;
      if (swapBanner && swapBanner.exists()) destroy(swapBanner);
    });
  }

  function advanceWeaponUse() {
    usesLeft--;
    weaponHud.refresh(cycleIdx, usesLeft, false, usesLeft);
    if (usesLeft <= 0) {
      startWeaponSwap();
    }
  }

  function updateRigVisual() {
    const w = currentWeapon();
    rigSprite.use(sprite(w.rig.sprite));
    rigSprite.scale = vec2(w.rig.scale);
    rigSprite.pos.x = w.rig.offset;
  }

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  function fireProjectile(w) {
    const aimDir = getAimDir();
    const projAngle = w.projPointsUp
      ? aimDir.angle() + 90
      : w.projPointsLeft
        ? aimDir.angle() + 180
        : aimDir.angle();

    const proj = add([
      sprite(w.projSprite, {
        flipY: Boolean(w.projPointsLeft && aimDir.x < 0),
      }),
      scale(w.projScale),
      pos(player.pos.add(aimDir.scale(52))),
      anchor("center"),
      rotate(projAngle),
      "bullet",
      {
        dir: aimDir,
        speed: w.bulletspeed,
        damage: w.damage,
        knockback: w.knockback,
        hitRadius: w.hitRadius,
      },
    ]);

    if (w.projPointsUp) {
      attachLightGlow(proj, {
        glowScale: 0.45,
        tint: [255, 220, 120],
        alpha: 0.4,
      });
    }
  }

  function daggerSlash(w) {
    const aimDir = getAimDir();
    const perpDir = vec2(-aimDir.y, aimDir.x);
    const curSwingDir = swingDir;

    swingTilt = curSwingDir * 55;
    swingDir *= -1;
    wait(0.12, () => {
      swingTilt = 0;
    });

    spawnSwingArcParticles(
      player.pos.add(aimDir.scale(34)),
      aimDir,
      w.reach,
      w.width,
      curSwingDir,
    );

    for (const enemy of get("enemy")) {
      const toEnemy = enemy.pos.sub(player.pos);
      const forward = toEnemy.dot(aimDir);
      const side = Math.abs(toEnemy.dot(perpDir));
      const enemyRad = enemy.hitRadius ?? eCfg.radius;

      const inReach = Math.abs(forward - w.offset) <= w.reach / 2 + enemyRad;
      const inWidth = side <= w.width / 2 + enemyRad;

      if (inReach && inWidth) {
        const pushDir = toEnemy.slen() > 0 ? toEnemy : aimDir;
        hitEnemy(enemy, w.damage, w.knockback, pushDir);
      }
    }
  }

  function performCycleAttack() {
    const w = currentWeapon();
    firewaiting = true;

    if (w.type === "projectile") {
      fireProjectile(w);
    } else {
      daggerSlash(w);
    }

    wait(1 / w.firerate, () => {
      firewaiting = false;
    });

    advanceWeaponUse();
  }

  function hitEnemy(enemy, damage, knockback = 0, pushDir = vec2(0)) {
    enemy.hp -= damage;
    flashTint(enemy, WHITE, 0.06);
    if (knockback > 0 && pushDir.slen() > 0) {
      const kbForce = map(knockback, 1, 10, 200, 1400);
      enemy.knockback = pushDir.unit().scale(kbForce);
    }
  }

  function damagePlayer(amount) {
    if (invulnTimer > 0) return;
    player.hp = Math.max(0, player.hp - amount);
    invulnTimer = pCfg.invulnDuration;
    shake(4.5);

    if (player.hp <= 0) {
      go("gameover", {
        stageName: "Dungeon",
        retryScene: "dungeon",
        retryParams: {
          roomIndex,
          hp: CONFIG.player.maxHp,
        },
      });
    }
  }

  function spawnRoomEnemies(count) {
    for (let i = 0; i < count; i++) {
      const archetype = choose(DUNGEON_ENEMY_POOL);
      const enemyScale = archetype.scale ?? 0.55;
      const enemyRad = eCfg.radius;
      const spawnPos = vec2(
        rand(leftX + 100, rightX - 100),
        rand(topY + 100, roomCenter.y - 40),
      );
      const enemy = add([
        sprite(archetype.sprite),
        color(...archetype.tint),
        scale(enemyScale),
        pos(spawnPos),
        area({ shape: new Circle(vec2(0), enemyRad / enemyScale) }),
        body(),
        rotate(),
        spriteWiggle(2, 8),
        health(
          Math.max(
            4,
            Math.round((eCfg.baseHp + roomIndex * 2) * (archetype.hpMult ?? 1)),
          ),
        ),
        z(-1),
        anchor("center"),
        "enemy",
        {
          archetype,
          hitRadius: enemyRad,
          knockback: vec2(0),
          speed: (eCfg.speed + roomIndex * 12) * (archetype.speedMult ?? 1),
        },
      ]);
      enemy.onDeath(() => {
        destroy(enemy);
        checkRoomCleared();
      });
    }
  }

  function advanceToNextRoom() {
    const nextRoom = roomIndex + 1;
    if (nextRoom < ROOM_WAVES.length) {
      go("corridor", {
        doorHint: "^",
        nextScene: "dungeon",
        nextParams: { roomIndex: nextRoom, hp: player.hp },
      });
    } else {
      go("corridor", {
        doorHint: "^",
        nextScene: "pedestalRoom",
      });
    }
  }

  function unlockRoomDoor() {
    destroy(lockedDoorVisual);

    exitDoor = createTopDoorway(
      roomCenter,
      topY,
      rCfg.wallThick,
      "^",
      () => advanceToNextRoom(),
    );

    spawnDoorArrow(player, exitDoor.doorPos);

    const clearNotice = add([
      text("Door Unlocked!", { size: 28 }),
      color(40, 140, 70),
      pos(width() / 2, 76),
      anchor("center"),
      fixed(),
      z(60),
      wiggle(0.8),
    ]);
    wait(1.6, () => destroy(clearNotice));
  }

  function checkRoomCleared() {
    wait(0.25, () => {
      if (!roomCleared && get("enemy").length === 0) {
        roomCleared = true;
        unlockRoomDoor();
      }
    });
  }

  const player = createPlayer(vec2(roomCenter.x, botY - 110), 1, [
    area({ shape: new Circle(vec2(0), pCfg.radius / pCfg.spriteScale) }),
    body(),
    health(hp),
    opacity(1),
  ]);

  attachLightGlow(player, {
    glowScale: 1.1,
    tint: [255, 225, 170],
    alpha: 0.26,
  });

  setCamPos(getClampedCamPos(player.pos));

  const weaponRig = player.add([pos(0, 6), rotate(0), scale(1, 1), z(2)]);
  const rigSprite = weaponRig.add([
    sprite("knife", { flipX: true }),
    scale(0.66),
    pos(66, 0),
    anchor("center"),
  ]);
  updateRigVisual();

  spawnRoomEnemies(ROOM_WAVES[roomIndex]);
  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    if (controlsGuide) controlsGuide.flashClick();
    if (swapping) return;
    if (!firewaiting) {
      performCycleAttack();
    }
  });

  onUpdate("enemy", (enemy) => {
    const kb = enemy.knockback;
    const diff = player.pos.sub(enemy.pos);
    const distSq = diff.slen();
    const chase = distSq > 0 ? diff.unit().scale(enemy.speed) : vec2(0);
    const contactDist = (enemy.hitRadius ?? eCfg.radius) + pCfg.radius;

    enemy.flipX = diff.x < 0;
    enemy.move(kb.slen() > 10000 ? kb : chase.add(kb));
    enemy.knockback = kb.lerp(vec2(0), 8 * dt());

    if (distSq <= contactDist * contactDist) {
      damagePlayer(eCfg.contactDamage);
    }
  });

  onUpdate(() => {
    if (controlsGuide) controlsGuide.updateKeys();

    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    weaponRig.scale.x = lerp(weaponRig.scale.x, targetRigScaleX, 18 * dt());
    updateLeftDrawnRig(weaponRig, rigSprite, aimDir, swingTilt);

    if (invulnTimer > 0) {
      invulnTimer = Math.max(0, invulnTimer - dt());
      player.opacity = Math.floor(time() * 20) % 2 === 0 ? 0.35 : 1;
    } else {
      player.opacity = 1;
    }

    const bullets = get("bullet");
    if (bullets.length) {
      const enemies = get("enemy");
      for (const bullet of bullets) {
        bullet.move(bullet.dir.scale(bullet.speed));

        if (
          bullet.pos.x < leftX ||
          bullet.pos.x > rightX ||
          bullet.pos.y < topY ||
          bullet.pos.y > botY
        ) {
          destroy(bullet);
          continue;
        }

        for (const enemy of enemies) {
          const hitDist = (enemy.hitRadius ?? eCfg.radius) + bullet.hitRadius;
          if (bullet.pos.sdist(enemy.pos) <= hitDist * hitDist) {
            hitEnemy(enemy, bullet.damage, bullet.knockback, bullet.dir);
            destroy(bullet);
            break;
          }
        }
      }
    }

    setCamPos(
      getCamPos().lerp(getClampedCamPos(player.pos), CONFIG.camSpeed * dt()),
    );

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.setAnim("walk");
      player.move(dir.unit().scale(pCfg.speed));
    } else {
      player.setAnim("idle");
    }

    if (exitDoor) {
      exitDoor.checkEnter(player.pos, pCfg.radius);
    }
  });
});

// ==========================================
// ACT 2: THE PEDESTAL ("THE ONLY WEAPON")
// ==========================================
scene("pedestalRoom", () => {
  const { player: pCfg } = CONFIG;
  const { roomCenter, botY, getClampedCamPos } = createRoomArena();
  let grabbed = false;

  addDungeonDarknessOverlay(0.28);

  const pedestal = add([
    sprite("pedestal"),
    scale(0.85),
    pos(roomCenter.x, roomCenter.y - 60),
    anchor("center"),
    area(),
    body({ isStatic: true }),
    rotate(),
    spriteWiggle(0.35, 8),
    z(-2),
    "pedestal",
  ]);

  const hilt = pedestal.add([
    sprite("hilt"),
    pos(0, -34),
    anchor("center"),
    scale(0.65),
    z(1),
  ]);

  attachLightGlow(hilt, {
    glowScale: 0.95,
    tint: [255, 215, 95],
    alpha: 0.4,
  });

  add([
    text('"THE ONLY WEAPON"', { size: 34 }),
    color(BLACK),
    pos(roomCenter.x, roomCenter.y - 145),
    anchor("center"),
    wiggle(1.0),
  ]);

  const player = createPlayer(vec2(roomCenter.x, botY - 120), 1, [
    area({ shape: new Circle(vec2(0), pCfg.radius / pCfg.spriteScale) }),
    body(),
  ]);

  attachLightGlow(player, {
    glowScale: 1.05,
    tint: [255, 225, 170],
    alpha: 0.25,
  });

  setCamPos(getClampedCamPos(player.pos));
  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  player.onCollide("pedestal", () => {
    if (grabbed) return;
    grabbed = true;
    destroy(hilt);
    shake(4);

    add([
      text("Just a hilt...? Whatever, I can sell it.", { size: 28 }),
      color(BLACK),
      pos(player.pos.x, player.pos.y - 55),
      anchor("center"),
      wiggle(0.9),
      z(20),
    ]);

    wait(0.45, () => {
      fadeToBlack(0.95, () => {
        go("corridor", {
          doorHint: "^",
          nextScene: "ambushRoom",
          weaponless: true,
        });
      });
    });
  });

  onUpdate(() => {
    setCamPos(
      getCamPos().lerp(getClampedCamPos(player.pos), CONFIG.camSpeed * dt()),
    );

    if (grabbed) {
      player.setAnim("idle");
      return;
    }

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      if (dir.x !== 0) player.flipX = dir.x < 0;
      player.setAnim("walk");
      player.move(dir.unit().scale(pCfg.speed));
    } else {
      player.setAnim("idle");
    }
  });
});

// ==========================================
// ACT 2: WEAPONLESS AMBUSH (ONE-SHOT)
// ==========================================
scene("ambushRoom", () => {
  const { player: pCfg, enemy: eCfg } = CONFIG;
  const { roomCenter, leftX, rightX, topY, botY, getClampedCamPos } =
    createRoomArena();

  addDungeonDarknessOverlay(0.24);

  let caught = false;
  let lastClickAlert = -10;

  add([
    text("Weapons: ???", { size: 26 }),
    color(180, 45, 45),
    pos(22, 24),
    fixed(),
    z(50),
    wiggle(0.8),
  ]);

  const player = createPlayer(vec2(roomCenter.x, botY - 120), 1, [
    area({ shape: new Circle(vec2(0), pCfg.radius / pCfg.spriteScale) }),
    body(),
  ]);

  attachLightGlow(player, {
    glowScale: 1.05,
    tint: [255, 225, 170],
    alpha: 0.26,
  });

  setCamPos(getClampedCamPos(player.pos));

  for (let i = 0; i < 6; i++) {
    const archetype = choose(DUNGEON_ENEMY_POOL);
    const enemyScale = archetype.scale ?? 0.55;
    const spawnPos = vec2(
      rand(leftX + 100, rightX - 100),
      rand(topY + 100, roomCenter.y - 60),
    );
    add([
      sprite(archetype.sprite),
      color(...archetype.tint),
      scale(enemyScale),
      pos(spawnPos),
      area({ shape: new Circle(vec2(0), eCfg.radius / enemyScale) }),
      body(),
      rotate(),
      spriteWiggle(2.4, 10),
      z(-1),
      anchor("center"),
      "enemy",
      {
        hitRadius: eCfg.radius,
        speed: eCfg.ambushSpeed,
      },
    ]);
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    if (caught) return;
    if (time() - lastClickAlert < 0.45) return;
    lastClickAlert = time();

    const alertText = add([
      text(choose(["Where are my weapons?!", "*Empty!*", "Huh?!"]), {
        size: 24,
      }),
      color(190, 40, 40),
      pos(player.pos.x, player.pos.y - 46),
      anchor("center"),
      wiggle(1.4),
      z(30),
      {
        update() {
          this.pos.y -= 35 * dt();
        },
      },
    ]);
    wait(0.65, () => destroy(alertText));
  });

  onUpdate("enemy", (enemy) => {
    if (caught) return;
    const diff = player.pos.sub(enemy.pos);
    const distSq = diff.slen();
    const contactDist = (enemy.hitRadius ?? eCfg.radius) + pCfg.radius;

    enemy.flipX = diff.x < 0;
    if (distSq > 0) {
      enemy.move(diff.unit().scale(enemy.speed));
    }

    if (distSq <= contactDist * contactDist) {
      caught = true;
      shake(10);
      flashTint(player, rgb(255, 60, 60), 0.3);

      add([
        text("YOU DIED...?", { size: 64 }),
        color(200, 35, 35),
        pos(width() / 2, height() / 2),
        anchor("center"),
        fixed(),
        z(90),
        wiggle(2.0),
      ]);

      wait(0.8, () => {
        fadeToBlack(0.75, () => {
          go("bagCutscene");
        });
      });
    }
  });

  onUpdate(() => {
    setCamPos(
      getCamPos().lerp(getClampedCamPos(player.pos), CONFIG.camSpeed * dt()),
    );

    if (caught) {
      player.setAnim("idle");
      return;
    }

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      if (dir.x !== 0) player.flipX = dir.x < 0;
      player.setAnim("walk");
      player.move(dir.unit().scale(pCfg.speed));
    } else {
      player.setAnim("idle");
    }
  });
});

// ==========================================
// ACT 3: BAG CUTSCENE PLACEHOLDER
// ==========================================
scene("bagCutscene", () => {
  setCursor("none");
  setCamScale(1);
  setCamPos(center());

  add([
    rect(720, 360, { radius: 10 }),
    pos(width() / 2, height() / 2),
    anchor("center"),
    color(250, 245, 235),
    outline(4, BLACK),
    rotate(),
    spriteWiggle(0.25, 8),
  ]);

  add([
    text("[ BAG CUTSCENE PLACEHOLDER ]", { size: 40 }),
    color(BLACK),
    pos(width() / 2, height() / 2 - 95),
    anchor("center"),
    wiggle(1.1),
  ]);

  add([
    text(
      "The hilt ate all your weapons in the bag\nand fused into THE EVERYTHING SWORD!",
      {
        size: 26,
        align: "center",
      },
    ),
    color(80, 70, 60),
    pos(width() / 2, height() / 2 - 15),
    anchor("center"),
    wiggle(0.5),
  ]);

  function launchSwordAct() {
    const swordState = createInitialSwordState();
    go("corridor", {
      doorHint: "^",
      nextScene: "everythingSword",
      nextParams: {
        roomIndex: 0,
        hp: CONFIG.player.maxHp,
        swordState,
        enemyPool: DUNGEON_ENEMY_POOL,
        junkPool: DUNGEON_SWORD_JUNK_POOL,
      },
      swordState,
    });
  }

  makeButton({
    label: "Wield Everything Sword ->",
    textSize: 26,
    w: 340,
    h: 70,
    position: vec2(width() / 2, height() / 2 + 88),
    baseColor: rgb(245, 215, 115),
    hoverColor: rgb(255, 230, 145),
    onClick: launchSwordAct,
  });

  onKeyPress("space", launchSwordAct);
  addPointer("pointer");
});

// ==========================================
// ACT 4: THE EVERYTHING SWORD (GROWS ON EVERY KILL)
// ==========================================
scene(
  "everythingSword",
  ({
    roomIndex = 0,
    hp = CONFIG.player.maxHp,
    swordState = createInitialSwordState(),
    enemyPool = DUNGEON_ENEMY_POOL,
    junkPool = DUNGEON_SWORD_JUNK_POOL,
  } = {}) => {
    const { room: rCfg, player: pCfg, enemy: eCfg } = CONFIG;
    const {
      roomCenter,
      leftX,
      rightX,
      topY,
      botY,
      getClampedCamPos,
      setArenaCamScale,
    } = createRoomArena();

    addDungeonDarknessOverlay(0.2);

    const stageStartSwordState = cloneSwordState(swordState);

    const isFinalSwordRoom = roomIndex === SWORD_ROOM_WAVES.length - 1;

    let invulnTimer = 0;
    let roomCleared = false;
    let spawningNextWave = false;
    let extraWavesSpawned = 0;
    let exitDoor = null;

    const lockedDoorVisual = createLockedTopDoor(
      roomCenter,
      topY,
      rCfg.wallThick,
    );

    function updateDynamicCamZoom() {
      const zoomOut = Math.min(0.52, swordState.kills * 0.0025);
      setArenaCamScale(CONFIG.camScale - zoomOut);
    }
    updateDynamicCamZoom();

    const swordStatsText = add([
      text("", { size: 25 }),
      color(BLACK),
      pos(22, 24),
      fixed(),
      z(50),
      wiggle(0.4),
    ]);

    function refreshSwordHud() {
      const st = swordState.getStats();
      swordStatsText.text = `THE EVERYTHING SWORD  |  Kills: ${swordState.kills}  |  Length: ${Math.round(st.length)}  |  DMG: ${st.damage.toFixed(1)}`;
    }
    refreshSwordHud();

    const player = createPlayer(vec2(roomCenter.x, botY - 120), 1, [
      area({ shape: new Circle(vec2(0), pCfg.radius / pCfg.spriteScale) }),
      body(),
      health(hp),
      opacity(1),
    ]);

    attachLightGlow(player, {
      glowScale: 1.15,
      tint: [255, 225, 165],
      alpha: 0.26,
    });

    setCamPos(getClampedCamPos(player.pos));

    const sword = attachEverythingSword(player, swordState, {
      junkPool,
      onGrow: () => {
        refreshSwordHud();
        updateDynamicCamZoom();
      },
    });

    function getAimDir() {
      const diff = toWorld(mousePos()).sub(player.pos);
      return diff.slen() > 0 ? diff.unit() : RIGHT;
    }

    function hitEnemy(enemy, damage, knockback = 0, pushDir = vec2(0)) {
      enemy.hp -= damage;
      flashTint(enemy, WHITE, 0.06);
      if (knockback > 0 && pushDir.slen() > 0) {
        const kbForce = map(knockback, 1, 10, 220, 1450);
        enemy.knockback = pushDir.unit().scale(kbForce);
      }
    }

    function damagePlayer(amount) {
      if (invulnTimer > 0) return;
      player.hp = Math.max(0, player.hp - amount);
      invulnTimer = pCfg.invulnDuration;
      shake(4.5);

      if (player.hp <= 0) {
        go("gameover", {
          stageName: "Dungeon",
          retryScene: "everythingSword",
          retryParams: {
            roomIndex,
            hp: CONFIG.player.maxHp,
            swordState: cloneSwordState(stageStartSwordState),
            enemyPool,
            junkPool,
          },
        });
      }
    }

    function spawnRoomEnemies(count, avoidPlayer = false) {
      for (let i = 0; i < count; i++) {
        let spawnPos = vec2(
          rand(leftX + 100, rightX - 100),
          rand(topY + 100, roomCenter.y - 20),
        );

        if (avoidPlayer) {
          for (let attempt = 0; attempt < 12; attempt++) {
            const candidate = vec2(
              rand(leftX + 100, rightX - 100),
              rand(topY + 100, botY - 100),
            );
            if (candidate.sdist(player.pos) >= 240 ** 2) {
              spawnPos = candidate;
              break;
            }
          }
        }

        const archetype = choose(enemyPool);
        const enemyScale = archetype.scale ?? 0.55;
        const baseWaveHp = eCfg.baseHp + 6 + roomIndex * 10;
        const baseWaveSpeed = eCfg.speed + 18 + roomIndex * 14;

        const enemy = add([
          sprite(archetype.sprite),
          color(...archetype.tint),
          scale(enemyScale),
          pos(spawnPos),
          area({ shape: new Circle(vec2(0), eCfg.radius / enemyScale) }),
          body(),
          rotate(),
          spriteWiggle(2, 8),
          health(Math.max(4, Math.round(baseWaveHp * (archetype.hpMult ?? 1)))),
          z(-1),
          anchor("center"),
          "enemy",
          {
            archetype,
            hitRadius: eCfg.radius,
            knockback: vec2(0),
            speed: baseWaveSpeed * (archetype.speedMult ?? 1),
          },
        ]);
        enemy.onDeath(() => {
          const deathPos = enemy.pos.clone();
          const absorbedArchetype = enemy.archetype;
          destroy(enemy);
          sword.absorbKill(deathPos, absorbedArchetype);
          checkRoomCleared();
        });
      }
    }

    function advanceToNextSwordRoom() {
      const nextRoom = roomIndex + 1;
      if (nextRoom < SWORD_ROOM_WAVES.length) {
        go("corridor", {
          doorHint: "^",
          nextScene: "everythingSword",
          nextParams: {
            roomIndex: nextRoom,
            hp: player.hp,
            swordState,
            enemyPool,
            junkPool,
          },
          swordState,
        });
      } else {
        go("corridor", {
          doorHint: "^",
          nextScene: "bossRoom",
          nextParams: { swordState },
          swordState,
        });
      }
    }

    function unlockSwordRoomDoor() {
      destroy(lockedDoorVisual);
      const nextLabel =
        roomIndex + 1 < SWORD_ROOM_WAVES.length ? "^" : "^";

      exitDoor = createTopDoorway(
        roomCenter,
        topY,
        rCfg.wallThick,
        nextLabel,
        () => advanceToNextSwordRoom(),
      );

      spawnDoorArrow(player, exitDoor.doorPos);

      const clearNotice = add([
        text("Door Unlocked!", { size: 28 }),
        color(40, 140, 70),
        pos(width() / 2, 76),
        anchor("center"),
        fixed(),
        z(60),
        wiggle(0.8),
      ]);
      wait(1.6, () => destroy(clearNotice));
    }

    function checkRoomCleared() {
      wait(0.25, () => {
        if (roomCleared || spawningNextWave || get("enemy").length > 0) return;

        if (
          isFinalSwordRoom &&
          extraWavesSpawned < FINAL_SWORD_ROOM_EXTRA_WAVES.length
        ) {
          spawningNextWave = true;
          const nextWaveCount = FINAL_SWORD_ROOM_EXTRA_WAVES[extraWavesSpawned];
          extraWavesSpawned += 1;
          const isLastWave =
            extraWavesSpawned === FINAL_SWORD_ROOM_EXTRA_WAVES.length;

          const bannerTitle = add([
            text(isLastWave ? "FINAL WAVE INCOMING" : "WAVE INCOMING", {
              size: 42,
            }),
            color(200, 40, 40),
            pos(width() / 2, height() / 2 - 90),
            anchor("center"),
            fixed(),
            z(70),
            wiggle(1.1),
          ]);

          const countdownLabel = add([
            text("3", { size: 76 }),
            color(BLACK),
            pos(width() / 2, height() / 2 - 20),
            anchor("center"),
            fixed(),
            z(70),
            wiggle(1.4),
          ]);

          wait(1.0, () => {
            if (countdownLabel.exists()) countdownLabel.text = "2";
          });
          wait(2.0, () => {
            if (countdownLabel.exists()) countdownLabel.text = "1";
          });
          wait(3.0, () => {
            if (bannerTitle.exists()) destroy(bannerTitle);
            if (countdownLabel.exists()) destroy(countdownLabel);
            shake(4.5);
            spawnRoomEnemies(nextWaveCount, true);
            spawningNextWave = false;
          });
          return;
        }

        roomCleared = true;
        unlockSwordRoomDoor();
      });
    }

    spawnRoomEnemies(SWORD_ROOM_WAVES[roomIndex]);
    addPointer("sword");
    setCursor("none");

    onKeyPress("escape", () => go("menu"));

    onMousePress("left", () => {
      sword.swing(getAimDir(), hitEnemy);
    });

    onUpdate("enemy", (enemy) => {
      const kb = enemy.knockback;
      const diff = player.pos.sub(enemy.pos);
      const distSq = diff.slen();
      const chase = distSq > 0 ? diff.unit().scale(enemy.speed) : vec2(0);
      const contactDist = (enemy.hitRadius ?? eCfg.radius) + pCfg.radius;

      enemy.flipX = diff.x < 0;
      enemy.move(kb.slen() > 10000 ? kb : chase.add(kb));
      enemy.knockback = kb.lerp(vec2(0), 8 * dt());

      if (distSq <= contactDist * contactDist) {
        damagePlayer(eCfg.contactDamage);
      }
    });

    onUpdate(() => {
      const aimDir = getAimDir();
      player.flipX = aimDir.x < 0;
      sword.updateAim(aimDir);

      if (invulnTimer > 0) {
        invulnTimer = Math.max(0, invulnTimer - dt());
        player.opacity = Math.floor(time() * 20) % 2 === 0 ? 0.35 : 1;
      } else {
        player.opacity = 1;
      }

      setCamPos(
        getCamPos().lerp(getClampedCamPos(player.pos), CONFIG.camSpeed * dt()),
      );

      const dir = vec2(0, 0);
      if (isKeyDown("w")) dir.y -= 1;
      if (isKeyDown("a")) dir.x -= 1;
      if (isKeyDown("s")) dir.y += 1;
      if (isKeyDown("d")) dir.x += 1;

      if (dir.slen() > 0) {
        player.setAnim("walk");
        player.move(dir.unit().scale(pCfg.speed));
      } else {
        player.setAnim("idle");
      }

      if (exitDoor) {
        exitDoor.checkEnter(player.pos, pCfg.radius);
      }
    });
  },
);

// ==========================================
// ACT 5: BOSS ROOM (2X BIGGER FINAL GOBLIN -> OPENS EXIT OUTSIDE)
// ==========================================
scene("bossRoom", ({ swordState = createInitialSwordState() } = {}) => {
  const { room: rCfg, player: pCfg } = CONFIG;
  // Zoomed out quite a bit so the giant boss and sword fit comfortably
  const { roomCenter, topY, botY, getClampedCamPos } = createRoomArena(0.72);

  addDungeonDarknessOverlay(0.24);

  let bossDefeated = false;
  let exitDoor = null;

  const lockedDoorVisual = createLockedTopDoor(
    roomCenter,
    topY,
    rCfg.wallThick,
  );

  add([
    text("FINAL BOSS", { size: 30 }),
    color(190, 40, 40),
    pos(22, 24),
    fixed(),
    z(50),
    wiggle(0.8),
  ]);

  // The Final Goblin boss (2x bigger!)
  const boss = add([
    sprite("final_goblin"),
    scale(2.0),
    pos(roomCenter.x, roomCenter.y - 125),
    anchor("center"),
    area({ shape: new Circle(vec2(0), 105) }),
    body({ isStatic: true }),
    rotate(),
    spriteWiggle(1.5, 6),
    z(-1),
    "enemy",
    {
      hitRadius: 215,
    },
  ]);

  const bossLabel = add([
    text("THE FINAL GOBLIN", { size: 42 }),
    color(BLACK),
    pos(boss.pos.x, boss.pos.y - 265),
    anchor("center"),
    wiggle(1.1),
  ]);

  const player = createPlayer(vec2(roomCenter.x, botY - 120), 1, [
    area({ shape: new Circle(vec2(0), pCfg.radius / pCfg.spriteScale) }),
    body(),
  ]);

  attachLightGlow(player, {
    glowScale: 1.1,
    tint: [255, 225, 170],
    alpha: 0.26,
  });

  setCamPos(getClampedCamPos(player.pos));

  const sword = attachEverythingSword(player, swordState);

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    sword.swing(getAimDir(), (enemy) => {
      if (bossDefeated || enemy !== boss) return;
      bossDefeated = true;

      const bossPos = boss.pos.clone();
      shake(8);
      destroy(bossLabel);
      destroy(boss);

      sword.absorbCustomChunk(
        bossPos,
        {
          name: "THE FINAL GOBLIN",
          sprite: "final_goblin",
          scale: 0.48,
        },
        34,
      );

      add([
        text("ONE-SHOTTED!", { size: 54 }),
        color(200, 35, 35),
        pos(bossPos.x, bossPos.y - 20),
        anchor("center"),
        wiggle(1.8),
        z(40),
      ]);

      destroy(lockedDoorVisual);
      exitDoor = createTopDoorway(
        roomCenter,
        topY,
        rCfg.wallThick,
        "^",
        () => {
          go("outsideDungeon", { swordState });
        },
      );

      spawnDoorArrow(player, exitDoor.doorPos);

      const clearNotice = add([
        text("Exit to Outside Unlocked!", { size: 28 }),
        color(40, 140, 70),
        pos(width() / 2, 76),
        anchor("center"),
        fixed(),
        z(60),
        wiggle(0.8),
      ]);
      wait(2.0, () => destroy(clearNotice));
    });
  });

  onUpdate(() => {
    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    sword.updateAim(aimDir);

    setCamPos(
      getCamPos().lerp(getClampedCamPos(player.pos), CONFIG.camSpeed * dt()),
    );

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.setAnim("walk");
      player.move(dir.unit().scale(pCfg.speed));
    } else {
      player.setAnim("idle");
    }

    if (exitDoor) {
      exitDoor.checkEnter(player.pos, pCfg.radius);
    }
  });
});

// ==========================================
// ACT 6: OUTSIDE THE DUNGEON (SWIPE THE WHOLE DUNGEON)
// ==========================================
// ==========================================
// ACT 6: OUTSIDE THE DUNGEON (SWIPE DUNGEON FIRST -> THEN TREES & ROCKS)
// ==========================================
scene("outsideDungeon", ({ swordState = createInitialSwordState() } = {}) => {
  const { player: pCfg } = CONFIG;
  setCamScale(0.95);

  const bounds = {
    minX: center().x - 760,
    maxX: center().x + 760,
    minY: center().y - 460,
    maxY: center().y + 420,
  };

  fillTiledGround("grass_tile", center(), 3400, 2400, 128, -20);

  for (let i = 0; i < 42; i++) {
    add([
      sprite("grass_tuft"),
      pos(center().x + rand(-880, 880), center().y + rand(-560, 560)),
      anchor("center"),
      scale(rand(0.65, 0.95)),
      z(-15),
    ]);
  }

  let dungeonSwiped = false;
  let propsRemaining = 0;

  const taskBanner = add([
    text("1. Swipe THE DUNGEON first!", { size: 30 }),
    color(BLACK),
    pos(24, 24),
    fixed(),
    z(50),
    wiggle(0.7),
  ]);

  const scatterProps = [
    { spr: "pine_tree", name: "Pine Tree", off: vec2(-460, -240), sc: 0.85 },
    { spr: "pine_tree", name: "Pine Tree", off: vec2(470, -220), sc: 0.9 },
    { spr: "pine_tree", name: "Pine Tree", off: vec2(-520, 140), sc: 0.85 },
    { spr: "pine_tree", name: "Pine Tree", off: vec2(510, 160), sc: 0.88 },
    { spr: "boulder", name: "Boulder", off: vec2(-290, -40), sc: 0.72 },
    { spr: "boulder", name: "Boulder", off: vec2(310, 30), sc: 0.75 },
  ];

  for (const p of scatterProps) {
    propsRemaining += 1;
    const propObj = add([
      sprite(p.spr),
      pos(center().add(p.off)),
      anchor("center"),
      scale(p.sc),
      rotate(),
      spriteWiggle(0.3, 8),
      z(-4),
      "enemy",
      "natureProp",
      {
        propName: p.name,
        propSprite: p.spr,
        propScale: p.sc,
        hitRadius: 48,
      },
    ]);
    if (propObj.width > 0) {
      propObj.hitRadius =
        Math.max(propObj.width, propObj.height) * p.sc * 0.42;
    }
  }

  const dungeonPos = vec2(center().x, center().y - 135);
  const dungeonScale = 0.9;
  const dungeonObj = add([
    sprite("dungeon_ext"),
    pos(dungeonPos),
    anchor("center"),
    scale(dungeonScale),
    rotate(),
    spriteWiggle(0.35, 8),
    z(-2),
    "enemy",
    { hitRadius: 110 },
  ]);

  if (dungeonObj.width > 0) {
    dungeonObj.hitRadius =
      Math.max(dungeonObj.width, dungeonObj.height) * dungeonScale * 0.46;
  }

  const labelOffsetY =
    dungeonObj.height > 0 ? (dungeonObj.height * dungeonScale) / 2 + 28 : 115;

  const dungeonLabel = add([
    text("THE DUNGEON", { size: 30 }),
    color(BLACK),
    pos(dungeonPos.x, dungeonPos.y - labelOffsetY),
    anchor("center"),
    wiggle(0.8),
    z(10),
  ]);

  const clickPrompt = add([
    text("CLICK!", { size: 38 }),
    color(210, 45, 45),
    pos(dungeonPos.x, dungeonPos.y + labelOffsetY),
    anchor("center"),
    wiggle(1.4),
    z(10),
  ]);

  const player = createPlayer(vec2(center().x, center().y + 175), 1, [
    area({ shape: new Circle(vec2(0), pCfg.radius / pCfg.spriteScale) }),
    z(0),
  ]);

  setCamPos(player.pos);
  const sword = attachEverythingSword(player, swordState);

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : UP;
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    sword.swing(getAimDir(), (target) => {
      // Must swipe the dungeon first before trees & rocks
      if (!dungeonSwiped) {
        if (target !== dungeonObj) return;
        dungeonSwiped = true;

        destroy(dungeonLabel);
        destroy(clickPrompt);
        destroy(dungeonObj);

        sword.absorbCustomChunk(
          dungeonPos,
          {
            name: "THE ENTIRE DUNGEON",
            sprite: "dungeon_ext",
            scale: 0.24,
          },
          44,
        );

        taskBanner.text = `2. Now clear all Trees & Rocks! (${propsRemaining} left)`;
        taskBanner.color = rgb(195, 45, 45);
        return;
      }

      if (target.is("natureProp") && propsRemaining > 0) {
        const pPos = target.pos.clone();
        const pName = target.propName;
        const pSpr = target.propSprite;
        const pSc = target.propScale;
        destroy(target);
        propsRemaining -= 1;

        sword.absorbCustomChunk(
          pPos,
          { name: pName, sprite: pSpr, scale: pSc * 0.42 },
          14,
        );

        if (propsRemaining > 0) {
          taskBanner.text = `2. Clear all Trees & Rocks! (${propsRemaining} left)`;
        } else {
          taskBanner.text = "CLEARING SWEPT!";
          taskBanner.color = rgb(40, 140, 70);
          wait(0.65, () => {
            fadeToBlack(0.95, () => {
              compressSwordTier(swordState, 0.32, 130);
              go("cityTier", { swordState });
            });
          });
        }
      }
    });
  });

  onUpdate(() => {
    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    sword.updateAim(aimDir);
    setCamPos(getCamPos().lerp(player.pos, CONFIG.camSpeed * dt()));

    if (dungeonSwiped && propsRemaining <= 0) {
      player.setAnim("idle");
      return;
    }

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.setAnim("walk");
      player.move(dir.unit().scale(pCfg.speed));
      player.pos.x = clamp(player.pos.x, bounds.minX, bounds.maxX);
      player.pos.y = clamp(player.pos.y, bounds.minY, bounds.maxY);
    } else {
      player.setAnim("idle");
    }
  });
});

// ==========================================
// ACT 7: CITY & MOUNTAIN TIER (SWIPE BUILDINGS -> SWIPE WHOLE MOUNTAIN)
// ==========================================
scene("cityTier", ({ swordState = createInitialSwordState() } = {}) => {
  const { player: pCfg } = CONFIG;
  setCamScale(0.95);

  const bounds = {
    minX: center().x - 860,
    maxX: center().x + 860,
    minY: center().y - 620,
    maxY: center().y + 440,
  };

  // 1. Ground Layers
  fillTiledGround(
    "sidewalk_tile",
    vec2(center().x, center().y + 180),
    3600,
    1500,
    128,
    -20,
  );
  fillTiledGround(
    "mountain_ground_tile",
    vec2(center().x, center().y - 620),
    3600,
    920,
    128,
    -19,
  );

  // 2. Scaled-Down City Roads & Crosswalk (64px tiles so crosswalk matches player/car scale)
  const roadY = center().y + 150;
  const roadX = center().x;
  const roadTileSize = 64;

  add([
    sprite("road_intersection_tile", {
      width: roadTileSize + 2,
      height: roadTileSize + 2,
    }),
    pos(roadX, roadY),
    anchor("center"),
    z(-17),
  ]);

  for (let i = 1; i <= 22; i++) {
    for (const dirSign of [-1, 1]) {
      add([
        sprite("road_straight_tile", {
          width: roadTileSize + 2,
          height: roadTileSize + 2,
        }),
        pos(roadX + dirSign * i * roadTileSize, roadY),
        anchor("center"),
        z(-18),
      ]);
    }
  }

  for (const vOff of [-3, -2, -1, 1, 2, 3, 4, 5]) {
    add([
      sprite("road_straight_tile", {
        width: roadTileSize + 2,
        height: roadTileSize + 2,
      }),
      pos(roadX, roadY + vOff * roadTileSize),
      anchor("center"),
      rotate(90),
      z(-18),
    ]);
  }

  // 3. Streetlights & Traffic
  for (const lx of [-540, -240, 240, 540]) {
    add([
      sprite("streetlight"),
      pos(center().x + lx, roadY - 52),
      anchor("center"),
      scale(0.62),
      z(-5),
    ]);
  }

  const trafficSpecs = [
    { spr: "car", name: "Sedan", x: -460, yOff: -14, dir: 1, spd: 115, sc: 0.44 },
    { spr: "truck", name: "Delivery Truck", x: 380, yOff: 14, dir: -1, spd: 90, sc: 0.48 },
    { spr: "car", name: "Compact Car", x: 160, yOff: -14, dir: 1, spd: 130, sc: 0.42 },
  ];

  for (const v of trafficSpecs) {
    const veh = add([
      sprite(v.spr, { flipX: v.dir < 0 }),
      pos(center().x + v.x, roadY + v.yOff),
      anchor("center"),
      scale(v.sc),
      rotate(),
      spriteWiggle(0.3, 10),
      z(-3),
      "enemy",
      "cityBonus",
      {
        bonusName: v.name,
        bonusSprite: v.spr,
        bonusScale: v.sc * 0.48,
        hitRadius: 34,
        moveDir: v.dir,
        moveSpd: v.spd,
        update() {
          this.pos.x += this.moveDir * this.moveSpd * dt();
          if (this.pos.x > center().x + 950) this.pos.x = center().x - 950;
          if (this.pos.x < center().x - 950) this.pos.x = center().x + 950;
        },
      },
    ]);
    if (veh.width > 0) {
      veh.hitRadius = Math.max(veh.width, veh.height) * v.sc * 0.45;
    }
  }

  // 4. Stacked Multi-Part Buildings
  let mountainAbsorbed = false;
  let buildingsRemaining = 0;

  const taskBanner = add([
    text("CITY SIZE! Swipe all the Buildings!", { size: 30 }),
    color(BLACK),
    pos(24, 24),
    fixed(),
    z(50),
    wiggle(0.7),
  ]);

  const buildingPlans = [
    { offset: vec2(-520, 35), floors: 2 },
    { offset: vec2(-340, 25), floors: 1 },
    { offset: vec2(-170, 35), floors: 2 },
    { offset: vec2(170, 35), floors: 1 },
    { offset: vec2(340, 25), floors: 2 },
    { offset: vec2(520, 35), floors: 1 },
    { offset: vec2(-430, -145), floors: 2 },
    { offset: vec2(-220, -155), floors: 1 },
    { offset: vec2(220, -155), floors: 2 },
    { offset: vec2(430, -145), floors: 1 },
  ];

  const bScale = 0.64;

  for (const plan of buildingPlans) {
    buildingsRemaining += 1;

    const bld = add([
      pos(center().add(plan.offset)),
      anchor("center"),
      rotate(),
      spriteWiggle(0.35, 8),
      z(-2),
      "enemy",
      "building",
      {
        hitRadius: 68,
        bData: {
          name: plan.floors >= 2 ? "High-Rise" : "City Building",
          sprite: "building_roof_tile",
          scale: 0.28,
        },
      },
    ]);

    const basePart = bld.add([
      sprite("building_base_tile"),
      pos(0, 0),
      anchor("center"),
      scale(bScale),
      z(-2),
    ]);

    const midParts = [];
    for (let f = 0; f < plan.floors; f++) {
      midParts.push(
        bld.add([
          sprite("building_mid_tile"),
          pos(0, 0),
          anchor("center"),
          scale(bScale),
          z(-2),
        ]),
      );
    }

    const roofPart = bld.add([
      sprite("building_roof_tile"),
      pos(0, 0),
      anchor("center"),
      scale(bScale),
      z(-2),
    ]);

    const baseH = (basePart.height || 96) * bScale;
    const midH = (midParts[0]?.height || 80) * bScale;
    const roofH = (roofPart.height || 64) * bScale;
    const totalH = baseH + midParts.length * midH + roofH;

    let cursorY = totalH / 2 - baseH / 2;
    basePart.pos.y = cursorY;
    cursorY -= baseH / 2;

    for (const mp of midParts) {
      cursorY -= midH / 2;
      mp.pos.y = cursorY;
      cursorY -= midH / 2;
    }

    roofPart.pos.y = cursorY - roofH / 2;

    const partW = (basePart.width || 110) * bScale;
    bld.hitRadius = Math.max(partW, totalH) * 0.48;
  }

  // 5. Mountain Foothills Props & The Mountain Peak
  const mountainProps = [
    { spr: "pine_tree", name: "Mountain Pine", off: vec2(-360, -340), sc: 0.85 },
    { spr: "pine_tree", name: "Mountain Pine", off: vec2(-230, -300), sc: 0.8 },
    { spr: "pine_tree", name: "Mountain Pine", off: vec2(240, -305), sc: 0.85 },
    { spr: "pine_tree", name: "Mountain Pine", off: vec2(370, -345), sc: 0.82 },
    { spr: "boulder", name: "Crag Boulder", off: vec2(-160, -275), sc: 0.72 },
    { spr: "boulder", name: "Crag Boulder", off: vec2(165, -280), sc: 0.75 },
  ];

  for (const mp of mountainProps) {
    const propObj = add([
      sprite(mp.spr),
      pos(center().add(mp.off)),
      anchor("center"),
      scale(mp.sc),
      rotate(),
      spriteWiggle(0.3, 8),
      z(-3),
      "enemy",
      "cityBonus",
      {
        bonusName: mp.name,
        bonusSprite: mp.spr,
        bonusScale: mp.sc * 0.4,
        hitRadius: 44,
      },
    ]);
    if (propObj.width > 0) {
      propObj.hitRadius =
        Math.max(propObj.width, propObj.height) * mp.sc * 0.42;
    }
  }

  const mountainPos = vec2(center().x, center().y - 455);
  const mountainScale = 1.1;
  const mountain = add([
    sprite("mountain"),
    pos(mountainPos),
    anchor("center"),
    scale(mountainScale),
    rotate(),
    spriteWiggle(0.25, 6),
    z(-2),
    "enemy",
    "mountain",
    {
      hitRadius: 155,
    },
  ]);

  if (mountain.width > 0) {
    mountain.hitRadius =
      Math.max(mountain.width, mountain.height) * mountainScale * 0.46;
  }

  const mountainTopOffset =
    mountain.height > 0 ? (mountain.height * mountainScale) / 2 + 26 : 165;

  const mountainLabel = add([
    text("THE MOUNTAIN (Clear buildings first)", { size: 24 }),
    color(75, 68, 62),
    pos(mountainPos.x, mountainPos.y - mountainTopOffset),
    anchor("center"),
    wiggle(0.6),
    z(10),
  ]);

  const player = createPlayer(vec2(center().x, center().y + 275), 1.35, [z(2)]);

  setCamPos(player.pos);
  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.25,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : UP;
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    sword.swing(getAimDir(), (target) => {
      if (target.is("cityBonus")) {
        const bPos = target.pos.clone();
        const bName = target.bonusName;
        const bSpr = target.bonusSprite;
        const bSc = target.bonusScale;
        destroy(target);

        sword.absorbCustomChunk(
          bPos,
          { name: bName, sprite: bSpr, scale: bSc },
          10,
        );
      } else if (target.is("building")) {
        const bPos = target.pos.clone();
        const bData = target.bData;
        destroy(target);
        buildingsRemaining -= 1;

        sword.absorbCustomChunk(bPos, bData, 14);

        if (buildingsRemaining <= 0) {
          taskBanner.text = "Now Swipe THE WHOLE MOUNTAIN!";
          taskBanner.color = rgb(195, 45, 45);
          mountainLabel.text = "THE MOUNTAIN — CLICK TO SWIPE!";
          mountainLabel.color = rgb(200, 40, 40);
          shake(5);
        }
      } else if (
        target === mountain &&
        buildingsRemaining <= 0 &&
        !mountainAbsorbed
      ) {
        mountainAbsorbed = true;
        destroy(mountainLabel);
        destroy(mountain);

        sword.absorbCustomChunk(
          mountainPos,
          {
            name: "THE ENTIRE MOUNTAIN",
            sprite: "mountain",
            scale: 0.34,
          },
          56,
        );

        wait(0.7, () => {
          fadeToBlack(0.95, () => {
            compressSwordTier(swordState, 0.32, 135);
            go("spaceAsteroids", { swordState });
          });
        });
      }
    });
  });

  onUpdate(() => {
    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    sword.updateAim(aimDir);
    setCamPos(getCamPos().lerp(player.pos, CONFIG.camSpeed * dt()));

    if (mountainAbsorbed) {
      player.setAnim("idle");
      return;
    }

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.setAnim("walk");
      player.move(dir.unit().scale(pCfg.speed * 1.25));
      player.pos.x = clamp(player.pos.x, bounds.minX, bounds.maxX);
      player.pos.y = clamp(player.pos.y, bounds.minY, bounds.maxY);
    } else {
      player.setAnim("idle");
    }
  });
});

// ==========================================
// SPACE STARFIELD HELPER (star_1..star_4)
// ==========================================
function spawnSpaceBackdrop(starCount = 55) {
  add([
    rect(width(), height()),
    pos(center()),
    anchor("center"),
    color(12, 14, 24),
    z(-20),
  ]);

  const starSprites = ["star_1", "star_2", "star_3", "star_4"];
  for (let i = 0; i < starCount; i++) {
    const spr = choose(starSprites);
    const baseOp = rand(0.45, 0.95);
    const twinkleSpd = rand(1.5, 4.2);
    const phase = rand(0, 10);
    add([
      sprite(spr),
      pos(rand(24, width() - 24), rand(24, height() - 24)),
      anchor("center"),
      scale(rand(0.32, 0.68)),
      opacity(baseOp),
      z(-15),
      {
        update() {
          this.opacity = clamp(
            baseOp + Math.sin(time() * twinkleSpd + phase) * 0.25,
            0.15,
            1,
          );
        },
      },
    ]);
  }
}

// ==========================================
// SPACE SCENE 1: EDGE OF EARTH -> SWIPE 5 ASTEROIDS
// ==========================================
scene("spaceAsteroids", ({ swordState = createInitialSwordState() } = {}) => {
  setCamScale(1);
  setCamPos(center());
  spawnSpaceBackdrop(60);

  let asteroidsLeft = 5;
  let transitioning = false;

  const taskBanner = add([
    text(`ORBITAL EDGE! Swipe all 5 Asteroids! (${asteroidsLeft} left)`, {
      size: 28,
    }),
    color(245, 245, 250),
    pos(24, 24),
    fixed(),
    z(50),
    wiggle(0.6),
  ]);

  // Giant Earth positioned far left so only its curved eastern limb fills the left half of the screen
  add([
    sprite("earth"),
    pos(-290, height() / 2),
    anchor("center"),
    scale(3.15),
    rotate(),
    spriteWiggle(0.2, 6),
    z(-5),
  ]);

  // Spawn 5 drifting asteroids on the right side
  const asteroidLayouts = [
    { spr: "asteroid_1", name: "Iron Asteroid", x: 760, y: 155, sc: 0.64 },
    { spr: "asteroid_2", name: "Crater Asteroid", x: 980, y: 245, sc: 0.68 },
    { spr: "asteroid_1", name: "Meteorite", x: 820, y: 375, sc: 0.6 },
    { spr: "asteroid_2", name: "Comet Fragment", x: 1060, y: 465, sc: 0.66 },
    { spr: "asteroid_1", name: "Space Boulder", x: 860, y: 585, sc: 0.62 },
  ];

  for (const ast of asteroidLayouts) {
    const aObj = add([
      sprite(ast.spr),
      pos(ast.x, ast.y),
      anchor("center"),
      scale(ast.sc),
      rotate(rand(0, 360)),
      spriteWiggle(0.5, 8),
      z(0),
      "enemy",
      "asteroid",
      {
        bonusName: ast.name,
        bonusSprite: ast.spr,
        bonusScale: ast.sc * 0.48,
        hitRadius: 52,
        baseY: ast.y,
        phase: rand(0, 10),
        spin: rand(-24, 24),
        update() {
          this.angle += this.spin * dt();
          this.pos.y = this.baseY + Math.sin(time() * 2 + this.phase) * 14;
        },
      },
    ]);
    if (aObj.width > 0) {
      aObj.hitRadius = Math.max(aObj.width, aObj.height) * ast.sc * 0.46;
    }
  }

  // Player standing right on the curved edge of Earth
  const player = createPlayer(vec2(535, height() / 2), 1.2, [z(5)]);

  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.15,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    if (transitioning) return;
    sword.swing(
      getAimDir(),
      (target) => {
        if (!target.is("asteroid")) return;
        const aPos = target.pos.clone();
        const aName = target.bonusName;
        const aSpr = target.bonusSprite;
        const aSc = target.bonusScale;
        destroy(target);
        asteroidsLeft -= 1;

        sword.absorbCustomChunk(
          aPos,
          { name: aName, sprite: aSpr, scale: aSc },
          24,
        );

        if (asteroidsLeft > 0) {
          taskBanner.text = `ORBITAL EDGE! Swipe all 5 Asteroids! (${asteroidsLeft} left)`;
        } else {
          transitioning = true;
          taskBanner.text = "ASTEROID BELT CLEARED!";
          taskBanner.color = rgb(145, 240, 175);
          wait(0.7, () => {
            fadeToBlack(0.85, () => {
              go("spaceMoon", { swordState });
            });
          });
        }
      },
      { reachOverride: 620, widthOverride: 240 },
    );
  });

  onUpdate(() => {
    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    sword.updateAim(aimDir);
  });
});

// ==========================================
// SPACE SCENE 2: EDGE OF EARTH -> ONLY THE MOON
// ==========================================
scene("spaceMoon", ({ swordState = createInitialSwordState() } = {}) => {
  setCamScale(1);
  setCamPos(center());
  spawnSpaceBackdrop(60);

  let moonSwiped = false;

  const taskBanner = add([
    text("THE MOON IS IN REACH — SWIPE IT!", { size: 30 }),
    color(245, 235, 160),
    pos(24, 24),
    fixed(),
    z(50),
    wiggle(0.7),
  ]);

  // Same giant Earth curve on the left half
  add([
    sprite("earth"),
    pos(-290, height() / 2),
    anchor("center"),
    scale(3.15),
    rotate(),
    spriteWiggle(0.2, 6),
    z(-5),
  ]);

  // Only the Moon visible on the right
  const moonPos = vec2(930, height() / 2 - 20);
  const moonScale = 0.88;
  const moon = add([
    sprite("moon"),
    pos(moonPos),
    anchor("center"),
    scale(moonScale),
    rotate(),
    spriteWiggle(0.5, 8),
    z(0),
    "enemy",
    { hitRadius: 110 },
  ]);
  if (moon.width > 0) {
    moon.hitRadius = Math.max(moon.width, moon.height) * moonScale * 0.46;
  }

  const moonLabel = add([
    text("THE MOON (CLICK)", { size: 28 }),
    color(245, 235, 150),
    pos(moonPos.x, moonPos.y - 135),
    anchor("center"),
    wiggle(0.9),
    z(10),
  ]);

  const player = createPlayer(vec2(535, height() / 2), 1.22, [z(5)]);

  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.15,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    if (moonSwiped) return;
    sword.swing(
      getAimDir(),
      (target) => {
        if (target !== moon) return;
        moonSwiped = true;
        destroy(moonLabel);
        destroy(moon);

        sword.absorbCustomChunk(
          moonPos,
          { name: "THE MOON", sprite: "moon", scale: 0.34 },
          46,
        );

        taskBanner.text = "LAUNCHING INTO DEEP SPACE!";
        wait(0.75, () => {
          fadeToBlack(0.85, () => {
            go("spacePhobos", { swordState });
          });
        });
      },
      { reachOverride: 620, widthOverride: 250 },
    );
  });

  onUpdate(() => {
    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    sword.updateAim(aimDir);
  });
});

// ==========================================
// SPACE SCENE 3: WALK IN SPACE -> FIND & SWIPE PHOBOS
// ==========================================
scene("spacePhobos", ({ swordState = createInitialSwordState() } = {}) => {
  const { player: pCfg } = CONFIG;
  setCamScale(1);

  let phobosSwiped = false;

  // Starfield spans the walk corridor
  add([
    rect(4200, 2200),
    pos(1100, center().y),
    anchor("center"),
    color(10, 12, 22),
    z(-20),
  ]);

  const starSprites = ["star_1", "star_2", "star_3", "star_4"];
  for (let i = 0; i < 120; i++) {
    add([
      sprite(choose(starSprites)),
      pos(rand(-200, 2400), rand(30, height() - 30)),
      anchor("center"),
      scale(rand(0.32, 0.68)),
      opacity(rand(0.45, 0.95)),
      z(-15),
    ]);
  }

  const taskBanner = add([
    text("DEEP SPACE — Walk Right (WASD) to find PHOBOS!", { size: 28 }),
    color(220, 230, 255),
    pos(24, 24),
    fixed(),
    z(50),
    wiggle(0.6),
  ]);

  const phobosPos = vec2(1580, height() / 2 - 25);
  const phobosScale = 0.85;
  const phobos = add([
    sprite("phobos"),
    pos(phobosPos),
    anchor("center"),
    scale(phobosScale),
    rotate(),
    spriteWiggle(0.5, 8),
    z(0),
    "enemy",
    { hitRadius: 95 },
  ]);
  if (phobos.width > 0) {
    phobos.hitRadius =
      Math.max(phobos.width, phobos.height) * phobosScale * 0.46;
  }

  const phobosLabel = add([
    text("PHOBOS (CLICK)", { size: 28 }),
    color(255, 220, 175),
    pos(phobosPos.x, phobosPos.y - 120),
    anchor("center"),
    wiggle(0.9),
    z(10),
  ]);

  const player = createPlayer(vec2(260, height() / 2), 1.24, [z(5)]);
  setCamPos(vec2(player.pos.x + 260, height() / 2));

  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.18,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    if (phobosSwiped) return;
    sword.swing(
      getAimDir(),
      (target) => {
        if (target !== phobos) return;
        phobosSwiped = true;
        destroy(phobosLabel);
        destroy(phobos);

        sword.absorbCustomChunk(
          phobosPos,
          { name: "PHOBOS", sprite: "phobos", scale: 0.34 },
          46,
        );

        taskBanner.text = "PHOBOS ABSORBED! Onward to the Planets!";
        wait(0.75, () => {
          fadeToBlack(0.85, () => {
            go("spacePlanets", { swordState });
          });
        });
      },
      { reachOverride: 560, widthOverride: 240 },
    );
  });

  onUpdate(() => {
    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    sword.updateAim(aimDir);

    const targetCamX = clamp(player.pos.x + 240, width() / 2, 1650);
    setCamPos(getCamPos().lerp(vec2(targetCamX, height() / 2), 6 * dt()));

    if (phobosSwiped) {
      player.setAnim("idle");
      return;
    }

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.setAnim("walk");
      player.move(dir.unit().scale(pCfg.speed * 1.45));
      player.pos.x = clamp(player.pos.x, 120, 1950);
      player.pos.y = clamp(player.pos.y, 110, height() - 110);
    } else {
      player.setAnim("idle");
    }
  });
});

// ==========================================
// SPACE SCENE 4: WALK THROUGH SPACE -> SWIPE ALL 7 PLANETS & THE SUN
// ==========================================
scene("spacePlanets", ({ swordState = createInitialSwordState() } = {}) => {
  const { player: pCfg } = CONFIG;
  setCamScale(1);

  const worldMaxX = 5600;

  add([
    rect(7200, 2200),
    pos(2800, center().y),
    anchor("center"),
    color(10, 12, 22),
    z(-20),
  ]);

  const starSprites = ["star_1", "star_2", "star_3", "star_4"];
  for (let i = 0; i < 220; i++) {
    add([
      sprite(choose(starSprites)),
      pos(rand(-200, 6200), rand(28, height() - 28)),
      anchor("center"),
      scale(rand(0.32, 0.7)),
      opacity(rand(0.45, 0.95)),
      z(-15),
    ]);
  }

  // The 7 other planets in order + The Sun at the end
  const celestialSequence = [
    {
      name: "MERCURY",
      sprite: "planet_rocky",
      tint: [195, 190, 185],
      x: 920,
      y: height() / 2 - 40,
      sc: 0.62,
      chunkSc: 0.28,
    },
    {
      name: "VENUS",
      sprite: "planet_rocky",
      tint: [245, 210, 135],
      x: 1520,
      y: height() / 2 + 45,
      sc: 0.72,
      chunkSc: 0.32,
    },
    {
      name: "MARS",
      sprite: "planet_rocky",
      tint: [235, 115, 85],
      x: 2120,
      y: height() / 2 - 35,
      sc: 0.68,
      chunkSc: 0.3,
    },
    {
      name: "JUPITER",
      sprite: "gas_giant",
      tint: [255, 255, 255],
      x: 2780,
      y: height() / 2 + 20,
      sc: 0.98,
      chunkSc: 0.42,
    },
    {
      name: "SATURN",
      sprite: "ringed_planet",
      tint: [255, 255, 255],
      x: 3480,
      y: height() / 2 - 30,
      sc: 0.95,
      chunkSc: 0.42,
    },
    {
      name: "URANUS",
      sprite: "gas_giant",
      tint: [155, 230, 245],
      x: 4140,
      y: height() / 2 + 35,
      sc: 0.84,
      chunkSc: 0.36,
    },
    {
      name: "NEPTUNE",
      sprite: "gas_giant",
      tint: [105, 145, 255],
      x: 4760,
      y: height() / 2 - 25,
      sc: 0.84,
      chunkSc: 0.36,
    },
    {
      name: "THE SUN",
      sprite: "sun",
      tint: [255, 255, 255],
      x: 5480,
      y: height() / 2,
      sc: 1.15,
      chunkSc: 0.48,
      isSun: true,
    },
  ];

  let nextIdx = 0;
  let sunSwiped = false;

  const taskBanner = add([
    text(`Walk Right & Swipe the Planets! Next: ${celestialSequence[0].name}`, {
      size: 28,
    }),
    color(245, 245, 255),
    pos(24, 24),
    fixed(),
    z(50),
    wiggle(0.6),
  ]);

  const spawnedBodies = celestialSequence.map((item, idx) => {
    const bodyObj = add([
      sprite(item.sprite),
      color(...item.tint),
      pos(item.x, item.y),
      anchor("center"),
      scale(item.sc),
      rotate(),
      spriteWiggle(0.45, 8),
      z(0),
      "enemy",
      "celestialBody",
      {
        seqIdx: idx,
        itemData: item,
        hitRadius: 95,
      },
    ]);

    if (bodyObj.width > 0) {
      bodyObj.hitRadius =
        Math.max(bodyObj.width, bodyObj.height) * item.sc * 0.46;
    }

    const labelOffset =
      bodyObj.height > 0 ? (bodyObj.height * item.sc) / 2 + 28 : 115;

    const lbl = add([
      text(item.name, { size: 26 }),
      color(...(item.isSun ? [255, 220, 110] : [220, 230, 255])),
      pos(item.x, item.y - labelOffset),
      anchor("center"),
      wiggle(0.8),
      z(10),
    ]);

    return { bodyObj, lbl };
  });

  const player = createPlayer(vec2(260, height() / 2), 1.24, [z(5)]);
  setCamPos(vec2(player.pos.x + 260, height() / 2));

  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.18,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    if (sunSwiped) return;
    sword.swing(
      getAimDir(),
      (target) => {
        if (!target.is("celestialBody")) return;
        const idx = target.seqIdx;
        if (idx !== nextIdx) return;

        const item = target.itemData;
        const bPos = target.pos.clone();
        destroy(spawnedBodies[idx].lbl);
        destroy(target);

        sword.absorbCustomChunk(
          bPos,
          {
            name: item.name,
            sprite: item.sprite,
            tint: item.tint,
            scale: item.chunkSc,
          },
          item.isSun ? 65 : 34,
        );

        nextIdx += 1;

        if (nextIdx < celestialSequence.length) {
          const upcoming = celestialSequence[nextIdx];
          taskBanner.text = upcoming.isSun
            ? "ALL 7 PLANETS SWEPT! Now Swipe THE SUN!"
            : `Walk Right & Swipe the Planets! Next: ${upcoming.name} (${nextIdx}/7)`;
          if (upcoming.isSun) {
            taskBanner.color = rgb(255, 215, 95);
          }
        } else {
          sunSwiped = true;
          taskBanner.text = "THE ENTIRE SOLAR SYSTEM ABSORBED!";
          taskBanner.color = rgb(255, 235, 140);
          wait(0.8, () => {
            fadeToBlack(0.95, () => {
              compressSwordTier(swordState, 0.3, 140);
              go("cosmicTier", { swordState });
            });
          });
        }
      },
      { reachOverride: 640, widthOverride: 260 },
    );
  });

  onUpdate(() => {
    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    sword.updateAim(aimDir);

    const targetCamX = clamp(player.pos.x + 260, width() / 2, worldMaxX);
    setCamPos(getCamPos().lerp(vec2(targetCamX, height() / 2), 6 * dt()));

    if (sunSwiped) {
      player.setAnim("idle");
      return;
    }

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.setAnim("walk");
      player.move(dir.unit().scale(pCfg.speed * 1.65));
      player.pos.x = clamp(player.pos.x, 120, worldMaxX + 200);
      player.pos.y = clamp(player.pos.y, 110, height() - 110);
    } else {
      player.setAnim("idle");
    }
  });
});

// ==========================================
// SPACE SCENE 5: COSMIC TIER (MILKY WAY -> ANDROMEDA -> GALAXY CLUSTER)
// ==========================================
scene("cosmicTier", ({ swordState = createInitialSwordState() } = {}) => {
  setCamScale(1);
  setCamPos(center());
  spawnSpaceBackdrop(75);

  let galaxiesSwept = 0;
  let clusterSwiped = false;

  const taskBanner = add([
    text("SWIPE THE MILKY WAY & ANDROMEDA!", { size: 30 }),
    color(220, 200, 255),
    pos(24, 24),
    fixed(),
    z(50),
    wiggle(0.7),
  ]);

  const milkyPos = vec2(565, height() / 2 - 125);
  const milkyScale = 0.72;
  const milkyWay = add([
    sprite("milky_way"),
    pos(milkyPos),
    anchor("center"),
    scale(milkyScale),
    rotate(),
    spriteWiggle(0.6, 8),
    z(0),
    "enemy",
    "galaxyTarget",
    {
      gName: "THE MILKY WAY",
      gSprite: "milky_way",
      gScale: 0.36,
      hitRadius: 110,
    },
  ]);
  if (milkyWay.width > 0) {
    milkyWay.hitRadius =
      Math.max(milkyWay.width, milkyWay.height) * milkyScale * 0.45;
  }

  const milkyLabel = add([
    text("THE MILKY WAY", { size: 24 }),
    color(235, 220, 255),
    pos(milkyPos.x, milkyPos.y - 88),
    anchor("center"),
    wiggle(0.9),
    z(10),
  ]);
  milkyWay.lbl = milkyLabel;

  const nearbyPos = vec2(605, height() / 2 + 145);
  const nearbyScale = 0.7;
  const nearbyGalaxy = add([
    sprite("nearby_galaxy"),
    pos(nearbyPos),
    anchor("center"),
    scale(nearbyScale),
    rotate(),
    spriteWiggle(0.5, 8),
    z(0),
    "enemy",
    "galaxyTarget",
    {
      gName: "ANDROMEDA GALAXY",
      gSprite: "nearby_galaxy",
      gScale: 0.36,
      hitRadius: 105,
    },
  ]);
  if (nearbyGalaxy.width > 0) {
    nearbyGalaxy.hitRadius =
      Math.max(nearbyGalaxy.width, nearbyGalaxy.height) * nearbyScale * 0.45;
  }

  const nearbyLabel = add([
    text("ANDROMEDA", { size: 24 }),
    color(210, 230, 255),
    pos(nearbyPos.x, nearbyPos.y + 92),
    anchor("center"),
    wiggle(0.9),
    z(10),
  ]);
  nearbyGalaxy.lbl = nearbyLabel;

  const clusterPos = vec2(985, height() / 2 - 10);
  const clusterScale = 0.88;
  const cluster = add([
    sprite("galaxy_cluster"),
    pos(clusterPos),
    anchor("center"),
    scale(clusterScale),
    rotate(),
    spriteWiggle(0.5, 8),
    z(-1),
    "enemy",
    { hitRadius: 145 },
  ]);
  if (cluster.width > 0) {
    cluster.hitRadius =
      Math.max(cluster.width, cluster.height) * clusterScale * 0.46;
  }

  const clusterLabel = add([
    text("GALAXY CLUSTER (Clear galaxies first)", { size: 24 }),
    color(190, 175, 235),
    pos(clusterPos.x, clusterPos.y - 165),
    anchor("center"),
    wiggle(0.7),
    z(10),
  ]);

  const player = createPlayer(vec2(230, height() / 2 + 20), 1.24, [z(5)]);

  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.15,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    if (clusterSwiped) return;
    const reachForStep = galaxiesSwept < 2 ? 580 : 880;
    sword.swing(
      getAimDir(),
      (target) => {
        if (target.is("galaxyTarget")) {
          const gPos = target.pos.clone();
          const gName = target.gName;
          const gSpr = target.gSprite;
          const gSc = target.gScale;
          if (target.lbl && target.lbl.exists()) destroy(target.lbl);
          destroy(target);
          galaxiesSwept += 1;

          sword.absorbCustomChunk(
            gPos,
            { name: gName, sprite: gSpr, scale: gSc },
            48,
          );

          if (galaxiesSwept >= 2) {
            taskBanner.text = "NOW SWIPE THE GALAXY CLUSTER!";
            taskBanner.color = rgb(255, 225, 150);
            clusterLabel.text = "GALAXY CLUSTER (CLICK!)";
            clusterLabel.color = rgb(255, 230, 140);
          }
          return;
        }

        if (target === cluster && galaxiesSwept >= 2 && !clusterSwiped) {
          clusterSwiped = true;
          destroy(clusterLabel);
          destroy(cluster);

          sword.absorbCustomChunk(
            clusterPos,
            {
              name: "GALAXY CLUSTER",
              sprite: "galaxy_cluster",
              scale: 0.44,
            },
            85,
          );

          wait(0.75, () => {
            fadeToBlack(0.95, () => {
              compressSwordTier(swordState, 0.3, 145);
              go("universeTier", { swordState });
            });
          });
        }
      },
      { reachOverride: reachForStep, widthOverride: 300 },
    );
  });

  onUpdate(() => {
    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    sword.updateAim(aimDir);
  });
});

// ==========================================
// SPACE SCENE 6: THE UNIVERSE TIER (WHITE BG + SWIPE UNIVERSE TO FINISH)
// ==========================================
scene("universeTier", ({ swordState = createInitialSwordState() } = {}) => {
  setCamScale(1);
  setCamPos(center());

  // Clean white sketchbook background
  add([
    rect(width(), height()),
    pos(center()),
    anchor("center"),
    color(244, 238, 224),
    z(-20),
  ]);

  let universeSwiped = false;

  const taskBanner = add([
    text("SWIPE THE UNIVERSE!", { size: 36 }),
    color(BLACK),
    pos(28, 26),
    fixed(),
    z(50),
    wiggle(0.9),
  ]);

  const universePos = vec2(840, height() / 2);
  const universeScale = 1.05;
  const universe = add([
    sprite("universe"),
    pos(universePos),
    anchor("center"),
    scale(universeScale),
    rotate(),
    spriteWiggle(0.4, 8),
    z(0),
    "enemy",
    { hitRadius: 220 },
  ]);
  if (universe.width > 0) {
    universe.hitRadius =
      Math.max(universe.width, universe.height) * universeScale * 0.46;
  }

  const universeLabel = add([
    text("THE UNIVERSE (CLICK)", { size: 30 }),
    color(65, 55, 45),
    pos(universePos.x, universePos.y - 245),
    anchor("center"),
    wiggle(1.0),
    z(10),
  ]);

  const player = createPlayer(vec2(240, height() / 2 + 40), 1.28, [z(5)]);

  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.2,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer("sword");
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    if (universeSwiped) return;
    sword.swing(
      getAimDir(),
      (target) => {
        if (universeSwiped || target !== universe) return;
        universeSwiped = true;

        destroy(universeLabel);
        destroy(universe);
        destroy(taskBanner);

        sword.absorbCustomChunk(
          universePos,
          {
            name: "THE ENTIRE UNIVERSE",
            sprite: "universe",
            scale: 0.48,
          },
          95,
        );

        wait(0.85, () => {
          fadeToBlack(1.0, () => {
            go("onlyOneEnding", { swordState });
          });
        });
      },
      { reachOverride: 880, widthOverride: 360 },
    );
  });

  onUpdate(() => {
    const aimDir = getAimDir();
    player.flipX = aimDir.x < 0;
    sword.updateAim(aimDir);
  });
});

// ==========================================
// FINALE: THE ONLY ONE — THE EVERYTHING SWORD
// ==========================================
scene("onlyOneEnding", ({ swordState = createInitialSwordState() } = {}) => {
  setCursor("none");
  setCamScale(1);
  setCamPos(center());

  add([
    rect(width(), height()),
    pos(center()),
    anchor("center"),
    color(244, 238, 224),
    z(-20),
  ]);

  const showcasePivot = add([
    pos(width() / 2 - 145, height() / 2 - 45),
    rotate(-18),
    scale(0.92),
    z(10),
    {
      update() {
        this.angle = -18 + Math.sin(time() * 1.8) * 3.5;
      },
    },
  ]);

  attachEverythingSword(showcasePivot, swordState, {
    hiltScale: 1.25,
    anchorOffset: vec2(0, 0),
  });

  add([
    text("THE ONLY ONE", { size: 68 }),
    color(BLACK),
    pos(width() / 2, height() / 2 + 125),
    anchor("center"),
    wiggle(1.0),
    z(30),
  ]);

  add([
    text("THE EVERYTHING SWORD", { size: 42 }),
    color(165, 115, 35),
    pos(width() / 2, height() / 2 + 188),
    anchor("center"),
    wiggle(0.7),
    z(30),
  ]);

  makeButton({
    label: "Play Again",
    textSize: 24,
    w: 190,
    h: 54,
    position: vec2(width() / 2, height() / 2 + 265),
    baseColor: rgb(250, 245, 235),
    hoverColor: rgb(225, 242, 220),
    onClick: () => go("menu"),
  });

  addPointer("pointer");
});

scene(
  "gameover",
  ({
    stageName = "Dungeon",
    retryScene = "dungeon",
    retryParams = { roomIndex: 0, hp: CONFIG.player.maxHp },
  } = {}) => {
    setCursor("none");
    setCamScale(1);
    setCamPos(center());

    add([
      text("Game Over", { size: 64 }),
      color(BLACK),
      pos(width() / 2, height() / 2 - 105),
      anchor("center"),
      wiggle(1.5),
    ]);

    add([
      text(`Defeated in ${stageName}`, { size: 26 }),
      color(90, 80, 70),
      pos(width() / 2, height() / 2 - 42),
      anchor("center"),
      wiggle(0.6),
    ]);

    makeButton({
      label: `Retry ${stageName}`,
      textSize: 28,
      w: 280,
      h: 65,
      position: vec2(width() / 2, height() / 2 + 30),
      baseColor: rgb(165, 240, 180),
      hoverColor: rgb(130, 225, 150),
      onClick: () => {
        const nextParams = { ...retryParams };
        if (nextParams.swordState) {
          nextParams.swordState = cloneSwordState(nextParams.swordState);
        }
        go(retryScene, nextParams);
      },
    });

    makeButton({
      label: "Main Menu",
      textSize: 22,
      w: 190,
      h: 52,
      position: vec2(width() / 2, height() / 2 + 105),
      onClick: () => go("menu"),
    });

    addPointer("pointer");
  },
);

go("menu");