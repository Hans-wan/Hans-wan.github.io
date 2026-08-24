// 两个页面共用的轻量 UI 行为：滚动渐入 / 进度条 / 年份

export function initReveal() {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.15 }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
}

export function initProgress() {
  const progress = document.querySelector(".progress");
  if (!progress) return;
  const doc = document.documentElement;
  window.addEventListener(
    "scroll",
    () => {
      const max = doc.scrollHeight - doc.clientHeight;
      progress.style.transform = `scaleX(${max > 0 ? doc.scrollTop / max : 0})`;
    },
    { passive: true }
  );
}

export function initYear() {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
}
