class GameObject {
  constructor(position, size, element) {
    this.el = element;
    this.position = { ...position };
    this.size = { ...size };
    this.updateCSS();
  }

  updateCSS() {
    this.el.style.left = this.position.x + "px";
    this.el.style.top = this.position.y + "px";
    this.el.style.width = this.size.width + "px";
    this.el.style.height = this.size.height + "px";
  }

  // 改進的碰撞檢測 - 檢測矩形重疊
  collidesWith(other) {
    return (
      this.position.x < other.position.x + other.size.width &&
      this.position.x + this.size.width > other.position.x &&
      this.position.y < other.position.y + other.size.height &&
      this.position.y + this.size.height > other.position.y
    );
  }
}

class Ball extends GameObject {
  constructor() {
    const size = { width: 15, height: 15 };
    const position = { x: 242.5, y: 242.5 };
    super(position, size, document.querySelector(".ball"));
    this.velocity = { x: 0, y: 0 };
    this.maxSpeed = 12;
  }

  init() {
    this.position = { x: 242.5, y: 242.5 };
    const speed = 5;
    const angle = (Math.random() * Math.PI) / 2 + Math.PI / 4; // 45-135度
    const direction = Math.random() > 0.5 ? 1 : -1;
    this.velocity = {
      x: speed * Math.cos(angle) * direction,
      y: speed * Math.sin(angle) * (Math.random() > 0.5 ? 1 : -1),
    };
    this.updateCSS();
  }

  update() {
    this.position.x += this.velocity.x;
    this.position.y += this.velocity.y;

    // 左右邊界反彈
    if (this.position.x <= 0 || this.position.x + this.size.width >= 500) {
      this.velocity.x = -this.velocity.x;
      this.position.x = Math.max(
        0,
        Math.min(this.position.x, 500 - this.size.width)
      );
    }

    this.updateCSS();
  }

  bounceOffBoard(board, isPlayer) {
    // 防止球穿透
    if (this.velocity.y > 0) {
      this.position.y = board.position.y - this.size.height;
    } else {
      this.position.y = board.position.y + board.size.height;
    }

    // 反轉 Y 方向
    this.velocity.y = -this.velocity.y;

    // 根據擊球位置調整角度
    const boardCenter = board.position.x + board.size.width / 2;
    const ballCenter = this.position.x + this.size.width / 2;
    const hitOffset = (ballCenter - boardCenter) / (board.size.width / 2);

    // 增加水平速度變化,讓遊戲更有策略性
    this.velocity.x += hitOffset * 2;

    // 限制最大速度
    const speed = Math.sqrt(this.velocity.x ** 2 + this.velocity.y ** 2);
    if (speed > this.maxSpeed) {
      this.velocity.x = (this.velocity.x / speed) * this.maxSpeed;
      this.velocity.y = (this.velocity.y / speed) * this.maxSpeed;
    }

    // 只有玩家擊球才加速
    if (isPlayer) {
      this.velocity.x *= 1.05;
      this.velocity.y *= 1.05;
    }
  }
}

class Board extends GameObject {
  constructor(position, selector) {
    const size = { width: 100, height: 15 };
    super(position, size, document.querySelector(selector));
  }

  update() {
    this.position.x = Math.max(
      0,
      Math.min(this.position.x, 500 - this.size.width)
    );
    this.updateCSS();
  }
}

class Game {
  constructor() {
    this.timer = null;
    this.score = 0;
    this.controls = {};
    this.difficulty = "medium";
    this.difficulties = {
      easy: { speed: 5, reaction: 0.3 },
      medium: { speed: 8, reaction: 0.5 },
      hard: { speed: 11, reaction: 0.8 },
    };

    this.matchFormat = "bo3";
    this.formats = {
      bo3: { winsNeeded: 2 },
      bo5: { winsNeeded: 3 },
    };
    this.roundWins = { player: 0, cpu: 0 };
    this.round = 1;
    this.state = "idle"; // idle | round-transition | match-over

    this.ball = new Ball();
    this.board1 = new Board({ x: 200, y: 30 }, ".b1"); // AI
    this.board2 = new Board({ x: 200, y: 455 }, ".b2"); // Player

    this.initControls();
    this.initDifficulty();
    this.initMatchFormat();
  }

  initControls() {
    window.addEventListener("keydown", (e) => {
      this.controls[e.key] = true;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.controls[e.key] = false;
    });

    document.querySelector(".start").addEventListener("click", () => {
      if (this.state === "idle") {
        this.startMatch();
      } else if (this.state === "round-transition") {
        this.beginRound();
      } else if (this.state === "match-over") {
        this.resetToIdle();
      }
    });
  }

  initDifficulty() {
    document.querySelectorAll(".difficulty-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        document
          .querySelectorAll(".difficulty-btn")
          .forEach((b) => b.classList.remove("active"));
        e.target.classList.add("active");
        this.difficulty = e.target.dataset.level;
        document.querySelector(".difficulty").textContent =
          "難度: " + e.target.textContent;
      });
    });
  }

  initMatchFormat() {
    document.querySelectorAll(".format-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        document
          .querySelectorAll(".format-btn")
          .forEach((b) => b.classList.remove("active"));
        e.target.classList.add("active");
        this.matchFormat = e.target.dataset.format;
      });
    });
  }

  startMatch() {
    this.roundWins = { player: 0, cpu: 0 };
    this.round = 1;
    document.querySelector(".scoreboard").style.display = "flex";
    this.updateScoreboard();
    this.beginRound();
  }

  beginRound() {
    this.state = "playing";
    this.score = 0;
    this.ball.init();
    this.board1.position.x = 200;
    this.board2.position.x = 200;
    document.querySelector(".start").style.display = "none";
    document.querySelector(".difficulty-selector").style.display = "none";
    document.querySelector(".format-selector").style.display = "none";
    document.querySelector(".controls").style.display = "none";

    let countdown = 3;
    const countInterval = setInterval(() => {
      document.querySelector(".infoText").textContent = countdown;
      countdown--;
      if (countdown < 0) {
        clearInterval(countInterval);
        document.querySelector(".info").style.display = "none";
        this.startGameLoop();
      }
    }, 1000);
  }

  startGameLoop() {
    this.timer = setInterval(() => {
      // 玩家控制
      if (this.controls["ArrowLeft"]) {
        this.board2.position.x -= 10;
      }
      if (this.controls["ArrowRight"]) {
        this.board2.position.x += 10;
      }

      // AI 控制 - 改進的 AI 邏輯
      const aiConfig = this.difficulties[this.difficulty];
      const ballCenter = this.ball.position.x + this.ball.size.width / 2;
      const boardCenter = this.board1.position.x + this.board1.size.width / 2;
      const diff = ballCenter - boardCenter;

      // AI 只在球朝向它時才移動,增加反應延遲
      if (this.ball.velocity.y < 0 && Math.abs(diff) > 5) {
        // 根據難度調整速度和反應
        if (Math.random() < aiConfig.reaction) {
          this.board1.position.x += Math.sign(diff) * aiConfig.speed;
        }
      }

      // 碰撞檢測
      if (this.ball.collidesWith(this.board1)) {
        this.ball.bounceOffBoard(this.board1, false);
      }
      if (this.ball.collidesWith(this.board2)) {
        this.ball.bounceOffBoard(this.board2, true);
        this.score += 10;
      }

      // 回合結束判定
      if (this.ball.position.y <= 0) {
        this.endRound(true);
        return;
      }
      if (this.ball.position.y >= 500 - this.ball.size.height) {
        this.endRound(false);
        return;
      }

      this.board1.update();
      this.board2.update();
      this.ball.update();

      document.querySelector(".grade").textContent = this.score;
    }, 1000 / 60); // 60 FPS
  }

  endRound(playerWon) {
    clearInterval(this.timer);

    if (playerWon) {
      this.roundWins.player++;
    } else {
      this.roundWins.cpu++;
    }
    this.updateScoreboard();

    const winsNeeded = this.formats[this.matchFormat].winsNeeded;
    if (this.roundWins.player >= winsNeeded || this.roundWins.cpu >= winsNeeded) {
      this.endMatch(this.roundWins.player >= winsNeeded);
      return;
    }

    this.round++;
    this.state = "round-transition";
    document.querySelector(".info").style.display = "flex";
    document.querySelector(".start").style.display = "block";
    document.querySelector(".start").textContent = "下一回合";
    document.querySelector(".infoText").innerHTML =
      (playerWon ? "🎉 你贏了這一回合！" : "😢 你輸了這一回合！") +
      `<br>YOU ${this.roundWins.player} : ${this.roundWins.cpu} CPU`;
  }

  endMatch(playerWonMatch) {
    this.state = "match-over";
    document.querySelector(".info").style.display = "flex";
    document.querySelector(".start").style.display = "block";
    document.querySelector(".start").textContent = "重新開始";
    document.querySelector(".controls").style.display = "block";
    document.querySelector(".infoText").innerHTML =
      (playerWonMatch ? "🏆 恭喜你贏得整場比賽！" : "💔 你輸掉了整場比賽") +
      `<br>YOU ${this.roundWins.player} : ${this.roundWins.cpu} CPU`;
  }

  resetToIdle() {
    this.state = "idle";
    document.querySelector(".start").textContent = "開始遊戲";
    document.querySelector(".difficulty-selector").style.display = "flex";
    document.querySelector(".format-selector").style.display = "flex";
    document.querySelector(".controls").style.display = "block";
    document.querySelector(".scoreboard").style.display = "none";
    document.querySelector(".infoText").textContent = "Puck Game";
  }

  updateScoreboard() {
    document.querySelector(".score-player").textContent =
      "YOU " + this.roundWins.player;
    document.querySelector(".score-cpu").textContent =
      this.roundWins.cpu + " CPU";
    document.querySelector(".score-round-label").textContent =
      "Round " + this.round;
  }
}

const game = new Game();
