import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Archive, ChevronDown, FolderOpen, Menu, Volume2, VolumeX, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useMatch, useNavigationType } from 'react-router-dom';
import { useArchive } from '../context/archiveContext.js';
import Intro, { UmbrellaOpening } from './Intro.jsx';
import MemoryBookCompanion from './MemoryBookCompanion.jsx';

const links = [
  ['/', 'Home'], ['/characters', 'Characters'], ['/seasons', 'Seasons'], ['/episodes', 'Episodes'],
  ['/pub', 'The Pub'], ['/games', 'Games'], ['/story', 'The Mystery'],
];
const extras = [['/cast', 'Cast'], ['/quotes', 'Quotes'], ['/evidence', 'Evidence board'], ['/sources', 'Sources'], ['/about', 'About']];
const archiveTitle = 'Legendiary! | A HIMYM Fan Archive';

export default function Layout() {
  const { state, set, notice, intro, setIntro, chime } = useArchive();
  const location = useLocation();
  const inInvestigation = useMatch('/story') !== null;
  const navigation = useNavigationType();
  const [menuPath, setMenuPath] = useState('');
  const [morePath, setMorePath] = useState('');
  const positions = useRef(new Map());
  const main = useRef(null);
  const menuButton = useRef(null);
  const moreButton = useRef(null);
  const route = location.pathname + location.search;
  const focusedRoute = useRef(route);
  const key = location.key;
  const menu = menuPath === key;
  const more = morePath === key;

  function closeNavigation() {
    setMenuPath('');
    setMorePath('');
  }

  function escapeNavigation(event) {
    if (event.key !== 'Escape') return;
    if (more) {
      setMorePath('');
      moreButton.current?.focus();
    } else if (menu) {
      closeNavigation();
      menuButton.current?.focus();
    }
  }
  useLayoutEffect(() => {
    const record = () => positions.current.set(key, window.scrollY);
    const destination = navigation === 'POP' ? positions.current.get(key) ?? 0 : 0;
    window.scrollTo(0, destination);
    const frame = requestAnimationFrame(() => window.scrollTo(0, destination));
    window.addEventListener('scroll', record, { passive: true });
    return () => { window.removeEventListener('scroll', record); cancelAnimationFrame(frame); };
  }, [key, navigation]);
  useEffect(() => {
    if (!intro) return undefined;
    const previousFocus = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
      if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({ preventScroll: true });
      else document.getElementById('main')?.focus({ preventScroll: true });
    };
  }, [intro]);
  useEffect(() => {
    if (intro || focusedRoute.current === route) return;
    focusedRoute.current = route;
    main.current?.focus({ preventScroll: true });
  }, [intro, route]);
  useEffect(() => {
    const content = main.current;
    if (!content) return;
    function updateTitle() {
      const heading = content.querySelector('h1')?.textContent.trim().replace(/\.$/, '');
      const title = location.pathname !== '/' && heading ? heading + ' | Legendiary!' : archiveTitle;
      if (document.title !== title) document.title = title;
    }
    updateTitle();
    const observer = new MutationObserver(updateTitle);
    observer.observe(content, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [location.pathname, route]);

  return <>
    <div inert={intro ? true : undefined}>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="site-header" onKeyDown={escapeNavigation}>
        <div className="nav-inner">
          <Link to="/" className="brand" aria-label="Legendiary! home" onClick={closeNavigation}><img src="/playbook.svg" alt="" width="40" height="40" /><span>Legen<strong>diary</strong>!</span></Link>
          <nav className={'main-nav ' + (menu ? 'is-open' : '')} id="main-navigation" aria-label="Main navigation">
            {links.map(([url, name]) => <NavLink end={url === '/'} to={url} key={url} onClick={closeNavigation}>{name}</NavLink>)}
            <div className="nav-more" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setMorePath(''); }}>
              <button type="button" ref={moreButton} aria-expanded={more} aria-controls="more-navigation"
                onClick={() => setMorePath(more ? '' : key)}>More <ChevronDown size={13} aria-hidden="true" /></button>
              <div className="nav-dropdown" id="more-navigation" hidden={!more}>{extras.map(([url, name]) => <NavLink key={url} to={url} onClick={closeNavigation}>{name}</NavLink>)}</div>
            </div>
          </nav>
          <div className="nav-actions flex items-center">
            <button className="icon-button sound-toggle" aria-label={state.sound ? 'Mute sound' : 'Enable sound'} title="Sound preference" onClick={() => { set('sound', !state.sound); chime(!state.sound); }}>{state.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
            <button className="icon-button hamburger" ref={menuButton} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}
              aria-controls="main-navigation" onClick={() => { setMenuPath(menu ? '' : key); setMorePath(''); }}>{menu ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </div>
      </header>
      <MemoryBookCompanion />
      {state.story && !inInvestigation && <div className="investigation-return">
        <div className="wrap">
          <Link className="investigation-return-link" to="/story"><FolderOpen size={17} aria-hidden="true" /> Back to investigation</Link>
        </div>
      </div>}
      <main id="main" tabIndex={-1} ref={main}><Suspense fallback={<div className="wrap page" role="status">Opening file…</div>}><Outlet /></Suspense></main>
      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div><Link to="/" className="brand"><img src="/playbook.svg" alt="" width="33" height="33" /><span>Legen<strong>diary</strong>!</span></Link><p>An unofficial How I Met Your Mother fan archive.</p></div>
          <nav aria-label="Footer links">
            <button onClick={() => setIntro(true)}>Replay intro</button>
            <Link to="/sources">Sources &amp; credits</Link>
            <Link to="/about">About</Link>
          </nav>
        </div>
      </footer>
    </div>
    {intro && <Intro />}
    <UmbrellaOpening />
    {notice && location.pathname !== '/pub' && <div className={inInvestigation ? 'sr-only' : 'toast'} role="status"><Archive size={19} /> {notice}</div>}
  </>;
}
