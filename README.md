# M3Lsh — معلش

**Americans whip their AI. Egyptians tell it معلش.**

**Now in two languages:** a gentle Arabic **معلش** and a less gentle English **FUUUCK**.

A tiny Windows app for when the code breaks, the client wants "one small edit", or your AI is confidently wrong again. Press a shortcut and an official stamp drifts across your screen, says how you feel out loud, and makes a joke about it.

![Arabic and English M3Lsh cards with work and code jokes](docs/cards.png)

> **معلش** (ma'lesh): Egyptian for "it's okay", "sorry", "never mind" and "nothing can be done", all at once.

## Install (Windows)

1. Install [Node.js](https://nodejs.org) 22 or newer.
2. On this page, click **Code → Download ZIP** and unzip it.
3. Open a terminal in the unzipped folder and run:

   ```
   npm install
   npm start
   ```

4. Press **Alt+Shift+M** whenever life happens.

After the first run, double-click `launch-m3lsh.cmd` to open it. Keep the window open (minimized is fine): closing it quits the app. In that window you can choose **Both**, **معلش** only or **FUUUCK** only (the English cards swear, so pick معلش for the office), change the shortcut, and turn off the voice or animation.

## Add your own jokes

Edit `voices/lines.json` (Arabic) or `voices/lines-en.json` (English). Each card has an `id`, a big `text` line and a small `en` line. Keep them to about 5 words so they fit the stamp. No restart needed.

Got a good one? Open a pull request.

## Add your own voice

Record yourself saying "معلش" and save it as `voices/m3lsh.mp3`, or the English word as `voices/fuuuck.mp3` (`.wav`, `.m4a` and `.ogg` also work). To give one card its own sound, name a recording after its `id`, for example `voices/semicolon.mp3`.

Want your accent in the app? Pull requests are welcome. Only submit your own voice, or one whose owner agreed in writing to a public release. No clones or impressions of real people. The included معلش voice is AI-generated; the English cards use your Windows voice.

## Privacy

M3Lsh makes no network requests, collects nothing and has no analytics. Your settings stay on your PC, and it only reacts to its own shortcut.

## Credits

Made by Peter at [Pyramid Pixel](https://pyramidpixelagency.com). The font is **Lalezar** by the Lalezar Project Authors, under the SIL Open Font License 1.1 (`assets/OFL.txt`).

Run the tests with `npm test`.
