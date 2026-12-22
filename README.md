# Thirteen Wishes

![A candlelit room with a cauldron, a black cat in a witch hat on the windowsill and the title Thirteen Wishes](cover.jpg)

A cosy, playful take on the 13 wishes ritual. Write thirteen wishes, burn one each night of the Twelve Nights, and keep the last one for yourself.

**Play it here: [https://muptakayathwal-cmyk.github.io/13Ritualnights-/](https://muptakayathwal-cmyk.github.io/13Ritualnights-/)**

## How it works

1. **Pick your paper.** Six colours, five textures, five kinds of lines. All thirteen chits always match, so nobody can tell them apart. Not even you.
2. **Write or speak your wishes.** Write each one as if it has already come true. Each sheet folds itself up and drops into the bowl. Leave one blank and it becomes a wild card.
3. **Shake the bowl** three times. After that the wishes can't be read again.
4. **Choose when to start:** 21 December (the winter solstice), 24 December (Christmas Eve), tonight, or all in one sitting.
5. **Burn one chit a night.** Drag it into the fire. It burns away and its words are deleted for good. Kajal the cat reads a shape in the smoke and turns it into a silly omen for one month of the coming year.
6. **Open the thirteenth.** That wish is yours to make happen, so the game asks for your first small step.

If you miss a night, you can catch up the next evening. You can also add the burn nights to your calendar.

![Three phone screens: the candlelit witch room, the plant desk and the snowed-in room](screens.webp)

## Three moods

- **Candlelit witch:** dim yellow light, dried herbs, singing bowls and a crackling fire
- **Plant desk:** leaves everywhere, birdsong, a stream and a soft plucked melody
- **Snowed in:** Christmas lights, northern lights, wind and a music box

## About the ritual

The Twelve Nights, or Rauhnächte, are a midwinter custom from German-speaking and Alpine Europe, full of incense smoke and fortune telling. Each night is said to stand for one month of the year ahead. The thirteen wishes part is modern: it doesn't appear in the old folklore records.

- [Dates and rules for 2026/27 (German)](https://blog.mylifenote.ai/de/rauhnaechte-de/)
- [Rauhnacht customs in Austria](https://www.austria.info/en/inspiration/raucous-traditions/)

If you burn real paper too, use a fireproof bowl with water beside it, keep it away from curtains and pets, and stay until the ash is cold.

## Your wishes stay with you

Everything is saved in your own browser. There are no accounts and no server, and nothing you write is sent anywhere. One exception: if you use **Speak it**, your browser's speech service turns your voice into text (in Chrome, that is Google's).

## How it's made

Plain HTML, CSS and JavaScript, with no libraries and no build step.

- Every picture is drawn in code: the room as SVG layers that move at different speeds, the fire, smoke and snow on canvas.
- Every sound is made live with the Web Audio API. There are no audio files.
- Fonts: [Henny Penny](https://fonts.google.com/specimen/Henny+Penny), [Macondo](https://fonts.google.com/specimen/Macondo) and [Gaegu](https://fonts.google.com/specimen/Gaegu) from Google Fonts.

### Run it on your computer

```sh
git clone https://github.com/muptakayathwal-cmyk/13Ritualnights-.git
cd 13Ritualnights-
python3 -m http.server 8000
```

Then open http://localhost:8000.
