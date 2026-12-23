'use client';

import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useMotionPreference } from './MotionPreference';

const SPRING_CONFIG = { stiffness: 260, damping: 24, mass: 0.45 };
const MAX_PUPIL_X = 3.6;
const MAX_PUPIL_Y = 3.2;
const BLINK_INTERVAL_MS = 3000;
const BLINK_DURATION_MS = 220;

export default function FollowMascot({ lookLeft = false, blink = false }: { lookLeft?: boolean; blink?: boolean }) {
  const { reduced } = useMotionPreference();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [autoBlink, setAutoBlink] = useState(false);

  const baseOffset = lookLeft ? -1.5 : 1.5;
  const targetX = useMotionValue(baseOffset);
  const targetY = useMotionValue(0);
  const pupilX = useSpring(targetX, SPRING_CONFIG);
  const pupilY = useSpring(targetY, SPRING_CONFIG);

  useEffect(() => {
    if (reduced) {
      targetX.set(baseOffset);
      targetY.set(0);
      pupilX.jump(baseOffset);
      pupilY.jump(0);
      return;
    }

    targetX.set(baseOffset);

    const handlePointerMove = (e: PointerEvent) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const angle = Math.atan2(dy, dx);
      const distance = Math.min(1, Math.hypot(dx, dy) / 220);

      targetX.set(Math.cos(angle) * distance * MAX_PUPIL_X);
      targetY.set(Math.sin(angle) * distance * MAX_PUPIL_Y);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [reduced, baseOffset, targetX, targetY, pupilX, pupilY]);

  useEffect(() => {
    if (reduced) {
      setAutoBlink(false);
      return;
    }

    let timeoutId: number | undefined;
    const intervalId = window.setInterval(() => {
      setAutoBlink(true);
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        setAutoBlink(false);
      }, BLINK_DURATION_MS);
    }, BLINK_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
    };
  }, [reduced]);

  const isBlinking = !reduced && (blink || autoBlink);

  const blinkTransition = reduced
    ? { duration: 0 }
    : { duration: BLINK_DURATION_MS / 1000, times: [0, 0.45, 1], ease: 'easeInOut' as const };

  return (
    <svg ref={svgRef} className="mascot-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <g>
        <path
          fill="#2d2519"
          d="M51.41,82.21l41.84,4.11c21.16,1.93,24.28-9.94,25.02-17.39,1.13-11.46-8.57-21.44-19.64-28.09-27.57-16.24-46.73,10.44-47.22,41.37Z"
        />
        <path
          fill="#2d2519"
          d="M31.68,34.66c-9.63-2.81-26.65-1.26-29.84,11.2-1.42,5.81,4.14,25.96,41.28,34.71l5.38,1.31c4.8-24.7.12-42.17-16.82-47.23Z"
        />

        {/* Left Eye */}
        <motion.ellipse
          fill="#fff"
          cx="37.35"
          cy="68.76"
          rx="7.58"
          initial={false}
          animate={{ ry: isBlinking ? [7.58, 0.35, 7.58] : 7.58 }}
          transition={blinkTransition}
        />
        <motion.ellipse
          fill="#0c192b"
          cx="37.11"
          cy="70.89"
          rx="2.81"
          style={{ x: pupilX, y: pupilY }}
          initial={false}
          animate={{ ry: isBlinking ? [2.81, 0.15, 2.81] : 2.81 }}
          transition={blinkTransition}
        />

        {/* Right Eye */}
        <motion.ellipse
          fill="#fff"
          cx="68.7"
          cy="73.23"
          rx="7.58"
          initial={false}
          animate={{ ry: isBlinking ? [7.58, 0.35, 7.58] : 7.58 }}
          transition={blinkTransition}
        />
        <motion.ellipse
          fill="#0c192b"
          cx="67.46"
          cy="75.24"
          rx="2.81"
          style={{ x: pupilX, y: pupilY }}
          initial={false}
          animate={{ ry: isBlinking ? [2.81, 0.15, 2.81] : 2.81 }}
          transition={blinkTransition}
        />
      </g>
    </svg>
  );
}
