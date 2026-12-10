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
      wiggle(),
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
  player: {
    speed: 255,
    maxHp: 100,
    radius: 26,
    invulnDuration: 0.6,
  },
  enemy: {
    speed: 110,
    ambushSpeed: 280, // Slightly faster than player (255) so you can't run forever
    baseHp: 8,
    radius: 24,
    contactDamage: 15,
  },
};

// Shared room builder for dungeon, pedestal, and ambush rooms
function createRoomArena() {
  const { room: rCfg, camScale } = CONFIG;
  const roomCenter = center();
  const halfW = rCfg.w / 2;
  const halfH = rCfg.h / 2;
  const leftX = roomCenter.x - halfW;
  const rightX = roomCenter.x + halfW;
  const topY = roomCenter.y - halfH;
  const botY = roomCenter.y + halfH;

  setCamScale(camScale);

  // Floor
  add([
    rect(rCfg.w, rCfg.h, { radius: 8 }),
    pos(roomCenter),
    anchor("center"),
    color(250, 245, 235),
    outline(4, rgb(40, 35, 30)),
    z(-10),
  ]);

  // Subtle floor stones
  for (let i = 0; i < 24; i++) {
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

  addWall(roomCenter.x, topY, rCfg.w + rCfg.wallThick, rCfg.wallThick);
  addWall(roomCenter.x, botY, rCfg.w + rCfg.wallThick, rCfg.wallThick);
  addWall(leftX, roomCenter.y, rCfg.wallThick, rCfg.h);
  addWall(rightX, roomCenter.y, rCfg.wallThick, rCfg.h);

  function getClampedCamPos(targetPos) {
    const viewHalfW = width() / (2 * camScale);
    const viewHalfH = height() / (2 * camScale);
    const outerPad = rCfg.wallThick / 2;

    const minX = leftX - outerPad + viewHalfW;
    const maxX = rightX + outerPad - viewHalfW;
    const minY = topY - outerPad + viewHalfH;
    const maxY = botY + outerPad - viewHalfH;

    return vec2(
      minX > maxX ? roomCenter.x : clamp(targetPos.x, minX, maxX),
      minY > maxY ? roomCenter.y : clamp(targetPos.y, minY, maxY),
    );
  }

  return { roomCenter, leftX, rightX, topY, botY, getClampedCamPos };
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

// Enemy counts for Act 1 rooms
const ROOM_WAVES = [4, 7];

scene("menu", () => {
  setCursor("none");

  add([
    text("THE EVERYTHING SWORD", { size: 58 }),
    color(BLACK),
    pos(width() / 2, height() / 2 - 110),
    anchor("center"),
    wiggle(1.4),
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

scene("dungeon", ({ roomIndex = 0, hp = CONFIG.player.maxHp } = {}) => {
  const { player: pCfg, enemy: eCfg } = CONFIG;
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
  let paused = false;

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

    // Holster for 0.75s, swap weapon at midpoint, then draw for 0.75s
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

  // --- COMBAT HELPERS ---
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

  // --- ENEMY SPAWNING & ROOM CLEAR POPUP ---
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
      go("dungeon", { roomIndex: nextRoom, hp: player.hp });
    } else {
      go("pedestalRoom");
    }
  }

  function openRoomClearModal() {
    paused = true;
    if (swapBanner && swapBanner.exists()) destroy(swapBanner);

    add([
      rect(width(), height()),
      color(0, 0, 0),
      opacity(0.45),
      fixed(),
      z(80),
    ]);

    add([
      rect(420, 230, { radius: 8 }),
      pos(width() / 2, height() / 2),
      anchor("center"),
      color(250, 245, 235),
      outline(4, BLACK),
      rotate(),
      spriteWiggle(0.3, 8),
      fixed(),
      z(81),
    ]);

    add([
      text("ROOM CLEARED!", { size: 42 }),
      color(40, 140, 70),
      pos(width() / 2, height() / 2 - 48),
      anchor("center"),
      fixed(),
      z(82),
      wiggle(1.1),
    ]);

    makeButton({
      label: "Next Room ->",
      textSize: 28,
      w: 220,
      h: 68,
      position: vec2(width() / 2, height() / 2 + 38),
      baseColor: rgb(165, 240, 180),
      hoverColor: rgb(130, 225, 150),
      extra: [fixed(), z(82)],
      onClick: () => advanceToNextRoom(),
    });
  }

  function checkRoomCleared() {
    wait(0.25, () => {
      if (!roomCleared && get("enemy").length === 0) {
        roomCleared = true;
        openRoomClearModal();
      }
    });
  }

  // --- HUD ---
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
    text(`Room ${roomIndex + 1}`, { size: 30 }),
    color(BLACK),
    pos(width() - 74, 18),
    anchor("topright"),
    fixed(),
    z(50),
    wiggle(0.5),
  ]);

  const exitBtn = makeButton({
    w: 44,
    h: 44,
    position: vec2(width() - 34, 34),
    baseColor: rgb(182, 18, 18),
    hoverColor: rgb(255, 115, 115),
    hoverScale: 1.08,
    wiggleArgs: [0.2, 10],
    extra: [fixed(), z(50)],
    onClick: () => go("menu"),
  });

  // --- PLAYER & HELD WEAPON RIG ---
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
    if (paused || swapping) return;
    if (!exitBtn.isHovering() && !firewaiting) {
      performCycleAttack();
    }
  });

  onUpdate("enemy", (enemy) => {
    if (paused) return;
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
    if (paused) return;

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
  });
});

// ==========================================
// ACT 2: ROOM 3 - THE PEDESTAL ("THE ONLY WEAPON")
// ==========================================
scene("pedestalRoom", () => {
  const { player: pCfg } = CONFIG;
  const { roomCenter, botY, getClampedCamPos } = createRoomArena();
  let grabbed = false;

  // Red pedestal in center of room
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

  // Tiny sword hilt sitting on the red pedestal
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

  // Floating sign above pedestal
  add([
    text('"THE ONLY WEAPON"', { size: 34 }),
    color(BLACK),
    pos(roomCenter.x, roomCenter.y - 145),
    anchor("center"),
    wiggle(1.0),
  ]);

  add([
    text("Room 3", { size: 30 }),
    color(BLACK),
    pos(width() - 74, 18),
    anchor("topright"),
    fixed(),
    z(50),
    wiggle(0.5),
  ]);

  const exitBtn = makeButton({
    w: 44,
    h: 44,
    position: vec2(width() - 34, 34),
    baseColor: rgb(182, 18, 18),
    hoverColor: rgb(255, 115, 115),
    hoverScale: 1.08,
    wiggleArgs: [0.2, 10],
    extra: [fixed(), z(50)],
    onClick: () => go("menu"),
  });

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
        go("ambushRoom");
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
    text("Room 4", { size: 30 }),
    color(BLACK),
    pos(width() - 74, 18),
    anchor("topright"),
    fixed(),
    z(50),
    wiggle(0.5),
  ]);

  const exitBtn = makeButton({
    w: 44,
    h: 44,
    position: vec2(width() - 34, 34),
    baseColor: rgb(182, 18, 18),
    hoverColor: rgb(255, 115, 115),
    hoverScale: 1.08,
    wiggleArgs: [0.2, 10],
    extra: [fixed(), z(50)],
    onClick: () => go("menu"),
  });

  // Player enters with NO weapon rig
  const player = add([
    sprite("bean"),
    pos(roomCenter.x, botY - 120),
    area({ shape: new Circle(vec2(0), pCfg.radius) }),
    body(),
    anchor("center"),
    "player",
  ]);

  setCamPos(getClampedCamPos(player.pos));

  // Spawn ambush enemies slightly faster than the player so they eventually catch up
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

  // Clicking does nothing except show confusion
  onMousePress("left", () => {
    if (caught || exitBtn.isHovering()) return;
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

    // One-shot on touch -> trigger fake-out death into bag cutscene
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
// ACT 3 STUB: BAG CUTSCENE
// ==========================================
scene("bagCutscene", () => {
  setCursor("none");

  add([
    text("ACT 3: BAG CUTSCENE STUB", { size: 42 }),
    color(BLACK),
    pos(width() / 2, height() / 2 - 60),
    anchor("center"),
    wiggle(1.2),
  ]);

  add([
    text("Hilt consumes weapons -> Everything Sword next!", { size: 26 }),
    color(80, 70, 60),
    pos(width() / 2, height() / 2),
    anchor("center"),
    wiggle(0.6),
  ]);

  makeButton({
    label: "Back to Menu",
    textSize: 24,
    w: 200,
    h: 60,
    position: vec2(width() / 2, height() / 2 + 80),
    onClick: () => go("menu"),
  });

  addPointer();
});

scene("gameover", () => {
  setCursor("none");

  add([
    text("Game Over", { size: 64 }),
    color(BLACK),
    pos(width() / 2, height() / 2 - 80),
    anchor("center"),
    wiggle(1.5),
  ]);

  makeButton({
    label: "Retry??",
    textSize: 30,
    w: 170,
    h: 65,
    position: vec2(width() / 2, height() / 2 + 30),
    onClick: () => go("dungeon", { roomIndex: 0, hp: CONFIG.player.maxHp }),
  });

  addPointer();
});

go("menu");