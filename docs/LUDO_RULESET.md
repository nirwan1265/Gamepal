# Ludo — nepali-ludo-v1

Researched 2026-11-27: [Nepali Games](https://nepali.games/ludo/how-to-play), compared with [Masters Traditional Games](https://www.mastersofgames.com/rules/ludo-rules-instructions-guide.htm).

The playable preset follows Nepali Games movement rules: 2–4 players, four tokens each, six to place a token on its start square. Two players use opposite corners. Tokens traverse 51 shared-ring positions, then five private lane squares, and reach home with an exact roll. All four home wins immediately.

Eight starred squares (starts and eight positions after each start) prevent captures. On other squares, landing captures every opposing token present; passing does not capture. Stacks do not form blockades. Sixes, captures and reaching home grant an extra roll. A third consecutive six is forfeited; earlier moves remain. A roll without any legal move passes, including six. Non-six rolls reset the consecutive-six count.

Gamepal chooses the first player randomly rather than holding a preliminary dice contest. No roll-count draw limit, stakes, or persistence. Solo opponents are described below. These are explicit product choices. Masters describes a different entry movement and blocking stacks; those are not blended into this preset.

Landscape play places the board beside the seats and dice controls so they fit together on a phone. Each seat shows the player's name, team avatar and home count. The active seat is marked Turn. In the portrait browser layout, the seats and dice stack around the board, with classic seats aligned to their matching corners.

Each starting yard has four square slots, one per token. Pieces use their team colour. Tap the cup or drag it to shake the die and release to roll. The number beside the cup shows the result. Roll shows one result immediately. Auto skips the dice animation too and repeats on eligible turns for human seats during this game. Tap or drag a highlighted piece to move it. When pieces stack, a legal piece appears at the front. Open Settings → Choose a token by number to move a legal piece covered by a stack or to use full-size buttons.

## Solo and expanded boards — 2026-11-28

Solo practice has one human (seat 0) and 1–5 computers. Local play remains available. Dice use the same independent random generator at every difficulty. Easy chooses uniformly among legal tokens; Medium favors finishing, bringing tokens out, progress and safe destinations, with a small capture/threat preference. Hard additionally values captures and escaping opponents that could land on the token with a roll of 1–6. All information is public. These are heuristic strategies, not exhaustive search or a guarantee of winning. Timers stop on navigation, ending a game or opening exit confirmation; bot errors offer retry.

Classic `nepali-ludo-v1` retains its 52-square ring, progress 0–50, five lane cells at 51–55 and finish 56. Its board has coloured yards, centre triangles and protected stars. Stacks show a count, and every player's token positions are available below the board.

`gamepal-six-arm-v1` is an explicitly **Gamepal house extension**, inspired by the owner's second image, available to 2–6 players. It uses six 13-square sectors: a 78-square ring, progress 0–76, five private lane cells at 77–81, and exact finish 82. Starts are 13 squares apart; starts and eight squares after each start are protected (12 total). Four tokens per player, bonus rolls, third-six handling, capture and no-blockade behavior remain the classic preset's rules. Two seats are opposite; other counts occupy consecutive sectors. Purple and Orange distinguish the extra seats. Smaller player counts may also choose this longer board.

Research: the manufacturer’s [Aquamarine four/six-player manual](https://static1.squarespace.com/static/61011e4a5647e93064a06914/t/674f2ad6342b894b97c64fe9/1733241558910/manual%2BCPES02.pdf) confirms four/six-seat formats and marked safe places, but describes a different Parchis-style entry/capture/bonus/blockade system. Those rules are NOT imported. The exact 78-square geometry above is our documented extension, not a claim of a universal Nepali six-player standard. Owner confirmation of preferred six-player house conventions remains welcome.

Implementation: `engine.ts` supplies board-dependent limits/capture validation; `board.ts` supplies matching coordinates; `computer.ts` owns strategy; `src/components/LudoBoard.tsx` renders both layouts; `app/play/ludo.tsx` schedules bots through the same roll/move functions as humans. No stakes, persistence or network play. Physical-phone readability/pacing and stronger strategy calibration remain playtest work.
