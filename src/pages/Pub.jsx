import { useState } from 'react';
import { BookOpen, Briefcase, Coffee, Mail, Music, NotebookPen, Phone, Sofa } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeading, SpoilerToggle } from '../components/UI.jsx';
import { useArchive } from '../context/archiveContext.js';
import { memories } from '../data/memories.js';
import { himymCharacterService } from '../services/providers/himymCharacterService.js';
import { maclarensService } from '../services/providers/maclarensService.js';
import { quoteIsSafe } from '../services/normalizers/records.js';

const objects = [
  ['telephone', 'Telephone', Phone, 8, 28], ['jukebox', 'Jukebox', Music, 23, 47], ['notebook', 'Bartender’s notebook', NotebookPen, 35, 71],
  ['coaster', 'Coaster', Coffee, 52, 72], ['booth', 'Corner booth', Sofa, 72, 55], ['envelope', 'Sealed envelope', Mail, 89, 59],
  ['suitcase', 'Suitcase', Briefcase, 88, 83],
];
const boothCode = memories.find(({ id }) => id === 'bro');

function Telephone() {
  const [message, setMessage] = useState('');
  const { unlock, chime } = useArchive();
  const speak = (line) => { setMessage(line); unlock('telephone'); chime(); };
  return <><p>In this old recording, Dad calls the pub for advice. He wants to invite the person sketching by the window to take the spare seat at the booth. How should he break the ice?</p>
    <div className="choice-grid"><button className="choice" onClick={() => speak('Dad asks about the sketch. Twenty minutes later, they’re making a map of the neighborhood. Your sibling points out that this is still technically him introducing himself.')}>Ask about the sketch</button>
      <button className="choice" onClick={() => speak('Dad announces a booth design contest. The stranger hands him a pencil and tells him to enter. Dad spends the next half hour specifying the seat depth.')}>Pitch a booth design contest</button></div>
    {message && <p className="note" aria-live="polite">{message}</p>}</>;
}

function Jukebox() {
  const { chime, state, set } = useArchive();
  const [result, setResult] = useState({ loading: false });
  const play = async () => {
    setResult({ loading: true });
    chime();
    try {
      const row = await himymCharacterService.randomQuote();
      setResult({ loading: false, row });
    } catch { setResult({ loading: false, error: true }); }
  };
  const { row } = result;
  return <><p>Play a short line from the community quote archive. Tracks without an episode date stay sealed until you allow spoilers. Site sound adds the jukebox chime.</p>
    <div className="button-row"><button className="button primary" disabled={result.loading} onClick={play}>{result.loading ? 'Tuning…' : 'Play a random track'}</button>
      <button className="button secondary" onClick={() => { set('sound', !state.sound); chime(!state.sound); }}>{state.sound ? 'Mute site sound' : 'Enable site sound'}</button>
      <SpoilerToggle />
    </div>
    {row && <p className="note" aria-live="polite">{quoteIsSafe(row, state.spoilers)
      ? <>“{row.line}” — {row.author} · {row.source}</>
      : 'This track is sealed in spoiler-safe mode.'}</p>}
    {result.error && <p className="note" role="status">The jukebox could not recover a line. Try playing another random track.</p>}</>;
}

function Coaster() {
  const [choice, setChoice] = useState('');
  const [index, setIndex] = useState(0);
  const note = maclarensService.pick('joke', index);
  return <><p className="note" aria-live="polite">{note.text}</p><p className="credit">{note.source}</p>
    <button className="button secondary" onClick={() => setIndex(index + 1)}>Turn the coaster</button>
    <h3>Series trivia</h3><p>What year did How I Met Your Mother premiere?</p>
    <div className="chip-row">{['2004', '2005', '2006'].map((year) => <button className="tag" aria-pressed={choice === year} key={year} onClick={() => setChoice(year)}>{year}</button>)}</div>
    {choice && <p role="status">{choice === '2005' ? 'Correct. The pilot aired on September 19, 2005.' : <>Check the first season on <Link className="text-link" to="/seasons">the series timeline</Link> and try again.</>}</p>}</>;
}

function Notebook() {
  const { unlock } = useArchive();
  const [index, setIndex] = useState(0);
  const [rulebookOpen, setRulebookOpen] = useState(false);
  const note = maclarensService.pick('fact', index);
  return <><p className="note" aria-live="polite">{note.text}</p><p className="credit">{note.source}</p>
    <div className="button-row"><button className="button secondary" onClick={() => setIndex(index + 1)}>Next notebook entry</button>
      <button className="button secondary" aria-expanded={rulebookOpen} aria-controls="booth-rulebook" onClick={() => {
        setRulebookOpen(!rulebookOpen);
        if (!rulebookOpen) unlock(boothCode.id);
      }}>{rulebookOpen ? 'Fold the rulebook' : 'Read the folded rulebook'}</button>
      <Link className="button secondary" to="/collection"><BookOpen size={16} aria-hidden="true" /> Read recovered memories</Link></div>
    <div className="note" id="booth-rulebook" hidden={!rulebookOpen}>
      <h3>{boothCode.title}</h3><p>{boothCode.description}</p>
    </div></>;
}

function Booth({ onInspect }) {
  const [message, setMessage] = useState('');
  const { state, unlock } = useArchive();
  const photoRecovered = state.unlocked.includes('photo');
  const photoAction = photoRecovered ? 'Booth photograph recovered' : 'Inspect the booth photograph';
  const ask = (line) => { onInspect(); setMessage(line); };
  return <><p>Aunt Lily saved the corner table. Ask her about the case or inspect the photograph she brought from the booth.</p>
    <button type="button" className="booth-photo" aria-label={photoAction} aria-disabled={photoRecovered}
      onClick={photoRecovered ? undefined : () => { onInspect(); unlock('photo'); }}>
      <img src="/booth-group-photo.webp" alt="Five friends posing together at MacLaren’s corner booth" width="768" height="512" />
      <span>{photoAction}</span>
    </button>
    <div className="choice-grid"><button className="choice" onClick={() => ask('Aunt Lily: “Start with the signed records in Barney’s envelope. Your dad can remember every drink and still get the order wrong.”')}>Ask about The Fifth Alibi</button>
      <button className="choice" onClick={() => ask('Aunt Lily: “A reservation tells you who the booth was booked for. For what actually happened that night, check the records the bar kept afterward.”')}>Ask about the booth reservation</button></div>
    {message && <p className="note" aria-live="polite">{message}</p>}
    <div className="button-row">
      <Link className="text-link" to="/story">Open the investigation</Link>
    </div></>;
}

export default function Pub() {
  const { unlock, set, state, notice } = useArchive();
  const [object, setObject] = useState('booth');
  const active = objects.find(([id]) => id === object);
  const suitcaseUnlocked = state.pubObjects.includes('envelope');
  const inspected = objects.filter(([id]) => state.pubObjects.includes(id)).length;
  const inspect = (id) => set('pubObjects', (seen) => seen.includes(id) ? seen : [...seen, id]);
  const onSelect = (id) => {
    setObject(id);
    inspect(id);
    if (id === 'envelope') unlock('envelope');
  };
  const Screen = { telephone: Telephone, jukebox: Jukebox, coaster: Coaster, notebook: Notebook, booth: Booth }[object];
  return <section className="wrap page pub-page">
    <PageHeading eyebrow="MacLaren’s · Original interactive fiction" title="After dark." description="Kids, this was our booth. I saved a little of the place in the archive. Try the phone, the notebook, or anything your aunt Lily would tell you to put back." />
    <div className="pub-explorer">
      <div>
        <div className="pub-scene" role="group" aria-label="Objects in MacLaren’s">
          <img src="/pub.webp" alt="A warmly lit neighborhood pub with a wall telephone, jukebox, and corner booth" />
          <div className="pub-spotlight" aria-hidden="true" style={{ '--pub-x': active[3] + '%', '--pub-y': active[4] + '%' }} />
          {objects.map(([id, title, Icon, x, y]) => <button className="scene-spot" key={id} aria-label={title} aria-pressed={object === id}
            data-inspected={state.pubObjects.includes(id)} style={{ left: x + '%', top: y + '%' }} onClick={() => onSelect(id)}><Icon size={18} aria-hidden="true" /></button>)}
        </div>
        <div className="pub-inspector-bar">
          <p role="status"><strong key={object}>{active[1]}</strong><span>{inspected}/{objects.length} objects inspected</span></p>
          <a className="text-link" href="#pub-inspector" onClick={() => inspect(object)}>View details</a>
          {notice && <p className="pub-found" role="status">{notice}</p>}
        </div>
        <div className="chip-row pub-tools">{objects.map(([id, title, Icon]) => <button key={id} className="tag" aria-pressed={object === id} onClick={() => onSelect(id)}><Icon size={15} /> {title}</button>)}</div>
      </div>
      <section className="panel pub-inspector" key={object} id="pub-inspector" tabIndex={-1}><h2>{active[1]}</h2>
        {Screen && <Screen onInspect={() => inspect(object)} />}
        {object === 'envelope' && <><p className="note">Barney marked the envelope “For the Mosby kids.” Inside is a note about the missing Playbook page, The Fifth Alibi. On the back, he wrote the combination for his suitcase.</p><Link to="/story" className="button secondary">Open the investigation</Link></>}
        {object === 'suitcase' && <><p>{suitcaseUnlocked ? 'The suitcase holds Barney’s Playbook mini-game. Make five decisions about a night at MacLaren’s.' : 'Barney locked the suitcase. Check his sealed envelope here in the pub for the combination.'}</p>
          {suitcaseUnlocked && <Link to="/games?game=playbook" className="button primary">Open the Playbook</Link>}</>}
      </section>
    </div>
  </section>;
}
