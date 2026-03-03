/**
 * projects.js — Structured project data.
 * IDs must exactly match `ProjectMeshes` in Experience.jsx.
 */
export const projects = [
  {
    id:          'echo-vision',
    title:       'Echo-Vision AV System',
    description: 'Multi-modal audio-visual ANPR system for smart traffic management. Detects emergency vehicles via siren analysis and video intelligence, logs FtY violations, and drives a real-time React dashboard.',
    tech:        ['Python', 'OpenCV', 'SQLite', 'React', 'NumPy'],
    link:        'https://github.com/profile/echo-vision',
    accent:      '#6366f1',
  },
  {
    id:          'webgl-dashboard',
    title:       'Interactive WebGL Dashboard',
    description: 'An immersive 3D presentation layer for complex AI-driven metrics. Custom shader pipelines and optimised draw-call batching for sustained 60fps on mid-range hardware.',
    tech:        ['Three.js', 'React Three Fiber', 'GSAP', 'GLSL'],
    link:        'https://demo.example.com',
    accent:      '#ec4899',
  },
  {
    id:          'responsive-ui',
    title:       'Design System & Component Library',
    description: 'A production-ready, token-driven UI component library built without heavyweight CSS frameworks — pure Vanilla CSS + React, with full dark-mode, accessibility compliance, and Storybook docs.',
    tech:        ['Vanilla CSS', 'React', 'Storybook', 'a11y'],
    link:        'https://components.example.com',
    accent:      '#06b6d4',
  },
];
