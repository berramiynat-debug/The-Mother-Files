import { useState } from 'react';
import '@fontsource-variable/caveat';
import { Archive, BookOpen, Database, GitBranch, Radio, RotateCcw, Server } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeading, Picture, SpoilerToggle, Status } from '../components/UI.jsx';
import { useArchive } from '../context/archiveContext.js';
import { caseTitle } from '../data/investigation.js';
import { memories } from '../data/memories.js';
import MemoryBook from '../features/collection/MemoryBook.jsx';
import { useResource } from '../hooks/useResource.js';
import { compareIdentities, protectedName } from '../services/normalizers/records.js';
import { himymCharacterService } from '../services/providers/himymCharacterService.js';
import { tmdbImage, tmdbService } from '../services/providers/tmdbService.js';
import { tvmazeService } from '../services/providers/tvmazeService.js';

const getShow = () => tmdbService('show');
const getImages = () => tmdbService('images');
const providers = [
  ['TVmaze', 'Canonical series, season, episode, actor, and character records.', 'https://www.tvmaze.com/api', 'CC BY-SA for API data. See TVmaze for its attribution and licensing terms.'],
  ['TMDB', 'Supplementary portraits, season art, episode stills, and backdrops.', 'https://www.themoviedb.org/tv/1100-how-i-met-your-mother', 'This product uses the TMDB API but is not endorsed or certified by TMDB.'],
  ['HIMYM Character API', 'Community alias and occupation records, plus short random quotes.', 'https://github.com/hrithik73/himym-api', 'Used via public GET endpoints. Cast attribution comes from TVmaze.'],
  ['MacLaren’s Pub API', 'Reviewed FastAPI reference project.', 'https://github.com/aashikmathew/himym-maclarens-api', 'The pub uses independently written fiction and chimes.'],
  ['HIMYM Archive API', 'Reviewed Flask reference project.', 'https://github.com/joshshep97/himym_api', 'The evidence board uses first-party TVmaze requests through an independent adapter.'],
  ['GroqCloud', 'Optional conversation in The Mosby Margins.', 'https://console.groq.com/docs/model/openai/gpt-oss-20b', 'Groq writes replies using reviewed case notes and recent chat. Guided hints work offline.'],
];
const stateLabel = (resource) => resource.loading ? 'Checking' : resource.error ? 'Unavailable' : 'Healthy';

function CaseFile() {
  return <section className="panel architecture">
    <p className="eyebrow">Technical annex</p><h2>Case File 3355</h2>
    <ol className="flow" aria-label="API data flow">
      {[[Database, 'Providers', 'TVmaze supplies canon. The Character API adds aliases and quotations.'],
        [Server, 'TMDB proxy', 'Allowlisted routes resolve show and image data server-side.'],
        [GitBranch, 'Normalizers', 'Check types, strip HTML, deduplicate, and compare actor fields.'],
        [Archive, 'React routes', 'Resource hooks handle requests. Context stores local progress.']].map(([Icon, title, copy]) =>
        <li key={title}><Icon size={23} /><h3>{title}</h3><p>{copy}</p></li>)}
    </ol>
    <p>React Router handles dynamic URLs and lazy routes. Request caching belongs to the provider layer. The optional notebook sends custom questions, recent chat, and reviewed case context through a separate server endpoint. Deductions advance in The Mystery.</p>
  </section>;
}

function Ambiguity() {
  const [answer, setAnswer] = useState('');
  const { unlock } = useArchive();
  return <section className="panel ambiguity">
    <p className="eyebrow">Perception test</p><h2>One drawing, two readings.</h2>
    <svg className={answer === 'Rabbit' ? 'flipped' : ''} viewBox="0 0 200 115" width="200" height="115" role="img" aria-label="Original line drawing that can look like a duck or a rabbit"><path d="M166 95c-13-9-13-23-19-36-9-23-31-39-55-27-13 6-17 15-24 13S26 24 12 28c8 12 33 27 48 30-15-2-38-3-45 4 11 9 33 10 52 11 5 15 13 28 30 32 17 3 38-4 49-11" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><circle cx="91" cy="58" r="4" fill="currentColor" /></svg>
    <div className="chip-row">{['Duck', 'Rabbit'].map((value) => <button className="tag" key={value} aria-pressed={answer === value}
      onClick={() => { setAnswer(value); unlock('duck'); }}>{value}</button>)}</div>
    {answer && <p className="note" role="status">{answer === 'Duck' ? 'The two long shapes form the duck’s bill.' : 'The same shapes become the rabbit’s ears.'}</p>}
  </section>;
}

export function Collection() {
  const { state, reset } = useArchive();
  const [confirm, setConfirm] = useState(false);
  const unlocked = new Set(state.unlocked);
  const count = memories.filter(({ id }) => unlocked.has(id)).length;
  const pct = Math.round(count / memories.length * 100);
  const wallNotes = state.spoilers ? state.wall : state.wall.filter(({ season }) => season && season < 8);
  return <section className="wrap page collection-page">
    <PageHeading eyebrow="Local archive" title="Recovered memories.">
      <div className="collection-progress"><p><span><strong>{count} / {memories.length}</strong> recovered</span><strong>{pct}%</strong></p>
        <progress aria-label="Memory collection completion" value={count} max={memories.length} /></div>
    </PageHeading>
    <MemoryBook unlocked={unlocked} />
    <section className="memory-wall" aria-labelledby="memory-wall-title">
      <div className="panel-heading"><h2 id="memory-wall-title" className="subheading">Memory wall</h2>{state.wall.length > 0 && <SpoilerToggle />}</div>
      <div className="memory-wall-board">
        {state.wall.length ? <ul className="memory-wall-notes" role="list">
          {wallNotes.map(({ id, author }) => <li className="memory-wall-note" key={id}>
            <p><strong>{author}</strong><span>Voice print recovered</span></p>
          </li>)}
          {wallNotes.length < state.wall.length && <li className="memory-wall-note memory-wall-sealed">Unclassified and late-season voices under seal</li>}
        </ul> : <p className="memory-wall-note memory-wall-intro">Guess who said it in <Link to="/games?game=narrator">Quote Detective</Link> to pin your first note.</p>}
      </div>
    </section>
    {(state.connections.length > 0 || state.aliases.length > 0) && <div className="collection-records">
      {state.connections.length > 0 && <Link className="text-link" to="/evidence" state={{ season: state.connections.at(-1) }}>Review filed seasons ({state.connections.length})</Link>}
      {state.aliases.length > 0 && <Link className="text-link" to="/characters">Character dossiers · {state.aliases.length} aliases filed</Link>}
    </div>}
    {state.unlocked.includes('case3355') && <CaseFile />}
    <div className="reset-row">
      {confirm ? <><p>Clear your recovered files, story progress, favorites, and preferences?</p>
        <button className="button danger" onClick={() => { reset(); setConfirm(false); }}>Clear archive data</button><button className="button secondary" onClick={() => setConfirm(false)}>Cancel</button></>
        : <button className="button secondary" onClick={() => setConfirm(true)}><RotateCcw size={17} /> Reset local progress</button>}
    </div>
  </section>;
}

export function Sources() {
  const { state, unlock } = useArchive();
  const cast = useResource('cast', tvmazeService.characters);
  const identities = useResource('identities', himymCharacterService.identities);
  const show = useResource('tmdb-show', getShow);
  const images = useResource(state.spoilers ? 'tmdb-images' : null, getImages);
  const [code, setCode] = useState('');
  const [feedback, setFeedback] = useState('');
  const visual = tmdbImage(images.data?.backdrops?.[0] || show.data?.backdrop, 'w780');
  const statuses = new Map([
    ['TVmaze', stateLabel(cast)], ['TMDB', stateLabel(show)],
    ['HIMYM Character API', stateLabel(identities)],
    ['GroqCloud', 'Optional · on demand'],
  ]);

  return <section className="wrap page">
    <PageHeading eyebrow="Engineering & credits" title="Archive integrity." description="Here’s where I got the records. When two sources disagree, check who actually keeps the original credit." />
    <div className="grid md:grid-cols-2 gap-4 source-grid">
      {providers.map(([name, purpose, url, rights]) => {
        const status = statuses.get(name) ?? 'Reference project';
        return <article className="panel source" key={name}>
          <span className={'health ' + (status === 'Healthy' ? 'healthy' : '')}><Radio size={14} aria-hidden="true" /> {status}</span>
          <h2>{name}</h2><p>{purpose}</p>
          {name === 'TMDB' && <a className="tmdb-logo" href="https://www.themoviedb.org" target="_blank" rel="noreferrer"><img src="/tmdb.svg" alt="The Movie Database" width="96" /></a>}
          <p className="credit">{rights}</p><a className="text-link" href={url} target="_blank" rel="noreferrer">About {name}</a>
        </article>;
      })}
    </div>
    <section className="panel">
      <div className="panel-heading"><div><p className="eyebrow">Field-level comparison</p><h2>Cast attribution</h2></div><SpoilerToggle /></div>
      <Status resource={cast}><Status resource={identities}>
        {cast.data?.length ? <div className="table-scroll"><table><thead><tr><th scope="col">Character</th><th scope="col">Canonical actor · TVmaze</th><th scope="col">Community record</th></tr></thead>
          <tbody>{compareIdentities(cast.data, identities.data ?? []).filter(({ name, actor }) => state.spoilers || (!protectedName(name) && !protectedName(actor))).map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.actor}</td><td>{row.status}</td></tr>)}</tbody></table></div>
          : <p>No TVmaze cast records to compare.</p>}
      </Status></Status>
    </section>
    {visual && state.spoilers && <figure className="source-art"><Picture src={visual} alt="Series backdrop from TMDB" /><figcaption>{show.data?.name || 'Series backdrop'} · TMDB</figcaption></figure>}
    <form className="panel integrity-form" onSubmit={(event) => {
      event.preventDefault();
      if (code.trim() === '3355') { unlock('case3355'); setFeedback('Technical annex recovered.'); }
      else setFeedback('That file is sealed. Check the course number in About.');
    }}>
      <label className="field-label">Technical annex file number <input value={code} maxLength={10} onChange={(event) => setCode(event.target.value)} placeholder="File number" inputMode="numeric" required /></label>
      <button className="button secondary" type="submit">Open file</button>{feedback && <p role="status">{feedback}</p>}
    </form>
    {state.unlocked.includes('case3355') && <CaseFile />}
  </section>;
}

export function About() {
  return <section className="wrap page">
    <PageHeading eyebrow="SE 3355 · Web Programming" title="About the archive." description="An interactive wiki and an original, unofficial How I Met Your Mother mystery." />
    <div className="panel"><BookOpen size={29} aria-hidden="true" /><h2>One show, two ways in.</h2>
      <p>Browse the TVmaze series archive or investigate the missing Fifth Alibi page as one of Ted’s children. Your sibling helps you check Ted’s version against the signed records.</p>
      <p>This educational fan project is independent of the show’s rights holders. The original mystery, illustrations, and sounds were made for this project.</p>
      <div className="button-row"><Link className="button secondary" to="/sources">Sources and attribution</Link><Link className="button secondary" to="/story">{caseTitle}</Link></div>
    </div><Ambiguity />
  </section>;
}
