/* All story content lives here, so the writing can be edited without touching the engine.

   Node fields
   - art:       scene id (see js/scenes.js, or assets/scenes/<id>.jpg)
   - flashback: true → pink duotone
   - who:       name in the top-left HUD
   - meters:    { a: [label, value], b: [label, value] }  relabel/set the two bars
   - save / restore: stash the meters before a POV switch, bring them back after
   - d:         { a, b } meter change when the node is entered
   - lines:     what appears in the right-hand panel. Strings are narration; objects can be
                { t, kind: 'speech' | 'thought' | 'sys' | 'divider' | 'facts', spk, quote (true = real pull quote, shown in “ ” with the opening mark hung) }
   - choices:   [{ t, next, d, divider, reply }]
   - level:     maze settings. Difficulty knobs: cols/rows (odd numbers; bigger = more complex, same size on screen),
                braid (0–1, extra loops to escape through; lower = harder), enemies,
                steps (no longer used: opponents always move one space per move you make),
                sight (how many tiles out from them enemies notice you — the shaded square around them), focus (0–1 chance a chaser keeps following each step), memory (steps an opponent keeps searching where it last saw you, shown as "?")   (next can be '@table' or '@restart')
   - kind:      'maze' | 'card' | 'feed'  (default: cutscene)
*/

const STORIES = {

  /* =========================================================== */
  wm3: {
    who: 'Damien Echols',
    player: 'damien',   // portrait used as the playable icon in the mazes (see PORTRAITS in js/maze.js)
    icons: '1-damien-echols',   // folder of your minigame icons (assets/icons/…; see ICONS_READY in js/maze.js)
    meters: { a: ['risk', 12], b: ['self discovery', 30] },
    start: 'intro',
    nodes: {
      intro: {
        art: 'downtown',
        lines: ["It's 1990, West Memphis. School's out since it's a Saturday. Your friends Jason and Jessie invite you to meet downtown to hang out."],
        choices: [{ t: "Yeah let's do it. I don't have anything else going on today.", next: 'park', divider: 'you meet up with jason and jessie' }],
      },
      park: {
        art: 'park',
        lines: ["You're hanging out at a park. Jason hands you a cassette tape of Metallica's 'Master of Puppets' and you spot a black band t-shirt and trench coat at the local thrift store."],
        choices: [
          { t: 'These are so awesome, I gotta try them on.', next: 'level1', d: { a: 6, b: 14 } },
          { t: 'I dunno, people at school already stare at me enough for not fitting in…', next: 'friend', d: { b: -8 } },
        ],
      },
      friend: {
        art: 'park',
        lines: [{ kind: 'speech', spk: 'Jason', t: 'Who cares what they think? Liking music and edgy clothing never hurt anyone.' }],
        choices: [{ t: "…yeah. You're right.", next: 'level1', d: { a: 6, b: 18 } }],
      },
      level1: {
        kind: 'maze',
        art: 'downtown',
        level: {
          title: 'Level 1', seed: 11, cols: 19, rows: 11, braid: 0.3, enemy: 'neighbor', enemies: 1, steps: 1, sight: 1, focus: 0.88, memory: 1,
          items: [{ id: 'tee', label: 'black band t-shirt' }, { id: 'tape', label: 'Master of Puppets cassette' }],
          caughtLine: '"Does your mother know you dress like that?" A neighbor stops you on the sidewalk.',
        },
        lines: [{ kind: 'sys', t: 'LEVEL 1 — collect the black t-shirt and the cassette tape, then find the exit without getting stopped by a judgemental neighbor.' }],
        pickup: { tee: { a: 6, b: 8 }, tape: { a: 6, b: 8 } },
        next: 'books',
      },
      books: {
        art: 'bedroom',
        lines: [
          'Feeling alienated in a conservative town, you escape reality through books. Gripping Stephen King novels with captivating worldbuilding spark a curiosity in other realms, including Wicca and Eastern spirituality.',
          { kind: 'thought', t: "Doodling and jotting song lyrics in your notebook, you think, \"diving into these alternate realities is one of the few things keeping me from feeling trapped in this town.\"" },
        ],
        choices: [{ t: 'Head to the library.', next: 'level2', d: { b: 10 } }],
      },
      level2: {
        kind: 'maze',
        art: 'library',
        level: {
          title: 'Level 2', seed: 29, cols: 23, rows: 13, braid: 0.22, enemy: 'gossip', enemies: 2, steps: 1, sight: 1, focus: 0.9, memory: 2,
          items: [{ id: 'book', label: 'Stephen King novel' }, { id: 'notebook', label: 'your notebook' }],
          caughtLine: 'Whispers follow you out the door: "I heard he\'s into the occult."',
        },
        lines: [{ kind: 'sys', t: 'LEVEL 2 — collect the book and your notebook. People are staring at you in the library, and rumors are spreading that you\'re "into the occult."' }],
        pickup: { book: { a: 8, b: 8 }, notebook: { a: 8, b: 10 } },
        next: 'news',
      },
      news: {
        art: 'news',
        lines: [
          { kind: 'divider', t: 'may 5, 1993' },
          'BREAKING NEWS: Three 8-year-old boys — Stevie Branch, Michael Moore, and Christopher Byers — are found murdered in Robin Hood Hills.',
          { kind: 'facts', t: ['Zero DNA or physical evidence links any suspect to the scene.', 'Police are under massive public pressure to solve the crime fast.'] },
        ],
        choices: [{ t: '…', next: 'cop1', divider: 'new pov' }],
      },
      cop1: {
        art: 'police', save: true,
        who: 'Officer, West Memphis P.D.',
        meters: { a: ['public pressure', 72], b: ['evidence', 3] },
        lines: ["You're now a police officer. Everyone has been leaving notes and protesting for you to do something about the murders — to find whoever did this and bring justice to these kids. ASAP."],
        choices: [{ t: 'Read the notes on your desk.', next: 'cop2', d: { a: 10 } }],
      },
      cop2: {
        lines: [
          { kind: 'thought', t: '"This town is so small and I have no leads… the town is outraged and scared."' },
          { kind: 'speech', spk: 'Coworker', t: "Have you seen those three teenage boys? They look like bad news. They wear all black and listen to satanic music and I heard they practice Wicca… A sudden murder of three innocent children sounds more than just a murder… it sounds like a sacrifice. Don't you think? I mean, who else could it possibly be? Look at them." },
        ],
        choices: [
          { t: "Yeah, you're right… I always was a little scared of them.", next: 'cop4', d: { a: 12 } },
          { t: "You make a good point, but we don't have any evidence.", next: 'cop3' },
        ],
      },
      cop3: {
        lines: [{ kind: 'speech', spk: 'Coworker', t: "We don't have ANY evidence, period. Plus, we don't have much time to be wasting on trying to prove this to the public when it seems pretty clear to me. The people want justice and they will be able to get it." }],
        choices: [{ t: '…okay.', next: 'cop4', d: { a: 12 } }],
      },
      cop4: {
        d: { a: 20 },
        lines: [
          'The investigation narrows to three local teenagers.',
          { kind: 'sys', t: 'not because of evidence — because of how they look.' },
        ],
        choices: [{ t: 'Back to Damien.', next: 'level3', divider: 'back to you' }],
      },
      level3: {
        kind: 'maze', restore: true,
        art: 'road',
        who: 'Damien Echols',
        level: {
          title: 'Level 3', seed: 47, cols: 35, rows: 19, braid: 0.14, enemy: 'cop', enemies: 3, steps: 1, sight: 2, focus: 0.88, memory: 1,
          items: [{ id: 'tee', label: 'black tee' }, { id: 'book', label: 'book' }, { id: 'vinyl', label: 'vinyl' }],
          finale: true,
        },
        lines: [
          'The cops don\'t have a lead, but the story has cultivated public fear and outrage. With no physical evidence, they start targeting "suspicious-looking" leads purely based on self-expression.',
          { kind: 'sys', t: 'LEVEL 3 — collect the artifacts that make up your identity while avoiding the cops.' },
        ],
        pickup: {
          tee:   { a: 14, b: 8, t: 'risk ↑ — the cops see you as a rebellious teen.' },
          book:  { a: 14, b: 8, t: 'risk ↑ — the cops see you as someone who indulges in satanic and "scary" interests.' },
          vinyl: { a: 14, b: 8, t: 'risk ↑ — the cops see you as a corrupt and emotionally disturbed devil worshipper.' },
        },
        next: 'verdict',
      },
      verdict: {
        kind: 'card', d: { a: 100 },
        // ornate lose screen (your mock-up): periwinkle frame, text left, pixel-art lamb right
        card: (S) => `<div class="ornate-card"><div class="oc-text">
          ${S.mazeResult === 'caught' ? '<h3>You got caught</h3>' : '<h3 class="oc-long">You escaped the maze,<br>but not the system</h3>'}
          <p>You had zero connection to the case. No physical evidence linked you to it. But because of your self-expression in the middle of a mass hysteria, a jury still convicted you of the murders in 1994.</p>
          <p>You would spend 18 years on death row before being released in 2011.</p></div>
          <img class="oc-art" src="assets/ui/lamb.png" alt="A lamb inside an ornate frame"></div>`,
        lines: [{ kind: 'sys', t: 'the verdict is in.' }],
        choices: [
          { t: 'View your sentence', next: 'sentence' },
          { t: 'Try again', next: '@restart', ghost: true },
        ],
      },
      sentence: {
        kind: 'card',
        card: () => `
          <h3>The Sentence</h3>
          <div class="sentence">
            <div><span>Damien Echols (18)</span><b>Sentenced to Death</b></div>
            <div><span>Jason Baldwin (16)</span><b>Sentenced to Life</b></div>
            <div><span>Jessie Misskelley Jr. (17)</span><b>Life + 40 Years</b></div>
          </div>
          <p style="margin-top:4vh">All three served 18 years before their release under an Alford plea in 2011.</p>`,
        lines: ['None of what you just picked up was evidence of anything.'],
        choices: [{ t: 'What really happened', next: 'facts' }],
      },
      facts: {
        kind: 'card',
        card: () => `
          <h3>The West Memphis Three</h3>
          <h4>THE CRIME</h4>
          <p>In May 1993, three eight-year-old boys, Stevie Branch, Michael Moore, and Christopher Byers, were found murdered in Robin Hood Hills, West Memphis, Arkansas. With zero physical evidence and mounting public panic, police immediately targeted three local teenagers who stood out in the small Bible Belt town.</p>
          <h4>THE COERCION</h4>
          <p>Police brought in 17-year-old Jessie Misskelley Jr., who had an IQ of 72, and interrogated him alone for 12 hours without a lawyer or a parent. Exhausted, terrified, and led by police prompts, he gave a false, contradictory confession implicating himself, Damien, and Jason. Despite immediately recanting — and getting basic facts of the crime wrong — his statement became the state's anchor.</p>
          <h4>THE "EVIDENCE"</h4>
          <p>No DNA, blood, or physical evidence ever linked the three teenagers to the crime scene. Instead, prosecutors put their personalities on trial. The state brought in a mail-order "occult expert," whose PhD came from a diploma mill, to argue that wearing black clothes, listening to Metallica, and reading Stephen King novels and books on Wicca were proof of a Satanic cult sacrifice.</p>
          <h4>THE AFTERMATH</h4>
          <p>In 2007, new DNA testing proved that zero genetic material at the crime scene belonged to Echols, Baldwin, or Misskelley. In 2011, after 18 years in prison for a crime they didn't commit, they were released under an Alford plea — a legal technicality that freed them while allowing the State of Arkansas to avoid admitting fault.</p>
          <blockquote>With zero DNA or physical evidence linking the teenagers to the crime scene, prosecutors put their clothes, their bookshelves, and their music taste on trial.</blockquote>
          <p class="src">SOURCES — <a href="https://innocenceproject.org/news/who-are-west-memphis-three-damien-echols/" target="_blank" rel="noopener">Innocence Project</a> · <a href="https://encyclopediaofarkansas.net/entries/west-memphis-three-3039/" target="_blank" rel="noopener">Encyclopedia of Arkansas</a> · <a href="https://www.nytimes.com/2011/08/20/us/20arkansas.html" target="_blank" rel="noopener">NYT (2011)</a> · <a href="https://memphismagazine.com/features/full-moon-over-west-memphis/" target="_blank" rel="noopener">Memphis Magazine</a> · <i>Paradise Lost</i> (HBO, 1996)</p>`,
        lines: [{ kind: 'thought', t: '"Isn\'t the celebration of differences what it means to be human?"' }],
        choices: [{ t: 'Back to the table', next: '@table' }],
      },
    },
  },

  /* =========================================================== */
  dnd: {
    who: 'James Dallas Egbert III',
    icons: '2-james-dallas-egbert',
    meters: { a: ['pressure', 30], b: ['self discovery', 28] },
    start: 'cw',
    nodes: {
      cw: {
        kind: 'card',
        card: () => `
          <h3>Content warning</h3>
          <p>This case contains suicide.</p>
          <p>If you or someone you know is struggling, you can call or text <b>988</b> (Suicide &amp; Crisis Lifeline, US) at any time.</p>`,
        lines: [{ kind: 'sys', t: 'CONTENT WARNING: contains suicide.' }],
        choices: [{ t: 'Continue.', next: 'intro' }, { t: 'Back to the table', next: '@table', ghost: true }],
      },
      intro: {
        art: 'dorm',
        lines: [
          { kind: 'divider', t: 'michigan state university, 1979' },
          "You're 16 and already a sophomore at Michigan State. You're the youngest person in every room, and you feel like everyone is watching.",
          'A guy down the hall invites you to a Dungeons & Dragons campaign tonight.',
        ],
        choices: [
          { t: "I love games! I'd love to join.", next: 'level1', d: { b: 12 } },
          { t: "I should be studying. If my grades slip, I'll hear about it from home.", next: 'nudge', d: { a: 8 } },
        ],
      },
      nudge: {
        lines: [{ kind: 'speech', spk: 'Friend', t: "It's one night. You're allowed to treat yourself with something that you enjoy for fun." }],
        choices: [{ t: "Maybe I'll play just tonight.", next: 'level1', d: { b: 8 } }],
      },
      level1: {
        kind: 'maze',
        art: 'dorm',
        level: {
          title: 'Level 1', seed: 17, cols: 19, rows: 11, braid: 0.3, enemy: 'thought', enemyName: 'thoughts of your parents', enemies: 1, steps: 1, sight: 1, focus: 0.88, memory: 1,
          items: [{ id: 'dice', label: 'your dice' }, { id: 'mini', label: 'your character piece' }],
          caughtLine: '"You should be studying." Your parents\' voice won\'t leave your head.',
        },
        lines: [{ kind: 'sys', t: 'LEVEL 1 — collect your dice and character piece from D&D while avoiding the thoughts of your parents telling you that you should be studying instead.' }],
        pickup: { dice: { b: 8 }, mini: { b: 10 } },
        next: 'pressure',
      },
      pressure: {
        art: 'dorm',
        lines: ["The game is the one place you feel like yourself. Outside it, the pressure, the loneliness, and the things you can't tell anyone about yourself keep building."],
        choices: [{ t: '…', next: 'tunnels', d: { a: 25, b: -15 } }],
      },
      tunnels: {
        art: 'tunnels', d: { a: 20 },
        lines: [
          { kind: 'divider', t: 'august 15, 1979' },
          "One night, you're feeling extra alone. Nothing seems to bring you joy or purpose unless it's playing D&D, and the pressures at home and at school are pushing you over the edge. You go down into the steam tunnels under campus to be alone.",
          { kind: 'sys', t: "You don't come back up." },
        ],
        choices: [{ t: '…', next: 'level2' }],
      },
      level2: {
        kind: 'maze',
        art: 'tunnels',
        level: {
          title: 'Level 2', seed: 37, cols: 23, rows: 13, braid: 0.22, enemy: 'search', enemyName: 'search-party flashlights', enemies: 2, steps: 1, sight: 1, focus: 0.9, memory: 2,
          items: [{ id: 'mini', label: 'your D&D pieces' }, { id: 'dice', label: 'your dice' }, { id: 'note', label: 'your note' }],
          caughtLine: 'A flashlight beam swings across the pipes and stops on you.',
        },
        lines: [{ kind: 'sys', t: 'LEVEL 2 — collect your D&D pieces, your dice, and your note, and get out of the steam tunnels while search-party flashlights sweep the maze.' }],
        next: 'couch',
      },
      couch: {
        art: 'news2',
        lines: [
          'You hide on a friend\'s couch across town. The TV is on. Your yearbook photo fills the screen: "Police believe the student may have been playing a real-life version of Dungeons & Dragons in the tunnels."',
          { kind: 'thought', t: '"That\'s not what happened. That\'s not even close."' },
        ],
        choices: [
          { t: 'I should call home and tell them the truth.', next: 'callhome' },
          { t: 'If I stay hidden, maybe it all just blows over.', next: 'friend', d: { a: 8 } },
        ],
      },
      callhome: {
        art: 'news2',
        lines: [{ kind: 'thought', t: '"And say what? That I\'m depressed? That I\'m struggling with my sexuality? That I can\'t be the genius they keep telling everyone I am?"' }],
        choices: [{ t: '…', next: 'friend', d: { a: 8, b: -6 } }],
      },
      friend: {
        art: 'news2',
        lines: [{ kind: 'speech', spk: 'Friend', t: "Man, they'd rather blame a game than try to figure out if you need help or someone to talk to." }],
        choices: [{ t: 'Get out of town.', next: 'level3' }],
      },
      level3: {
        kind: 'maze',
        art: 'station',
        level: {
          title: 'Level 3', seed: 53, cols: 31, rows: 17, braid: 0.16, enemy: 'stranger', enemyName: 'people who recognize you from the news', enemies: 3, steps: 1, sight: 2, focus: 0.88, memory: 1,
          items: [{ id: 'ticket', label: 'a bus ticket' }, { id: 'cap', label: 'a cap' }, { id: 'shades', label: 'sunglasses' }],
          caughtLine: '"Hey… aren\'t you that kid from the news?"',
        },
        lines: [{ kind: 'sys', t: 'LEVEL 3 — collect a bus ticket, a cap, and sunglasses and get out of town, while your face is on every newspaper rack and TV in the station.' }],
        pickup: { ticket: { a: 6 }, cap: { a: 6 }, shades: { a: 6 } },
        next: 'louisiana',
      },
      louisiana: {
        art: 'oilfield',
        lines: [
          { kind: 'divider', t: 'weeks later' },
          "You're in Louisiana under another name, working long shifts in the oil fields. You call the investigator who's been searching for you.",
          { kind: 'speech', spk: 'Investigator', t: 'I promise to keep your real reasons private. I just want to understand you and know the truth.' },
        ],
        choices: [{ t: 'Go home.', next: 'home' }],
      },
      home: {
        art: 'news2',
        lines: [
          'You go home. The headline never gets corrected, and the game takes the blame for years.',
          { kind: 'thought', t: '"The panic needed a monster. It was easier to fear a game than to listen to a kid who needed a helping hand."' },
        ],
        choices: [
          { t: 'What really happened', next: 'facts' },
          { t: 'Try again', next: '@restart', ghost: true },
        ],
      },
      facts: {
        kind: 'card', fade: true,   // fades in from the background colour instead of pixelling in
        card: () => `
          <h3>James Dallas Egbert III</h3>
          <h4>THE DISAPPEARANCE</h4>
          <p>On August 15, 1979, 16-year-old James Dallas Egbert III, a child prodigy who had entered Michigan State University at 15, went missing from campus. His parents hired private investigator William Dear, who publicly floated the theory that Egbert had gotten lost in the steam tunnels during a live-action game of Dungeons &amp; Dragons. The press largely reported it as fact.</p>
          <h4>THE TRUTH</h4>
          <p>Egbert had gone into the tunnels intending to take his own life. He survived, hid with friends, then took a bus south and briefly worked in the Louisiana oil fields before calling Dear, who brought him home in September 1979. He had been struggling with depression, loneliness, intense pressure from home, drug use, and accepting his sexuality. D&amp;D had nothing to do with it. He died by suicide in August 1980, at 17.</p>
          <h4>THE PANIC</h4>
          <p>Dear kept Egbert's real story private until his 1984 book <i>The Dungeon Master</i>. By then the myth had spread: the novel <i>Mazes and Monsters</i> (1981) and its 1982 TV movie, starring a young Tom Hanks, and the parent group BADD (Bothered About Dungeons &amp; Dragons, 1982) turned a tabletop game into a "satanic" threat.</p>
          <h4>THE AFTERMATH</h4>
          <p>The American Association of Suicidology, the CDC, and Health and Welfare Canada all concluded there is no causal link between fantasy role-playing games and suicide.</p>
          <blockquote>It was easier to fear a game than to listen to a kid who needed help.</blockquote>
          <p>If you or someone you know is struggling, call or text <b>988</b> (Suicide &amp; Crisis Lifeline, US).</p>
          <p class="src">SOURCES — <a href="https://en.wikipedia.org/wiki/James_Dallas_Egbert_III" target="_blank" rel="noopener">Wikipedia: James Dallas Egbert III</a> · <a href="https://en.wikipedia.org/wiki/Dungeons_%26_Dragons_controversies" target="_blank" rel="noopener">Wikipedia: D&amp;D controversies</a> · William Dear, <i>The Dungeon Master</i> (1984)</p>`,
        lines: [{ kind: 'thought', t: '"When society fears what it refuses to understand, a game becomes the culprit."' }],
        choices: [{ t: 'Back to the table', next: '@table' }],
      },
    },
  },

  /* =========================================================== */
  doja: {
    who: 'Doja Cat',
    icons: '3-doja-cat',
    meters: { a: ['backlash', 10], b: ['self discovery', 40] },
    start: 'intro',
    nodes: {
      intro: {
        art: 'vanity',
        lines: ["You're one of the biggest pop stars in the world. Years of wigs, glue, and lace fronts have wrecked your hairline. You're tired of looking like someone else."],
        choices: [
          { t: "I'm shaving it all off. I've never felt like myself with it.", next: 'level1', d: { b: 15 } },
          { t: "The fans will freak out. Maybe it's too much effort to do something outlandish like that.", next: 'hair', d: { b: -6 } },
        ],
      },
      hair: {
        lines: [{ kind: 'thought', t: '"It\'s my hair. Since when do I need permission to be comfortable?"' }],
        choices: [{ t: 'Do it.', next: 'level1', d: { b: 15 } }],
      },
      level1: {
        kind: 'maze',
        art: 'vanity',
        level: {
          title: 'Level 1', seed: 19, cols: 19, rows: 11, braid: 0.3, enemy: 'hater', enemyName: 'haters', enemies: 1, steps: 1, sight: 1, focus: 0.88, memory: 1,
          items: [{ id: 'phone', label: 'your phone' }, { id: 'razor', label: 'scissors' }],
          caughtLine: '"Girl… are you okay??" The haters got in your head.',
        },
        lines: [{ kind: 'sys', t: 'LEVEL 1 — collect your phone and scissors before the haters get a chance to get in your head.' }],
        pickup: { phone: { b: 6 }, razor: { b: 10 } },
        next: 'live',
      },
      live: {
        art: 'live',
        lines: [
          { kind: 'divider', t: 'august 4, 2022' },
          'You shave your head and eyebrows on Instagram Live, laughing the whole time, feeling the adrenaline of being free.',
        ],
        choices: [{ t: 'Read the comments.', next: 'comments', d: { b: 10 } }],
      },
      comments: {
        kind: 'feed',
        posts: [
          { h: '@kittenz4life', t: 'she looks so free honestly??', d: -2 },
          { h: '@realtalk_ent', t: "you're on drugs. this isn't normal", d: 6 },
          { h: '@x_concerned_x', t: 'someone check on her. she needs to seek help', d: 6 },
          { h: '@wakeup.sheeple', t: 'shaving your head = illuminati ritual. she sold her soul', d: 8 },
          { h: 'NEWS', t: 'Pop star shaves head and eyebrows on Instagram Live — fans "worried"', news: true, d: 8 },
        ],
        lines: ['Comments from the live flood in with mixed but shocked reactions, theorizing what could be wrong with you.'],
        choices: [{ t: 'Keep going.', next: 'demonic' }],
      },
      demonic: {
        art: 'scarlet',
        lines: [
          'Over the next year, everything you do gets the same label.',
          { kind: 'facts', t: ['Jan 2023: your all-red, crystal-covered look at Paris Fashion Week is called "demonic."', 'Apr 2023: you get a monster tattoo copied from a 1616 book of monsters. People say you sold your soul.'] },
        ],
        choices: [{ t: '…', next: 'level2' }],
      },
      level2: {
        kind: 'maze',
        art: 'scarlet',
        level: {
          title: 'Level 2', seed: 43, cols: 23, rows: 13, braid: 0.22, enemy: 'streamer', enemyName: 'conspiracy streamers', enemies: 2, steps: 1, sight: 1, focus: 0.9, memory: 2,
          items: [{ id: 'gown', label: 'the Schiaparelli gown' }, { id: 'sketch', label: 'the tattoo sketch' }, { id: 'spider', label: 'the spider' }],
          caughtLine: '"PROOF she sold her soul (you won\'t believe #3)." Another video goes up.',
        },
        lines: [{ kind: 'sys', t: 'LEVEL 2 — collect the three things they called demonic (the red Schiaparelli gown, the monster tattoo sketch, the spider) while avoiding conspiracy streamers.' }],
        pickup: { gown: { a: 6, b: 8 }, sketch: { a: 6, b: 8 }, spider: { a: 6, b: 10 } },
        next: 'statement',
      },
      statement: {
        art: 'scarlet',
        lines: ['You stop explaining yourself. You release a song full of devil imagery, a joke right back at the people who called you demonic.'],
        choices: [
          { t: "If they're going to call me the devil anyway, I'll make it a statement.", next: 'ptr', d: { b: 15 } },
          { t: 'Is this even worth defending?', next: 'safe', d: { b: -6 } },
        ],
      },
      safe: {
        lines: [{ kind: 'thought', t: '"Playing it safe didn\'t stop them last time. And why should I let them run their mouths with crazy accusations like these?"' }],
        choices: [{ t: 'Release it.', next: 'ptr', d: { b: 15 } }],
      },
      ptr: {
        art: 'scarlet',
        lines: [
          { kind: 'divider', t: '2023' },
          'You release "Paint the Town Red," which uses devil imagery to mock those rumors.',
          { kind: 'speech', quote: true, spk: 'You', t: "It's just funny. The second that I get to feeling like I'm free and I feel cool, motherfuckers are like 'you're not okay,' but I'm like chill… If you really have love for me and really are concerned about me, I do want you to know that this isn't a cry for help or an issue of any sort. This is just me." },
          { kind: 'sys', t: '— Doja Cat, August 2022' },
        ],
        choices: [
          { t: 'What really happened', next: 'facts' },
          { t: 'Try again', next: '@restart', ghost: true },
        ],
      },
      facts: {
        kind: 'card',
        card: () => `
          <h3>Doja Cat &amp; the "Demonic" Era</h3>
          <h4>THE HAIRCUT</h4>
          <p>On August 4, 2022, Doja Cat shaved her head and eyebrows on Instagram Live. She said she had never liked her hair and felt free. Commenters said she was on drugs or needed help, and conspiracy accounts claimed it was a sign she had sold her soul. She answered that the look was not a cry for help.</p>
          <h4>THE "EVIDENCE"</h4>
          <p>The label stuck to everything that followed: an all-red, crystal-covered Schiaparelli look at Paris Fashion Week (January 2023) was called "demonic," and a monster tattoo copied from a 1616 book of monsters (April 2023) was read as proof she had sold her soul to the devil.</p>
          <h4>THE ANSWER</h4>
          <p>In 2023 she released <i>Scarlet</i>. Its lead songs and videos, including "Paint the Town Red" and "Demons," are full of horns, pentagrams, fake blood, and a 666 reference: the accusations turned back on the people making them. Twin spiders on the cover stand for getting past fear.</p>
          <h4>THE PATTERN</h4>
          <p>Forty years after the D&amp;D panic, the accusation still lands on whoever looks different, now crowdsourced in real time.</p>
          <p class="src">SOURCES — <a href="https://www.kpbs.org/news/2023/09/29/on-scarlet-doja-cat-finds-power-harnessing-the-darkness-of-online-vitriol" target="_blank" rel="noopener">KPBS / NPR (2023)</a> · <a href="https://z100.iheart.com/content/2022-08-07-doja-cat-speaks-out-on-negative-reactions-to-shaved-head/" target="_blank" rel="noopener">Z100 (2022)</a></p>`,
        lines: [{ kind: 'thought', t: '"If they\'re going to call me the devil anyway, I\'ll make it art."' }],
        choices: [{ t: 'Back to the table', next: '@table' }],
      },
    },
  },

  /* =========================================================== */
  montero: {
    who: 'Lil Nas X',
    icons: '4-lil-nas-x',
    meters: { a: ['backlash', 8], b: ['self discovery', 35] },
    start: 'charts',
    nodes: {
      charts: {
        art: 'stage',
        lines: ["Your first hit song, 'Old Town Road,' is hitting the charts! It's loved by children and parents.", { kind: 'thought', t: '"What should my next song be about?"' }],
        choices: [{ t: 'Think about it.', next: 'flash', divider: 'flashback' }],
      },
      flash: {
        art: 'church', flashback: true,
        lines: ['Growing up in a religious household in Georgia, your sexuality was hard to accept and explore.', { kind: 'thought', t: 'You were taught that people like you go to Hell.' }],
        choices: [{ t: '…', next: 'letter', divider: 'back to the present' }],
      },
      letter: {
        art: 'letter',
        lines: ['You decide to write a letter to your 14-year-old self — the one who thought he would take being queer to the grave.'],
        choices: [
          { t: 'This is the one. My next song should be an expression of how I felt growing up as a queer Black man.', next: 'level1', d: { b: 30 } },
          { t: "Is it too much? I'm not sure people will get the exaggerated metaphor to understand how I felt growing up.", next: 'doubt', d: { b: -10 } },
        ],
      },
      doubt: {
        lines: [{ kind: 'thought', t: '"Actually, the reason I make music is to express myself. So why would I hold back on something meaningful to me?"' }],
        choices: [{ t: 'Make the song.', next: 'level1', d: { b: 35 } }],
      },
      level1: {
        kind: 'maze',
        art: 'letter',
        level: {
          title: 'Level 1', seed: 13, cols: 19, rows: 11, braid: 0.3, enemy: 'gossip', enemyName: 'gossips', enemies: 1, steps: 1, sight: 1, focus: 0.88, memory: 1,
          items: [{ id: 'letter', label: 'the letter to 14-year-old you' }, { id: 'flag', label: 'a pride flag' }],
          caughtLine: '"You know what the Bible says about that." The old fear catches up with you.',
        },
        lines: [{ kind: 'sys', t: 'LEVEL 1 — collect the letter from your 14-year-old self and a pride flag for openly coming out.' }],
        pickup: { letter: { b: 10 }, flag: { a: 4, b: 12 } },
        next: 'release',
      },
      release: {
        art: 'hell',
        lines: [
          { kind: 'divider', t: 'march 26, 2021' },
          '"Montero (Call Me By Your Name)" drops, alongside your open letter. In the video, you slide down a pole into Hell, seduce the Devil, and take his crown — flipping the line you grew up hearing: gay people go to Hell.',
          { kind: 'sys', t: 'views: 1,000,000 … 10,000,000 … 50,000,000' },
          'The song goes viral.',
        ],
        choices: [{ t: 'Read the comments.', next: 'comments' }],
      },
      comments: {
        kind: 'feed',
        posts: [
          { h: '@lilfan2006', t: 'crying. this is for every gay kid who grew up in church', d: -2 },
          { h: '@concerned_mom_of_3', t: 'my KIDS listened to old town road. this is DISGUSTING', d: 6 },
          { h: '@realvaluesnow', t: 'he is openly glorifying satan and nobody cares??', d: 6 },
          { h: '@truthseeker_88', t: 'sold his soul to the devil for fame. wake up people', d: 6 },
          { h: '@pastor_dan_official', t: 'praying for this young man. the enemy is real.', d: 4 },
        ],
        lines: ['Comments pop up. Some are positive, but more are negative.'],
        choices: [{ t: 'Keep going.', next: 'level2' }],
      },
      level2: {
        kind: 'maze',
        art: 'hell',
        level: {
          title: 'Level 2', seed: 31, cols: 23, rows: 13, braid: 0.32, enemy: 'hater', enemyName: 'hate comments', enemies: 2, steps: 1, sight: 1, focus: 0.9, memory: 2,
          items: [{ id: 'snake', label: 'the snake' }, { id: 'gavel', label: 'the gavel' }, { id: 'crown', label: 'the crown from Hell' }],
          caughtLine: '"Satanist." "Groomer." "Go back to country music." The comments pile up.',
        },
        lines: [{ kind: 'sys', t: 'LEVEL 2 — collect the three pieces of your video (the snake from Eden, the gavel from the trial, the crown from Hell) while dodging hate comments.' }],
        pickup: { snake: { a: 6, b: 6 }, gavel: { a: 6, b: 6 }, crown: { a: 6, b: 10 } },
        next: 'feed',
      },
      feed: {
        kind: 'feed',
        posts: [
          { h: 'NEWS', t: 'Art collective MSCHF releases 666 pairs of "Satan Shoes" with a drop of human blood', news: true, d: 8 },
          { h: 'NEWS', t: 'A sitting governor publicly condemns the shoes and the artist', news: true, d: 10 },
          { h: 'NEWS', t: 'Nike files a federal lawsuit against MSCHF. A judge orders a restraining order and recall.', news: true, d: 12 },
        ],
        lines: ['News posts appear in your notifications.'],
        choices: [
          { t: 'Respond.', next: 'reply' },
          { t: 'Log off. Stay quiet.', next: 'quiet' },
        ],
      },
      quiet: {
        art: 'hell',   // the minigame clears the scene, so this needs its own (it was a blank screen)
        lines: [{ kind: 'thought', t: '"Staying quiet is what 14-year-old me did."' }],
        choices: [{ t: 'Respond.', next: 'reply' }],
      },
      reply: {
        art: 'response', d: { b: 15 },
        lines: [
          { kind: 'speech', quote: true, spk: 'You', t: 'I spent my entire teenage years hating myself because of the shit y\'all preached would happen to me because I was gay. So I hope u are mad, stay mad, feel the same anger you teach us to have towards ourselves.' },
          { kind: 'sys', t: '— Lil Nas X, March 26, 2021' },
        ],
        choices: [{ t: 'What really happened', next: 'facts' }],
      },
      facts: {
        kind: 'card',
        card: () => `
          <h3>Lil Nas X &amp; "Montero"</h3>
          <p>On March 26, 2021, Lil Nas X released the video for "Montero (Call Me By Your Name)" alongside an open letter to his fourteen-year-old self about the pain of growing up closeted. The video subverted the homophobic rhetoric that "gay people go to Hell."</p>
          <p>Around the same time, Brooklyn art collective MSCHF released 666 numbered pairs of customized Nike Air Max 97 "Satan Shoes," each containing a drop of human blood and a reference to Luke 10:18.</p>
          <p>Political leaders condemned the artist as a threat to public morality. Nike sued MSCHF for trademark infringement, and the court issued a temporary restraining order forcing a recall of the shoes.</p>
          <h4>THE PATTERN</h4>
          <p>Twenty-eight years after West Memphis, the same imagery — Satan, Hell, ritual — was used to recode a young queer Black artist's self-expression as a threat. This time the jury was the timeline.</p>
          <p class="src">SOURCES — <a href="https://www.nbcnews.com/feature/nbc-out/lil-nas-x-writes-letter-his-younger-self-about-coming-n1262186" target="_blank" rel="noopener">NBC News</a> · <a href="https://www.theguardian.com/music/2021/mar/30/lil-nas-x-montero-call-me-by-your-name-twitter" target="_blank" rel="noopener">The Guardian</a> · <a href="https://www.armstrongteasdale.com/content/uploads/2022/09/Satan-Shoes-article.pdf" target="_blank" rel="noopener">Nike v. MSCHF analysis</a></p>`,
        lines: [{ kind: 'thought', t: '"When society fears what it refuses to understand, self-expression becomes the crime."' }],
        choices: [{ t: 'Back to the table', next: '@table' }],
      },
    },
  },
};

/* objects on the headline table — x / y / w are % of the 16:9 table area; r = rotation in degrees */
const HEADLINES = [
  // kind: news (front-page clipping) | clip (small torn clipping) | print (printed screenshot) | phone
  // x / y / w are % of the 16:9 table; r = rotation; z = stacking order.
  // p = { x, y, w }: where it sits on phones held upright (% of a tall 9:16 table). Leave it out to reuse x / y / w. Text is drawn into pixel art by js/table.js.
  // kind 'image' = your own finished artwork from assets/ (src), shown as-is; ar = height / width of the file.
  // decor: true = set dressing (not clickable, no hover). WM3 group follows your mock-up: cassette behind the
  // newspaper, VHS stack on top of it (z 6). Only the newspaper opens the case; on hover it scales up and comes to the front.
  { id: 'wm3-tape', kind: 'image', decor: true, x: 23.9, y: 44.5, w: 21.4, p: { x: 56, y: 45, w: 38 }, ar: 2043 / 2762, z: 2,
    src: 'assets/ui/metallica%20casette.png' },
  { id: 'wm3-vhs', kind: 'image', decor: true, x: 48.1, y: 32.8, w: 25.4, p: { x: 0, y: 42.5, w: 44 }, ar: 1968 / 3279, z: 6,
    src: 'assets/ui/casette%20stack.png' },
  { id: 'wm3', kind: 'image', story: 'wm3', year: '1993', x: 33, y: 51.5, w: 34.8, p: { x: 6, y: 57.5, w: 76 }, ar: 2480 / 4181, z: 5,
    src: 'assets/ui/WM3%20NEWSPAPER.png',
    hl: 'The West Memphis Chronicle: Devil Worshipping Teens Sacrifice Three 8-Year-Old Boys' },
  // kind 'placeholder' = a plain card holding the spot until your artwork for that case is ready
  // (swap it for kind 'image' + src + ar, like the WM3 newspaper). ar = height / width, r = tilt.
  { id: 'dnd', kind: 'image', story: 'dnd', year: '1979', x: 4.5, y: 26, w: 28, p: { x: 4, y: 11, w: 72 }, ar: 2476 / 4177, z: 1,   // under the cassette's corner
    src: 'assets/ui/JDEIII%20newspaper.png',
    hl: 'America Tonight: Role-play Tabletop Game Causes Teenage Suicide' },
  { id: 'doja', kind: 'image', story: 'doja', year: '2022', x: 69.5, y: 53.5, w: 11.8, p: { x: 71, y: 72, w: 22 }, ar: 2158 / 1058, r: 11, z: 3,   // r = tilt (CSS)
    src: 'assets/ui/DojaCatPhone.png',
    hl: 'Phone notification: Pop Star goes live as she sells herself to the devil and shaves her head publicly' },
  { id: 'montero', kind: 'image', story: 'montero', year: '2021', x: 66.9, y: 27.7, w: 26, p: { x: 30, y: 30, w: 66 }, ar: 947 / 2141, z: 1,
    src: 'assets/ui/LilNasXtweet.png',
    hl: 'Tweet: Viral Singer Encourages Satanism to Children??' },
];
