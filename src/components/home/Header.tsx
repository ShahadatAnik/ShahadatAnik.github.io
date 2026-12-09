import { Menu, X } from 'lucide-react'
import { B, Brand, LanguageSwitch, LanguageToggle, ThemeToggle, useLang } from '@/components/ui'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { NAV_ITEMS, localized } from '@/data/i18n'
import { PROFILE_DATA } from '@/data/content'
import { useActiveIndicator } from '@/hooks/useActiveIndicator'
import { useActiveSection } from '@/hooks/useActiveSection'

const NAV_HASHES = NAV_ITEMS.map((item) => item.hash)

export function Header() {
  const lang = useLang()
  const [menuOpen, setMenuOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const switchRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  // While the mobile menu is open, Escape closes it (focus goes back to the button) and so does a tap outside the header.
  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [menuOpen])

  // One passive, frame-throttled scroll listener: the progress bar is a compositor-only scaleX set directly on the element,
  // and React state changes only when a threshold is crossed.
  const progressRef = useRef<HTMLDivElement>(null)
  const [atBottom, setAtBottom] = useState(false)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${p})`
      setCompact((previous) => (previous === y > 90 ? previous : y > 90))
      setAtBottom((previous) => (previous === p > 0.985 ? previous : p > 0.985))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])
  const section = useActiveSection(NAV_HASHES)
  const activeHash = atBottom ? NAV_HASHES[NAV_HASHES.length - 1] : section

  useActiveIndicator(navRef, 'a.active', 'nav', [activeHash, lang])
  useActiveIndicator(switchRef, '[data-lang].active', 'language', [lang])

  const navStyle = { '--nav-opacity': activeHash ? '1' : '0' } as CSSProperties
  const links = (mark: boolean, onClick?: () => void) =>
    NAV_ITEMS.map((item) => (
      <a
        key={item.hash}
        href={`#${item.hash}`}
        className={mark && activeHash === item.hash ? 'active' : undefined}
        aria-current={mark && activeHash === item.hash ? 'location' : undefined}
        onClick={onClick}
      >
        <B value={item.label} />
      </a>
    ))

  return (
    <>
      <a className="skip" href="#main">Skip to content / 본문으로 건너뛰기</a>
      <div ref={progressRef} className="scroll-progress" style={{ transform: 'scaleX(0)' }} aria-hidden="true" />
      <header ref={headerRef} className={compact ? 'header is-compact' : 'header'}>
        <div className="header-inner">
          <Brand href="#home" ariaLabel={localized(lang, `${PROFILE_DATA.profile.nameEn}, home`, `${PROFILE_DATA.profile.nameEn}, 홈`)} />
          <nav ref={navRef} className="desktop-nav" aria-label="Main navigation" data-has-active={String(Boolean(activeHash))} style={navStyle}>
            <span className="nav-active-indicator" aria-hidden="true" />
            {links(true)}
          </nav>
          <div className="header-tools">
            <LanguageSwitch innerRef={switchRef} lang={lang} target={{ to: '/{-$locale}' }} className="language-switch" indicator />
            <LanguageToggle lang={lang} target={{ to: '/{-$locale}' }} className="language-toggle" />
            <ThemeToggle />
            <button
              ref={menuButtonRef}
              id="menu-toggle"
              type="button"
              className="icon-button menu-button"
              aria-label={menuOpen ? 'Close navigation / 메뉴 닫기' : 'Open navigation / 메뉴 열기'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>
        <nav id="mobile-nav" className="mobile-nav" aria-label={localized(lang, 'Mobile navigation', '모바일 내비게이션')} hidden={!menuOpen}>
          {links(false, () => setMenuOpen(false))}
          <LanguageSwitch lang={lang} target={{ to: '/{-$locale}' }} className="mobile-language" onSelect={() => setMenuOpen(false)} />
        </nav>
      </header>
    </>
  )
}
