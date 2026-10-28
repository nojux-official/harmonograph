<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useHarmonographStore } from '@/stores/harmonograph';
import { sampleHarmonograph, maxRadius } from '@/services/harmonograph';

const store = useHarmonographStore();

const wrapRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const LINE_COLOR = '#7ce7d4';
const AXIS_COLOR = 'rgba(148, 163, 184, 0.30)';

let rafId = 0;
let resizeObserver: ResizeObserver | null = null;

function cancelAnimation() {
    if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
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
}

function scaleFor(): number {
    const canvas = canvasRef.value;
    if (!canvas) return 1;
    const dpr = window.devicePixelRatio || 1;
    const minSide = Math.min(canvas.width / dpr, canvas.height / dpr);
    return (minSide / 2 - 10) / maxRadius(store.params);
}

/** Draws the complete figure in a single stroke. */
function renderFull() {
    cancelAnimation();
    const ctx = prepContext();
    if (!ctx) return;

    const points = sampleHarmonograph(store.params);
    if (points.length < 4) return;

    const dpr = window.devicePixelRatio || 1;
    const cx = canvasRef.value!.width / dpr / 2;
    const cy = canvasRef.value!.height / dpr / 2;
    const scale = scaleFor();

    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) {
        const x = cx + points[i]! * scale;
        const y = cy - points[i + 1]! * scale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();
}

/** Replays the figure segment-by-segment so you can watch it turn (the video's sweep). */
function renderAnimated() {
    cancelAnimation();
    const ctx = prepContext();
    if (!ctx) return;

    const points = sampleHarmonograph(store.params);
    const total = points.length / 2;
    if (total < 2) return;

    const dpr = window.devicePixelRatio || 1;
    const cx = canvasRef.value!.width / dpr / 2;
    const cy = canvasRef.value!.height / dpr / 2;
    const scale = scaleFor();

    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.beginPath();

    const frames = 240;
    const perFrame = Math.max(1, Math.ceil(total / frames));
    let drawn = 0;

    const step = () => {
        const end = Math.min(total, drawn + perFrame);
        for (let i = drawn; i < end; i++) {
            const x = cx + points[i * 2]! * scale;
            const y = cy - points[i * 2 + 1]! * scale;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        drawn = end;
        rafId = drawn < total ? requestAnimationFrame(step) : 0;
    };

    rafId = requestAnimationFrame(step);
}

function render() {
    store.animating ? renderAnimated() : renderFull();
}

onMounted(() => {
    fitCanvas();
    render();

    if (typeof ResizeObserver !== 'undefined' && wrapRef.value) {
        resizeObserver = new ResizeObserver(() => {
            fitCanvas();
            render();
        });
        resizeObserver.observe(wrapRef.value);
    }
});

onBeforeUnmount(() => {
    cancelAnimation();
    resizeObserver?.disconnect();
    resizeObserver = null;
});

watch(() => store.params, render, { deep: true });
watch(() => store.animating, render);
</script>

<template>
    <div ref="wrapRef" class="harmonograph-wrap">
        <canvas ref="canvasRef" class="harmonograph-canvas" aria-label="Harmonograph figure"></canvas>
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

.harmonograph-canvas {
    display: block;
    width: 100%;
    height: 100%;
}
</style>
