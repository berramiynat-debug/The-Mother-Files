import { useMemo, useState } from 'react';
import { Clapperboard, Fingerprint, Gamepad2, NotebookPen, Quote, Timer } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Empty, PageHeading, SpoilerLock, SpoilerToggle, Status } from '../components/UI.jsx';
import { useArchive } from '../context/archiveContext.js';
import { useResource } from '../hooks/useResource.js';
import { protectedEpisode, protectedName, quoteIsSafe } from '../services/normalizers/records.js';
import { himymCharacterService } from '../services/providers/himymCharacterService.js';
import { tvmazeService } from '../services/providers/tvmazeService.js';
import { buildQuestions, fold, seededRandom, synopsisClue } from '../features/games/logic.js';
import Quiz from '../features/games/Quiz.jsx';
import Reaction from '../features/games/Reaction.jsx';
import Playbook from '../features/games/Playbook.jsx';

const catalog = [
  ['playbook', NotebookPen, 'The Playbook', 'Try Barney’s booth practice game. Finish five decisions to recover a Playbook keepsake.'],
  ['narrator', Quote, 'Quote Detective', 'Match quotes to their speakers to add notes to the Memory Wall. Three correct answers recover a keepsake.'],
  ['identity', Fingerprint, 'Identity Crisis', 'Match the nicknames to my friends. If in doubt, remember who liked making business cards.'],
  ['episode', Clapperboard, 'Guess the Episode', 'Identify episodes from TVmaze synopses and stills. Seven correct answers recover a Screening Room keepsake.'],
  ['reaction', Timer, 'Slap Bet', 'Time your taps in Marshall’s five-attempt reflex game. One hit recovers a keepsake.'],
];

function EpisodeQuiz() {
  const { state } = useArchive();
  const resource = useResource('episodes', tvmazeService.episodes);
  const [selectedSeason, setSeason] = useState('');
  const [difficulty, setDifficulty] = useState('Standard');
  const [run, setRun] = useState(() => Math.random());
  const replay = () => setRun(Math.random());
  const seasons = [...new Set((resource.data ?? []).filter((row) => state.spoilers || !protectedEpisode(row)).map((row) => row.season))];
  const season = seasons.includes(Number(selectedSeason)) ? selectedSeason : '';
  const questions = useMemo(() => {
    const eligible = (resource.data ?? []).filter((row) => state.spoilers || !protectedEpisode(row));
    const pool = eligible.filter((row) => !season || row.season === Number(season));
    const names = pool.map((row) => row.name);
    return buildQuestions(pool.filter((row) => row.image || row.summary).map((row) => {
      const nearby = pool.filter((candidate) => candidate.season === row.season && candidate.name !== row.name).map((candidate) => candidate.name);
      return {
        answer: row.name, options: nearby.length >= 3 ? nearby : names,
        image: difficulty === 'Challenge' && row.summary ? '' : row.image,
        label: 'TVmaze · Season ' + row.season,
        prompt: row.summary ? synopsisClue(row.summary, [row.name]).slice(0, difficulty === 'Challenge' ? 135 : 265) : 'Which episode is shown in this still?',
        explanation: 'First aired ' + row.date + '.',
      };
    }), 10, seededRandom(run));
  }, [resource.data, state.spoilers, season, difficulty, run]);

  return <><div className="button-row game-filter"><label className="field-label">Season <select value={season} onChange={(event) => { setSeason(event.target.value); replay(); }}>
    <option value="">All available seasons</option>{seasons.map((value) => <option key={value} value={value}>Season {value}</option>)}</select></label>
    <label className="field-label">Difficulty <select value={difficulty} onChange={(event) => { setDifficulty(event.target.value); replay(); }}>
      <option>Standard</option><option>Challenge</option></select></label></div>
    <p className="mb-4">Challenge shortens the synopsis and hides the still when a synopsis is available. Changing a setting starts a new quiz.</p>
    <Status resource={resource}>{questions.length ? <>
      {questions.length < 7 && <p className="mb-4">Practice round. To play for the keepsake, choose a season with at least seven clues or show all seasons.</p>}
      <Quiz key={run + ':' + state.spoilers} questions={questions} win="episode" threshold={7} onReplay={replay} />
    </> : <Empty title="Too few episode clues"><p>Choose another season or show all seasons for more clues.</p></Empty>}</Status></>;
}

function IdentityQuiz() {
  const resource = useResource('identities', himymCharacterService.identities);
  const [run, setRun] = useState(() => Math.random());
  const questions = useMemo(() => {
    const rows = (resource.data ?? []).filter((row) => !protectedName(row.name));
    const names = rows.map((row) => row.name);
    const identity = rows.flatMap((row) => row.aliases.filter((alias) =>
      !protectedName(alias) && !names.some((name) => fold(alias).includes(fold(name)))
    ).map((alias) => ({
      answer: row.name, options: names, prompt: 'Who used the alias “' + alias + '”?', label: 'HIMYM Character API',
      memory: alias === 'Swarley' ? 'swarley' : alias === 'Robin Sparkles' ? 'sparkles' : null,
      explanation: alias === 'Swarley' ? 'Swarley was the name on Barney’s coffee cup.' : '',
    })));
    const swarley = identity.find((row) => row.memory === 'swarley');
    const random = seededRandom(run);
    const extra = buildQuestions(identity.filter((row) => row !== swarley), swarley ? 6 : 7, random);
    return swarley ? [...extra, ...buildQuestions([swarley], 1, random)] : extra;
  }, [resource.data, run]);

  return <Status resource={resource}>{questions.length ? <Quiz key={run} questions={questions} onReplay={() => setRun(Math.random())} /> : <Empty title="No usable aliases recovered" />}</Status>;
}

function Narrator() {
  const { state } = useArchive();
  const canon = useResource('cast', tvmazeService.characters);
  const quotes = useResource('quote-quiz', himymCharacterService.sampleQuotes);
  const [run, setRun] = useState(() => Math.random());
  const names = (canon.data ?? []).filter((row) => !protectedName(row.name) && row.name !== 'Narrator').map((row) => row.name);
  const questions = useMemo(() => {
    const rows = (canon.data ?? []).filter((row) => !protectedName(row.name) && row.name !== 'Narrator');
    const safe = (quotes.data ?? []).filter((row) => quoteIsSafe(row, state.spoilers));
    const speakerClues = safe.flatMap((row) => {
      const matched = rows.find((character) => fold(character.name) === fold(row.author) || fold(character.name.split(' ')[0]) === fold(row.author));
      if (!matched || fold(row.line).includes(fold(matched.name.split(' ')[0]))) return [];
      return [{
        answer: matched.name, options: rows.map((character) => character.name), label: row.source + ' · Who said it?',
        prompt: '“' + row.line + '”', wall: { id: row.id, author: matched.name, season: row.season },
      }];
    });
    return buildQuestions(speakerClues, 7, seededRandom(run));
  }, [canon.data, quotes.data, state.spoilers, run]);
  return <Status resource={canon}><Status resource={quotes}>
    {questions.length >= 5 ? <>
      <div className="button-row mb-4"><SpoilerToggle /></div>
      <Quiz key={run + ':' + state.spoilers} questions={questions} win="narrator" threshold={3} onReplay={() => { setRun(Math.random()); quotes.retry(); }} />
    </> : !state.spoilers ? <SpoilerLock>Too few quotes have spoiler-safe episode dates. Allow spoilers to play with these lines.</SpoilerLock>
      : <Empty title="More voices needed"><p>{questions.length} playable lines recovered across {names.length} possible speakers. Five distinct lines are required.</p>
        <div className="button-row"><SpoilerToggle />
          <button className="button secondary" onClick={quotes.retry}>Recover more quotes</button></div></Empty>}
  </Status></Status>;
}

const screens = { episode: EpisodeQuiz, identity: IdentityQuiz, narrator: Narrator, reaction: Reaction, playbook: Playbook };

export default function Games() {
  const [params] = useSearchParams();
  const game = params.get('game');
  const meta = catalog.find(([id]) => game === id);
  const Screen = Object.hasOwn(screens, game) ? screens[game] : null;
  return <section className="wrap page">
    {meta && <Link className="back-link" to="/games">‹ All games</Link>}
    <PageHeading eyebrow="Archive arcade" title={meta?.[2] ?? 'The game room.'} description={meta?.[3] ?? 'Play side games inspired by the series and collect memories for your archive.'}>
      {game === 'episode' && <SpoilerToggle />}
    </PageHeading>
    {!Screen && <p className="mb-5">To investigate the missing Playbook page, <Link className="text-link" to="/story">play The Fifth Alibi</Link>.</p>}
    {Screen ? <Screen key={game} /> : <div className="game-catalog grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {catalog.map(([id, Icon, title, description]) => <Link className="game-tile" key={id} to={'/games?game=' + id}><Icon size={27} /><h2>{title}</h2><p>{description}</p><span><Gamepad2 size={16} /> Play</span></Link>)}
    </div>}
  </section>;
}
