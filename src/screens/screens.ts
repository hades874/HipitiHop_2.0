import { MAX_NAME, type ScoreEntry } from '../storage';

export type ScreenName =
  | 'title' | 'menu' | 'name' | 'play' | 'pause' | 'over'
  | 'scoreboard' | 'credits' | 'story' | 'tutorial' | 'characters' | 'settings';

const asset = (f: string) => `${import.meta.env.BASE_URL}assets/${f}`;
const back = '<button class="back" data-go="back" aria-label="Back"></button>';

/** Positions of the menu buttons follow the click areas in 1.0's iMouse(). */
const html = `
<section data-screen="title" class="title">
  <h1>HIPITIHOP</h1>
  <button class="btn wide" data-go="enter">Click or press any key</button>
</section>

<section data-screen="menu" class="art" style="background-image:url(${asset('menu/mainMenu.webp')})">
  <h1 class="hidden">HipitiHop</h1>
  <button class="hot" data-go="start" style="top:221px">Start</button>
  <button class="hot" data-go="scoreboard" style="top:309px">Scoreboard</button>
  <button class="hot" data-go="credits" style="top:398px">Credits</button>
  <button class="hot" data-go="story" style="top:486px">Story</button>
  <button class="hot" data-go="tutorial" style="top:574px">Tutorial</button>
  <button class="hot square" data-go="settings" style="top:554px">Settings</button>
  <button class="hot square" data-go="exit" style="top:637px">Exit to title</button>
</section>

<section data-screen="scoreboard" class="art" style="background-image:url(${asset('menu/scoreBoard.webp')})">
  <h2 class="hidden">Scoreboard</h2><ol class="scores"></ol>${back}
</section>

<section data-screen="story" class="art" style="background-image:url(${asset('menu/story.webp')})">
  <h2 class="hidden">Story</h2>
  <p class="hidden">Hello! My name is Freddy. I, am a mutant frog, who is being researched upon in a laboratory located in
  Genius Groove, to become a huge DRAGON. I call it Mr. Cuddles. In a recent event, our lab was invaded by some evil
  scientist who tried to steal our secrets and the most valuable thing in our lab. APPLES! Our goal is to save as many
  apples as we can without getting caught in the nasty traps, set by those disgusting evil scientists.</p>${back}
</section>

<section data-screen="credits" class="art card">
  <div class="paper"><h2>Credits</h2>
    <p>Created by <b class="green">hades874</b></p>
    <p>HipitiHop 1.0, 2025<br>C++ and iGraphics</p>
    <p>HipitiHop 2.0, 2026<br>Rebuilt for the browser</p>
  </div>${back}
</section>

<section data-screen="tutorial" class="art card">
  <div class="paper"><h2>How to play</h2>
    <dl>
      <dt><kbd>F</kbd> <kbd>Space</kbd> <kbd>↑</kbd></dt><dd>Hop, also in mid-air. A click or a tap works too.</dd>
      <dt><img src="${asset('apple.png')}" alt="Apples" width="33" height="36"></dt><dd>Save every <b class="red">apple</b> you can.</dd>
      <dt><img src="${asset('obs/pinS.png')}" alt="Spikes" width="112" height="40"></dt><dd>Spikes and evil scientists end the run.</dd>
      <dt><img src="${asset('slime/slimeRound.png')}" alt="Slime" width="54" height="51"></dt><dd>Slime bounces through the lab. Go over or under it.</dd>
      <dt><img src="${asset('characters/goodOffer.png')}" alt="Good Scientist" width="36" height="55"></dt><dd>Touch the <b class="green">Good Scientist</b> to call a dragon.</dd>
      <dt><img src="${asset('dragon/head.png')}" alt="Dragon" width="77" height="58"></dt><dd>Hold to rise, let go to sink. It burns evil scientists. Spikes or slime cost you the dragon.</dd>
      <dt><img src="${asset('boss/redFlask1.png')}" alt="Red flask" width="30" height="41"></dt><dd>Touch a <b class="red">red flask</b> to throw it at Dr. Rotten. Three hits win.</dd>
      <dt><kbd>P</kbd> <kbd>R</kbd> <kbd>M</kbd></dt><dd>Pause, resume, music on or off.</dd>
    </dl>
    <button class="btn" data-go="characters">Characters</button>
  </div>${back}
</section>

<section data-screen="characters" class="art" style="background-image:url(${asset('menu/characters.webp')})">
  <h2 class="hidden">Characters: Freddy, Good Scientist, Evil Scientist, Pinned Barrier</h2>
  <button class="btn corner" data-go="back">Back</button>
</section>

<section data-screen="settings" class="art card">
  <div class="paper"><h2>Settings</h2>
    <label class="switch">Music <input type="checkbox" name="music"></label>
    <label class="switch">Sound effects <input type="checkbox" name="sound"></label>
    <button class="btn" data-go="back">Done</button>
  </div>${back}
</section>

<section data-screen="name" class="art card">
  <form class="paper"><img src="${asset('characters/f1.png')}" alt="" width="92" height="116">
    <h2><label for="player">Who is helping Freddy?</label></h2>
    <input id="player" name="player" maxlength="${MAX_NAME}" autocomplete="off" spellcheck="false" placeholder="Your name">
    <button class="btn">Start</button>
  </form>${back}
</section>

<section data-screen="play" class="hud">
  <button class="round" data-go="music" aria-label="Turn music on or off" aria-pressed="true">♫</button>
  <button class="round" data-go="pause" aria-label="Pause">❚❚</button>
</section>

<section data-screen="pause" class="dim">
  <h2>Paused</h2>
  <button class="btn" data-go="resume">Resume</button>
  <button class="btn" data-go="settings">Settings</button>
  <button class="btn" data-go="menu">Main menu</button>
</section>

<section data-screen="over" class="dim">
  <h2>Game over</h2>
  <p class="result" role="status"></p>
  <p class="wins"></p>
  <button class="btn" data-go="restart">Play again</button>
  <button class="btn" data-go="menu">Main menu</button>
</section>`;

export class Screens {
  current: ScreenName = 'title';
  private timer = 0;

  constructor(private root: HTMLElement, onGo: (action: string) => void, onName: (name: string) => void,
    onSetting: (which: 'music' | 'sound', on: boolean) => void) {
    root.innerHTML = html;
    root.addEventListener('click', (e) => {
      const button = (e.target as Element).closest<HTMLElement>('[data-go]');
      if (button) { button.blur(); onGo(button.dataset.go!); }
    });
    root.querySelector('form')!.addEventListener('submit', (e) => { e.preventDefault(); this.nameField.blur(); onName(this.nameField.value); });
    root.addEventListener('change', (e) => {
      const box = e.target as HTMLInputElement;
      if (box.type === 'checkbox') onSetting(box.name as 'music' | 'sound', box.checked);
    });
  }

  private get nameField() { return this.root.querySelector<HTMLInputElement>('#player')!; }

  show(name: ScreenName): void {
    clearTimeout(this.timer);
    this.current = name;
    for (const s of this.root.querySelectorAll<HTMLElement>('[data-screen]')) s.hidden = s.dataset.screen !== name;
    if (name === 'name') { this.nameField.focus(); this.nameField.select(); }
    if (name === 'over') {
      // Ignore input briefly: the player is probably still tapping to hop
      const screen = this.root.querySelector<HTMLElement>('[data-screen=over]')!;
      screen.inert = true;
      this.timer = window.setTimeout(() => { screen.inert = false; screen.querySelector('button')!.focus(); }, 500);
    }
    if (name === 'pause') this.root.querySelector<HTMLElement>('[data-go=resume]')!.focus();
  }

  setName(name: string): void { this.nameField.value = name; }

  setSettings(music: boolean, sound: boolean): void {
    this.root.querySelector<HTMLInputElement>('[name=music]')!.checked = music;
    this.root.querySelector<HTMLInputElement>('[name=sound]')!.checked = sound;
    this.root.querySelector('[data-go=music]')!.setAttribute('aria-pressed', String(music));
  }

  setScores(scores: ScoreEntry[]): void {
    this.root.querySelector('.scores')!.replaceChildren(...Array.from({ length: 5 }, (_, i) => {
      const li = document.createElement('li'), who = document.createElement('span'), points = document.createElement('span');
      who.textContent = `${i + 1}. ${scores[i]?.name ?? '–'}`;
      points.textContent = String(scores[i]?.score ?? '');
      li.append(who, points);
      return li;
    }));
  }

  setResult(score: number, best: boolean, wins: number): void {
    const line = this.root.querySelector<HTMLElement>('.wins')!;
    line.hidden = !wins;
    line.textContent = `Dr. Rotten beaten${wins > 1 ? ` ${wins} times` : ''}!`;
    this.root.querySelector('.result')!.textContent =
      `${score} ${score === 1 ? 'apple' : 'apples'} saved${best ? '. New best!' : ''}`;
  }
}
