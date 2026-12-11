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

loadSprite("bean", "sprites/bean.png");

const _text = text;
window.text = (str, opt) => _text(str, { letterSpacing: 3, ...opt });

function addPointer() {
  return add([
    sprite("bean"),
    color(0, 0, 0),
    scale(0.2),
    pos(),
    anchor("center"),
    fixed(),
    z(100),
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

const CONFIG = {
  camSpeed: 6,
  camScale: 0.9,
  room: {
    w: 1850,
    h: 1150,
    wallThick: 44,
  },
  corridor: {
    w: 620,
    h: 1150,
    wallThick: 44,
  },
  player: {
    speed: 255,
    maxHp: 100,
    radius: 26,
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
    visualBaseLength: 68, // Tip of the initial bag-weapon cluster so kill #1 welds directly onto it
    baseWidth: 24,
    baseSwingWidth: 96,
    baseDamage: 10,
    baseKnockback: 5,
    firerate: 2.3,
    lengthPerKill: 4.8,
    widthPerKill: 0.95,
    swingWidthPerKill: 2,
    damagePerKill: 2.5,
    enemySpriteChance: 0.25, // 25% chance to stick the enemy's sprite; 75% random junk/weapon rects
    absorbedScaleRatio: 0.36, // Shrinks absorbed enemy sprites when they appear on the blade
    maxVisualChunks: 65, // Keeps FPS locked at 60 across all scale tiers
  },
};

// ==========================================
// ENEMY POOLS (BY ACT / REGION)
// ==========================================
const DUNGEON_ENEMY_POOL = [
  {
    name: "Red Slime",
    sprite: "bean",
    tint: [220, 55, 55],
    scale: 1.0,
    hpMult: 1.0,
    speedMult: 1.0,
  },
  {
    name: "Goblin",
    sprite: "bean",
    tint: [85, 165, 75],
    scale: 0.9,
    hpMult: 0.9,
    speedMult: 1.2,
  },
  {
    name: "Skeleton",
    sprite: "bean",
    tint: [232, 226, 212],
    scale: 1.02,
    hpMult: 1.0,
    speedMult: 1.08,
  },
  {
    name: "Cave Bat",
    sprite: "bean",
    tint: [125, 85, 165],
    scale: 0.78,
    hpMult: 0.75,
    speedMult: 1.35,
  },
  {
    name: "Dungeon Imp",
    sprite: "bean",
    tint: [235, 125, 50],
    scale: 0.86,
    hpMult: 0.85,
    speedMult: 1.25,
  },
  {
    name: "Stone Golem",
    sprite: "bean",
    tint: [130, 135, 145],
    scale: 1.22,
    hpMult: 1.45,
    speedMult: 0.78,
  },
];

// ==========================================
// SWORD ABSORPTION CLUTTER / WEAPON POOL
// ==========================================
const DUNGEON_SWORD_JUNK_POOL = [
  { name: "Throwing Knife", sprite: null, w: 30, h: 8, tint: [85, 95, 105] },
  { name: "Steel Dagger", sprite: null, w: 36, h: 11, tint: [145, 150, 160] },
  { name: "Flintlock Pistol", sprite: null, w: 32, h: 14, tint: [50, 50, 55] },
  { name: "Dungeon Brick", sprite: null, w: 28, h: 20, tint: [170, 155, 140] },
  { name: "Gold Goblet", sprite: null, w: 20, h: 26, tint: [235, 195, 70] },
  { name: "Wooden Shield", sprite: null, w: 30, h: 30, tint: [150, 100, 65] },
  { name: "Monster Bone", sprite: null, w: 38, h: 10, tint: [245, 240, 228] },
];

function createInitialSwordState() {
  const sCfg = CONFIG.everythingSword;
  return {
    kills: 0,
    tierScale: 1,
    visualTipOverride: null,
    // Tightly overlapped cluster of the weapons the hilt ate in your bag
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

// Compresses existing sword chunks down toward the hilt when you scale up to a giant tier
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
      (chunk.scale ?? 0) * 20,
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
    anchorOffset = vec2(0, 4),
    baseReachBonus = 28,
  } = {},
) {
  const { enemy: eCfg, everythingSword: sCfg } = CONFIG;
  let firewaiting = false;
  let swingTilt = 0;
  let swingDir = 1;
  let lastKillShakeTime = -1;

  const weaponRig = player.add([pos(anchorOffset), rotate(0), scale(1, 1), z(2)]);

  // Golden hilt + crossguard
  weaponRig.add([
    rect(22 * hiltScale, 10 * hiltScale, { radius: 3 * hiltScale }),
    pos(12 * hiltScale, 0),
    anchor("left"),
    color(235, 195, 70),
    outline(Math.max(2, Math.round(2 * hiltScale)), BLACK),
    z(2),
  ]);
  weaponRig.add([
    rect(10 * hiltScale, 38 * hiltScale, { radius: 3 * hiltScale }),
    pos(32 * hiltScale, 0),
    anchor("center"),
    color(235, 195, 70),
    outline(Math.max(2, Math.round(2 * hiltScale)), BLACK),
    z(3),
  ]);

  const chunksLayer = weaponRig.add([pos(34 * hiltScale, 0), z(2)]);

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
        sprite(chunk.sprite),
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

  // Directly weld a named landmark/celestial object onto the tip of the sword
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
          sprite: enemyArchetype.sprite ?? "bean",
          tint: enemyArchetype.tint ?? [220, 55, 55],
          scale: (enemyArchetype.scale ?? 1) * sCfg.absorbedScaleRatio,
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

    firewaiting = true;
    swingTilt = swingDir * 68;
    swingDir *= -1;
    wait(0.16, () => {
      swingTilt = 0;
    });

    const totalReach = reachOverride ?? st.length + baseReachBonus;
    const slashW = widthOverride ?? st.swingWidth;

    const slash = player.add([
      rect(totalReach, slashW, { radius: 14 }),
      pos(aimDir.scale(totalReach / 2 + 12 * hiltScale)),
      rotate(aimDir.angle()),
      color(255, 245, 210),
      outline(3, BLACK),
      opacity(0.45),
      anchor("center"),
      z(1),
    ]);
    wait(0.14, () => destroy(slash));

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

// Shared room builder for dungeon, pedestal, ambush, Everything Sword, and boss rooms
function createRoomArena(
  customCamScale = CONFIG.camScale,
  roomDims = CONFIG.room,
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

  add([
    rect(roomDims.w, roomDims.h, { radius: 8 }),
    pos(roomCenter),
    anchor("center"),
    color(250, 245, 235),
    outline(4, rgb(40, 35, 30)),
    z(-10),
  ]);

  const stoneCount = Math.max(8, Math.round((roomDims.w * roomDims.h) / 88000));
  for (let i = 0; i < stoneCount; i++) {
    add([
      rect(rand(36, 76), rand(22, 44), { radius: 4 }),
      pos(rand(leftX + 80, rightX - 80), rand(topY + 80, botY - 80)),
      anchor("center"),
      color(236, 229, 214),
      outline(2, rgb(215, 206, 190)),
      z(-9),
    ]);
  }

  function addWall(x, y, w, h) {
    add([
      rect(w, h),
      pos(x, y),
      anchor("center"),
      color(55, 50, 48),
      outline(3, BLACK),
      area(),
      body({ isStatic: true }),
      z(-5),
    ]);
  }

  addWall(roomCenter.x, topY, roomDims.w + roomDims.wallThick, roomDims.wallThick);
  addWall(roomCenter.x, botY, roomDims.w + roomDims.wallThick, roomDims.wallThick);
  addWall(leftX, roomCenter.y, roomDims.wallThick, roomDims.h);
  addWall(rightX, roomCenter.y, roomDims.wallThick, roomDims.h);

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

// Helper to place a walkable exit doorway at the top of a room/corridor
function createTopDoorway(roomCenter, topY, wallThick, labelText, onEnter) {
  const doorY = topY + wallThick / 2 + 4;
  let triggered = false;

  add([
    rect(170, 26, { radius: 4 }),
    pos(roomCenter.x, doorY),
    anchor("center"),
    color(155, 110, 68),
    outline(3, BLACK),
    z(-4),
  ]);

  const mat = add([
    rect(156, 58, { radius: 6 }),
    pos(roomCenter.x, doorY + 28),
    anchor("center"),
    color(195, 232, 185),
    outline(3, rgb(45, 110, 60)),
    area(),
    z(-8),
    "exitDoor",
  ]);

  add([
    text(labelText, { size: 24 }),
    color(35, 95, 50),
    pos(roomCenter.x, doorY + 28),
    anchor("center"),
    wiggle(0.6),
    z(-7),
  ]);

  return {
    doorPos: mat.pos.clone(),
    checkEnter(playerPos, playerRadius) {
      if (triggered) return;
      if (
        Math.abs(playerPos.x - mat.pos.x) <= 78 + playerRadius * 0.5 &&
        Math.abs(playerPos.y - mat.pos.y) <= 29 + playerRadius * 0.5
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
        this.pos = player.pos.add(dir.scale(58 + bob));
        this.angle = dir.angle();
      },
    },
  ]);
}

// Floor WASD + Left-Click guide drawn inside Room 1
function addControlsFloorGuide(roomCenter, botY) {
  const keyTiles = {};
  const wasdBase = vec2(roomCenter.x - 320, botY - 140);
  const keyDefs = [
    { key: "w", label: "W", offset: vec2(0, -62) },
    { key: "a", label: "A", offset: vec2(-62, 0) },
    { key: "s", label: "S", offset: vec2(0, 0) },
    { key: "d", label: "D", offset: vec2(62, 0) },
  ];

  for (const kd of keyDefs) {
    const box = add([
      rect(52, 52, { radius: 8 }),
      pos(wasdBase.add(kd.offset)),
      anchor("center"),
      color(242, 235, 220),
      outline(3, BLACK),
      z(-7),
    ]);
    box.add([
      text(kd.label, { size: 26 }),
      color(BLACK),
      anchor("center"),
      wiggle(0.4),
    ]);
    keyTiles[kd.key] = box;
  }

  add([
    text("WASD to Move", { size: 26 }),
    color(70, 62, 54),
    pos(wasdBase.x, wasdBase.y + 58),
    anchor("center"),
    wiggle(0.5),
    z(-7),
  ]);

  const clickBase = vec2(roomCenter.x + 320, botY - 165);
  const mouseBody = add([
    rect(64, 94, { radius: 26 }),
    pos(clickBase),
    anchor("center"),
    color(242, 235, 220),
    outline(3, BLACK),
    z(-7),
  ]);
  const leftBtnHighlight = mouseBody.add([
    rect(26, 38, { radius: 9 }),
    pos(-14, -23),
    anchor("center"),
    color(245, 205, 110),
    outline(2, BLACK),
    z(-6),
  ]);
  mouseBody.add([
    rect(26, 38, { radius: 9 }),
    pos(14, -23),
    anchor("center"),
    color(230, 222, 208),
    outline(2, BLACK),
    z(-6),
  ]);

  add([
    text("Left-Click to Attack", { size: 26 }),
    color(70, 62, 54),
    pos(clickBase.x, clickBase.y + 78),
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
      leftBtnHighlight.color = rgb(140, 225, 155);
      wait(0.15, () => {
        if (leftBtnHighlight.exists()) {
          leftBtnHighlight.color = rgb(245, 205, 110);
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
    projW: 16,
    projH: 5,
    projColor: [75, 85, 95],
    rig: { w: 22, h: 6, offset: 24, color: [85, 95, 105] },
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
    rig: { w: 28, h: 8, offset: 26, color: [140, 145, 155] },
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
    projW: 10,
    projH: 5,
    projColor: [30, 30, 30],
    rig: { w: 32, h: 11, offset: 28, color: [45, 45, 50] },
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

// Act 1 enemy counts
const ROOM_WAVES = [4, 7];

// Act 4 Everything Sword enemy counts
const SWORD_ROOM_WAVES = [8, 15, 24];

// Extra enemy waves spawned inside the last room before the boss
const FINAL_SWORD_ROOM_EXTRA_WAVES = [30, 38];

scene("menu", () => {
  setCursor("none");
  setCamScale(1);
  setCamPos(center());

  add([
    text("THE EVERYTHING SWORD", { size: 58 }),
    color(BLACK),
    pos(width() / 2, height() / 2 - 110),
    anchor("center"),
    wiggle(0.5),
  ]);

  add([
    text("Theme: Only One", { size: 26 }),
    color(90, 80, 70),
    pos(width() / 2, height() / 2 - 50),
    anchor("center"),
    wiggle(0.6),
  ]);

  makeButton({
    label: "Enter Dungeon",
    textSize: 28,
    w: 230,
    h: 75,
    position: vec2(width() / 2, height() / 2 + 45),
    onClick: () => go("dungeon", { roomIndex: 0, hp: CONFIG.player.maxHp }),
  });

  addPointer();
});

// ==========================================
// CORRIDOR SCENE (BETWEEN EVERY ROOM)
// ==========================================
scene(
  "corridor",
  ({
    label = "Next Room",
    nextScene = "dungeon",
    nextParams = {},
    swordState = null,
    weaponless = false,
  } = {}) => {
    const { player: pCfg, corridor: cCfg } = CONFIG;
    const zoomOut = swordState
      ? Math.min(0.28, swordState.kills * 0.002)
      : 0;
    const { roomCenter, topY, botY, getClampedCamPos } = createRoomArena(
      CONFIG.camScale - zoomOut,
      cCfg,
    );

    for (const yOff of [-320, -110, 110, 320]) {
      for (const side of [-1, 1]) {
        add([
          rect(24, 24, { radius: 4 }),
          pos(roomCenter.x + side * (cCfg.w / 2 - 42), roomCenter.y + yOff),
          anchor("center"),
          color(225, 185, 115),
          outline(2, BLACK),
          z(-8),
        ]);
      }
    }

    const topDoor = createTopDoorway(
      roomCenter,
      topY,
      cCfg.wallThick,
      `${label} ^`,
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

    add([
      text("Corridor", { size: 28 }),
      color(BLACK),
      pos(width() - 24, 24),
      anchor("topright"),
      fixed(),
      z(50),
      wiggle(0.5),
    ]);

    const player = add([
      sprite("bean"),
      pos(roomCenter.x, botY - 110),
      area({ shape: new Circle(vec2(0), pCfg.radius) }),
      body(),
      anchor("center"),
      "player",
    ]);

    setCamPos(getClampedCamPos(player.pos));

    let sword = null;
    let basicRig = null;

    if (swordState) {
      sword = attachEverythingSword(player, swordState);
    } else if (!weaponless) {
      basicRig = player.add([pos(0, 4), rotate(0), scale(1, 1), z(2)]);
      basicRig.add([
        rect(22, 6, { radius: 3 }),
        outline(2),
        color(85, 95, 105),
        pos(13, 0),
        anchor("left"),
      ]);
    }

    function getAimDir() {
      const diff = toWorld(mousePos()).sub(player.pos);
      return diff.slen() > 0 ? diff.unit() : RIGHT;
    }

    addPointer();
    setCursor("none");

    onKeyPress("escape", () => go("menu"));

    onMousePress("left", () => {
      if (sword) {
        sword.swing(getAimDir(), () => {});
      }
    });

    onUpdate(() => {
      const aimDir = getAimDir();
      if (sword) {
        sword.updateAim(aimDir);
      } else if (basicRig) {
        basicRig.scale.y = aimDir.x < 0 ? -1 : 1;
        basicRig.angle = aimDir.angle();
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
        player.move(dir.unit().scale(pCfg.speed));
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

  const lockedDoorVisual = add([
    rect(160, 24, { radius: 4 }),
    pos(roomCenter.x, topY + rCfg.wallThick / 2 + 4),
    anchor("center"),
    color(95, 75, 60),
    outline(3, BLACK),
    z(-4),
  ]);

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
    rigRect.width = w.rig.w;
    rigRect.height = w.rig.h;
    rigRect.color = rgb(...w.rig.color);
    rigRect.pos.x = w.rig.offset - w.rig.w / 2;
  }

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  function fireProjectile(w) {
    const aimDir = getAimDir();
    add([
      rect(w.projW, w.projH, { radius: 2 }),
      pos(player.pos.add(aimDir.scale(28))),
      anchor("center"),
      rotate(aimDir.angle()),
      color(...w.projColor),
      "bullet",
      {
        dir: aimDir,
        speed: w.bulletspeed,
        damage: w.damage,
        knockback: w.knockback,
        halfLen: w.projW / 2,
      },
    ]);
  }

  function daggerSlash(w) {
    const aimDir = getAimDir();
    const perpDir = vec2(-aimDir.y, aimDir.x);

    swingTilt = swingDir * 55;
    swingDir *= -1;
    wait(0.12, () => {
      swingTilt = 0;
    });

    const slash = player.add([
      rect(w.reach, w.width, { radius: 10 }),
      pos(aimDir.scale(w.offset)),
      rotate(aimDir.angle()),
      color(BLACK),
      opacity(0.35),
      anchor("center"),
    ]);
    wait(0.12, () => destroy(slash));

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
        stageName: `Room ${roomIndex + 1}`,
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
      const enemyScale = archetype.scale ?? 1;
      const enemyRad = eCfg.radius * enemyScale;
      const spawnPos = vec2(
        rand(leftX + 90, rightX - 90),
        rand(topY + 90, roomCenter.y - 40),
      );
      const enemy = add([
        sprite(archetype.sprite),
        color(...archetype.tint),
        scale(enemyScale),
        pos(spawnPos),
        area({ shape: new Circle(vec2(0), eCfg.radius) }),
        body(),
        rotate(),
        spriteWiggle(2, 8),
        health(Math.max(4, Math.round((eCfg.baseHp + roomIndex * 2) * (archetype.hpMult ?? 1)))),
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
        label: `Room ${nextRoom + 1}`,
        nextScene: "dungeon",
        nextParams: { roomIndex: nextRoom, hp: player.hp },
      });
    } else {
      go("corridor", {
        label: "Room 3",
        nextScene: "pedestalRoom",
      });
    }
  }

  function unlockRoomDoor() {
    destroy(lockedDoorVisual);
    const nextLabel =
      roomIndex + 1 < ROOM_WAVES.length ? `Room ${roomIndex + 2} ^` : "Room 3 ^";

    exitDoor = createTopDoorway(
      roomCenter,
      topY,
      rCfg.wallThick,
      nextLabel,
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

  add([
    text(`Room ${roomIndex + 1}`, { size: 28 }),
    color(BLACK),
    pos(width() - 24, 24),
    anchor("topright"),
    fixed(),
    z(50),
    wiggle(0.5),
  ]);

  const player = add([
    sprite("bean"),
    pos(roomCenter.x, botY - 110),
    area({ shape: new Circle(vec2(0), pCfg.radius) }),
    body(),
    health(hp),
    opacity(1),
    anchor("center"),
    "player",
  ]);

  setCamPos(getClampedCamPos(player.pos));

  const weaponRig = player.add([pos(0, 4), rotate(0), scale(1, 1), z(2)]);
  const rigRect = weaponRig.add([
    rect(22, 6, { radius: 3 }),
    outline(2),
    color(85, 95, 105),
    pos(13, 0),
    anchor("left"),
  ]);
  updateRigVisual();

  spawnRoomEnemies(ROOM_WAVES[roomIndex]);
  addPointer();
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

    enemy.move(kb.slen() > 10000 ? kb : chase.add(kb));
    enemy.knockback = kb.lerp(vec2(0), 8 * dt());

    if (distSq <= contactDist * contactDist) {
      damagePlayer(eCfg.contactDamage);
    }
  });

  onUpdate(() => {
    if (controlsGuide) controlsGuide.updateKeys();

    const aimDir = getAimDir();
    const facingLeft = aimDir.x < 0;
    weaponRig.scale.x = lerp(weaponRig.scale.x, targetRigScaleX, 18 * dt());
    weaponRig.scale.y = facingLeft ? -1 : 1;
    weaponRig.angle = aimDir.angle() + (facingLeft ? -swingTilt : swingTilt);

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
          const hitDist = (enemy.hitRadius ?? eCfg.radius) + bullet.halfLen;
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
      player.move(dir.unit().scale(pCfg.speed));
    }

    if (exitDoor) {
      exitDoor.checkEnter(player.pos, pCfg.radius);
    }
  });
});

// ==========================================
// ACT 2: ROOM 3 - THE PEDESTAL ("THE ONLY WEAPON")
// ==========================================
scene("pedestalRoom", () => {
  const { player: pCfg } = CONFIG;
  const { roomCenter, botY, getClampedCamPos } = createRoomArena();
  let grabbed = false;

  const pedestal = add([
    rect(78, 78, { radius: 8 }),
    pos(roomCenter.x, roomCenter.y - 60),
    anchor("center"),
    color(210, 48, 48),
    outline(4, BLACK),
    area(),
    body({ isStatic: true }),
    rotate(),
    spriteWiggle(0.4, 8),
    z(-2),
    "pedestal",
  ]);

  const hilt = pedestal.add([
    rect(12, 34, { radius: 3 }),
    pos(0, -6),
    anchor("center"),
    color(235, 195, 70),
    outline(2, BLACK),
    z(1),
  ]);
  hilt.add([
    rect(30, 8, { radius: 2 }),
    pos(0, -10),
    anchor("center"),
    color(235, 195, 70),
    outline(2, BLACK),
  ]);

  add([
    text('"THE ONLY WEAPON"', { size: 34 }),
    color(BLACK),
    pos(roomCenter.x, roomCenter.y - 145),
    anchor("center"),
    wiggle(1.0),
  ]);

  add([
    text("Room 3", { size: 28 }),
    color(BLACK),
    pos(width() - 24, 24),
    anchor("topright"),
    fixed(),
    z(50),
    wiggle(0.5),
  ]);

  const player = add([
    sprite("bean"),
    pos(roomCenter.x, botY - 120),
    area({ shape: new Circle(vec2(0), pCfg.radius) }),
    body(),
    anchor("center"),
    "player",
  ]);

  setCamPos(getClampedCamPos(player.pos));
  addPointer();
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
          label: "Room 4",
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

    if (grabbed) return;

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.move(dir.unit().scale(pCfg.speed));
    }
  });
});

// ==========================================
// ACT 2: ROOM 4 - WEAPONLESS AMBUSH (ONE-SHOT)
// ==========================================
scene("ambushRoom", () => {
  const { player: pCfg, enemy: eCfg } = CONFIG;
  const { roomCenter, leftX, rightX, topY, botY, getClampedCamPos } =
    createRoomArena();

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

  add([
    text("Room 4", { size: 28 }),
    color(BLACK),
    pos(width() - 24, 24),
    anchor("topright"),
    fixed(),
    z(50),
    wiggle(0.5),
  ]);

  const player = add([
    sprite("bean"),
    pos(roomCenter.x, botY - 120),
    area({ shape: new Circle(vec2(0), pCfg.radius) }),
    body(),
    anchor("center"),
    "player",
  ]);

  setCamPos(getClampedCamPos(player.pos));

  for (let i = 0; i < 6; i++) {
    const archetype = choose(DUNGEON_ENEMY_POOL);
    const enemyScale = archetype.scale ?? 1;
    const spawnPos = vec2(
      rand(leftX + 100, rightX - 100),
      rand(topY + 100, roomCenter.y - 60),
    );
    add([
      sprite(archetype.sprite),
      color(...archetype.tint),
      scale(enemyScale),
      pos(spawnPos),
      area({ shape: new Circle(vec2(0), eCfg.radius) }),
      body(),
      rotate(),
      spriteWiggle(2.4, 10),
      z(-1),
      anchor("center"),
      "enemy",
      {
        hitRadius: eCfg.radius * enemyScale,
        speed: eCfg.ambushSpeed,
      },
    ]);
  }

  addPointer();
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

    if (caught) return;

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.move(dir.unit().scale(pCfg.speed));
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
    rect(680, 340, { radius: 10 }),
    pos(width() / 2, height() / 2),
    anchor("center"),
    color(250, 245, 235),
    outline(4, BLACK),
    rotate(),
    spriteWiggle(0.25, 8),
  ]);

  add([
    text("[ CUTSCENE PLACEHOLDER ]", { size: 42 }),
    color(BLACK),
    pos(width() / 2, height() / 2 - 90),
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

  makeButton({
    label: "Wield Everything Sword ->",
    textSize: 26,
    w: 330,
    h: 70,
    position: vec2(width() / 2, height() / 2 + 85),
    baseColor: rgb(245, 215, 115),
    hoverColor: rgb(255, 230, 145),
    onClick: () => {
      const swordState = createInitialSwordState();
      go("corridor", {
        label: "Sword Room 1",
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
    },
  });

  addPointer();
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

    const stageStartSwordState = cloneSwordState(swordState);

    const isFinalSwordRoom = roomIndex === SWORD_ROOM_WAVES.length - 1;
    const totalWavesInRoom = isFinalSwordRoom
      ? 1 + FINAL_SWORD_ROOM_EXTRA_WAVES.length
      : 1;

    let invulnTimer = 0;
    let roomCleared = false;
    let extraWavesSpawned = 0;
    let exitDoor = null;

    const lockedDoorVisual = add([
      rect(160, 24, { radius: 4 }),
      pos(roomCenter.x, topY + rCfg.wallThick / 2 + 4),
      anchor("center"),
      color(95, 75, 60),
      outline(3, BLACK),
      z(-4),
    ]);

    function updateDynamicCamZoom() {
      const zoomOut = Math.min(0.28, swordState.kills * 0.002);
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

    const roomLabel = add([
      text(
        isFinalSwordRoom
          ? `Sword Room ${roomIndex + 1} (Wave 1/${totalWavesInRoom})`
          : `Sword Room ${roomIndex + 1}`,
        { size: 28 },
      ),
      color(BLACK),
      pos(width() - 24, 24),
      anchor("topright"),
      fixed(),
      z(50),
      wiggle(0.5),
    ]);

    const player = add([
      sprite("bean"),
      pos(roomCenter.x, botY - 120),
      area({ shape: new Circle(vec2(0), pCfg.radius) }),
      body(),
      health(hp),
      opacity(1),
      anchor("center"),
      "player",
    ]);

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
          stageName: `Sword Room ${roomIndex + 1}`,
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
          rand(leftX + 90, rightX - 90),
          rand(topY + 90, roomCenter.y - 20),
        );

        if (avoidPlayer) {
          for (let attempt = 0; attempt < 12; attempt++) {
            const candidate = vec2(
              rand(leftX + 90, rightX - 90),
              rand(topY + 90, botY - 90),
            );
            if (candidate.sdist(player.pos) >= 240 ** 2) {
              spawnPos = candidate;
              break;
            }
          }
        }

        const archetype = choose(enemyPool);
        const enemyScale = archetype.scale ?? 1;
        const baseWaveHp = eCfg.baseHp + 6 + roomIndex * 10;
        const baseWaveSpeed = eCfg.speed + 18 + roomIndex * 14;

        const enemy = add([
          sprite(archetype.sprite),
          color(...archetype.tint),
          scale(enemyScale),
          pos(spawnPos),
          area({ shape: new Circle(vec2(0), eCfg.radius) }),
          body(),
          rotate(),
          spriteWiggle(2, 8),
          health(Math.max(4, Math.round(baseWaveHp * (archetype.hpMult ?? 1)))),
          z(-1),
          anchor("center"),
          "enemy",
          {
            archetype,
            hitRadius: eCfg.radius * enemyScale,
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
          label: `Sword Room ${nextRoom + 1}`,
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
          label: "FINAL BOSS",
          nextScene: "bossRoom",
          nextParams: { swordState },
          swordState,
        });
      }
    }

    function unlockSwordRoomDoor() {
      destroy(lockedDoorVisual);
      const nextLabel =
        roomIndex + 1 < SWORD_ROOM_WAVES.length
          ? `Sword Room ${roomIndex + 2} ^`
          : "FINAL BOSS ^";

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
        if (roomCleared || get("enemy").length > 0) return;

        if (
          isFinalSwordRoom &&
          extraWavesSpawned < FINAL_SWORD_ROOM_EXTRA_WAVES.length
        ) {
          const nextWaveCount = FINAL_SWORD_ROOM_EXTRA_WAVES[extraWavesSpawned];
          extraWavesSpawned += 1;

          roomLabel.text = `Sword Room ${roomIndex + 1} (Wave ${extraWavesSpawned + 1}/${totalWavesInRoom})`;
          shake(4.5);

          const waveNotice = add([
            text(
              extraWavesSpawned === FINAL_SWORD_ROOM_EXTRA_WAVES.length
                ? "FINAL WAVE!"
                : "MORE ENEMIES!",
              { size: 32 },
            ),
            color(200, 45, 45),
            pos(width() / 2, 76),
            anchor("center"),
            fixed(),
            z(60),
            wiggle(1.1),
          ]);
          wait(1.5, () => destroy(waveNotice));

          spawnRoomEnemies(nextWaveCount, true);
          return;
        }

        roomCleared = true;
        unlockSwordRoomDoor();
      });
    }

    spawnRoomEnemies(SWORD_ROOM_WAVES[roomIndex]);
    addPointer();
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

      enemy.move(kb.slen() > 10000 ? kb : chase.add(kb));
      enemy.knockback = kb.lerp(vec2(0), 8 * dt());

      if (distSq <= contactDist * contactDist) {
        damagePlayer(eCfg.contactDamage);
      }
    });

    onUpdate(() => {
      sword.updateAim(getAimDir());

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
        player.move(dir.unit().scale(pCfg.speed));
      }

      if (exitDoor) {
        exitDoor.checkEnter(player.pos, pCfg.radius);
      }
    });
  },
);

// ==========================================
// ACT 5: BOSS ROOM (GIANT STATIONARY BEAN -> OPENS EXIT OUTSIDE)
// ==========================================
scene("bossRoom", ({ swordState = createInitialSwordState() } = {}) => {
  const { room: rCfg, player: pCfg } = CONFIG;
  const zoomOut = Math.min(0.28, swordState.kills * 0.002);
  const { roomCenter, topY, botY, getClampedCamPos } = createRoomArena(
    CONFIG.camScale - zoomOut,
  );

  let bossDefeated = false;
  let exitDoor = null;

  const lockedDoorVisual = add([
    rect(160, 24, { radius: 4 }),
    pos(roomCenter.x, topY + rCfg.wallThick / 2 + 4),
    anchor("center"),
    color(95, 75, 60),
    outline(3, BLACK),
    z(-4),
  ]);

  add([
    text("FINAL BOSS", { size: 30 }),
    color(190, 40, 40),
    pos(22, 24),
    fixed(),
    z(50),
    wiggle(0.8),
  ]);

  add([
    text("Boss Room", { size: 28 }),
    color(BLACK),
    pos(width() - 24, 24),
    anchor("topright"),
    fixed(),
    z(50),
    wiggle(0.5),
  ]);

  // Giant stationary bean boss
  const boss = add([
    sprite("bean"),
    scale(4.8),
    color(185, 45, 55),
    pos(roomCenter.x, roomCenter.y - 140),
    anchor("center"),
    area({ shape: new Circle(vec2(0), 24) }),
    body({ isStatic: true }),
    rotate(),
    spriteWiggle(1.5, 6),
    z(-1),
    "enemy",
    {
      hitRadius: 115,
    },
  ]);

  const bossLabel = add([
    text("THE BIG BEAN", { size: 36 }),
    color(BLACK),
    pos(boss.pos.x, boss.pos.y - 155),
    anchor("center"),
    wiggle(1.1),
  ]);

  const player = add([
    sprite("bean"),
    pos(roomCenter.x, botY - 120),
    area({ shape: new Circle(vec2(0), pCfg.radius) }),
    body(),
    anchor("center"),
    "player",
  ]);

  setCamPos(getClampedCamPos(player.pos));

  const sword = attachEverythingSword(player, swordState);

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer();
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

      // Absorb The Big Bean onto the blade and unlock the exit door outside!
      sword.absorbCustomChunk(
        bossPos,
        {
          name: "THE BIG BEAN",
          sprite: "bean",
          tint: [185, 45, 55],
          scale: 1.5,
        },
        24,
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
        "OUTSIDE ^",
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
    sword.updateAim(getAimDir());

    setCamPos(
      getCamPos().lerp(getClampedCamPos(player.pos), CONFIG.camSpeed * dt()),
    );

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.move(dir.unit().scale(pCfg.speed));
    }

    if (exitDoor) {
      exitDoor.checkEnter(player.pos, pCfg.radius);
    }
  });
});

// ==========================================
// ACT 6: OUTSIDE THE DUNGEON (SWIPE THE WHOLE DUNGEON)
// ==========================================
scene("outsideDungeon", ({ swordState = createInitialSwordState() } = {}) => {
  const { player: pCfg } = CONFIG;
  setCamScale(0.75);

  // Daylight outdoor grass field
  add([
    rect(4000, 4000),
    pos(center()),
    anchor("center"),
    color(208, 228, 192),
    z(-20),
  ]);

  // Sketchbook grass tufts
  for (let i = 0; i < 40; i++) {
    add([
      rect(rand(18, 36), rand(8, 14), { radius: 4 }),
      pos(center().x + rand(-900, 900), center().y + rand(-600, 600)),
      anchor("center"),
      color(184, 210, 168),
      z(-15),
    ]);
  }

  let dungeonSwiped = false;

  // The whole dungeon as a smaller stone rect with "CLICK" prompt
  const dungeonPos = vec2(center().x, center().y - 120);
  const dungeonObj = add([
    rect(150, 105, { radius: 8 }),
    pos(dungeonPos),
    anchor("center"),
    color(95, 88, 82),
    outline(4, BLACK),
    rotate(),
    spriteWiggle(0.4, 8),
    z(0),
    "enemy",
    { hitRadius: 72 },
  ]);

  // Dungeon entrance archway detail
  dungeonObj.add([
    rect(34, 42, { radius: 4 }),
    pos(0, 31),
    anchor("center"),
    color(35, 30, 28),
    outline(2, BLACK),
  ]);

  const dungeonLabel = add([
    text("THE DUNGEON", { size: 28 }),
    color(BLACK),
    pos(dungeonPos.x, dungeonPos.y - 82),
    anchor("center"),
    wiggle(0.8),
    z(10),
  ]);

  const clickPrompt = add([
    text("CLICK!", { size: 38 }),
    color(210, 45, 45),
    pos(dungeonPos.x, dungeonPos.y + 84),
    anchor("center"),
    wiggle(1.4),
    z(10),
  ]);

  add([
    text("Outside the Dungeon", { size: 28 }),
    color(BLACK),
    pos(width() - 24, 24),
    anchor("topright"),
    fixed(),
    z(50),
    wiggle(0.5),
  ]);

  const player = add([
    sprite("bean"),
    pos(center().x, center().y + 170),
    area({ shape: new Circle(vec2(0), pCfg.radius) }),
    anchor("center"),
    "player",
  ]);

  setCamPos(player.pos);
  const sword = attachEverythingSword(player, swordState);

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : UP;
  }

  addPointer();
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    sword.swing(getAimDir(), (target) => {
      if (dungeonSwiped || target !== dungeonObj) return;
      dungeonSwiped = true;

      destroy(dungeonLabel);
      destroy(clickPrompt);
      destroy(dungeonObj);

      sword.absorbCustomChunk(
        dungeonPos,
        {
          name: "THE ENTIRE DUNGEON",
          w: 76,
          h: 54,
          tint: [95, 88, 82],
        },
        44,
      );

      wait(0.65, () => {
        fadeToBlack(0.95, () => {
          compressSwordTier(swordState, 0.32, 130);
          go("cityTier", { swordState });
        });
      });
    });
  });

  onUpdate(() => {
    sword.updateAim(getAimDir());
    setCamPos(getCamPos().lerp(player.pos, CONFIG.camSpeed * dt()));

    if (dungeonSwiped) return;

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.move(dir.unit().scale(pCfg.speed));
    }
  });
});

// ==========================================
// ACT 7: CITY & MOUNTAIN TIER (SWIPE BUILDINGS -> SWIPE WHOLE MOUNTAIN)
// ==========================================
scene("cityTier", ({ swordState = createInitialSwordState() } = {}) => {
  const { player: pCfg } = CONFIG;
  setCamScale(0.8);

  // Vast landscape background
  add([
    rect(4500, 4500),
    pos(center()),
    anchor("center"),
    color(214, 226, 206),
    z(-20),
  ]);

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

  add([
    text("City & Mountain", { size: 28 }),
    color(BLACK),
    pos(width() - 24, 24),
    anchor("topright"),
    fixed(),
    z(50),
    wiggle(0.5),
  ]);

  // Spawn city buildings scattered across the city plain
  const buildingSpots = [
    vec2(-320, 60),
    vec2(-210, -40),
    vec2(-110, 80),
    vec2(120, 75),
    vec2(230, -30),
    vec2(340, 65),
    vec2(-260, -140),
    vec2(260, -130),
    vec2(-60, -60),
    vec2(75, -50),
  ];

  const buildingColors = [
    [155, 165, 178],
    [175, 168, 158],
    [135, 148, 165],
    [188, 178, 162],
  ];

  for (const offset of buildingSpots) {
    const bw = rand(44, 68);
    const bh = rand(64, 115);
    const bCol = choose(buildingColors);
    buildingsRemaining += 1;

    const bld = add([
      rect(bw, bh, { radius: 4 }),
      pos(center().add(offset)),
      anchor("center"),
      color(...bCol),
      outline(3, BLACK),
      rotate(),
      spriteWiggle(0.4, 8),
      z(-1),
      "enemy",
      "building",
      {
        hitRadius: Math.max(bw, bh) * 0.52,
        bData: { name: "Skyscraper", w: bw * 0.62, h: bh * 0.62, tint: bCol },
      },
    ]);

    // Window dots
    bld.add([
      rect(bw * 0.55, bh * 0.65, { radius: 2 }),
      anchor("center"),
      color(245, 232, 165),
      opacity(0.65),
    ]);
  }

  // Whole Mountain looming at the top of the city
  const mountainPos = vec2(center().x, center().y - 310);
  const mountain = add([
    polygon([vec2(-175, 110), vec2(0, -125), vec2(175, 110)]),
    pos(mountainPos),
    anchor("center"),
    color(122, 114, 108),
    outline(4, BLACK),
    rotate(),
    spriteWiggle(0.3, 6),
    z(-2),
    "enemy",
    "mountain",
    {
      hitRadius: 135,
    },
  ]);

  // Snow cap on the mountain
  mountain.add([
    polygon([vec2(-52, -55), vec2(0, -125), vec2(52, -55)]),
    color(248, 248, 252),
    outline(2, BLACK),
  ]);

  const mountainLabel = add([
    text("THE MOUNTAIN (Clear buildings first)", { size: 24 }),
    color(75, 68, 62),
    pos(mountainPos.x, mountainPos.y - 150),
    anchor("center"),
    wiggle(0.6),
    z(10),
  ]);

  const player = add([
    sprite("bean"),
    scale(1.35),
    pos(center().x, center().y + 240),
    anchor("center"),
    "player",
  ]);

  setCamPos(player.pos);
  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.25,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : UP;
  }

  addPointer();
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    sword.swing(getAimDir(), (target) => {
      if (target.is("building")) {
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
            shape: "triangle",
            w: 110,
            h: 85,
            tint: [122, 114, 108],
          },
          56,
        );

        wait(0.7, () => {
          fadeToBlack(0.95, () => {
            compressSwordTier(swordState, 0.32, 135);
            go("planetaryTier", { swordState });
          });
        });
      }
    });
  });

  onUpdate(() => {
    sword.updateAim(getAimDir());
    setCamPos(getCamPos().lerp(player.pos, CONFIG.camSpeed * dt()));

    if (mountainAbsorbed) return;

    const dir = vec2(0, 0);
    if (isKeyDown("w")) dir.y -= 1;
    if (isKeyDown("a")) dir.x -= 1;
    if (isKeyDown("s")) dir.y += 1;
    if (isKeyDown("d")) dir.x += 1;

    if (dir.slen() > 0) {
      player.move(dir.unit().scale(pCfg.speed * 1.25));
    }
  });
});

// ==========================================
// ACT 8: PLANETARY TIER (ON SIDE OF EARTH -> SWIPE MOON -> EARTH -> SUN)
// ==========================================
scene("planetaryTier", ({ swordState = createInitialSwordState() } = {}) => {
  setCamScale(1);
  setCamPos(center());

  // Deep orbital space background
  add([
    rect(width(), height()),
    pos(center()),
    anchor("center"),
    color(16, 18, 30),
    z(-20),
  ]);

  for (let i = 0; i < 65; i++) {
    add([
      circle(rand(1.2, 2.8)),
      pos(rand(20, width() - 20), rand(20, height() - 20)),
      color(245, 245, 255),
      opacity(rand(0.4, 0.95)),
      z(-15),
    ]);
  }

  let step = 0; // 0 = swipe Moon, 1 = swipe Earth, 2 = swipe Sun

  const taskBanner = add([
    text("1. The Moon is within reach — SWIPE IT!", { size: 30 }),
    color(245, 245, 250),
    pos(24, 24),
    fixed(),
    z(50),
    wiggle(0.6),
  ]);

  // Large circle on the left side representing Earth
  const earthPos = vec2(215, height() / 2 + 40);
  const earth = add([
    circle(175),
    pos(earthPos),
    anchor("center"),
    color(58, 130, 215),
    outline(4, rgb(220, 235, 255)),
    rotate(),
    spriteWiggle(0.25, 6),
    z(-2),
    "enemy",
    { hitRadius: 175 },
  ]);

  // Simple continent placeholder patches on Earth
  earth.add([circle(52), pos(-48, -35), color(76, 175, 92)]);
  earth.add([circle(44), pos(38, 42), color(76, 175, 92)]);

  const earthLabel = add([
    text("EARTH", { size: 28 }),
    color(170, 215, 255),
    pos(earthPos.x, earthPos.y + 205),
    anchor("center"),
    wiggle(0.6),
    z(10),
  ]);

  // The Moon hovering within reach
  const moonPos = vec2(650, height() / 2 - 90);
  const moon = add([
    circle(56),
    pos(moonPos),
    anchor("center"),
    color(214, 214, 222),
    outline(4, WHITE),
    rotate(),
    spriteWiggle(0.6, 8),
    z(0),
    "enemy",
    { hitRadius: 62 },
  ]);
  moon.add([circle(12), pos(-16, -12), color(175, 175, 185)]);
  moon.add([circle(9), pos(18, 14), color(175, 175, 185)]);

  const moonLabel = add([
    text("THE MOON (CLICK)", { size: 26 }),
    color(245, 235, 150),
    pos(moonPos.x, moonPos.y - 82),
    anchor("center"),
    wiggle(0.9),
    z(10),
  ]);

  // The Sun waiting on the right side
  const sunPos = vec2(1075, height() / 2 - 20);
  const sun = add([
    circle(135),
    pos(sunPos),
    anchor("center"),
    color(255, 185, 45),
    outline(5, rgb(255, 240, 160)),
    rotate(),
    spriteWiggle(0.5, 8),
    z(-1),
    "enemy",
    { hitRadius: 140 },
  ]);
  sun.add([circle(102), anchor("center"), color(255, 225, 95)]);

  const sunLabel = add([
    text("THE SUN", { size: 28 }),
    color(255, 215, 110),
    pos(sunPos.x, sunPos.y - 165),
    anchor("center"),
    wiggle(0.7),
    z(10),
  ]);

  // Player standing on the right edge of Earth!
  const player = add([
    sprite("bean"),
    scale(1.15),
    pos(earthPos.x + 178, height() / 2 - 10),
    anchor("center"),
    z(5),
    "player",
  ]);

  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.1,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer();
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    const aimDir = getAimDir();
    const reachForStep = step === 0 ? 340 : step === 1 ? 480 : 720;

    sword.swing(
      aimDir,
      (target) => {
        if (step === 0 && target === moon) {
          step = 1;
          destroy(moonLabel);
          destroy(moon);

          sword.absorbCustomChunk(
            moonPos,
            {
              name: "THE MOON",
              shape: "circle",
              circleR: 34,
              tint: [214, 214, 222],
              outlineColor: [255, 255, 255],
            },
            54,
          );

          taskBanner.text = "2. You're bigger than EARTH — SWIPE EARTH!";
          taskBanner.color = rgb(135, 225, 255);
          earthLabel.text = "EARTH (CLICK TO SWIPE!)";
          earthLabel.color = rgb(255, 235, 130);
        } else if (step === 1 && target === earth) {
          step = 2;
          destroy(earthLabel);
          destroy(earth);

          sword.absorbCustomChunk(
            earthPos,
            {
              name: "EARTH",
              shape: "circle",
              circleR: 68,
              tint: [58, 130, 215],
              outlineColor: [220, 235, 255],
            },
            82,
          );

          taskBanner.text = "3. Now SWIPE THE SUN!";
          taskBanner.color = rgb(255, 215, 95);
          sunLabel.text = "THE SUN (CLICK TO SWIPE!)";
          sunLabel.color = rgb(255, 110, 80);
        } else if (step === 2 && target === sun) {
          step = 3;
          destroy(sunLabel);
          destroy(sun);

          sword.absorbCustomChunk(
            sunPos,
            {
              name: "THE SUN",
              shape: "circle",
              circleR: 92,
              tint: [255, 185, 45],
              outlineColor: [255, 245, 180],
            },
            95,
          );

          taskBanner.text = "STELLAR MASS ABSORBED!";
          wait(0.75, () => {
            fadeToBlack(0.95, () => {
              compressSwordTier(swordState, 0.3, 140);
              go("cosmicTier", { swordState });
            });
          });
        }
      },
      { reachOverride: reachForStep, widthOverride: 240 },
    );
  });

  onUpdate(() => {
    sword.updateAim(getAimDir());
  });
});

// ==========================================
// ACT 9: COSMIC TIER (SWIPE MILKY WAY -> GALAXY CLUSTER)
// ==========================================
scene("cosmicTier", ({ swordState = createInitialSwordState() } = {}) => {
  setCamScale(1);
  setCamPos(center());

  add([
    rect(width(), height()),
    pos(center()),
    anchor("center"),
    color(8, 8, 16),
    z(-20),
  ]);

  for (let i = 0; i < 80; i++) {
    add([
      circle(rand(1, 2.5)),
      pos(rand(20, width() - 20), rand(20, height() - 20)),
      color(220, 215, 255),
      opacity(rand(0.3, 0.9)),
      z(-15),
    ]);
  }

  let step = 0; // 0 = Milky Way, 1 = Galaxy Cluster

  const taskBanner = add([
    text("SWIPE THE MILKY WAY!", { size: 32 }),
    color(220, 200, 255),
    pos(24, 24),
    fixed(),
    z(50),
    wiggle(0.7),
  ]);

  // Milky Way galaxy placeholder
  const milkyPos = vec2(620, height() / 2 - 40);
  const milkyWay = add([
    rect(210, 68, { radius: 34 }),
    pos(milkyPos),
    anchor("center"),
    rotate(-24),
    color(175, 145, 245),
    outline(4, rgb(240, 230, 255)),
    spriteWiggle(0.6, 8),
    z(0),
    "enemy",
    { hitRadius: 110 },
  ]);
  milkyWay.add([circle(26), anchor("center"), color(255, 245, 210)]);

  const milkyLabel = add([
    text("THE MILKY WAY (CLICK)", { size: 26 }),
    color(235, 220, 255),
    pos(milkyPos.x, milkyPos.y - 82),
    anchor("center"),
    wiggle(0.9),
    z(10),
  ]);

  // Galaxy Cluster waiting on the right
  const clusterPos = vec2(990, height() / 2 + 10);
  const cluster = add([
    circle(135),
    pos(clusterPos),
    anchor("center"),
    color(95, 75, 165),
    outline(4, rgb(200, 180, 255)),
    rotate(),
    spriteWiggle(0.5, 8),
    z(-1),
    "enemy",
    { hitRadius: 135 },
  ]);
  for (const gOff of [
    vec2(-55, -40),
    vec2(50, -35),
    vec2(-40, 50),
    vec2(55, 45),
    vec2(0, 0),
  ]) {
    cluster.add([
      rect(52, 18, { radius: 9 }),
      pos(gOff),
      anchor("center"),
      rotate(rand(-45, 45)),
      color(235, 210, 255),
      outline(2, WHITE),
    ]);
  }

  const clusterLabel = add([
    text("GALAXY CLUSTER", { size: 26 }),
    color(190, 175, 235),
    pos(clusterPos.x, clusterPos.y - 160),
    anchor("center"),
    wiggle(0.7),
    z(10),
  ]);

  const player = add([
    sprite("bean"),
    scale(1.2),
    pos(230, height() / 2 + 60),
    anchor("center"),
    z(5),
    "player",
  ]);

  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.15,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer();
  setCursor("none");

  onKeyPress("escape", () => go("menu"));

  onMousePress("left", () => {
    const reachForStep = step === 0 ? 520 : 880;
    sword.swing(
      getAimDir(),
      (target) => {
        if (step === 0 && target === milkyWay) {
          step = 1;
          destroy(milkyLabel);
          destroy(milkyWay);

          sword.absorbCustomChunk(
            milkyPos,
            {
              name: "THE MILKY WAY",
              w: 115,
              h: 36,
              tint: [175, 145, 245],
              outlineColor: [255, 255, 255],
            },
            68,
          );

          taskBanner.text = "NOW SWIPE THE GALAXY CLUSTER!";
          taskBanner.color = rgb(255, 225, 150);
          clusterLabel.text = "GALAXY CLUSTER (CLICK!)";
          clusterLabel.color = rgb(255, 230, 140);
        } else if (step === 1 && target === cluster) {
          step = 2;
          destroy(clusterLabel);
          destroy(cluster);

          sword.absorbCustomChunk(
            clusterPos,
            {
              name: "GALAXY CLUSTER",
              shape: "circle",
              circleR: 78,
              tint: [120, 95, 195],
              outlineColor: [240, 230, 255],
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
      { reachOverride: reachForStep, widthOverride: 280 },
    );
  });

  onUpdate(() => {
    sword.updateAim(getAimDir());
  });
});

// ==========================================
// ACT 10: THE UNIVERSE TIER (FINAL SWIPE OF EVERYTHING)
// ==========================================
scene("universeTier", ({ swordState = createInitialSwordState() } = {}) => {
  setCamScale(1);
  setCamPos(center());

  add([
    rect(width(), height()),
    pos(center()),
    anchor("center"),
    color(4, 4, 8),
    z(-20),
  ]);

  let universeSwiped = false;

  const taskBanner = add([
    text("SWIPE THE UNIVERSE!", { size: 36 }),
    color(255, 245, 210),
    pos(28, 26),
    fixed(),
    z(50),
    wiggle(0.9),
  ]);

  // The Universe itself
  const universePos = vec2(840, height() / 2);
  const universe = add([
    circle(220),
    pos(universePos),
    anchor("center"),
    color(38, 28, 78),
    outline(6, rgb(255, 245, 215)),
    rotate(),
    spriteWiggle(0.4, 8),
    z(0),
    "enemy",
    { hitRadius: 220 },
  ]);

  for (let i = 0; i < 28; i++) {
    const ang = rand(0, 360);
    const distFromCore = rand(18, 185);
    universe.add([
      circle(rand(4, 14)),
      pos(Vec2.fromAngle(ang).scale(distFromCore)),
      color(
        ...choose([
          [255, 220, 140],
          [185, 155, 255],
          [140, 220, 255],
          [255, 255, 255],
        ]),
      ),
    ]);
  }

  const universeLabel = add([
    text("THE UNIVERSE (CLICK)", { size: 30 }),
    color(255, 235, 165),
    pos(universePos.x, universePos.y - 250),
    anchor("center"),
    wiggle(1.0),
    z(10),
  ]);

  const player = add([
    sprite("bean"),
    scale(1.25),
    pos(240, height() / 2 + 40),
    anchor("center"),
    z(5),
    "player",
  ]);

  const sword = attachEverythingSword(player, swordState, {
    hiltScale: 1.2,
  });

  function getAimDir() {
    const diff = toWorld(mousePos()).sub(player.pos);
    return diff.slen() > 0 ? diff.unit() : RIGHT;
  }

  addPointer();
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
            shape: "circle",
            circleR: 105,
            tint: [48, 36, 96],
            outlineColor: [255, 245, 215],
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
    sword.updateAim(getAimDir());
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

  // Center showcase anchor holding The Everything Sword upright/angled in the middle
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

  addPointer();
});

scene(
  "gameover",
  ({
    stageName = "Room 1",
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

    addPointer();
  },
);

go("menu");