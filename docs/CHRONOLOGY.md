# Chronology: sources and decisions

Asimov wrote the Robot, Empire and Foundation books over almost fifty years and never published a single
timeline that fits all of them. This file records how each date in `data/` was chosen, so that any figure
can be checked and changed. The conversion code is in `src/model/chronology.ts`.

## Dating systems

| Era  | Used for                           | Stored as                       |
| ---- | ---------------------------------- | ------------------------------- |
| A.D. | Robot stories and novels, Kingdoms | `{ "era": "AD", "year": 3421 }` |
| G.E. | Galactic Era (the Empire)          | `{ "era": "GE", "year": 827 }`  |
| F.E. | Foundational Era                   | `{ "era": "FE", "year": 498 }`  |

Each date stays in the system its source uses. Every date also maps to one internal axis, `t`, which is an
A.D.-equivalent year. `t` exists only so that everything fits on one slider; the interface always shows the
era a person living then would use.

## Epochs

- **1 G.E. = A.D. 11,585.** The books never give this figure. We use a fan reconstruction that is widely
  repeated online. It fits the Robot novels (about A.D. 3400–3600), the settlement wave after them, the
  Kingdom era of _The Stars, Like Dust_ and the rise of Trantor before the Empire. It is a convention, not
  canon, and the interface notes this.
- **1 F.E. = 12,069 G.E.** The trial in _Foundation_ takes place two years before the Foundational Era,
  in 12,067 G.E. Other figures for Seldon are one year off from this, so the first F.E. year could be
  12,068 or 12,069. We chose 12,069.

## Per book

| Book                     | Dates used                   | Basis                                                     |
| ------------------------ | ---------------------------- | --------------------------------------------------------- |
| _I, Robot_               | A.D. 1998–2052               | Susan Calvin's birth (1982) and the framing interview     |
| _The Bicentennial Man_   | c. A.D. 2160–2360            | Inferred from the story's two-hundred-year span           |
| _The Caves of Steel_     | c. A.D. 3421                 | Commonly cited; Asimov gives about three millennia on     |
| _The Naked Sun_          | c. A.D. 3422                 | A year after _Caves_                                      |
| _The Robots of Dawn_     | c. A.D. 3424                 | Two years after _The Naked Sun_                           |
| _Robots and Empire_      | c. A.D. 3624                 | About two centuries after _Dawn_                          |
| _The Stars, Like Dust_   | c. A.D. 4850                 | The Kingdom era, before the Empire                        |
| _The Currents of Space_  | c. A.D. 11,129               | Trantor is a growing power, not yet the Empire            |
| _Pebble in the Sky_      | 827 G.E.                     | Stated in the text                                        |
| _Blind Alley_            | 977–978 G.E.                 | Stated in the text                                        |
| _Prelude to Foundation_  | 12,020–12,021 G.E.           | Stated in the text                                        |
| _Forward the Foundation_ | 12,028–12,069 G.E.           | Parts about ten years apart; the Santanni revolt is dated |
| _Foundation_             | 12,067 G.E. – c. 158 F.E.    | Trial date and the intervals the text gives               |
| _Foundation and Empire_  | c. 195 F.E., c. 310–311 F.E. | Intervals in the text; 293 F.E. is the only stated year   |
| _Second Foundation_      | c. 315 F.E., 376–377 F.E.    | Arcadia's age and the Quoriston date                      |
| _Foundation's Edge_      | 498 F.E.                     | Five centuries after Seldon                               |
| _Foundation and Earth_   | c. 498–499 F.E.              | Follows _Edge_ directly                                   |

Dates marked `approx` in the data show with "c." and carry a note in the encyclopedia.

## Known disagreements

- _Pebble in the Sky_ has a character estimate that Earth's past is fifty thousand years back. It is a
  guess inside the story and does not fit the other books, so we do not use it.
- Asimov's 1955 notes for the Empire novels give a different order of events from the later books. When
  they disagree, the later books win.
- The Great Sack of Trantor is not dated in the text. About 270 F.E. is inferred from _Foundation and
  Empire_.
- _The End of Eternity_ and _The Positronic Man_ are flagged as uncertain canon. They are shown, but marked.

## Positions

The books give almost no galactic coordinates. Sol is at its real distance from the centre (about 8.2 kpc).
A black hole sits at the centre. _Prelude to Foundation_ keeps Trantor near the centre rather than at it,
and in _Forward the Foundation_ Santanni lies on the far side of the core from Trantor. Terminus is on the
rim.

Only worlds the books tie to Earth are drawn near Sol: Alpha Centauri, the Spacer worlds (Aurora,
Solaria, Nexon, Euterpe, Melpomenia, Hesperus), Baleyworld and Comporellon. Nexon is two parsecs from
Solaria (_The Naked Sun_); Euterpe, the rain-forest world of _Robots and Empire_, has no position in
the text. Baleyworld is shown only from its founding to the start of the Empire; after that
Comporellon, which may be the same world, takes its place. The Horsehead Nebula is drawn about 650 parsecs
from Sol (the real one is about 400), and the Nebular Kingdoms 1,200 to 1,500 parsecs out, on its far
side. Sayshell and Gaia used to be drawn in Sol's neighbourhood; the
books do not place them there, so they now sit in empty parts of the disc and are marked speculative.
Helicon is the exception: _Foundation_ puts it in the Arcturus sector, and Arcturus is a near neighbour
of the Sun, so it is drawn in that region, a little farther from the core. Some distances the books give
cannot be drawn to this map's scale and are kept in the world's position note instead: Anacreon is eight
parsecs from Terminus, Rhodia about 500 light years from Earth, and Siwenna some 30,000 parsecs from
Trantor (drawn at the Periphery's edge). Distances the text does
give (Anacreon near Terminus, Kalgan about seven thousand parsecs inward, Neotrantor close to Trantor) are
kept roughly in proportion. Everything else is a guess, marked `speculative` and drawn in teal. Worlds near
Sol are spread out more than their real distances so that each marker can be read.

## Suns and skies

Star colours, star names, moons and sky facts were checked against the novels' text (archive.org
scans of _The Stars, Like Dust_, _The Currents of Space_, _Pebble in the Sky_, the Foundation novels and
_Foundation and Earth_, and search-inside snippets of _The Naked Sun_, _The Robots of Dawn_ and _Robots
and Empire_). Each fact is gated to the part where it appears; when a snippet gave no chapter, the gate
is a later part, to be safe. Left out:

- Aurora's moons: the fan wiki names two, but no Asimov text checked mentions them, and _Foundation and
  Earth_ finds none.
- Hesperus and Baleyworld: no astronomical detail found in the text.
- _Foundation and Earth_ gives Aurora's star as type G4, while _The Robots of Dawn_ calls it Tau Ceti (a
  real G8) and orange; the map follows the orange colour both books describe.
