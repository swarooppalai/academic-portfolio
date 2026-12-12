/* ═══════════════════════════════════════════════════════════════════════════
   Interactive Pointer-Aligned Micro-Rectangle Vector Field (Hero Section)
   Full-bleed grid restricted to #hero that smoothly orients toward the cursor
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    const canvas = document.getElementById('worldMapCanvas');
    if (!canvas) return;
    const host = canvas.parentElement;
    if (!host) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;

    let screenX = new Float32Array(0);
    let screenY = new Float32Array(0);
    let count = 0;

    let rectHalfLen = 4.4;
    let rectThickness = 2.0;

    // Pointer tracking in host-local coordinates with smooth easing
    let hasPointer = false;
    let targetX = 0;
    let targetY = 0;
    let focusX = 0;
    let focusY = 0;
    let rafId = null;

    function layout() {
        const rect = host.getBoundingClientRect();
        width = Math.max(1, Math.round(rect.width));
        height = Math.max(1, Math.round(rect.height));
        dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const step = width < 640 ? 28 : 34;
        const cols = Math.floor(width / step) + 1;
        const rows = Math.floor(height / step) + 1;
        const offsetX = (width - (cols - 1) * step) * 0.5;
        const offsetY = (height - (rows - 1) * step) * 0.5;

        rectHalfLen = width < 640 ? 3.6 : 4.5;
        rectThickness = width < 640 ? 1.8 : 2.1;

        count = cols * rows;
        screenX = new Float32Array(count);
        screenY = new Float32Array(count);

        let idx = 0;
        for (let r = 0; r < rows; r++) {
            const y = offsetY + r * step;
            for (let c = 0; c < cols; c++) {
                screenX[idx] = offsetX + c * step;
                screenY[idx] = y;
                idx++;
            }
        }

        if (!hasPointer) {
            targetX = width * 0.5;
            targetY = height * 0.48;
            focusX = targetX;
            focusY = targetY;
        }

        draw();
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        const isDark = document.body.classList.contains('dark-mode');
        const baseColor = isDark ? 'rgba(240, 237, 229, 0.16)' : 'rgba(42, 37, 32, 0.20)';
        const accentColor = isDark ? 'rgba(224, 122, 56, 0.72)' : 'rgba(196, 101, 42, 0.62)';
        const influenceR = Math.min(width, height) * 0.28;
        const influenceR2 = hasPointer ? influenceR * influenceR : 0;

        ctx.lineCap = 'butt';
        ctx.lineWidth = rectThickness;

        // Pass 1: Base editorial rectangles across the hero section
        ctx.beginPath();
        ctx.strokeStyle = baseColor;
        for (let i = 0; i < count; i++) {
            const x = screenX[i];
            const y = screenY[i];
            const dx = focusX - x;
            const dy = focusY - y;
            const dist2 = dx * dx + dy * dy;
            if (hasPointer && dist2 < influenceR2) continue;

            const invDist = dist2 > 1e-4 ? 1 / Math.sqrt(dist2) : 0;
            const ux = invDist ? dx * invDist : 1;
            const uy = invDist ? dy * invDist : 0;
            const hx = ux * rectHalfLen;
            const hy = uy * rectHalfLen;

            ctx.moveTo(x - hx, y - hy);
            ctx.lineTo(x + hx, y + hy);
        }
        ctx.stroke();

        // Pass 2: Terracotta-accented rectangles near mouse pointer
        if (hasPointer) {
            ctx.beginPath();
            ctx.strokeStyle = accentColor;
            for (let i = 0; i < count; i++) {
                const x = screenX[i];
                const y = screenY[i];
                const dx = focusX - x;
                const dy = focusY - y;
                const dist2 = dx * dx + dy * dy;
                if (dist2 >= influenceR2) continue;

                const invDist = dist2 > 1e-4 ? 1 / Math.sqrt(dist2) : 0;
                const ux = invDist ? dx * invDist : 1;
                const uy = invDist ? dy * invDist : 0;
                const hx = ux * (rectHalfLen * 1.18);
                const hy = uy * (rectHalfLen * 1.18);

                ctx.moveTo(x - hx, y - hy);
                ctx.lineTo(x + hx, y + hy);
            }
            ctx.stroke();
        }
    }

    function tick() {
        const dx = targetX - focusX;
        const dy = targetY - focusY;
        focusX += dx * 0.18;
        focusY += dy * 0.18;
        draw();

        if (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35) {
            rafId = requestAnimationFrame(tick);
        } else {
            focusX = targetX;
            focusY = targetY;
            draw();
            rafId = null;
        }
    }

    function scheduleTick() {
        if (reducedMotion) {
            focusX = targetX;
            focusY = targetY;
            draw();
            return;
        }
        if (rafId === null) {
            rafId = requestAnimationFrame(tick);
        }
    }

    window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const rect = host.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        hasPointer = true;
        targetX = e.clientX - rect.left;
        targetY = e.clientY - rect.top;
        scheduleTick();
    }, { passive: true });

    window.addEventListener('resize', layout, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(layout).observe(host);
    }

    // Redraw immediately when Dark / Light mode toggles
    const themeObserver = new MutationObserver(() => draw());
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    layout();
})();
