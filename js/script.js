// Off the Glass
// A padel court where waiting is the only way forward.

const canvas = document.getElementById("court");
const ctx = canvas.getContext("2d");

let score = document.getElementById("score");
let hint = document.getElementById("hint");
let message = document.getElementById("message");
let stats = document.getElementById("stats");
let soundBtn = document.getElementById("soundBtn");
let wrap = document.getElementById("wrap");

let bounceSound = document.getElementById("bounceSound");
let hitSound = document.getElementById("hitSound");
let faultSound = document.getElementById("faultSound");
let pointSound = document.getElementById("pointSound");
let sounds = document.getElementsByTagName("audio");
let soundOn = true;

// one word shows every time the ball comes off the glass
let line1 = ["The", "walls", "are", "part", "of", "the", "court."];
let line2 = ["A", "ball", "that", "gets", "past", "me", "is", "not", "lost."];
let line3 = ["It", "comes", "back", "off", "the", "glass", "if", "I", "let", "it."];
let line4 = ["The", "hardest", "shot", "is", "the", "one", "I", "do", "not", "rush."];

let scores = ["Serve", "Love", "15", "30", "40", "Game"];
let courtColours = ["#2b78c5", "#2b78c5", "#2467ad", "#1c5591", "#154375", "#0f2f55"];

// state 0 = serve, 1 to 4 = the four points, 5 = game
let state = 0;
let words = line1;
let wordCount = 0;
let ready = false;

let wall = 10;
let radius = 14;
let ballX = 200;
let ballY = 220;
let speedX = 0;
let speedY = 0;

let racketX = 0;
let racketY = 0;
let racketOn = false;
let swing = 0;

let rippleX = 0;
let rippleY = 0;
let rippleSize = 100;

// heat goes up when the player rushes and down when they wait
let heat = 0;
let calm = 0;
let totalBounces = 0;
let faults = 0;

// ---------- responsive canvas ----------

window.onload = setSize;
window.onresize = setSize;

function setSize() {
  if (window.innerWidth < 700 && canvas.width != 400) {
    canvas.width = 400;
    canvas.height = 500;
    resetBall();
  } else if (window.innerWidth >= 700 && canvas.width != 800) {
    canvas.width = 800;
    canvas.height = 440;
    resetBall();
  }

  // keep the page narrow and centred on big screens
  if (window.innerWidth > 1000) {
    wrap.style.width = "900px";
    wrap.style.marginLeft = (window.innerWidth - 900) / 2 + "px";
  } else {
    wrap.style.width = "90%";
    wrap.style.marginLeft = "5%";
  }

  if (window.innerWidth < 700) {
    score.style.fontSize = "44px";
    message.style.fontSize = "30px";
    hint.style.fontSize = "13px";
  } else {
    score.style.fontSize = "64px";
    message.style.fontSize = "48px";
    hint.style.fontSize = "16px";
  }
}

function resetBall() {
  if (canvas.width > canvas.height) {
    ballX = canvas.width * 0.25;
    ballY = canvas.height / 2;
  } else {
    ballX = canvas.width / 2;
    ballY = canvas.height * 0.75;
  }
}

// ---------- drawing ----------

function drawCourt() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // floor
  ctx.fillStyle = courtColours[state];
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // white lines
  ctx.strokeStyle = "white";
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (canvas.width > canvas.height) {
    ctx.moveTo(canvas.width * 0.15, wall);
    ctx.lineTo(canvas.width * 0.15, canvas.height - wall);
    ctx.moveTo(canvas.width * 0.85, wall);
    ctx.lineTo(canvas.width * 0.85, canvas.height - wall);
    ctx.moveTo(canvas.width * 0.15, canvas.height / 2);
    ctx.lineTo(canvas.width * 0.85, canvas.height / 2);
  } else {
    ctx.moveTo(wall, canvas.height * 0.15);
    ctx.lineTo(canvas.width - wall, canvas.height * 0.15);
    ctx.moveTo(wall, canvas.height * 0.85);
    ctx.lineTo(canvas.width - wall, canvas.height * 0.85);
    ctx.moveTo(canvas.width / 2, canvas.height * 0.15);
    ctx.lineTo(canvas.width / 2, canvas.height * 0.85);
  }
  ctx.stroke();

  // net
  ctx.strokeStyle = "#0b1a2e";
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (canvas.width > canvas.height) {
    ctx.moveTo(canvas.width / 2, wall);
    ctx.lineTo(canvas.width / 2, canvas.height - wall);
  } else {
    ctx.moveTo(wall, canvas.height / 2);
    ctx.lineTo(canvas.width - wall, canvas.height / 2);
  }
  ctx.stroke();

  // glass walls
  ctx.strokeStyle = "#a9d6ff";
  ctx.lineWidth = wall;
  ctx.strokeRect(wall / 2, wall / 2, canvas.width - wall, canvas.height - wall);
}

function drawRipple() {
  if (rippleSize < 70) {
    let fade = 100 - rippleSize;
    ctx.strokeStyle = "rgb(255 255 255 / " + fade + "%)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(rippleX, rippleY, rippleSize, 0, Math.PI * 2);
    ctx.stroke();
    rippleSize += 2;
  }
}

function drawBall(timestamp) {
  let size = radius;

  // the ball pulses when it is waiting to be hit
  if (state === 0 || state === 5 || ready === true) {
    size = radius + Math.sin(timestamp * 0.005) * 3;
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ballX, ballY, size + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "#d9f23c";
  ctx.beginPath();
  ctx.arc(ballX, ballY, size, 0, Math.PI * 2);
  ctx.fill();
}

function drawRacket() {
  if (racketOn === true) {
    ctx.save();
    ctx.translate(racketX, racketY);
    ctx.rotate(swing * 0.1);

    ctx.strokeStyle = "rgb(255 255 255 / 70%)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgb(255 255 255 / 70%)";
    ctx.fillRect(-4, 24, 8, 26);

    ctx.restore();

    if (swing > 0) {
      swing--;
    }
  }
}

// ---------- animation ----------

function moveBall() {
  ballX += speedX;
  ballY += speedY;

  if (ballX - radius <= wall) {
    ballX = wall + radius;
    speedX *= -1;
    hitGlass();
  }
  if (ballX + radius >= canvas.width - wall) {
    ballX = canvas.width - wall - radius;
    speedX *= -1;
    hitGlass();
  }
  if (ballY - radius <= wall) {
    ballY = wall + radius;
    speedY *= -1;
    hitGlass();
  }
  if (ballY + radius >= canvas.height - wall) {
    ballY = canvas.height - wall - radius;
    speedY *= -1;
    hitGlass();
  }
}

function animate(timestamp) {
  drawCourt();

  if (state >= 1 && state <= 4) {
    moveBall();
  }

  drawRipple();
  drawBall(timestamp);
  drawRacket();

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

// ---------- the rules of the court ----------

function hitGlass() {
  totalBounces++;

  rippleX = ballX;
  rippleY = ballY;
  rippleSize = radius;

  bounceSound.currentTime = 0;
  bounceSound.play();

  // every bounce shows one more word
  if (ready === false) {
    message.innerHTML += words[wordCount] + " ";
    wordCount++;

    if (wordCount === words.length) {
      ready = true;
      speedX *= 0.5;
      speedY *= 0.5;
      message.className = "ready";
      hint.innerHTML = "Now. Hit the ball.";
    }
  }

  // waiting cools the court down again
  calm++;
  if (calm >= 4 && heat > 0) {
    heat--;
    calm = 0;
    speedX *= 0.8;
    speedY *= 0.8;
    showHeat();
  }
}

function showHeat() {
  if (heat === 0) {
    document.body.className = "calm";
  } else if (heat <= 2) {
    document.body.className = "warm";
  } else {
    document.body.className = "hot";
  }

  let rate = 1 + heat * 0.2;
  bounceSound.playbackRate = Math.min(rate, 2);
}

function startPoint() {
  if (state === 1) {
    words = line1;
  } else if (state === 2) {
    words = line2;
  } else if (state === 3) {
    words = line3;
  } else {
    words = line4;
  }

  wordCount = 0;
  ready = false;
  message.innerHTML = "";
  message.className = "";
  stats.innerHTML = "";
  score.innerHTML = scores[state];
  hint.innerHTML = "Wait. Every bounce off the glass shows a word.";

  resetBall();
  speedX = 5 + state * 0.5;
  speedY = 3.5 + state * 0.5;

  if (Math.random() < 0.5) {
    speedY *= -1;
  }

  // a player who has been rushing gets a faster ball
  for (let i = 0; i < heat; i++) {
    speedX *= 1.25;
    speedY *= 1.25;
  }
}

function serve() {
  // sounds are only allowed to start after a click
  for (let i = 0; i < sounds.length; i++) {
    sounds[i].muted = true;
    sounds[i].play();
  }
  setTimeout(unmute, 800);

  heat = 0;
  calm = 0;
  totalBounces = 0;
  faults = 0;
  showHeat();

  state = 1;
  startPoint();
}

function unmute() {
  for (let i = 0; i < sounds.length; i++) {
    sounds[i].muted = !soundOn;
  }
}

function winPoint() {
  hitSound.currentTime = 0;
  hitSound.play();
  pointSound.currentTime = 0;
  pointSound.play();

  score.className = "pop";
  setTimeout(popDone, 300);

  state++;
  if (state === 5) {
    endGame();
  } else {
    startPoint();
  }
}

function popDone() {
  score.className = "";
}

function fault() {
  faults++;
  calm = 0;

  if (heat < 4) {
    heat++;
    speedX *= 1.25;
    speedY *= 1.25;
  }
  showHeat();

  // rushing loses every word that was showing
  wordCount = 0;
  message.innerHTML = "";
  hint.innerHTML = "Too early. The words are gone. Let it come back.";

  faultSound.currentTime = 0;
  faultSound.play();

  canvas.style.transform = "translateX(14px)";
  setTimeout(shakeDone, 150);
}

function shakeDone() {
  canvas.style.transform = "translateX(0px)";
}

function endGame() {
  speedX = 0;
  speedY = 0;
  ready = false;
  resetBall();

  score.innerHTML = scores[state];
  message.className = "ready";
  message.innerHTML = "Wait. Let it come back. Then play.";
  hint.innerHTML = "Tap the ball to play again.";

  stats.innerHTML = `Bounces you waited through: ${totalBounces}. Rushed shots: ${faults}.`;
  stats.innerHTML += "<br>";

  if (faults === 0) {
    stats.innerHTML += "You never rushed. You already play like the walls are there.";
  } else if (faults <= 3) {
    stats.innerHTML += "You rushed, and the ball came back every time anyway.";
  } else {
    stats.innerHTML += "Rushing made the ball faster. Waiting slowed it down.";
  }
}

// ---------- mouse and touch ----------

canvas.addEventListener("mousemove", function (event) {
  const rect = canvas.getBoundingClientRect();
  racketX = (event.clientX - rect.left) * (canvas.width / rect.width);
  racketY = (event.clientY - rect.top) * (canvas.height / rect.height);
  racketOn = true;
});

canvas.addEventListener("click", function (event) {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);

  racketX = x;
  racketY = y;
  racketOn = true;
  swing = 10;

  // did the click land on the ball?
  let reach = 45;
  if (x > ballX - reach && x < ballX + reach && y > ballY - reach && y < ballY + reach) {
    if (state === 0 || state === 5) {
      serve();
    } else if (ready === true) {
      winPoint();
    } else {
      fault();
    }
  } else if (state >= 1 && state <= 4) {
    hint.innerHTML = "Missed. Follow the ball.";
  }
});

soundBtn.addEventListener("click", toggleSound);

function toggleSound() {
  soundOn = !soundOn;
  unmute();

  if (soundOn === true) {
    soundBtn.innerHTML = "Sound: on";
  } else {
    soundBtn.innerHTML = "Sound: off";
  }
}
