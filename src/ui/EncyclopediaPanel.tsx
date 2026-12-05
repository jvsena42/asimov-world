import { useEffect, type ReactNode } from 'react';
import { useAtlas } from '../state/store';
import { narrationSupported, narrator } from '../audio/narrator';
import { entryScript, useSpeaking } from '../audio/useNarration';
import { useGate } from '../state/useGate';
import { atlas, partsAtWorld, partsWithCharacter, type PartInfo } from '../model/atlas';
import { formatDate, fromT } from '../model/chronology';
import {
  chronologyNotes,
  facetsAt,
  peopleAtWorld,
  splitSkyFacets,
  visibleAliases,
  visibleSky,
} from '../model/entries';
import type { Character, Facet, PositionConfidence, World } from '../model/schemas';
import { characterVisible, worldVisible, type Gate } from '../model/spoilers';

const confidenceLabel: Record<PositionConfidence, string> = {
  stated: 'Position: established',
  inferred: 'Position: inferred from the text',
  speculative: 'Position: speculative',
};

const kindLabel: Record<Character['kind'], string> = {
  human: 'Person',
  robot: 'Robot',
  other: 'Being',
};

/** Slides in over the galaxy while a world or a person is open. */
export function EncyclopediaPanel() {
  const selectedId = useAtlas((s) => s.selectedId);
  const characterId = useAtlas((s) => s.characterId);
  const select = useAtlas((s) => s.select);
  const openCharacter = useAtlas((s) => s.openCharacter);
  const gate = useGate();

  const w = selectedId ? atlas.worldById.get(selectedId) : undefined;
  const world = w && worldVisible(atlas, gate, w) ? w : undefined;
  const c = characterId ? atlas.characterById.get(characterId) : undefined;
  const character = c && characterVisible(atlas, gate, c) ? c : undefined;
  const open = !!(world || character);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Esc steps back from a person to the world, then closes.
      if (useAtlas.getState().characterId) openCharacter(null);
      else select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, select, openCharacter]);

  if (!open) return null;

  return (
    <aside className="encyclopedia" aria-label="Encyclopedia Galactica" aria-live="polite">
      <div className="encyclopedia__paper">
        <header className="encyclopedia__masthead">
          {character && world ? (
            <button type="button" className="encyclopedia__back" onClick={() => openCharacter(null)}>
              ‹ {world.name}
            </button>
          ) : (
            <span>Encyclopedia Galactica</span>
          )}
          {narrationSupported && <ReadAloud />}
          <button
            type="button"
            className="encyclopedia__close"
            aria-label="Close entry"
            onClick={() => {
              openCharacter(null);
              select(null);
            }}
          >
            ×
          </button>
        </header>
        {character ? (
          <CharacterEntry character={character} gate={gate} />
        ) : (
          world && <WorldEntry world={world} gate={gate} />
        )}
      </div>
    </aside>
  );
}

/** Reads the open entry aloud, or stops reading. */
function ReadAloud() {
  const speaking = useSpeaking();
  return (
    <button
      type="button"
      className="encyclopedia__read"
      aria-pressed={speaking}
      aria-label={speaking ? 'Stop reading' : 'Read this entry aloud'}
      title={speaking ? 'Stop reading' : 'Read this entry aloud'}
      onClick={() => (speaking ? narrator.stop() : narrator.speak(entryScript(useAtlas.getState())))}
    >
      <span className={`lamp${speaking ? ' lamp--on' : ''}`} aria-hidden="true" />
      {speaking ? 'Stop' : 'Read'}
    </button>
  );
}

function AsOf() {
  const t = useAtlas((s) => s.t);
  return <p className="entry__asof">Entry as of {formatDate(fromT(t, atlas.epochs))}</p>;
}

function FacetBlock({ facets, gate }: { facets: Facet[]; gate: Gate }) {
  const t = useAtlas((s) => s.t);
  const { current, earlier } = facetsAt(atlas, gate, facets, t);
  return (
    <>
      {current.map((f, i) => (
        <FacetText key={i} facet={f} />
      ))}
      {current.length === 0 && <p className="entry__body entry__quiet">No record for this period.</p>}
      {earlier.length > 0 && (
        <Section title="Earlier">
          {earlier.map((f, i) => (
            <FacetText key={i} facet={f} past />
          ))}
        </Section>
      )}
    </>
  );
}

function FacetText({ facet, past }: { facet: Facet; past?: boolean }) {
  return (
    <p className={`entry__body${past ? ' entry__past' : ''}`}>
      {facet.text}
      {facet.ooc && <span className="entry__ooc"> [{facet.ooc}]</span>}
    </p>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="entry__section">
      <h3 className="entry__subtitle">{title}</h3>
      {children}
    </section>
  );
}

function AppearsIn({ parts }: { parts: PartInfo[] }) {
  const openPart = useAtlas((s) => s.openPart);
  if (parts.length === 0) return null;
  const notes = chronologyNotes(parts);
  return (
    <>
      <Section title="Appears in">
        <ul className="entry__parts">
          {parts.map((p) => (
            <li key={p.id}>
              <button type="button" className="entry__link" onClick={() => openPart(p.id)}>
                <cite>{p.book.title}</cite>
                {p.book.parts.length > 1 && <> · {p.title}</>}
              </button>
              {p.place && <span className="entry__place"> ({p.place})</span>}
              <span className="entry__date">
                {formatDate(p.start)}
                {p.start.note && (
                  <span className="entry__warn" title={p.start.note} aria-label="date disputed">
                    {' '}
                    ⚠
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      {notes.length > 0 && (
        <Section title="Chronology notes">
          {notes.map((n) => (
            <p key={n.note} className="entry__note">
              <cite>{n.part.book.title}</cite>
              {n.part.book.parts.length > 1 && <>, {n.part.title}</>}: {n.note}
            </p>
          ))}
        </Section>
      )}
    </>
  );
}

const starWord = { red: 'red', orange: 'orange', yellow: 'yellow', white: 'white', blue: 'blue-white' };

/** The world's sun, moons and sky, as far as the reader has read. */
function SkySection({ world, facets, gate }: { world: World; facets: Facet[]; gate: Gate }) {
  const t = useAtlas((s) => s.t);
  const sky = visibleSky(gate, world);
  const { current } = facetsAt(atlas, gate, facets, t);
  if (!sky && current.length === 0) return null;
  const star = sky && [sky.starName, sky.star && starWord[sky.star]].filter(Boolean).join(', ');
  const readings = [
    star && `Star: ${star}`,
    sky?.moons !== undefined && `Moons: ${sky.moons === 0 ? 'none' : sky.moons}`,
  ].filter(Boolean);
  return (
    <Section title="Sun and sky">
      {readings.length > 0 && (
        <p className="entry__meta entry__sky">
          {sky?.star && <span className={`entry__star entry__star--${sky.star}`} aria-hidden="true" />}
          {readings.join(' · ')}
        </p>
      )}
      {current.map((f, i) => (
        <FacetText key={i} facet={f} />
      ))}
    </Section>
  );
}

function WorldEntry({ world, gate }: { world: World; gate: Gate }) {
  const openCharacter = useAtlas((s) => s.openCharacter);
  const parts = partsAtWorld(atlas, world.id).filter((p) => gate(p.id));
  const people = peopleAtWorld(atlas, gate, world.id);
  const { general, sky: skyFacets } = splitSkyFacets(world.facets);

  return (
    <article key={world.id} className="entry">
      <h2 className="entry__title">{world.name.toUpperCase()}</h2>
      <AsOf />
      <FacetBlock facets={general} gate={gate} />
      <SkySection world={world} facets={skyFacets} gate={gate} />
      <p className="entry__meta">{confidenceLabel[world.positionConfidence]}</p>
      {world.positionNote && <p className="entry__note">Out-of-universe note: {world.positionNote}</p>}
      {people.length > 0 && (
        <Section title="People">
          <ul className="entry__people">
            {people.map((c) => (
              <li key={c.id}>
                <button type="button" className="entry__link" onClick={() => openCharacter(c.id)}>
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <AppearsIn parts={parts} />
    </article>
  );
}

function CharacterEntry({ character, gate }: { character: Character; gate: Gate }) {
  const select = useAtlas((s) => s.select);
  const flyTo = useAtlas((s) => s.flyTo);
  const parts = partsWithCharacter(atlas, character.id).filter((p) => gate(p.id));
  const aliases = visibleAliases(gate, character);
  const worlds = [...new Set(parts.flatMap((p) => p.worlds))]
    .map((id) => atlas.worldById.get(id))
    .filter((w): w is World => !!w && worldVisible(atlas, gate, w));

  return (
    <article key={character.id} className="entry">
      <h2 className="entry__title">{character.name.toUpperCase()}</h2>
      <p className="entry__meta">
        {kindLabel[character.kind]}
        {aliases.length > 0 && <> · also known as {aliases.join(', ')}</>}
      </p>
      <AsOf />
      <FacetBlock facets={character.facets} gate={gate} />
      {worlds.length > 0 && (
        <Section title="Worlds">
          <ul className="entry__people">
            {worlds.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  className="entry__link"
                  onClick={() => {
                    select(w.id);
                    flyTo(w.id);
                  }}
                >
                  {w.name}
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <AppearsIn parts={parts} />
    </article>
  );
}
