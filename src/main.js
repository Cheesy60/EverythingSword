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
    baseLength: 130,
    baseWidth: 34,
    baseSwingWidth: 105,
    baseDamage: 10,
    baseKnockback: 5,
    firerate: 2.3,
    lengthPerKill: 18,
    widthPerKill: 3.5,
    swingWidthPerKill: 8,
    damagePerKill: 2.5,
  },
};

// ==========================================
// SWORD ABSORPTION ASSET POOL
// Swap or add your custom sprites here later:
// e.g. { name: "Goblin Club", sprite: "goblin_club", scale: 0.85 }
// Any entry with `sprite: null` renders a sketchbook placeholder shape.
// ==========================================
const SWORD_CHUNK_POOL = [
  { name: "Enemy Blob", sprite: "bean", tint: [220, 60, 60], scale: 0.72 },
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
    // Start with the 3 weapons the hilt ate in your bag
    chunks: [
      { ...SWORD_CHUNK_POOL[1], dist: 34, sideOffset: -12, angle: -25 },
      { ...SWORD_CHUNK_POOL[2], dist: 72, sideOffset: 10, angle: 18 },
      { ...SWORD_CHUNK_POOL[3], dist: 108, sideOffset: -6, angle: -12 },
    ],
    getStats() {
      return {
        length: sCfg.baseLength + this.kills * sCfg.lengthPerKill,
        bladeWidth: sCfg.baseWidth + this.kills * sCfg.widthPerKill,
        swingWidth: sCfg.baseSwingWidth + this.kills * sCfg.swingWidthPerKill,
        damage: sCfg.baseDamage + this.kills * sCfg.damagePerKill,
        knockback: Math.min(10, sCfg.baseKnockback + this.kills * 0.25),
      };
    },
  };
}

// Shared controller for rendering, swinging, and scaling The Everything Sword
function attachEverythingSword(player, swordState, { onGrow } = {}) {
  const { enemy: eCfg, everythingSword: sCfg } = CONFIG;
  let firewaiting = false;
  let swingTilt = 0;
  let swingDir = 1;

  const weaponRig = player.add([pos(0, 4), rotate(0), scale(1, 1), z(2)]);

  // Golden hilt + crossguard
  weaponRig.add([
    rect(22, 10, { radius: 3 }),
    pos(12, 0),
    anchor("left"),
    color(235, 195, 70),
    outline(2, BLACK),
    z(2),
  ]);
  weaponRig.add([
    rect(10, 38, { radius: 3 }),
    pos(32, 0),
    anchor("center"),
    color(235, 195, 70),
    outline(2, BLACK),
    z(3),
  ]);

  const initStats = swordState.getStats();
  const bladeCore = weaponRig.add([
    rect(initStats.length, initStats.bladeWidth, { radius: 6 }),
    pos(34, 0),
    anchor("left"),
    color(185, 192, 200),
    outline(3, BLACK),
    z(1),
  ]);

  const chunksLayer = weaponRig.add([pos(34, 0), z(2)]);

  function renderChunkVisual(chunk, popIn = false) {
    const baseComps = [
      pos(chunk.dist, chunk.sideOffset),
      anchor("center"),
      rotate(chunk.angle),
      spriteWiggle(0.5, 8),
      z(2),
    ];

    let obj;
    if (chunk.sprite) {
      const targetScale = chunk.scale ?? 0.75;
      obj = chunksLayer.add([
        sprite(chunk.sprite),
        ...(chunk.tint ? [color(...chunk.tint)] : []),
        scale(popIn ? 0.1 : targetScale),
        ...baseComps,
      ]);
      if (popIn) {
        let t = 0;
        obj.onUpdate(() => {
          if (t >= 1) return;
          t = Math.min(1, t + dt() * 6);
          obj.scale = vec2(lerp(1.5, targetScale, t));
        });
      }
    } else {
      obj = chunksLayer.add([
        rect(chunk.w ?? 26, chunk.h ?? 14, { radius: 3 }),
        color(...(chunk.tint ?? [150, 150, 150])),
        outline(2, BLACK),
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
    bladeCore.width = st.length;
    bladeCore.height = st.bladeWidth;
    if (onGrow) onGrow(st);
  }

  function absorbKill(killPos) {
    const prevLen = swordState.getStats().length;
    swordState.kills += 1;
    const newStats = swordState.getStats();

    const template = choose(SWORD_CHUNK_POOL);
    const maxSpread = newStats.bladeWidth * 0.42;
    const newChunk = {
      ...template,
      dist: rand(Math.max(18, prevLen - 25), newStats.length - 10),
      sideOffset: rand(-maxSpread, maxSpread),
      angle: rand(-45, 45),
    };

    swordState.chunks.push(newChunk);
    renderChunkVisual(newChunk, true);
    syncDimensions();

    shake(Math.min(14, 4 + swordState.kills * 0.25));

    const popText = add([
      text(`+${template.name}!`, { size: 22 }),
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

  function swing(aimDir, onHitEnemy) {
    if (firewaiting) return;
    const st = swordState.getStats();
    const perpDir = vec2(-aimDir.y, aimDir.x);

    firewaiting = true;
    swingTilt = swingDir * 68;
    swingDir *= -1;
    wait(0.16, () => {
      swingTilt = 0;
    });

    const totalReach = st.length + 28;
    const slash = player.add([
      rect(totalReach, st.swingWidth, { radius: 14 }),
      pos(aimDir.scale(totalReach / 2 + 12)),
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
      const enemyRad = enemy.radius ?? eCfg.radius;

      const inReach = forward >= -15 && forward <= totalReach + enemyRad;
      const inWidth = side <= st.swingWidth / 2 + enemyRad;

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

  return { swing, updateAim, absorbKill };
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

// Act 1 enemy counts (Room 1 includes the WASD + Left-Click floor guide)
const ROOM_WAVES = [4, 7];

// Act 4 Everything Sword enemy counts
const SWORD_ROOM_WAVES = [8, 15, 24];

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
      ? Math.min(0.28, swordState.kills * 0.008)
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
      add([
        text("3 Knives -> 5 Dagger -> 7 Pistol", { size: 26 }),
        color(BLACK),
        pos(22, 24),
        fixed(),
        z(50),
        wiggle(0.4),
      ]);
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
// ACT 1: NORMAL WEAPON CYCLE ROOMS (ROOM 1 HAS CONTROLS GUIDE)
// ==========================================
scene("dungeon", ({ roomIndex = 0, hp = CONFIG.player.maxHp } = {}) => {
  const { room: rCfg, player: pCfg, enemy: eCfg } = CONFIG;
  const { roomCenter, leftX, rightX, topY, botY, getClampedCamPos } =
    createRoomArena();
  const contactDistSq = (eCfg.radius + pCfg.radius) ** 2;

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

  // Put WASD & Left-Click floor guides in Room 1
  const controlsGuide =
    roomIndex === 0 ? addControlsFloorGuide(roomCenter, botY) : null;

  // Closed door visual at top until all enemies are defeated
  const lockedDoorVisual = add([
    rect(160, 24, { radius: 4 }),
    pos(roomCenter.x, topY + rCfg.wallThick / 2 + 4),
    anchor("center"),
    color(95, 75, 60),
    outline(3, BLACK),
    z(-4),
  ]);

  function currentWeapon() {
    return WEAPON_CYCLE[cycleIdx];
  }

  function startWeaponSwap() {
    swapping = true;
    targetRigScaleX = 0;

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
      refreshCycleHud();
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
    refreshCycleHud();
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
        hitRadiusSq: (eCfg.radius + w.projW / 2) ** 2,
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

      const inReach = Math.abs(forward - w.offset) <= w.reach / 2 + eCfg.radius;
      const inWidth = side <= w.width / 2 + eCfg.radius;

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
    shake(6);

    if (player.hp <= 0) {
      go("gameover");
    }
  }

  function spawnRoomEnemies(count) {
    for (let i = 0; i < count; i++) {
      const spawnPos = vec2(
        rand(leftX + 90, rightX - 90),
        rand(topY + 90, roomCenter.y - 40),
      );
      const enemy = add([
        sprite("bean"),
        color(220, 55, 55),
        pos(spawnPos),
        area({ shape: new Circle(vec2(0), eCfg.radius) }),
        body(),
        rotate(),
        spriteWiggle(2, 8),
        health(eCfg.baseHp + roomIndex * 2),
        z(-1),
        anchor("center"),
        "enemy",
        {
          knockback: vec2(0),
          speed: eCfg.speed + roomIndex * 12,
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

  const cycleText = add([
    text("", { size: 26 }),
    color(BLACK),
    pos(22, 24),
    fixed(),
    z(50),
    wiggle(0.4),
  ]);

  function refreshCycleHud() {
    const parts = WEAPON_CYCLE.map((item, i) => {
      if (i === cycleIdx) return `[${usesLeft} ${item.name}]`;
      return `${item.count} ${item.name}`;
    });
    cycleText.text = parts.join(" -> ");
  }
  refreshCycleHud();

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

    enemy.move(kb.slen() > 10000 ? kb : chase.add(kb));
    enemy.knockback = kb.lerp(vec2(0), 8 * dt());

    if (distSq <= contactDistSq) {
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
          if (bullet.pos.sdist(enemy.pos) <= bullet.hitRadiusSq) {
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
  const contactDistSq = (eCfg.radius + pCfg.radius) ** 2;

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
    const spawnPos = vec2(
      rand(leftX + 100, rightX - 100),
      rand(topY + 100, roomCenter.y - 60),
    );
    add([
      sprite("bean"),
      color(220, 55, 55),
      pos(spawnPos),
      area({ shape: new Circle(vec2(0), eCfg.radius) }),
      body(),
      rotate(),
      spriteWiggle(2.4, 10),
      z(-1),
      anchor("center"),
      "enemy",
      {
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

    if (distSq > 0) {
      enemy.move(diff.unit().scale(enemy.speed));
    }

    if (distSq <= contactDistSq) {
      caught = true;
      shake(16);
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
    const contactDistSq = (eCfg.radius + pCfg.radius) ** 2;

    let invulnTimer = 0;
    let roomCleared = false;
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
      const zoomOut = Math.min(0.28, swordState.kills * 0.008);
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

    add([
      text(`Sword Room ${roomIndex + 1}`, { size: 28 }),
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
      shake(6);

      if (player.hp <= 0) {
        go("gameover");
      }
    }

    function spawnRoomEnemies(count) {
      for (let i = 0; i < count; i++) {
        const spawnPos = vec2(
          rand(leftX + 90, rightX - 90),
          rand(topY + 90, roomCenter.y - 20),
        );
        const enemy = add([
          sprite("bean"),
          color(220, 55, 55),
          pos(spawnPos),
          area({ shape: new Circle(vec2(0), eCfg.radius) }),
          body(),
          rotate(),
          spriteWiggle(2, 8),
          health(eCfg.baseHp + 6 + roomIndex * 10),
          z(-1),
          anchor("center"),
          "enemy",
          {
            knockback: vec2(0),
            speed: eCfg.speed + 18 + roomIndex * 14,
          },
        ]);
        enemy.onDeath(() => {
          const deathPos = enemy.pos.clone();
          destroy(enemy);
          sword.absorbKill(deathPos);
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
        if (!roomCleared && get("enemy").length === 0) {
          roomCleared = true;
          unlockSwordRoomDoor();
        }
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

      enemy.move(kb.slen() > 10000 ? kb : chase.add(kb));
      enemy.knockback = kb.lerp(vec2(0), 8 * dt());

      if (distSq <= contactDistSq) {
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
// ACT 5: BOSS ROOM (GIANT STATIONARY BEAN -> 1-HIT GG)
// ==========================================
scene("bossRoom", ({ swordState = createInitialSwordState() } = {}) => {
  const { player: pCfg } = CONFIG;
  const zoomOut = Math.min(0.28, swordState.kills * 0.008);
  const { roomCenter, botY, getClampedCamPos } = createRoomArena(
    CONFIG.camScale - zoomOut,
  );

  let bossDefeated = false;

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
      radius: 115,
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
    if (bossDefeated) return;

    sword.swing(getAimDir(), (enemy) => {
      if (bossDefeated || enemy !== boss) return;
      bossDefeated = true;

      const bossPos = boss.pos.clone();
      shake(24);
      destroy(bossLabel);
      destroy(boss);

      add([
        text("ONE-SHOTTED!", { size: 54 }),
        color(200, 35, 35),
        pos(bossPos.x, bossPos.y - 20),
        anchor("center"),
        wiggle(1.8),
        z(40),
      ]);

      wait(0.75, () => {
        fadeToBlack(0.85, () => {
          go("gg", { swordState });
        });
      });
    });
  });

  onUpdate(() => {
    sword.updateAim(getAimDir());

    setCamPos(
      getCamPos().lerp(getClampedCamPos(player.pos), CONFIG.camSpeed * dt()),
    );

    if (bossDefeated) return;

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
// GG / VICTORY SCREEN
// ==========================================
scene("gg", ({ swordState = createInitialSwordState() } = {}) => {
  setCursor("none");
  setCamScale(1);
  setCamPos(center());

  const st = swordState.getStats();

  add([
    text("GG!", { size: 96 }),
    color(40, 140, 70),
    pos(width() / 2, height() / 2 - 135),
    anchor("center"),
    wiggle(1.8),
  ]);

  add([
    text("You defeated the Big Bean with THE EVERYTHING SWORD!", {
      size: 30,
    }),
    color(BLACK),
    pos(width() / 2, height() / 2 - 45),
    anchor("center"),
    wiggle(0.8),
  ]);

  add([
    text(
      `Total Kills Absorbed: ${swordState.kills}   |   Final Length: ${Math.round(st.length)}   |   Damage: ${st.damage.toFixed(1)}`,
      { size: 24 },
    ),
    color(80, 70, 60),
    pos(width() / 2, height() / 2 + 12),
    anchor("center"),
    wiggle(0.5),
  ]);

  makeButton({
    label: "Play Again",
    textSize: 30,
    w: 230,
    h: 72,
    position: vec2(width() / 2, height() / 2 + 95),
    baseColor: rgb(165, 240, 180),
    hoverColor: rgb(130, 225, 150),
    onClick: () => go("menu"),
  });

  addPointer();
});

scene("gameover", () => {
  setCursor("none");
  setCamScale(1);
  setCamPos(center());

  add([
    text("Game Over", { size: 64 }),
    color(BLACK),
    pos(width() / 2, height() / 2 - 80),
    anchor("center"),
    wiggle(1.5),
  ]);

  makeButton({
    label: "Retry",
    textSize: 30,
    w: 170,
    h: 65,
    position: vec2(width() / 2, height() / 2 + 30),
    onClick: () => go("dungeon", { roomIndex: 0, hp: CONFIG.player.maxHp }),
  });

  addPointer();
});

go("menu");