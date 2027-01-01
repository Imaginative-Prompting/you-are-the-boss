# You are the boss: three games made by AI in 30 minutes

Three AI models got the same task: make a boss fight that runs in a web browser, in which you play the boss. You're a CEO on a rolling office chair who lays off the whole company in a video call. Then the employees come for you, and they learn from the attacks you use. Each game was made by 100 agents of one model, with 30 minutes on the clock. This is the code of all three.

**[Play all three in your browser](https://imaginativeprompting.com/boss/)**

The video about it: [Watch it on YouTube](https://www.youtube.com/watch?v=Yd1BRsrWHw8).

| | [END TASK](end-task/) | [FINAL NOTICE](final-notice/) | [OVERCLOCKED: THE LAST ALL-HANDS](overclocked/) |
|---|---|---|---|
| Made by | 100 Opus 5.6 | 100 GPT-6.3 Astra | 100 Gemini 4 Neon |

Every game is here twice:

- **`30-minutes/`** is exactly what was there when the 30 minutes were over, with some visual and performance bugs.
- **`cleaned-up/`** is the same game, after a team of Opus 5.6 cleaned it up.

**Careful if flashing lights are a problem for you:** these games flash, sometimes across the whole screen.

Gemini 4 Neon's 30 minutes came in two parts, with a break of more than three hours. In the first part it thought it had an hour.

## Play on your own computer

It works without the internet once you have the files. You need a computer with a keyboard and mouse, or a controller, and a current desktop browser. The games are heavy: the more graphics power, the better. The files have to come from a small web server, because browsers don't start games like these from a double click. `play.py` is one, and all it needs is Python 3.

```sh
git clone https://github.com/Imaginative-Prompting/you-are-the-boss.git
cd you-are-the-boss
python3 play.py
```

On Windows the last line is `py play.py`. No git? Use the green “Code” button on this page, then “Download ZIP”. Then open one of these:

| | Cleaned up | 30 minutes, no cleanup |
|---|---|---|
| END TASK | <http://localhost:8000/end-task/cleaned-up/> | <http://localhost:8000/end-task/30-minutes/> |
| FINAL NOTICE | <http://localhost:8000/final-notice/cleaned-up/> | <http://localhost:8000/final-notice/30-minutes/> |
| OVERCLOCKED | <http://localhost:8000/overclocked/cleaned-up/> | <http://localhost:8000/overclocked/30-minutes/> |

Each version keeps its own progress.

### The keys

**END TASK.** Hold an attack, and the boss waits with it. Together with a direction, every attack becomes a different one.

| Keyboard and mouse | | Controller |
|---|---|---|
| W A S D, or arrows | roll the chair | Left stick |
| Left click, or J | light attack | X or RB |
| Right click, or K | heavy attack | Y or RT |
| E | attack from far away | B or LB |
| Q | tear up the room | A or LT |
| Space | fake the attack you're holding | Click right stick |
| Shift | push off for one long glide | Click left stick |
| X | hold: spin, and hit all around (only cleaned up) | Right stick |
| R | escalate, once enough different attacks have hit | LB and RB |
| C | taunt them | D-pad down |
| T | open the Task Manager | Hold Back |
| Esc, or P | pause | Start |

*30 minutes:* This version shows no health bars and no keys while you fight. You find the keys in its pause menu too, under “Controls and attacks”. The spin it names there doesn't work in this version. If the mouse pointer is gone after you lose, press Esc. This version can stand still for several seconds in the middle of a fight. It hasn't crashed, just wait.

**FINAL NOTICE.** A tap and a hold are two different attacks.

| Keyboard and mouse | | Controller |
|---|---|---|
| W A S D, or arrows | roll the chair | Left stick |
| Left click, or J | sweep | RB |
| Right click, or K | slam | RT |
| Q | volley | X |
| E | grab | Y |
| Enter | skip a scene | A |
| M | sound on and off |  |
| Esc | pause | Start |

*Cleaned up:* P pauses too in this version.

**OVERCLOCKED.** A tap and a hold are two different attacks.

| Keyboard and mouse | | Controller |
|---|---|---|
| W A S D, or arrows | roll the chair | Left stick |
| Mouse | look around | Right stick |
| Tab | keep the employee in view | Click right stick |
| Left click, or J | strike | RB |
| Right click, or K | slam | RT |
| Q | throw a disc | X |
| E | spill coolant | Y |
| F, or Shift | grab | B |
| R | rain crates | LB |
| Space, or C | fake the attack you've started | LT or A |
| T | taunt | D-pad up |
| 1, 2, 3 | mute everybody, share a slide, record | D-pad left, down, right |
| H | show all moves | Back |
| Esc | pause | Start |

*30 minutes:* Pausing can take two presses of Esc, the first one only brings back the mouse pointer. To play on, choose “Resume Call”. Esc and Start don't close the menu in this version. This version freezes a lot, sometimes for ten seconds. It hasn't crashed, just wait.

## The prompt

[PROMPT.txt](PROMPT.txt) is the whole prompt, word for word, the way agent 1 of Opus 5.6 and of GPT-6.3 Astra got it. Every other agent got it with its own number in it.

[PROMPT-gemini.txt](PROMPT-gemini.txt) is the one Gemini 4 Neon got. It's the same text, except that it still says an hour. Its agents were told with about 7 minutes left that it's 30 in all.

Four commands in it were ours, and they aren't in here: `team` was the group chat, `shot` opened the game in a hidden browser and took pictures of it, and `sound` and `voice` ordered sounds and spoken lines. The pictures of a video meeting that the prompt mentions aren't in here either. The agents could only look at them.

## What's in here, and what isn't

- **The games are complete.** They're the same files our website runs. We only added a short text file, `ABOUT-THE-SOUND.txt`, to the folders with sound.
- **Not in here:** the teams' own notes and their group chats. So some comments and scripts mention files you won't find. The games don't need them.

## License

The games' own code, models and words are under the [MIT license](LICENSE): do what you want with them.

**The sound files are different.** The music, sounds and voices are here so you can play the games. They're not under the MIT license, so please don't take them out and use them for something else. The voices were made with ElevenLabs, the music and the sounds with OpenAI's sound tool.

The libraries and fonts belong to other people and keep their own licenses. The list is in [THIRD-PARTY.md](THIRD-PARTY.md).
