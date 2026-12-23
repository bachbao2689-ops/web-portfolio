'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowUpRight, Maximize2, X } from 'lucide-react';
import { chapters, projects, type Project, type Artwork } from '@/data/projects';
import { contact } from '@/data/profile';
import { assetPath } from '@/lib/assetPath';
import ProjectGlyph from './ProjectGlyph';
import FollowMascot from './FollowMascot';
import ProjectImage from './ProjectImage';
import { LanguageToggle, useLanguage } from './LanguageContext';
import { MotionToggle, useMotionPreference } from './MotionPreference';
import { useJourney } from './JourneyContext';
import GuideDialog from './GuideDialog';

function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const { reduced } = useMotionPreference();
  return (
    <motion.div
      data-reveal
      className={className}
      initial={{ opacity: 0, y: reduced ? 0 : 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduced ? 0.1 : 0.7, delay: reduced ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function DirectionSequence({ project, onOpen }: { project: Project; onOpen: (image: Artwork) => void }) {
  const ref = useRef<HTMLElement>(null);
  const { reduced } = useMotionPreference();
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [phase, setPhase] = useState(0);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(max-height: 680px)');
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const stageCount = project.stages.length;

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    if (!compact) setPhase(Math.min(stageCount - 1, Math.floor(value * stageCount)));
  });

  const stage = project.stages[phase] ?? project.stages[0];
  function jump(index: number) {
    if (compact) {
      setPhase(index);
      return;
    }
    if (!ref.current) return;
    const start = ref.current.getBoundingClientRect().top + window.scrollY;
    const distance = ref.current.offsetHeight - window.innerHeight;
    window.scrollTo({ top: start + distance * ((index + 0.08) / stageCount), behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <section
      className="direction-sequence"
      id="direction"
      ref={ref}
      data-stages={stageCount}
      aria-label={isVi ? `Về dự án — ${stageCount} phần` : `About project in ${stageCount} parts`}
    >
      <div className="direction-sticky">
        <div className="sequence-top mono">
          <span>02 / {isVi ? 'Về dự án' : 'About project'}</span>
          <span>
            {compact
              ? isVi
                ? 'Chọn chương để khám phá'
                : 'Select a chapter to explore'
              : isVi
                ? 'Cuộn để khám phá câu chuyện'
                : 'Scroll to explore the story'}{' '}
            <ArrowDown size={14} />
          </span>
        </div>
        <div className="direction-content content-width">
          <div className="direction-copy">
            <nav className="phase-nav" aria-label={isVi ? 'Các chương câu chuyện hình ảnh' : 'Visual story chapters'}>
              {project.stages.map((item, index) => (
                <button
                  type="button"
                  key={item.title}
                  onClick={() => jump(index)}
                  aria-current={phase === index ? 'step' : undefined}
                  aria-label={`Show ${isVi && item.title_vi ? item.title_vi : item.title}`}
                >
                  <span>0{index + 1}</span>
                  <i />
                </button>
              ))}
            </nav>
            <div className="phase-copy" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={phase}
                  initial={{ opacity: 0, y: reduced ? 0 : 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reduced ? 0 : -10 }}
                  transition={{ duration: reduced ? 0.08 : 0.23 }}
                >
                  <p className="eyebrow">
                    ( {project.name} / 0{phase + 1} )
                  </p>
                  <h2>{isVi && stage.title_vi ? stage.title_vi : stage.title}</h2>
                  <p className="body-copy">{isVi && stage.text_vi ? stage.text_vi : stage.text}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
          <figure className="direction-art">
            <button
              type="button"
              className="sequence-art-open"
              onClick={() => onOpen(stage.image)}
              aria-label={`Enlarge ${isVi && stage.title_vi ? stage.title_vi : stage.title}`}
            >
              <div className="art-layers">
                {project.stages.map((item, index) => (
                  <motion.div
                    key={index}
                    className="art-layer"
                    aria-hidden={phase !== index}
                    animate={{ opacity: phase === index ? 1 : 0 }}
                    transition={{ duration: reduced ? 0 : 0.55 }}
                  >
                    <ProjectImage image={item.image} sizes="(max-width: 700px) 87vw, 52vw" />
                  </motion.div>
                ))}
              </div>
              <span className="artwork-expand">
                <Maximize2 size={18} />
              </span>
            </button>
            <figcaption className="mono">
              <span>
                0{phase + 1} / {isVi && stage.title_vi ? stage.title_vi : stage.title}
              </span>
              <span>{isVi ? 'Nhấn để xem chi tiết' : 'Click to explore'}</span>
            </figcaption>
          </figure>
        </div>
        <div className="sequence-progress">
          <motion.div style={{ scaleX: scrollYProgress }} />
        </div>
        <span className="sequence-number" aria-hidden="true">
          0{phase + 1}
        </span>
      </div>
    </section>
  );
}

export default function ProjectStory({ project, nextProject }: { project: Project; nextProject: Project }) {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';

  const { reduced } = useMotionPreference();
  const { openProject } = useJourney();
  const { scrollYProgress } = useScroll();
  const [active, setActive] = useState(0);
  const [percent, setPercent] = useState(0);
  const [artOpen, setArtOpen] = useState<Artwork | null>(null);
  const [openGuide, setOpenGuide] = useState<'floating' | 'contact' | null>(null);
  const floatingGuideRef = useRef<HTMLDivElement>(null);
  const contactGuideRef = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [viewport, setViewport] = useState({ w: 1440, h: 900 });
  const [headerHidden, setHeaderHidden] = useState(false);
  const lastScrollYRef = useRef(0);
  const glyphAnchors = [
    { xRatio: 0.51, yRatio: 0.2 },
    { xRatio: 0.07, yRatio: 0.38 },
    { xRatio: 0.88, yRatio: 0.25 },
    { xRatio: 0.87, yRatio: 0.63 },
    { xRatio: 0.7, yRatio: 0.23 },
    { xRatio: 0.09, yRatio: 0.52 },
  ];

  useEffect(() => {
    try {
      sessionStorage.setItem('portfolio-project', String(project.variant));
    } catch {
      /* Optional memory. */
    }
  }, [project.variant]);

  useEffect(() => {
    let frame = 0;
    lastScrollYRef.current = Math.max(0, window.scrollY);
    function update() {
      frame = 0;
      const marker = window.innerHeight * 0.44;
      let current = 0;
      chapters.forEach((chapter, index) => {
        if ((document.getElementById(chapter.id)?.getBoundingClientRect().top ?? Infinity) <= marker) current = index;
      });
      setActive(current);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport((prev) => (prev.w === vw && prev.h === vh ? prev : { w: vw, h: vh }));
      const currentY = Math.max(0, window.scrollY);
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
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setPercent(Math.max(0, Math.min(100, Math.round((currentY / Math.max(1, height)) * 100))));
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

  const goTo = useCallback(
    (index: number) => {
      const section = document.getElementById(chapters[index].id);
      if (!section) return;
      const top = section.getBoundingClientRect().top + window.scrollY - (index === 2 ? 0 : 76);
      window.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'instant' : 'smooth' });
      history.replaceState(null, '', `#${chapters[index].id}`);
    },
    [reduced]
  );

  useEffect(() => {
    if (artOpen) {
      dialog.current?.showModal();
      const previous = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = previous;
      };
    }
    dialog.current?.close();
  }, [artOpen]);

  const activeAnchor = glyphAnchors[active] ?? glyphAnchors[0];
  const gutter = Math.max(16, viewport.w * 0.04);
  const guideMinX = gutter;
  const guideMaxX = Math.max(guideMinX, viewport.w - 74 - 58);
  const guideMinY = 86;
  const guideMaxY = Math.max(guideMinY, viewport.h - 78);
  const guideX = Math.round(Math.max(guideMinX, Math.min(guideMaxX, viewport.w * (reduced ? 0.88 : activeAnchor.xRatio))));
  const guideY = Math.round(Math.max(guideMinY, Math.min(guideMaxY, viewport.h * (reduced ? 0.25 : activeAnchor.yRatio))));
  const guideSide = guideX > viewport.w / 2 ? 'left' : 'right';
  const guideV = guideY > viewport.h / 2 ? 'up' : 'down';

  return (
    <main className={`story-page ${active === 4 ? 'chapter-dark' : ''}`}>
      <a className="skip-link" href="#idea">
        {isVi ? 'Nhảy đến nội dung' : 'Skip to project story'}
      </a>
      <header className="story-header" data-hidden={headerHidden ? 'true' : 'false'}>
        <Link href="/" className="wordmark" aria-label="BART home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="wordmark-logo" src={assetPath('/assets/logo.svg')} alt="BART" />
        </Link>
        <span className="header-project mono">
          0{project.variant + 1} / {project.name}
        </span>
        <nav>
          <LanguageToggle />
          <Link href="/#project-index" className="all-projects-link">
            {isVi ? 'Tất cả dự án' : 'All projects'}
          </Link>
          <Link href="/" className="header-close">
            <span>{isVi ? 'Về trang chủ' : 'Back to index'}</span>
            <ArrowUpRight size={17} />
          </Link>
        </nav>
        <motion.div className="reading-progress" style={{ scaleX: scrollYProgress }} />
      </header>
      <section className="story-hero" id="overview">
        <div className="hero-copy">
          <p className="eyebrow">
            Senior Art / {isVi ? 'Kể chuyện bằng hình ảnh' : 'Visual storytelling'} / {project.year}
          </p>
          <motion.h1 initial={{ y: reduced ? 0 : 35, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            {project.title[0]}
            <br />
            <span className="circled-word">{project.title[1]}</span>
          </motion.h1>
          <div className="hero-intro">
            <button type="button" className="round-link" aria-label={isVi ? 'Đọc câu chuyện dự án' : 'Read the project story'} onClick={() => goTo(1)}>
              <ArrowDown size={24} />
            </button>
            <p>{isVi && project.line_vi ? project.line_vi : project.line}</p>
          </div>
          <div className="hero-meta mono">
            <span>{isVi && project.category_vi ? project.category_vi : project.category}</span>
            <span>
              0{project.variant + 1} — 0{projects.length}
            </span>
          </div>
        </div>
        <motion.figure
          className="hero-artwork"
          initial={{ opacity: 0, rotate: reduced ? 0 : 4, y: reduced ? 0 : 45 }}
          animate={{ opacity: 1, rotate: -3, y: 0 }}
          transition={{ duration: 0.9, delay: reduced ? 0 : 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <button type="button" onClick={() => setArtOpen(project.cover)} className="artwork-open" aria-label={`Enlarge ${project.name} artwork`}>
            <ProjectImage image={project.cover} priority sizes="(max-width: 700px) 90vw, 48vw" />
            <span className="artwork-expand">
              <Maximize2 size={18} />
            </span>
          </button>
          <figcaption className="mono">
            <span>
              {isVi ? 'Dự án chọn lọc' : 'Selected work'} / {project.name}
            </span>
            <ArrowUpRight size={15} />
          </figcaption>
        </motion.figure>
        <div className="hero-bottom mono">
          <span>{isVi ? 'Cuộn để khám phá ý tưởng' : 'Scroll to discover the thinking'}</span>
          <span>BART / Portfolio 2026</span>
        </div>
      </section>
      <div className="story-marquee" aria-hidden="true">
        <div className="story-marquee-track">
          {[0, 1, 2, 3].map((i) => (
            <span key={i}>
              Senior Art <b>✦</b> {isVi ? 'Thiết kế hình ảnh' : 'Image making'} <b>✦</b> {isVi ? 'Kể chuyện bằng hình ảnh' : 'Visual storytelling'}{' '}
              <b>✦</b> {project.name} <b>✦</b>
            </span>
          ))}
        </div>
      </div>
      <section className="idea-section" id="idea">
        <div className="content-width idea-grid">
          <Reveal>
            <p className="eyebrow">01 / {isVi ? 'Ý tưởng' : 'The idea'}</p>
            <h2>{isVi && project.question_vi ? project.question_vi : project.question}</h2>
          </Reveal>
          <Reveal className="idea-body" delay={0.12}>
            <p className="large-copy">{isVi && project.idea_vi ? project.idea_vi : project.idea}</p>
            <div className="idea-disciplines mono">
              <span>◆ {isVi && project.role_vi ? project.role_vi : project.role}</span>
              <span>◆ {project.client}</span>
              <span>◆ {project.year}</span>
            </div>
          </Reveal>
        </div>
      </section>
      <DirectionSequence project={project} onOpen={setArtOpen} />
      <section className="process-section" id="process">
        <div className="content-width">
          <div className="process-heading">
            <Reveal>
              <p className="eyebrow">03 / {isVi ? 'Bộ sưu tập' : 'The collection'}</p>
              <h2>
                {(isVi && project.closing_vi ? project.closing_vi : project.closing)[0]}
                <br />
                {(isVi && project.closing_vi ? project.closing_vi : project.closing)[1]}
              </h2>
            </Reveal>
            <Reveal className="process-intro">
              <p className="large-copy">
                {isVi && project.category_vi ? project.category_vi : project.category}
                <br />
                <span className="gallery-instruction">{isVi ? 'Chọn hình bất kỳ để xem chi tiết.' : 'Select any image for a closer look.'}</span>
              </p>
            </Reveal>
          </div>
          <div className={`project-gallery ${project.slug === 'ganh-hoi' ? 'gallery-editorial' : ''}`}>
            {project.gallery.map((panel, index) => (
              <Reveal key={panel.image.src} className={`gallery-panel ${panel.layout || ''}`.trim()}>
                <figure>
                  <button
                    type="button"
                    className="gallery-image-button"
                    onClick={() => setArtOpen(panel.image)}
                    aria-label={`Enlarge ${isVi && panel.title_vi ? panel.title_vi : panel.title}`}
                  >
                    <ProjectImage
                      image={panel.image}
                      sizes={panel.layout === 'portrait' ? '(max-width: 700px) 87vw, 40vw' : '(max-width: 700px) 87vw, 80vw'}
                    />
                    <span className="artwork-expand">
                      <Maximize2 size={18} />
                    </span>
                  </button>
                  <figcaption>
                    <span className="mono">{String(index + 1).padStart(2, '0')}</span>
                    <div className="gallery-caption-copy">
                      <h3>{isVi && panel.title_vi ? panel.title_vi : panel.title}</h3>
                      <p>{isVi && panel.text_vi ? panel.text_vi : panel.text}</p>
                    </div>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="outcome-section" id="outcome">
        <div className="outcome-grid" aria-hidden="true" />
        <div className="content-width outcome-content">
          <Reveal>
            <p className="eyebrow">04 / {isVi ? 'Kết quả' : 'The outcome'}</p>
            <h2>
              {(isVi && project.statement_vi ? project.statement_vi : project.statement).split('\n').map((line, i) => (
                <span key={i}>
                  {line}
                  <br />
                </span>
              ))}
            </h2>
            <p>{isVi && project.outcome_vi ? project.outcome_vi : project.outcome}</p>
          </Reveal>
          <div className="outcome-glyph" aria-hidden="true">
            <ProjectGlyph variant={project.variant} />
          </div>
        </div>
        <div className="content-width outcome-footer mono">
          <span>{isVi && project.category_vi ? project.category_vi : project.category}</span>
          <span>BART / {project.year}</span>
        </div>
      </section>
      <section className="next-section" id="next-project">
        <div className="content-width">
          <p className="eyebrow">( {isVi ? 'Một câu chuyện khác?' : 'One more story?'} )</p>
          <Link
            className="next-project-link"
            href={`/projects/${nextProject.slug}`}
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              openProject(nextProject.slug);
            }}
          >
            <div className="next-glyph">
              <ProjectGlyph variant={nextProject.variant} />
            </div>
            <div className="next-project-copy">
              <span className="mono">
                {isVi ? 'Tiếp theo' : 'Up next'} / 0{nextProject.variant + 1}
              </span>
              <h2>{nextProject.name}</h2>
            </div>
            <ArrowUpRight className="next-arrow" />
          </Link>
          <div className="story-contact">
            <div className="story-contact-copy">
              <span className="mono">BART / {isVi ? 'Câu chuyện tiếp theo' : 'The next story'}</span>
              <h3>{isVi ? 'Có điều muốn hỏi?' : 'Got a question?'}</h3>
              <p>
                {isVi
                  ? 'Nhấn vào BART để hỏi nhanh về dự án, hoặc gửi email để bắt đầu câu chuyện của bạn.'
                  : 'Tap BART for quick answers about this project, or email me to start a story of your own.'}
              </p>
              <a href={`mailto:${contact.email}`}>
                <span>{isVi ? 'Gửi email' : 'Email me'}</span>
                <ArrowUpRight size={18} />
              </a>
            </div>
            <div ref={contactGuideRef} className="story-contact-mascot-anchor">
              <button
                type="button"
                className="story-contact-mascot"
                onClick={() => setOpenGuide((prev) => (prev === 'contact' ? null : 'contact'))}
                aria-label={isVi ? 'Hỏi BART' : 'Ask BART'}
                aria-expanded={openGuide === 'contact'}
              >
                <FollowMascot lookLeft />
                <span className="mono">{isVi ? 'Hỏi mình nhé' : 'Ask me anything'}</span>
              </button>
              <GuideDialog
                open={openGuide === 'contact'}
                onClose={() => setOpenGuide(null)}
                project={project}
                placement="up"
                anchorRef={contactGuideRef}
              />
            </div>
          </div>
          <footer className="story-footer">
            <Link href="/" className="wordmark" aria-label="BART home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="wordmark-logo" src={assetPath('/assets/logo.svg')} alt="BART" />
            </Link>
            <Link href="/#project-index" className="story-footer-back">
              <ArrowLeft size={15} />
              <span>{isVi ? 'Tất cả dự án' : 'All projects'}</span>
            </Link>
            <span className="mono">Portfolio / 2026</span>
          </footer>
        </div>
      </section>
      <nav className="chapter-nav" aria-label={isVi ? 'Các chương dự án' : 'Project chapters'}>
        {chapters.map((chapter, index) => (
          <button
            type="button"
            key={chapter.id}
            onClick={() => goTo(index)}
            aria-label={`Go to ${isVi && chapter.label_vi ? chapter.label_vi : chapter.label}`}
            aria-current={active === index ? 'location' : undefined}
          >
            <span>{isVi && chapter.label_vi ? chapter.label_vi : chapter.label}</span>
            <i />
          </button>
        ))}
      </nav>
      <motion.div
        ref={floatingGuideRef}
        className="story-guide"
        data-side={guideSide}
        data-v={guideV}
        animate={{ x: guideX, y: guideY }}
        transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 52, damping: 15 }}
      >
        <button
          type="button"
          onClick={() => setOpenGuide((prev) => (prev === 'floating' ? null : 'floating'))}
          aria-expanded={openGuide === 'floating'}
          aria-label={isVi ? 'Hỏi BART về dự án' : 'Ask BART about this project'}
        >
          <span className="guide-bubble">
            {isVi && chapters[active]?.hint_vi
              ? chapters[active].hint_vi
              : chapters[active]?.hint ?? (isVi ? 'Nhấn để hỏi mình về dự án.' : 'Tap me for quick answers.')}
          </span>
          <span className="story-guide-avatar">
            <FollowMascot lookLeft={guideSide === 'left'} />
          </span>
        </button>
        <GuideDialog
          open={openGuide === 'floating'}
          onClose={() => setOpenGuide(null)}
          project={project}
          placement={guideV}
          anchorRef={floatingGuideRef}
        />
      </motion.div>
      <div className="story-utilities">
        <span className="reading-count mono">{String(percent).padStart(3, '0')} / 100</span>
        <MotionToggle />
      </div>
      <dialog
        className="art-dialog"
        ref={dialog}
        onCancel={() => setArtOpen(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setArtOpen(null);
        }}
        aria-label={`${project.name} artwork preview`}
      >
        <button type="button" className="dialog-close" onClick={() => setArtOpen(null)} aria-label={isVi ? 'Đóng xem trước' : 'Close artwork preview'}>
          <X size={24} />
        </button>
        {artOpen && (
          <>
            <ProjectImage image={artOpen} sizes="95vw" />
            <div className="dialog-caption">
              <p className="mono">{artOpen.alt}</p>
              <a href={assetPath(artOpen.src)} target="_blank" rel="noreferrer">
                {isVi ? 'Mở ảnh gốc ↗' : 'Open full image ↗'}
              </a>
            </div>
          </>
        )}
      </dialog>
    </main>
  );
}
