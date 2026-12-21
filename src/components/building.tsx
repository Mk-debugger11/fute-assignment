"use client";

import dynamic from "next/dynamic";

// Three.js is large, so it loads after the page and never blocks it.
export const Building = dynamic(() => import("./building-scene"), { ssr: false });
