// spark.js
function createSparkEffect(element, options = {}) {
  const {
    sparkColor = "#fff",
    sparkSize = 8,
    sparkRadius = 20,
    sparkCount = 8,
    duration = 400,
  } = options;

  element.addEventListener("click", (e) => {
    const rect = element.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const canvas = document.createElement("canvas");
    canvas.width = rect.width;
    canvas.height = rect.height;
    canvas.style.position = "absolute";
    canvas.style.left = 0;
    canvas.style.top = 0;
    canvas.style.pointerEvents = "none";
    element.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    const sparks = Array.from({ length: sparkCount }, (_, i) => ({
      angle: (2 * Math.PI * i) / sparkCount,
      startTime: performance.now(),
    }));

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const now = performance.now();

      sparks.forEach((spark) => {
        const elapsed = now - spark.startTime;
        if (elapsed > duration) return;

        const progress = elapsed / duration;
        const distance = sparkRadius * progress;
        const x1 = x + distance * Math.cos(spark.angle);
        const y1 = y + distance * Math.sin(spark.angle);

        ctx.beginPath();
        ctx.arc(x1, y1, sparkSize * (1 - progress), 0, 2 * Math.PI);
        ctx.fillStyle = sparkColor;
        ctx.fill();
      });

      if (sparks.some((s) => performance.now() - s.startTime < duration)) {
        requestAnimationFrame(animate);
      } else {
        element.removeChild(canvas);
      }
    }

    animate();
  });
}

// Apply spark to subject buttons
document.addEventListener("DOMContentLoaded", () => {
  const subjectButtons = document.querySelectorAll(".subject");
  subjectButtons.forEach((btn, i) => {
    createSparkEffect(btn, {
      sparkColor: ["#ffdd57", "#00e5ff", "#ff4081", "#4caf50", "#ff9100"][i % 5],
      sparkCount: 10,
      sparkRadius: 35,
      sparkSize: 12,
    });
  });
});
