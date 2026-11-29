import { useState } from 'react';
import { Calendar, Check, Clapperboard, Link2, Pin, Users } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { PageHeading, Empty, SpoilerToggle, Status } from '../components/UI.jsx';
import { useArchive } from '../context/archiveContext.js';
import { useResource } from '../hooks/useResource.js';
import { himymArchiveService } from '../services/providers/himymArchiveService.js';
import { episodeCode, protectEpisode } from '../services/normalizers/records.js';

export default function Evidence() {
  const result = useResource('evidence', himymArchiveService.evidence);
  const { state, set, unlock } = useArchive();
  const { state: entry } = useLocation();
  const rows = result.data ?? [];
  const [selectedSeason, setSeason] = useState(() => entry?.season ?? 1);
  const [selected, setSelected] = useState([]);
  const row = rows.find((item) => item.season.number === selectedSeason) ?? rows[0];
  const season = row?.season.number;
  const choose = (key) => setSelected((previous) => previous.includes(key) ? previous.filter((item) => item !== key) : [...previous, key]);
  const connected = state.connections.includes(season);
  const threadRecovered = state.unlocked.includes('string');
  const threadAction = threadRecovered ? 'Red thread recovered' : 'Pull the loose thread';

  function connect() {
    set('connections', (items) => items.includes(season) ? items : [...items, season]);
  }

  return <section className="wrap page">
    <PageHeading eyebrow="Series archive" title="The evidence board." description="Pin the season’s premiere date, opening episode, and featured character. Connect the three records to mark the season file as reviewed. You can revisit your filed seasons from Recovered Memories.">
      <SpoilerToggle />
    </PageHeading>
    <Status resource={result}>
      {!row ? <Empty title="No evidence to pin" /> : <>
        <label className="field-label game-filter">Open a season file <select value={season} onChange={(event) => { setSeason(Number(event.target.value)); setSelected([]); }}>
          {rows.map((record) => <option value={record.season.number} key={record.season.id}>Season {record.season.number}{state.connections.includes(record.season.number) ? ' · connected' : ''}</option>)}</select></label>
        <p className="evidence-progress" role="status">{connected ? `Season ${season} connection is saved.` : `${selected.length} of 3 records pinned`}</p>
        <div className="evidence-board" data-connected={connected}>
          {[
            ['date', Calendar, row.season.date || 'Date unavailable', '/seasons/' + season, 'Premiere date'],
            ['episode', Clapperboard, protectEpisode(row.episode, state.spoilers).name, '/episodes/' + row.episode.id, episodeCode(row.episode)],
            ['character', Users, row.character.name, '/characters/' + row.character.id, 'Featured character'],
          ].map(([id, Icon, label, url, type]) => {
            const pinned = connected || selected.includes(id);
            return <article className="evidence-note" data-pinned={pinned} key={id}>
              <Icon size={24} aria-hidden="true" /><p className="eyebrow">{type}</p><Link to={url}><h2 id={`evidence-${id}`}>{label}</h2></Link>
              {connected ? <span className="evidence-pinned"><Check size={16} aria-hidden="true" /> Pinned</span>
                : <button className="button" onClick={() => choose(id)} aria-describedby={`evidence-${id}`}>
                  {pinned ? <Check size={16} aria-hidden="true" /> : <Pin size={16} aria-hidden="true" />}
                  {pinned ? 'Unpin' : 'Pin record'}
                </button>}
            </article>;
          })}
        </div>
        <div className="button-row"><button className="button primary" disabled={connected || selected.length !== 3} onClick={connect}><Link2 size={18} aria-hidden="true" /> {connected ? 'Records connected' : 'Connect the records'}</button></div>
        <p className="credit">Season, episode, and character records by TVmaze.</p>
      </>}
    </Status>
    <section className="panel evidence-keepsake" aria-labelledby="red-thread-title">
      <button type="button" className="evidence-thread-prop" aria-label={threadAction} aria-disabled={threadRecovered}
        onClick={threadRecovered ? undefined : () => unlock('string')}>
        <span className="evidence-thread-art"><img src="/red-thread.webp" alt="Red cotton thread looped around a brass pushpin" width="480" height="240" /></span>
        <span className="evidence-thread-label">{threadAction}</span>
      </button>
      <div>
        <h2 id="red-thread-title">The red thread</h2>
        <p>{threadRecovered ? 'Filed in Recovered Memories. This keepsake counts toward the extra ending of The Fifth Alibi.' : 'Recover this keepsake for the extra ending of The Fifth Alibi.'}</p>
        <Link className="text-link" to="/story">Return to the case</Link>
      </div>
    </section>
  </section>;
}
