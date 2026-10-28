<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useHarmonographStore } from '@/stores/harmonograph';
import { sampleHarmonograph, maxRadius } from '@/services/harmonograph';
import type { HarmonographParams } from '@/interfaces/harmonograph';

const props = withDefaults(defineProps<{
    compact?: boolean;
}>(), {
    compact: false
});

const store = useHarmonographStore();

const wrapRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const LINE_COLOR = '#7ce7d4';
const AXIS_COLOR = 'rgba(148, 163, 184, 0.30)';

/** Max total points for the low-density "draft" stroke shown while dragging. */
const DRAFT_MAX_STEPS = 40960;
/** Pause (ms) after the last parameter change before redrawing at full resolution. */
const REFINE_DELAY_MS = 200;

let rafId = 0;
let renderRaf = 0;
let refineTimer: ReturnType<typeof setTimeout> | null = null;
let resizeObserver: ResizeObserver | null = null;
let prerenderTimer: ReturnType<typeof setTimeout> | null = null;
let prerenderRaf = 0;
let fullPoints: Float32Array | null = null;
let fullPointsParams: HarmonographParams | null = null;
let prerenderedFrames: ImageData[] | null = null;
let prerenderedFrameWidth = 0;
let prerenderedFrameHeight = 0;
let prerenderedMaxProgress = 0;

/** Stops any running sweep and drops pending static-render work. */
function cancelAnimation() {
    if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
    }
    if (renderRaf) {
        cancelAnimationFrame(renderRaf);
        renderRaf = 0;
    }
    if (refineTimer !== null) {
        clearTimeout(refineTimer);
        refineTimer = null;
    }
}

function prepContext(): CanvasRenderingContext2D | null {
    const canvas = canvasRef.value;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Scope crosshair.
    ctx.strokeStyle = AXIS_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();

    return ctx;
}

function fitCanvas() {
    const wrap = wrapRef.value;
    const canvas = canvasRef.value;
    if (!wrap || !canvas) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(wrap.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(wrap.clientHeight * dpr));
    prerenderedFrames = null;
    prerenderedMaxProgress = 0;
    store.setPrerenderProgress(0);
}

function scaleFor(): number {
    const canvas = canvasRef.value;
    if (!canvas) return 1;
    const dpr = window.devicePixelRatio || 1;
    const minSide = Math.min(canvas.width / dpr, canvas.height / dpr);
    return (minSide / 2 - 10) / maxRadius(store.params);
}

/**
 * Draft figures sample less densely but are visually identical at display
 * scale — the points were sub-pixel apart anyway — so slider drags stay
 * responsive, and a full-resolution pass follows once the user stops.
 */
function sampleFor(draft: boolean): Float32Array {
    const params = store.params;
    if (!draft) {
        if (fullPoints && fullPointsParams === params) return fullPoints;
        fullPoints = sampleHarmonograph(params);
        fullPointsParams = params;
        return fullPoints;
    }
    const perSecond = Math.max(1, Math.floor(DRAFT_MAX_STEPS / Math.max(1, params.tMax)));
    return sampleHarmonograph({ ...params, stepsPerSecond: Math.min(params.stepsPerSecond, perSecond) });
}

/** Draws an already-sampled figure in a single stroke. */
function drawFigure(points: Float32Array, pointCount = points.length / 2) {
    const ctx = prepContext();
    if (!ctx) return;
    if (points.length < 4) return;

    const dpr = window.devicePixelRatio || 1;
    const cx = canvasRef.value!.width / dpr / 2;
    const cy = canvasRef.value!.height / dpr / 2;
    const scale = scaleFor();

    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const end = Math.min(points.length, Math.max(0, pointCount * 2));
    for (let i = 0; i < end; i += 2) {
        const x = cx + points[i]! * scale;
        const y = cy - points[i + 1]! * scale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();
}

function renderCachedFrame(progress: number): boolean {
    const canvas = canvasRef.value;
    const frames = prerenderedFrames;
    if (!canvas || !frames || !frames.length) return false;
    if (progress > prerenderedMaxProgress + 0.0001) return false;
    if (canvas.width !== prerenderedFrameWidth || canvas.height !== prerenderedFrameHeight) return false;

    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const relativeProgress = prerenderedMaxProgress > 0
        ? progress / prerenderedMaxProgress
        : 0;
    const index = Math.min(frames.length - 1, Math.round(relativeProgress * (frames.length - 1)));
    ctx.putImageData(frames[index]!, 0, 0);
    return true;
}

function renderProgress(progress: number) {
    if (renderCachedFrame(progress)) return;
    const points = fullPoints ?? sampleFor(true);
    drawFigure(points, Math.ceil(points.length / 2 * progress));
}

/** Coalesces static redraws to at most one per animation frame. */
function queueStaticRender(draft: boolean) {
    if (renderRaf) return;
    renderRaf = requestAnimationFrame(() => {
        renderRaf = 0;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
        const points = sampleFor(draft);
        const pointCount = store.traceProgress < 1
            ? Math.ceil(points.length / 2 * store.traceProgress)
            : points.length / 2;
        drawFigure(points, pointCount);
    });
}

/**
 * Parameter change: paint a cheap draft immediately (rAF-coalesced so a burst
 * of slider events costs one draw), then refine to full resolution once the
 * user pauses.
 */
function scheduleParamRender() {
    if (store.animating) {
        renderAnimated(store.animationDirection);
        return;
    }
    if (refineTimer !== null) clearTimeout(refineTimer);
    queueStaticRender(true);
    refineTimer = setTimeout(() => {
        refineTimer = null;
        if (!store.animating) queueStaticRender(false);
    }, REFINE_DELAY_MS);
}

/** Replays the figure segment-by-segment so you can watch it turn (the video's sweep). */
function renderAnimated(direction: 1 | -1 = store.animationDirection) {
    if (renderRaf) {
        cancelAnimationFrame(renderRaf);
        renderRaf = 0;
    }
    if (refineTimer !== null) {
        clearTimeout(refineTimer);
        refineTimer = null;
    }
    cancelAnimation();

    const ctx = prepContext();
    if (!ctx) return;

    // Prepare the full-resolution path before scheduling frames so playback
    // does not spend its first frames sampling points or changing density.
    const points = sampleFor(false);
    const total = points.length / 2;
    const playbackLimit = Math.min(1, store.prerenderProgress);
    const maxDrawn = Math.floor(total * playbackLimit);
    if (total < 2 || maxDrawn < 1) return;

    const dpr = window.devicePixelRatio || 1;
    const cx = canvasRef.value!.width / dpr / 2;
    const cy = canvasRef.value!.height / dpr / 2;
    const scale = scaleFor();

    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.beginPath();

    const frames = 240;
    const perFrame = Math.max(1, Math.ceil(maxDrawn / frames * store.playbackSpeed));
    let drawn = Math.min(maxDrawn, Math.floor(total * store.traceProgress));

    const drawSegment = (count: number) => {
        if (renderCachedFrame(count / total)) return;

        // Reverse playback needs to remove the last segment, so redraw the
        // current prefix instead of extending the existing canvas path.
        if (direction === -1) {
            drawFigure(points, count);
            return;
        }

        for (let i = 0; i < count; i++) {
            const x = cx + points[i * 2]! * scale;
            const y = cy - points[i * 2 + 1]! * scale;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    };

    if (drawn > 0) drawSegment(drawn);
    if ((direction === 1 && drawn >= maxDrawn) || (direction === -1 && drawn <= 0)) return;

    const step = () => {
        drawn = direction === 1
            ? Math.min(maxDrawn, drawn + perFrame)
            : Math.max(0, drawn - perFrame);
        drawSegment(drawn);
        store.setTraceProgress(drawn / total);
        const finished = direction === 1 ? drawn >= maxDrawn : drawn <= 0;
        rafId = finished ? 0 : requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
}

onMounted(() => {
    fitCanvas();
    queueStaticRender(false);

    if (typeof ResizeObserver !== 'undefined' && wrapRef.value) {
        resizeObserver = new ResizeObserver(() => {
            fitCanvas();
            scheduleParamRender();
        });
        resizeObserver.observe(wrapRef.value);
    }
});

onBeforeUnmount(() => {
    cancelAnimation();
    if (prerenderTimer !== null) clearTimeout(prerenderTimer);
    if (prerenderRaf) cancelAnimationFrame(prerenderRaf);
    resizeObserver?.disconnect();
    resizeObserver = null;
});

watch(() => store.params, (params) => {
    prerenderedFrames = null;
    prerenderedMaxProgress = 0;
    store.setPrerenderProgress(0);
    scheduleParamRender();
}, { deep: true });
watch(() => store.traceProgress, (progress) => {
    if (!store.animating) renderProgress(progress);
});
watch(() => store.animating, (on) => {
    if (on) {
        renderAnimated(store.animationDirection);
        return;
    }
    cancelAnimation();
    renderProgress(store.traceProgress);
});
watch(() => store.animationDirection, (direction) => {
    if (store.animating) renderAnimated(direction);
});
watch(() => store.prerendering, (on) => {
    if (!on) {
        if (prerenderTimer !== null) {
            clearTimeout(prerenderTimer);
            prerenderTimer = null;
        }
        if (prerenderRaf) {
            cancelAnimationFrame(prerenderRaf);
            prerenderRaf = 0;
        }
        return;
    }

    // Let the disabled state paint before starting the frame preparation.
    prerenderTimer = setTimeout(() => {
        prerenderTimer = null;
        if (!store.prerendering) return;
        const params = store.params;
        const points = sampleHarmonograph(params);
        const targetProgress = store.traceProgress;
        const frameCount = Math.max(1, Math.ceil(240 * targetProgress));
        const frames: ImageData[] = [];
        let frame = 0;
        fullPoints = points;
        fullPointsParams = params;
        prerenderedFrames = frames;
        prerenderedMaxProgress = 0;

        const prepareFrame = () => {
            if (!store.prerendering) {
                prerenderRaf = 0;
                return;
            }
            const canvas = canvasRef.value;
            if (!canvas) {
                store.finishPrerender();
                return;
            }

            const frameProgress = frameCount === 1
                ? targetProgress
                : targetProgress * frame / (frameCount - 1);
            const pointCount = Math.ceil(points.length / 2 * frameProgress);
            drawFigure(points, pointCount);
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                store.finishPrerender();
                return;
            }
            frames.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
            prerenderedFrameWidth = canvas.width;
            prerenderedFrameHeight = canvas.height;
            prerenderedMaxProgress = frameProgress;
            store.setPrerenderProgress(frameProgress);
            frame += 1;

            if (frame < frameCount) {
                prerenderRaf = requestAnimationFrame(prepareFrame);
                return;
            }

            renderCachedFrame(store.traceProgress);
            store.finishPrerender();
            prerenderRaf = 0;
        };

        prerenderRaf = requestAnimationFrame(prepareFrame);
    }, 0);
});
</script>

<template>
    <div ref="wrapRef" class="harmonograph-wrap" :class="{ 'is-compact': props.compact }">
        <canvas
            ref="canvasRef"
            class="harmonograph-canvas"
            :aria-label="props.compact ? 'Compact harmonograph figure' : 'Harmonograph figure'"
        ></canvas>
    </div>
</template>

<style scoped>
.harmonograph-wrap {
    position: relative;
    height: min(70vh, 640px);
    background: #161d2b;
    border-radius: 6px;
    overflow: hidden;
}

.harmonograph-wrap.is-compact {
    height: 220px;
}

.harmonograph-canvas {
    display: block;
    width: 100%;
    height: 100%;
}
</style>