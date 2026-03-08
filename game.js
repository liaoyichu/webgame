const { Engine, Render, Runner, Bodies, Body, Composite, Events, Mouse, MouseConstraint } = Matter;

const engine = Engine.create();
const world = engine.world;

const canvas = document.getElementById('game');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const render = Render.create({
  canvas: canvas,
  engine: engine,
  options: {
    width: canvas.width,
    height: canvas.height,
    wireframes: false,
    background: '#16213e'
  }
});

Engine.run(engine);
Render.run(render);

Events.on(render, 'afterRender', function() {
  const ctx = render.context;
  cars.forEach(function(car) {
    const body = car.body;
    const vertices = body.vertices;
    
    ctx.save();
    ctx.translate(body.position.x, body.position.y);
    ctx.rotate(body.angle);
    
    ctx.fillStyle = car.body.render.fillStyle;
    ctx.beginPath();
    ctx.roundRect(-CAR_WIDTH/2, -CAR_HEIGHT/2, CAR_WIDTH, CAR_HEIGHT, 8);
    ctx.fill();
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.roundRect(-CAR_WIDTH/2 + 10, -CAR_HEIGHT/2 + 8, 15, CAR_HEIGHT - 16, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(CAR_WIDTH/2 - 35, -CAR_HEIGHT/2 + 8, 15, CAR_HEIGHT - 16, 3);
    ctx.fill();
    
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.roundRect(-CAR_WIDTH/2 + 8, -CAR_HEIGHT/2 + 5, 25, 18, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-CAR_WIDTH/2 + 8, CAR_HEIGHT/2 - 23, 25, 18, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(CAR_WIDTH/2 - 33, -CAR_HEIGHT/2 + 5, 25, 18, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(CAR_WIDTH/2 - 33, CAR_HEIGHT/2 - 23, 25, 18, 4);
    ctx.fill();
    
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.rect(-CAR_WIDTH/2 + 5, -CAR_HEIGHT/2 + 12, 3, CAR_HEIGHT - 24);
    ctx.fill();
    ctx.beginPath();
    ctx.rect(CAR_WIDTH/2 - 8, -CAR_HEIGHT/2 + 12, 3, CAR_HEIGHT - 24);
    ctx.fill();
    
    ctx.fillStyle = '#FF0000';
    ctx.beginPath();
    ctx.rect(CAR_WIDTH/2 - 2, -CAR_HEIGHT/2 + 5, 4, 8);
    ctx.fill();
    ctx.beginPath();
    ctx.rect(CAR_WIDTH/2 - 2, CAR_HEIGHT/2 - 13, 4, 8);
    ctx.fill();
    
    ctx.fillStyle = '#FFF';
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.rect(CAR_WIDTH/2 + 1, -CAR_HEIGHT/2 + 5, 30, 8);
    ctx.fill();
    ctx.beginPath();
    ctx.rect(CAR_WIDTH/2 + 1, CAR_HEIGHT/2 - 13, 30, 8);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    if (car.isPlayer) {
      ctx.fillStyle = 'rgba(255, 215, 0, 0.8)';
      ctx.beginPath();
      ctx.arc(0, CAR_HEIGHT/2 + 15, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  });
});

let audioContext = null;
let audioInitialized = false;

function initAudio() {
  if (audioInitialized) {
    // 已初始化，尝试恢复音频
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume().then(() => {
        console.log('AudioContext resumed');
      }).catch(e => {
        console.warn('AudioContext resume failed:', e);
      });
    }
    return;
  }
  
  try {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    // 确保音频上下文在移动端也能启动
    if (audioContext.state === 'suspended') {
      audioContext.resume().then(() => {
        console.log('AudioContext resumed');
      }).catch(e => {
        console.error('AudioContext resume failed:', e);
      });
    }
    
    // 创建一个短静音来激活音频系统
    try {
      const silence = audioContext.createOscillator();
      const gain = audioContext.createGain();
      silence.connect(gain);
      gain.connect(audioContext.destination);
      gain.gain.setValueAtTime(0, audioContext.currentTime);
      silence.start(audioContext.currentTime);
      silence.stop(audioContext.currentTime + 0.1);
    } catch (e) {
      console.warn('Silence play failed:', e);
    }
    
    audioInitialized = true;
    console.log('Audio initialized successfully');
    
    // 启动定期检查
    startAudioWatchdog();
    
    // 监听音频上下文状态变化
    if (audioContext.addEventListener) {
      audioContext.addEventListener('statechange', () => {
        updateAudioStatus();
      });
    }
    
    updateAudioStatus();
    
    const overlay = document.getElementById('audio-overlay');
    if (overlay) {
      overlay.style.opacity = '0';
      setTimeout(() => {
        overlay.style.display = 'none';
      }, 300);
    }
  } catch (e) {
    console.error('Audio init failed:', e);
  }
}

// 定期检查和恢复音频
let audioWatchdogInterval = null;

function startAudioWatchdog() {
  if (audioWatchdogInterval) return;
  
  audioWatchdogInterval = setInterval(() => {
    if (!audioContext) return;
    
    const state = audioContext.state;
    console.log('AudioContext state:', state);
    
    if (state === 'suspended') {
      console.log('Trying to resume AudioContext...');
      audioContext.resume().then(() => {
        console.log('AudioContext resumed successfully');
        updateAudioStatus();
      }).catch(e => {
        console.warn('AudioContext resume failed:', e);
        updateAudioStatus();
      });
    }
  }, 2000); // 每2秒检查一次
}

function stopAudioWatchdog() {
  if (audioWatchdogInterval) {
    clearInterval(audioWatchdogInterval);
    audioWatchdogInterval = null;
  }
}

// 确保音频在用户交互时可用
function ensureAudioPlaying() {
  if (!audioContext) {
    initAudio();
    return;
  }
  
  if (audioContext.state === 'suspended') {
    audioContext.resume().then(() => {
      console.log('AudioContext resumed on interaction');
    }).catch(e => {
      console.warn('Resume failed:', e);
    });
  }
}

// 多种事件触发音频初始化，确保兼容性
document.addEventListener('click', ensureAudioPlaying);
document.addEventListener('keydown', ensureAudioPlaying);
document.addEventListener('touchstart', ensureAudioPlaying, { passive: true });
document.addEventListener('touchend', ensureAudioPlaying, { passive: true });

// 页面可见性变化时检查音频
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    console.log('Page visible, checking audio...');
    ensureAudioPlaying();
  }
});

// 页面获得焦点时检查音频
window.addEventListener('focus', () => {
  console.log('Window focused, checking audio...');
  ensureAudioPlaying();
});

// 更新音频状态显示
function updateAudioStatus() {
  const audioStatusEl = document.getElementById('audio-status');
  if (!audioStatusEl) return;
  
  if (!audioContext) {
    audioStatusEl.textContent = '🔇 音效未启用';
    audioStatusEl.style.color = '#f39c12';
    audioStatusEl.style.cursor = 'pointer';
    audioStatusEl.onclick = initAudio;
  } else if (audioContext.state === 'running') {
    audioStatusEl.textContent = '🔊 音效已启用';
    audioStatusEl.style.color = '#2ecc71';
    audioStatusEl.style.cursor = 'default';
    audioStatusEl.onclick = null;
  } else if (audioContext.state === 'suspended') {
    audioStatusEl.textContent = '⏸ 音效已暂停';
    audioStatusEl.style.color = '#e67e22';
    audioStatusEl.style.cursor = 'pointer';
    audioStatusEl.onclick = () => {
      ensureAudioPlaying();
      updateAudioStatus();
    };
  } else {
    audioStatusEl.textContent = '❌ 音效异常';
    audioStatusEl.style.color = '#e74c3c';
    audioStatusEl.style.cursor = 'pointer';
    audioStatusEl.onclick = initAudio;
  }
  
  console.log('Audio status updated:', audioContext ? audioContext.state : 'not initialized');
}

const CAR_WIDTH = 80;
const CAR_HEIGHT = 40;
const WALL_THICKNESS = 50;

const walls = [
  Bodies.rectangle(canvas.width / 2, -WALL_THICKNESS / 2, canvas.width, WALL_THICKNESS, { isStatic: true, render: { fillStyle: '#2d3436' } }),
  Bodies.rectangle(canvas.width / 2, canvas.height + WALL_THICKNESS / 2, canvas.width, WALL_THICKNESS, { isStatic: true, render: { fillStyle: '#2d3436' } }),
  Bodies.rectangle(-WALL_THICKNESS / 2, canvas.height / 2, WALL_THICKNESS, canvas.height, { isStatic: true, render: { fillStyle: '#2d3436' } }),
  Bodies.rectangle(canvas.width + WALL_THICKNESS / 2, canvas.height / 2, WALL_THICKNESS, canvas.height, { isStatic: true, render: { fillStyle: '#2d3436' } })
];

Composite.add(world, walls);

const cars = [];

const colors = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c'];

function createCar(x, y, color, isPlayer = false) {
  const carBody = Bodies.rectangle(x, y, CAR_WIDTH, CAR_HEIGHT, {
    chamfer: { radius: 8 },
    friction: 0.9,
    frictionAir: 0.01,
    density: 0.002,
    render: { fillStyle: color }
  });

  const car = {
    body: carBody,
    isPlayer: isPlayer,
    health: 100,
    maxSpeed: 80
  };

  cars.push(car);
  Composite.add(world, carBody);

  return car;
}

const playerCar = createCar(canvas.width / 2, canvas.height / 2, '#e74c3c', true);

function addRandomCar() {
  const x = 100 + Math.random() * (canvas.width - 200);
  const y = 100 + Math.random() * (canvas.height - 200);
  const color = colors[Math.floor(Math.random() * colors.length)];
  createCar(x, y, color);
}

addRandomCar();
addRandomCar();
addRandomCar();

const keys = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
  w: false,
  s: false,
  a: false,
  d: false
};

document.addEventListener('keydown', (e) => {
  if (e.key in keys) keys[e.key] = true;
  
  if (e.key.toLowerCase() === 'r') {
    resetPlayer();
  }
});

document.addEventListener('keyup', (e) => {
  if (e.key in keys) keys[e.key] = false;
});

function setupTouchControls() {
  const touchBtns = document.querySelectorAll('.touch-btn');
  
  touchBtns.forEach(btn => {
    const key = btn.dataset.key;
    
    const handleTouch = (e) => {
      e.preventDefault();
      ensureAudioPlaying(); // 确保音频在交互时可用
      keys[key] = true;
      btn.classList.add('active');
    };
    
    const handleTouchEnd = (e) => {
      e.preventDefault();
      ensureAudioPlaying(); // 交互结束时也检查
      keys[key] = false;
      btn.classList.remove('active');
    };
    
    btn.addEventListener('touchstart', handleTouch, { passive: false });
    btn.addEventListener('touchend', handleTouchEnd);
    btn.addEventListener('touchcancel', handleTouchEnd);
    btn.addEventListener('mousedown', handleTouch);
    btn.addEventListener('mouseup', handleTouchEnd);
    btn.addEventListener('mouseleave', handleTouchEnd);
  });
  
  document.getElementById('touch-reset').addEventListener('click', (e) => {
    ensureAudioPlaying();
    resetPlayer();
  });
  document.getElementById('touch-add-car').addEventListener('click', (e) => {
    ensureAudioPlaying();
    addRandomCar();
  });
}

setupTouchControls();

function resetPlayer() {
  Body.setPosition(playerCar.body, { x: canvas.width / 2, y: canvas.height / 2 });
  Body.setVelocity(playerCar.body, { x: 0, y: 0 });
  Body.setAngularVelocity(playerCar.body, 0);
  Body.setAngle(playerCar.body, 0);
  playerCar.health = 100;
  stopEngineSound();
}

Events.on(engine, 'beforeUpdate', () => {
  const car = playerCar.body;
  
  const accelerate = keys.ArrowUp || keys.w;
  const brake = keys.ArrowDown || keys.s;
  const turnLeft = keys.ArrowLeft || keys.a;
  const turnRight = keys.ArrowRight || keys.d;

  if (accelerate) {
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume();
    }
    startEngineSound();
    
    const force = 0.012;
    Body.applyForce(car, car.position, {
      x: Math.cos(car.angle) * force,
      y: Math.sin(car.angle) * force
    });
  }

  if (brake) {
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume();
    }
    
    const velocity = car.speed;
    if (velocity > 0.1) {
      playBrakeSound();
      const brakeForce = 0.002;
      Body.applyForce(car, car.position, {
        x: -Math.cos(car.angle) * brakeForce * velocity,
        y: -Math.sin(car.angle) * brakeForce * velocity
      });
    }
  }

  const speed = Math.sqrt(car.velocity.x ** 2 + car.velocity.y ** 2);
  updateEngineSound(speed);
  
  if (speed < 0.5 && engineRunning) {
    stopEngineSound();
  }
  
  if (speed > 0.5) {
    const torque = 0.006 * speed;
    if (turnLeft) {
      Body.setAngularVelocity(car, car.angularVelocity - torque);
    }
    if (turnRight) {
      Body.setAngularVelocity(car, car.angularVelocity + torque);
    }
  }

  Body.setAngularVelocity(car, car.angularVelocity * 0.97);

  const maxSpeedCar = playerCar.maxSpeed;
  if (speed > maxSpeedCar) {
    const scale = maxSpeedCar / speed;
    Body.setVelocity(car, {
      x: car.velocity.x * scale,
      y: car.velocity.y * scale
    });
  }
});

function playCrashSound(intensity) {
  if (!audioContext) return;
  
  // 尝试确保音频上下文处于运行状态
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(e => console.warn('Audio resume failed:', e));
  }
  
  try {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(150, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(80, audioContext.currentTime + 0.4);
    
    const volume = Math.min(intensity / 30, 0.8);
    gainNode.gain.setValueAtTime(volume * 0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.4);
  } catch (e) {
    console.warn('Crash sound failed:', e);
  }
}

let engineOscillator = null;
let engineGainNode = null;
let engineRunning = false;

function startEngineSound() {
  if (!audioContext || engineRunning) return;
  
  // 尝试确保音频上下文处于运行状态
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(e => console.warn('Audio resume failed:', e));
  }
  
  try {
    engineOscillator = audioContext.createOscillator();
    engineGainNode = audioContext.createGain();
    
    engineOscillator.connect(engineGainNode);
    engineGainNode.connect(audioContext.destination);
    
    engineOscillator.type = 'sawtooth';
    engineOscillator.frequency.setValueAtTime(40, audioContext.currentTime);
    
    engineGainNode.gain.setValueAtTime(0.015, audioContext.currentTime);
    
    engineOscillator.start();
    engineRunning = true;
  } catch (e) {
    console.warn('Engine sound start failed:', e);
    engineRunning = false;
  }
}

function stopEngineSound() {
  if (!engineRunning) return;
  
  engineOscillator.stop();
  engineRunning = false;
}

function updateEngineSound(speed) {
  if (!audioContext || !engineRunning) return;
  
  // 尝试确保音频上下文处于运行状态
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(e => console.warn('Audio resume failed:', e));
  }
  
  try {
    const frequency = 40 + speed * 15;
    engineOscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    
    const volume = Math.min(speed * 0.008, 0.08);
    engineGainNode.gain.setValueAtTime(volume, audioContext.currentTime);
  } catch (e) {
    console.warn('Engine sound update failed:', e);
  }
}

function playBrakeSound() {
  if (!audioContext) return;
  
  // 尝试确保音频上下文处于运行状态
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(e => console.warn('Audio resume failed:', e));
  }
  
  try {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(80, audioContext.currentTime + 0.15);
    
    gainNode.gain.setValueAtTime(0.08, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.15);
  } catch (e) {
    console.warn('Brake sound failed:', e);
  }
}

Events.on(engine, 'collisionStart', (event) => {
  event.pairs.forEach((pair) => {
    const collisionSpeed = pair.collision.depth * 10;
    
    playCrashSound(collisionSpeed);
    
    cars.forEach((car) => {
      if (car.body === pair.bodyA || car.body === pair.bodyB) {
        car.health = Math.max(0, car.health - 5);
        
        if (car.body.render.fillStyle !== '#666666') {
          if (car.health < 30) {
            car.body.render.fillStyle = '#666666';
          } else if (car.health < 60) {
            car.body.render.fillStyle = '#888888';
          }
        }
      }
    });
  });
});

function updateUI() {
  const speed = Math.sqrt(
    playerCar.body.velocity.x ** 2 + 
    playerCar.body.velocity.y ** 2
  );
  const speedKmh = Math.round(speed * 20);
  document.getElementById('player-speed').textContent = `速度: ${speedKmh} km/h`;
  document.getElementById('player-health').textContent = `生命值: ${Math.round(playerCar.health)}%`;
  
  const healthColor = playerCar.health > 60 ? '#2ecc71' : playerCar.health > 30 ? '#f39c12' : '#e74c3c';
  document.getElementById('player-health').style.color = healthColor;
}

setInterval(updateUI, 100);

document.getElementById('add-car').addEventListener('click', addRandomCar);

document.getElementById('reset').addEventListener('click', () => {
  cars.forEach((car) => Composite.remove(world, car.body));
  cars.length = 0;
  const newPlayerCar = createCar(canvas.width / 2, canvas.height / 2, '#e74c3c', true);
  playerCar.body = newPlayerCar.body;
  playerCar.health = 100;
  addRandomCar();
  addRandomCar();
  addRandomCar();
  resetPlayer();
});

window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  render.options.width = canvas.width;
  render.options.height = canvas.height;
  
  Body.setPosition(walls[0], { x: canvas.width / 2, y: -WALL_THICKNESS / 2 });
  Body.setPosition(walls[1], { x: canvas.width / 2, y: canvas.height + WALL_THICKNESS / 2 });
  Body.setPosition(walls[2], { x: -WALL_THICKNESS / 2, y: canvas.height / 2 });
  Body.setPosition(walls[3], { x: canvas.width + WALL_THICKNESS / 2, y: canvas.height / 2 });
});