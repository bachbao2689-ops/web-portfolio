'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { projects } from '@/data/projects';
import { contact } from '@/data/profile';
import { assetPath } from '@/lib/assetPath';
import ProjectGlyph from './ProjectGlyph';
import ProjectImage from './ProjectImage';
import { MotionToggle, useMotionPreference } from './MotionPreference';
import AboutSection from './AboutSection';
import { useLanguage, LanguageToggle } from './LanguageContext';
import { useJourney } from './JourneyContext';
import FollowMascot from './FollowMascot';
import GuideDialog from './GuideDialog';

const HOME_GUIDES = [
  { id: 'about', xRatio: 0.9, yRatio: 0.19, side: 'left', surface: 'dark', vi: 'Tôi sẽ thay mặt Bach Bao dẫn bạn đi dạo thế giới ở đây nhé', en: 'I’ll walk you around Bach Bao’s worlds here.' },
  { id: 'lobby', xRatio: 0.78, yRatio: 0.25, side: 'left', surface: 'light', vi: 'Đây là các Project của Bach Bao đã update mới nhất', en: 'These are Bach Bao’s latest updated projects.' },
  { id: 'project-index', xRatio: 0.87, yRatio: 0.12, side: 'left', surface: 'light', vi: '8 câu chuyện mà Bach Bao kể', en: '8 stories told by Bach Bao.' },
  { id: 'contact', xRatio: 0.16, yRatio: 0.18, side: 'right', surface: 'light', vi: 'Cùng bắt đầu câu chuyện mới.', en: 'Let’s start a new story.' },
] as const;

export default function ProjectSelector() {
  const [selected, setSelected] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const dock = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionPreference();
  const { lang } = useLanguage();
  const { openProject } = useJourney();
  const isVi = lang === 'vi';
  const [openGuide, setOpenGuide] = useState<'lobby' | 'contact' | null>(null);
  const [activeSection, setActiveSection] = useState(0);
  const [headerSurface, setHeaderSurface] = useState<'dark' | 'light'>('dark');
  const [isScrolled, setIsScrolled] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const lastScrollYRef = useRef(0);
  const [introPhase, setIntroPhase] = useState<'center' | 'reveal' | 'done'>('center');
  const [introScaled, setIntroScaled] = useState(false);
  const [introBlink, setIntroBlink] = useState(false);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [mergedToContact, setMergedToContact] = useState(false);
  const [mergeTarget, setMergeTarget] = useState<{ x: number; y: number; scale: number } | null>(null);
  const [viewport, setViewport] = useState({ w: 1440, h: 900 });
  const didDragRef = useRef(false);
  const lobbyGuideRef = useRef<HTMLDivElement>(null);
  const contactGuideRef = useRef<HTMLDivElement>(null);

  const project = projects[selected];

  const handleProjectClick = (event: MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openProject(slug);
  };

  useEffect(() => {
    const row = dock.current;
    const item = row?.children[selected] as HTMLElement | undefined;
    if (row && item) {
      row.scrollTo({
        left: item.offsetLeft - row.offsetLeft - (row.clientWidth - item.clientWidth) / 2,
        behavior: reduced ? 'instant' : 'smooth',
      });
    }
  }, [selected, reduced]);

  const select = useCallback((index: number) => {
    const next = (index + projects.length) % projects.length;
    setSelected(next);
    try {
      sessionStorage.setItem('portfolio-project', String(next));
    } catch {
      /* Optional memory. */
    }
  }, []);

  useEffect(() => {
    try {
      const saved = Number(sessionStorage.getItem('portfolio-project'));
      if (Number.isInteger(saved) && saved >= 0 && saved < projects.length) setSelected(saved);
    } catch {
      /* Optional memory. */
    }
  }, []);

  useEffect(() => {
    function handleKeys(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || activeSection !== 1) return;
      if ((event.target as HTMLElement).matches('input,textarea,select,[contenteditable=true]')) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        select(selected + 1);
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        select(selected - 1);
      }
    }
    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  }, [activeSection, select, selected]);

  useEffect(() => {
    let frame = 0;
    lastScrollYRef.current = Math.max(0, window.scrollY);
    function update() {
      frame = 0;
      const marker = window.innerHeight * 0.44;
      let current = 0;
      HOME_GUIDES.forEach((section, index) => {
        if ((document.getElementById(section.id)?.getBoundingClientRect().top ?? Infinity) <= marker) {
          current = index;
        }
      });
      setActiveSection(current);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport((prev) => (prev.w === vw && prev.h === vh ? prev : { w: vw, h: vh }));
      const lobbyRect = document.getElementById('lobby')?.getBoundingClientRect();
      setHeaderSurface((lobbyRect?.top ?? Infinity) <= 42 ? 'light' : 'dark');
      const currentY = Math.max(0, window.scrollY);
      setIsScrolled(currentY > 12);
      if (currentY <= 84) {
        setHeaderHidden(false);
        lastScrollYRef.current = currentY;
      } else {
        const delta = currentY - lastScrollYRef.current;
        if (delta > 8) {
          setHeaderHidden(true);
          lastScrollYRef.current = currentY;
        } else if (delta < -6) {
          setHeaderHidden(false);
          lastScrollYRef.current = currentY;
        }
      }

      const contactEl = document.getElementById('contact');
      const contactSvg = contactGuideRef.current?.querySelector('.mascot-svg');
      const shouldMerge = (contactEl?.getBoundingClientRect().top ?? Infinity) <= window.innerHeight * 0.85;
      if (shouldMerge && contactSvg) {
        const contactSvgRect = contactSvg.getBoundingClientRect();
        const guideWidth = lobbyGuideRef.current?.offsetWidth || 72;
        const guideHeight = lobbyGuideRef.current?.offsetHeight || 72;
        setMergeTarget({
          x: contactSvgRect.left + contactSvgRect.width / 2 - guideWidth / 2,
          y: contactSvgRect.top + contactSvgRect.height / 2 - guideHeight / 2,
          scale: contactSvgRect.width / Math.max(1, guideWidth),
        });
        setMergedToContact(true);
        setOpenGuide((prev) => (prev === 'lobby' ? null : prev));
      } else {
        setMergedToContact((prev) => {
          if (prev) setDragPos(null);
          return false;
        });
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  useEffect(() => {
    if (reduced || window.scrollY > 240) {
      setIntroPhase('done');
      setIntroScaled(true);
      return;
    }
    const popFrame = requestAnimationFrame(() => setIntroScaled(true));
    const blinkStart = setTimeout(() => setIntroBlink(true), 620);
    const blinkEnd = setTimeout(() => setIntroBlink(false), 960);
    const revealTimer = setTimeout(() => setIntroPhase('reveal'), 1120);
    const doneTimer = setTimeout(() => setIntroPhase('done'), 6800);
    return () => {
      cancelAnimationFrame(popFrame);
      clearTimeout(blinkStart);
      clearTimeout(blinkEnd);
      clearTimeout(revealTimer);
      clearTimeout(doneTimer);
    };
  }, [reduced]);

  useEffect(() => {
    setDragPos(null);
  }, [activeSection]);

  const handleGuidePointerDown = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || !lobbyGuideRef.current) return;
    const rect = lobbyGuideRef.current.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = rect.left;
    const originY = rect.top;
    const width = rect.width;
    const height = rect.height;
    didDragRef.current = false;

    const handleMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (!didDragRef.current && Math.hypot(dx, dy) > 6) {
        didDragRef.current = true;
        setIsDragging(true);
        setOpenGuide(null);
      }
      if (didDragRef.current) {
        const clampedX = Math.max(12, Math.min(window.innerWidth - width - 12, originX + dx));
        const clampedY = Math.max(12, Math.min(window.innerHeight - height - 12, originY + dy));
        setDragPos({ x: clampedX, y: clampedY });
      }
    };

    const handleUp = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  }, []);

  const activeGuide = HOME_GUIDES[activeSection];
  const guideSize =
    viewport.w >= 1680
      ? 82
      : viewport.w <= 1560 && viewport.w > 700
        ? Math.min(66, Math.max(54, viewport.w * 0.044))
        : 72;
  const gutter = Math.max(16, viewport.w * 0.04);
  const sparkBleed =
    viewport.w >= 1680
      ? 16
      : viewport.w <= 1560 && viewport.w > 700
        ? Math.min(13, Math.max(10, viewport.w * 0.0088))
        : 14;
  const minX = gutter + sparkBleed;
  const maxX =
    activeGuide.id === 'lobby' && !reduced
      ? Math.max(minX, viewport.w - gutter - guideSize - 235)
      : Math.max(minX, viewport.w - gutter - guideSize - sparkBleed);
  const minY = 96;
  const maxY = Math.max(minY, viewport.h - guideSize - sparkBleed - 12);
  const presetX = Math.round(Math.max(minX, Math.min(maxX, viewport.w * (reduced ? 0.88 : activeGuide.xRatio))));
  const presetY = Math.round(Math.max(minY, Math.min(maxY, viewport.h * (reduced ? 0.78 : activeGuide.yRatio))));
  const clampedDragX = dragPos ? Math.round(Math.max(12, Math.min(viewport.w - guideSize - 12, dragPos.x))) : null;
  const clampedDragY = dragPos ? Math.round(Math.max(12, Math.min(viewport.h - guideSize - 12, dragPos.y))) : null;
  const guideX = clampedDragX ?? presetX;
  const guideY = clampedDragY ?? presetY;
  const guideSide = dragPos
    ? guideX > viewport.w / 2
      ? 'left'
      : 'right'
    : reduced
      ? 'left'
      : activeGuide.side;
  const guideV = guideY > viewport.h / 2 ? 'up' : 'down';

  return (
    <main className="home-page">
      <motion.div
        className="home-intro-backdrop"
        aria-hidden="true"
        initial={false}
        animate={{ opacity: introPhase === 'center' && !reduced ? 1 : 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      />
      <a className="skip-link" href="#project-picker">
        {isVi ? 'Nhảy đến dự án' : 'Skip to projects'}
      </a>
      <motion.header
        className="lobby-header"
        data-surface={headerSurface}
        data-scrolled={isScrolled ? 'true' : 'false'}
        data-hidden={headerHidden ? 'true' : 'false'}
        initial={false}
        animate={{ opacity: introPhase === 'center' && !reduced ? 0 : 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.7, delay: introPhase === 'reveal' ? 0.35 : 0, ease: [0.22, 1, 0.36, 1] }}
      >
        <Link
          href="/"
          className="wordmark"
          aria-label="BART home"
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (window.scrollY > 12) {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
            }
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="wordmark-logo" src={assetPath('/assets/logo.svg')} alt="BART" />
        </Link>
        <span className="header-role mono">Bach Bao / Senior Art</span>
        <div className="header-end">
          <a className="about-nav-link contact-nav-link" href="#contact">
            {isVi ? 'Liên hệ' : 'Contact'}
          </a>
          <LanguageToggle />
          <MotionToggle />
        </div>
      </motion.header>
      <AboutSection introPhase={reduced ? 'done' : introPhase} />
      <section className="project-lobby" id="lobby" aria-label={isVi ? 'Chọn một dự án' : 'Choose a project'} data-project={project.slug}>
        <div className="lobby-heading">
          <h1>
            {isVi ? 'Mỗi dự án' : 'Every project'}
            <br className="mobile-break" /> {isVi ? 'là một câu chuyện' : 'has a story'}
            <span className="period">.</span>
          </h1>
          <p className="lobby-intro">
            {isVi
              ? 'Chọn một Project, tôi kể cho bạn về câu chuyện của nó.'
              : 'Pick a project, and I’ll tell you its story.'}
          </p>
        </div>
        <div
          className="project-stage"
          onTouchStart={(event) => {
            const touch = event.touches[0];
            touchStart.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={(event) => {
            const touch = event.changedTouches[0];
            const start = touchStart.current;
            if (start && Math.abs(touch.clientX - start.x) > 42 && Math.abs(touch.clientY - start.y) < 60) {
              select(selected + (touch.clientX < start.x ? 1 : -1));
            }
            touchStart.current = null;
          }}
        >
          <button
            type="button"
            className="stage-arrow stage-arrow-prev"
            aria-label={isVi ? 'Dự án trước' : 'Previous project'}
            onClick={() => select(selected - 1)}
          >
            <ChevronLeft size={30} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={project.slug}
              className="project-emblem"
              initial={{ opacity: 0, scale: reduced ? 1 : 0.8, rotate: reduced ? 0 : -18 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: reduced ? 1 : 0.92, rotate: reduced ? 0 : 12 }}
              transition={{ duration: reduced ? 0.12 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                className="lobby-project-preview"
                href={`/projects/${project.slug}`}
                onClick={(event) => handleProjectClick(event, project.slug)}
                aria-label={`${isVi ? 'Bắt đầu câu chuyện' : 'Start the story'} ${project.name}`}
                data-project={project.slug}
              >
                <ProjectImage image={project.cover} priority sizes="(max-width: 700px) 65vw, 400px" />
                <span className="preview-glyph">
                  <ProjectGlyph variant={project.variant} />
                </span>
              </Link>
            </motion.div>
          </AnimatePresence>
          <button
            type="button"
            className="stage-arrow stage-arrow-next"
            aria-label={isVi ? 'Dự án tiếp theo' : 'Next project'}
            onClick={() => select(selected + 1)}
          >
            <ChevronRight size={30} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
        <div className="selected-project" aria-live="polite" aria-atomic="true">
          <span className="project-count mono">
            0{selected + 1} <span>/ 0{projects.length}</span>
          </span>
          <h2>{project.name}</h2>
          <p>{isVi && project.category_vi ? project.category_vi : project.category}</p>
          <p className="selected-question">{isVi && project.question_vi ? project.question_vi : project.question}</p>
        </div>
        <div className="lobby-bottom" id="project-picker">
          <div className="project-dock" role="group" aria-label={isVi ? 'Chọn dự án' : 'Select a project'}>
            <button type="button" className="dock-arrow" aria-label={isVi ? 'Dự án trước' : 'Previous project'} onClick={() => select(selected - 1)}>
              <ChevronLeft size={19} />
            </button>
            <div className="dock-projects" ref={dock}>
              {projects.map((item, index) => (
                <button
                  type="button"
                  key={item.slug}
                  aria-label={`${isVi ? 'Chọn' : 'Select'} ${item.name}`}
                  aria-pressed={selected === index}
                  className={`dock-item ${selected === index ? 'is-selected' : ''}`}
                  onClick={() => select(index)}
                >
                  <ProjectImage image={item.cover} priority={selected === index} sizes="48px" />
                  <span className="dock-tooltip">{item.name}</span>
                </button>
              ))}
            </div>
            <button type="button" className="dock-arrow" aria-label={isVi ? 'Dự án tiếp theo' : 'Next project'} onClick={() => select(selected + 1)}>
              <ChevronRight size={19} />
            </button>
            <span className="dock-divider" aria-hidden="true" />
            <Link className="dock-view" href={`/projects/${project.slug}`} onClick={(event) => handleProjectClick(event, project.slug)}>
              <span>{isVi ? 'Bắt đầu hành trình' : 'Start the story'}</span>
            </Link>
          </div>
          <div className="lobby-other-paths">
            <a href="#project-index" className="index-link mono">
              <span>{isVi ? 'Các dự án' : 'All projects'}</span>
              <ArrowDown size={13} />
            </a>
          </div>
        </div>
      </section>
      <section className="project-index" id="project-index" aria-labelledby="index-title">
        <div className="index-heading">
          <div className="index-heading-copy">
            <p className="eyebrow">( {isVi ? 'Tuyển tập' : 'The collection'} )</p>
            <h2 id="index-title">
              {isVi ? 'Dự án' : 'Projects'}
              <span>*</span>
            </h2>
          </div>
          <p className="mono demo-label">
            {isVi ? 'Mỗi dự án / Một góc nhìn' : 'Every project / One point of view'}
          </p>
        </div>
        <div className="index-grid">
          {projects.map((item, index) => (
            <Link
              key={item.slug}
              className="index-card"
              href={`/projects/${item.slug}`}
              onClick={(event) => {
                select(index);
                handleProjectClick(event, item.slug);
              }}
            >
              <div className="index-art" data-project={item.slug}>
                <ProjectImage image={item.cover} priority={selected === index} sizes="(max-width: 700px) 88vw, 43vw" />
                <span className="index-open">
                  <ArrowUpRight size={24} />
                </span>
              </div>
              <div className="index-card-info">
                <span className="mono">0{index + 1}</span>
                <div className="index-card-meta">
                  <h3>{item.name}</h3>
                  <p>{isVi && item.category_vi ? item.category_vi : item.category}</p>
                </div>
                <ArrowUpRight size={21} />
              </div>
            </Link>
          ))}
        </div>
        <div className="index-footer">
          <span className="mono">BART / {isVi ? '8 câu chuyện hình ảnh' : '8 visual stories'}</span>
          <a href="#contact">{isVi ? 'Cùng tạo câu chuyện tiếp theo ↓' : 'Let’s make the next story ↓'}</a>
        </div>
      </section>
      <section className="home-contact" id="contact" aria-labelledby="contact-title">
        <div className="home-contact-copy">
          <p className="eyebrow">( {isVi ? 'Câu chuyện tiếp theo' : 'The next story'} )</p>
          <h2 id="contact-title">
            {isVi ? 'Cùng tạo nên' : 'Let’s make'}
            <br />
            {isVi ? 'điều đáng nhớ.' : 'something memorable.'}
          </h2>
          <a className="contact-email" href={`mailto:${contact.email}`}>
            <span>{contact.email}</span>
            <ArrowUpRight size={26} />
          </a>
        </div>
        <div ref={contactGuideRef} className="contact-mascot-anchor">
          <button
            type="button"
            className="contact-mascot"
            data-merged={mergedToContact ? 'true' : 'false'}
            tabIndex={mergedToContact ? 0 : -1}
            aria-hidden={!mergedToContact ? true : undefined}
            onClick={() => setOpenGuide((prev) => (prev === 'contact' ? null : 'contact'))}
            aria-label={isVi ? 'Hỏi BART' : 'Ask BART'}
            aria-expanded={openGuide === 'contact'}
          >
            <FollowMascot lookLeft />
            <span className="mono">{isVi ? 'Nhấn để hỏi BART' : 'Click to ask BART'}</span>
          </button>
          <GuideDialog
            open={openGuide === 'contact'}
            onClose={() => setOpenGuide(null)}
            placement="up"
            anchorRef={contactGuideRef}
          />
        </div>
        <div className="contact-bottom mono">
          <span>© BART / 2026</span>
          <a href={contact.behance} target="_blank" rel="noopener noreferrer">
            Behance ↗
          </a>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
            }}
          >
            {isVi ? 'Về đầu trang ↑' : 'Back to top ↑'}
          </a>
        </div>
      </section>
      <motion.div
        ref={lobbyGuideRef}
        className="home-guide"
        data-section={activeGuide.id}
        data-surface={activeGuide.surface}
        data-side={guideSide}
        data-v={guideV}
        data-intro={reduced ? 'done' : introPhase}
        data-dragging={isDragging ? 'true' : 'false'}
        data-merged={mergedToContact ? 'true' : 'false'}
        aria-hidden={mergedToContact ? true : undefined}
        initial={false}
        animate={
          introPhase === 'center' && !reduced && !mergedToContact
            ? {
                x: Math.round((viewport.w - guideSize) / 2),
                y: Math.round((viewport.h - guideSize) / 2),
                scale: introScaled ? 2.35 : 0.25,
                opacity: introScaled ? 1 : 0,
              }
            : mergedToContact && mergeTarget
              ? { x: mergeTarget.x, y: mergeTarget.y, scale: mergeTarget.scale, opacity: 0 }
              : { x: guideX, y: guideY, scale: 1, opacity: 1 }
        }
        transition={
          isDragging || reduced
            ? { duration: 0 }
            : mergedToContact && mergeTarget
              ? {
                  x: { type: 'spring', stiffness: 110, damping: 20 },
                  y: { type: 'spring', stiffness: 110, damping: 20 },
                  scale: { type: 'spring', stiffness: 110, damping: 20 },
                  opacity: { duration: 0.2, delay: 0.22 },
                }
              : introPhase === 'center'
                ? { duration: 0.52, ease: [0.22, 1, 0.36, 1] }
                : {
                    type: 'spring',
                    stiffness: 58,
                    damping: 15,
                    opacity: { duration: 0.16, delay: 0 },
                  }
        }
      >
        <button
          type="button"
          className="lobby-guide"
          tabIndex={mergedToContact ? -1 : 0}
          onPointerDown={handleGuidePointerDown}
          onClick={() => {
            if (didDragRef.current) {
              didDragRef.current = false;
              return;
            }
            setOpenGuide((prev) => (prev === 'lobby' ? null : 'lobby'));
          }}
          aria-label={isVi ? 'Hỏi BART' : 'Ask BART'}
          aria-expanded={openGuide === 'lobby'}
        >
          <span className="lobby-guide-spark" aria-hidden="true" />
          <FollowMascot lookLeft={guideSide === 'left'} blink={introBlink} />
          <span className="lobby-guide-bubble">{isVi ? activeGuide.vi : activeGuide.en}</span>
        </button>
        <GuideDialog
          open={openGuide === 'lobby'}
          onClose={() => setOpenGuide(null)}
          placement={guideV}
          anchorRef={lobbyGuideRef}
        />
      </motion.div>
    </main>
  );
}
