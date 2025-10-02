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

    this.ball = new Ball();
    this.board1 = new Board({ x: 200, y: 30 }, ".b1"); // AI
    this.board2 = new Board({ x: 200, y: 455 }, ".b2"); // Player

    this.initControls();
    this.initDifficulty();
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
      this.startGame();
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

  startGame() {
    this.score = 0;
    this.ball.init();
    document.querySelector(".start").style.display = "none";
    document.querySelector(".difficulty-selector").style.display = "none";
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

      // 遊戲結束判定
      if (this.ball.position.y <= 0) {
        this.endGame("🎉 你贏了！");
      }
      if (this.ball.position.y >= 500 - this.ball.size.height) {
        this.endGame("😢 你輸了！");
      }

      this.board1.update();
      this.board2.update();
      this.ball.update();

      document.querySelector(".grade").textContent = this.score;
    }, 1000 / 60); // 60 FPS
  }

  endGame(result) {
    clearInterval(this.timer);
    document.querySelector(".info").style.display = "flex";
    document.querySelector(".start").style.display = "block";
    document.querySelector(".difficulty-selector").style.display = "flex";
    document.querySelector(".controls").style.display = "block";
    document.querySelector(".infoText").innerHTML =
      result + "<br>分數: " + this.score;
  }
}

const game = new Game();
