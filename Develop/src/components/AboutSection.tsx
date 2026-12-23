'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowLeft } from 'lucide-react';
import { profile, contact } from '@/data/profile';
import { assetPath } from '@/lib/assetPath';
import { useMotionPreference } from './MotionPreference';
import { useLanguage } from './LanguageContext';

type IntroPhase = 'center' | 'reveal' | 'done';

const ORBIT_PATH = 'M 140,8 A 132,52 0 1,1 139.9,8 Z';

export default function AboutSection({ introPhase = 'done' }: { introPhase?: IntroPhase }) {
  const { reduced } = useMotionPreference();
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const titleLines = isVi ? ['Tâm trí', 'tạo nên', 'thế giới.'] : ['The mind', 'behind the', 'worlds.'];
  const lineChars = titleLines.map((line) => Array.from(line));
  const totalChars = lineChars.reduce((sum, chars) => sum + chars.length, 0);
  const [typedCount, setTypedCount] = useState(totalChars);
  const [portraitOpen, setPortraitOpen] = useState(false);

  useEffect(() => {
    if (!portraitOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPortraitOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [portraitOpen]);

  useEffect(() => {
    if (reduced || introPhase === 'done') {
      setTypedCount(totalChars);
      return;
    }
    if (introPhase === 'center') {
      setTypedCount(0);
      return;
    }
    setTypedCount(0);
    const stepMs = Math.max(40, Math.round(5000 / Math.max(1, totalChars)));
    const timer = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev + 1 >= totalChars) {
          window.clearInterval(timer);
          return totalChars;
        }
        return prev + 1;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [introPhase, reduced, totalChars]);

  const hideForIntro = introPhase === 'center' && !reduced;
  const stagger = introPhase === 'reveal' && !reduced;
  const effectiveTyped = reduced || introPhase === 'done' ? totalChars : hideForIntro ? 0 : typedCount;
  const isTypingDone = reduced || introPhase === 'done' || effectiveTyped >= totalChars;
  const target = { opacity: hideForIntro ? 0 : 1, y: hideForIntro ? 12 : 0 };
  const ease = [0.22, 1, 0.36, 1] as const;

  let runningOffset = 0;

  return (
    <section className="about-section" id="about" aria-labelledby="about-title">
      <motion.div
        className="about-topline"
        initial={false}
        animate={target}
        transition={{ duration: reduced ? 0 : 0.7, delay: stagger ? 0.65 : 0, ease }}
      >
        <p className="eyebrow">{isVi ? 'Đôi nét về tôi' : 'A little about me'}</p>
      </motion.div>
      <div className="about-grid" data-portrait-open={portraitOpen ? 'true' : 'false'}>
        <motion.div
          data-reveal
          initial={false}
          animate={{ opacity: hideForIntro ? 0 : 1 }}
          transition={{ duration: reduced ? 0 : 0.2, ease }}
        >
          <h2 id="about-title" aria-label={titleLines.join(' ')}>
            {lineChars.map((chars, lineIndex) => {
              const start = runningOffset;
              runningOffset += chars.length;
              const shownCount = Math.max(0, Math.min(chars.length, effectiveTyped - start));
              const typedText = chars.slice(0, shownCount).join('');
              const ghostText = chars.slice(shownCount).join('');
              const showCaret =
                !reduced &&
                introPhase === 'reveal' &&
                effectiveTyped < totalChars &&
                effectiveTyped >= start &&
                effectiveTyped < start + chars.length;

              const content = (
                <>
                  {typedText}
                  {showCaret && <span className="type-caret" aria-hidden="true" />}
                  {ghostText && (
                    <span className="type-ghost" aria-hidden="true">
                      {ghostText}
                    </span>
                  )}
                </>
              );

              if (lineIndex === 2) {
                return (
                  <span key={lineIndex} className="about-circled">
                    {content}
                    <svg
                      className="about-orbit-svg"
                      data-visible={isTypingDone ? 'true' : 'false'}
                      viewBox="0 0 280 120"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path className="about-orbit-dash" d={ORBIT_PATH} />
                      <circle className="about-orbit-dot" r="3.2" cx={reduced ? 34 : undefined} cy={reduced ? 22 : undefined}>
                        {!reduced && <animateMotion dur="14s" repeatCount="indefinite" path={ORBIT_PATH} />}
                      </circle>
                      <circle className="about-orbit-dot" r="3.2" cx={reduced ? 246 : undefined} cy={reduced ? 98 : undefined}>
                        {!reduced && <animateMotion dur="14s" begin="-7s" repeatCount="indefinite" path={ORBIT_PATH} />}
                      </circle>
                    </svg>
                  </span>
                );
              }

              return (
                <span key={lineIndex}>
                  {content}
                  <br />
                </span>
              );
            })}
          </h2>
        </motion.div>
        <div
          id="about-portrait-stage"
          className="about-portrait-stage"
          data-open={portraitOpen ? 'true' : 'false'}
          aria-hidden={!portraitOpen}
        >
          <span className="about-portrait-shadow" aria-hidden="true" />
          <div className="about-portrait-figure">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="about-portrait-img"
              src={assetPath('/assets/bach-bao-portrait.webp')}
              width={602}
              height={1008}
              alt={isVi ? 'Chân dung Bach Bao — Senior Art' : 'Portrait of Bach Bao — Senior Art'}
              decoding="async"
            />
          </div>
        </div>
        <motion.div
          className="about-profile"
          data-reveal
          initial={false}
          animate={target}
          transition={{ duration: reduced ? 0 : 0.85, delay: stagger ? 1.45 : 0, ease }}
        >
          <div className="about-identity">
            <div className="about-identity-text">
              <p className="mono">{isVi ? 'Xin chào, tôi là' : 'Hello, I’m'}</p>
              <h3>
                {profile.name}
                <span aria-hidden="true">*</span>
              </h3>
              <div className="about-role-row">
                <button
                  type="button"
                  className="about-portrait-trigger"
                  data-open={portraitOpen ? 'true' : 'false'}
                  onClick={() => setPortraitOpen((prev) => !prev)}
                  aria-expanded={portraitOpen}
                  aria-controls="about-portrait-stage"
                  aria-label={
                    portraitOpen
                      ? isVi
                        ? 'Ẩn chân dung Bach Bao'
                        : 'Hide Bach Bao portrait'
                      : isVi
                        ? 'Xem chân dung Bach Bao'
                        : 'Reveal Bach Bao portrait'
                  }
                >
                  <ArrowLeft size={11} aria-hidden="true" />
                </button>
                <p className="about-role">{profile.role}</p>
              </div>
            </div>
          </div>
          <p className="about-introduction">{isVi && profile.introduction_vi ? profile.introduction_vi : profile.introduction}</p>
          <p className="about-approach">{isVi && profile.approach_vi ? profile.approach_vi : profile.approach}</p>
          <div className="about-contact">
            <div className="about-contact-item">
              <p className="mono about-contact-label">{isVi ? 'Liên hệ' : 'Contact'}</p>
              <a className="about-contact-link" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            </div>
          </div>
        </motion.div>
      </div>
      <div className="about-principles" aria-label="My approach to Senior Art">
        {profile.principles.map((principle, index) => (
          <motion.div
            className="about-principle"
            key={principle.title}
            data-reveal
            initial={false}
            animate={target}
            transition={{ duration: reduced ? 0 : 0.75, delay: stagger ? 1.95 + index * 0.35 : 0, ease }}
          >
            <span className="mono">0{index + 1}</span>
            <div className="about-principle-copy">
              <h3>{isVi && principle.title_vi ? principle.title_vi : principle.title}</h3>
              <p>{isVi && principle.description_vi ? principle.description_vi : principle.description}</p>
            </div>
          </motion.div>
        ))}
      </div>
      <motion.div
        className="about-bottom"
        initial={false}
        animate={target}
        transition={{ duration: reduced ? 0 : 0.75, delay: stagger ? 2.85 : 0, ease }}
      >
        <span className="mono">
          {isVi ? 'Ý tưởng' : 'Idea'} <span aria-hidden="true">→</span> {isVi ? 'Hình ảnh' : 'Image'} <span aria-hidden="true">→</span>{' '}
          {isVi ? 'Cảm xúc' : 'Feeling'}
        </span>
        <a href="#lobby">
          {isVi ? 'Khám phá các dự án' : 'Explore selected worlds'}{' '}
          <span className="about-work-arrow">
            <ArrowDown size={20} />
          </span>
        </a>
      </motion.div>
    </section>
  );
}
