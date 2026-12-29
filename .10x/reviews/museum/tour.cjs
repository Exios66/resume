// Records a guided tour: the Owlcot login, the sky, then every kind of space in
// the Museum of Emergence, with the generated ambient sound.
// Usage: serve docs/ on 127.0.0.1:8729, then
//   node .10x/reviews/museum/tour.cjs <outdir> [width] [height]
// Writes <outdir>/frames/*.jpg, frames.json, chapters.json and audio.webm. Encode
// them with python3 .10x/reviews/museum/tour-encode.py <outdir> <video.mp4>.
// Frames come from the compositor through CDP (lossless timing, JPEG 92), and the
// sound from a MediaRecorder on the page's own audio graph, so neither is a
// screen grab of this machine.
const pw = require(process.cwd()+"/node_modules/playwright");
const fs = require("fs");
const out = process.argv[2] || "/tmp/tour";
const [width, height] = [Number(process.argv[3]||1440), Number(process.argv[4]||900)];
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.rmSync(out+"/frames", {recursive:true, force:true});
  fs.mkdirSync(out+"/frames", {recursive:true});
  const browser = await pw.chromium.launch({args:["--use-angle=metal","--enable-gpu","--ignore-gpu-blocklist"]});
  const context = await browser.newContext({viewport:{width,height}, deviceScaleFactor:1, colorScheme:"dark"});
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type()==="error") errors.push(m.text()); });
  // Copy whatever reaches the speakers into a recorder, from the first connection on.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function(target, ...rest) {
      if (target === this.context.destination) {
        const ctx = this.context;
        if (!ctx.tap) {
          ctx.tap = ctx.createMediaStreamDestination();
          window.recorder = new MediaRecorder(ctx.tap.stream, {mimeType:"audio/webm;codecs=opus", audioBitsPerSecond:160000});
          window.chunks = [];
          window.recorder.ondataavailable = e => window.chunks.push(e.data);
          window.recorder.start(1000);
          window.recordStart = Date.now();
        }
        connect.call(this, ctx.tap);
      }
      return connect.call(this, target, ...rest);
    };
    window.takeAudio = async () => {
      if (!window.recorder) return null;
      await new Promise(r => { window.recorder.onstop = r; window.recorder.stop(); });
      const bytes = new Uint8Array(await new Blob(window.chunks).arrayBuffer());
      let s = "";
      for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i+32768));
      return {start: window.recordStart, data: btoa(s)};
    };
  });
  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", async ({data, metadata, sessionId}) => {
    const file = `frames/${String(frames.length).padStart(6,"0")}.jpg`;
    fs.writeFileSync(`${out}/${file}`, Buffer.from(data, "base64"));
    frames.push({file, t: metadata.timestamp});
    await cdp.send("Page.screencastFrameAck", {sessionId}).catch(() => {});
  });
  const chapters = [];
  const chapter = title => { chapters.push({title, t: Date.now()/1000}); console.log("chapter", title); };
  const dialog = page.locator(".rotunda");
  const click = async selector => {
    // Any input wakes controls that faded while observing.
    await page.mouse.move(width-6, height/2);
    await page.mouse.move(width-4, height/2+2);
    await dialog.locator(selector).click();
  };
  const hold = async (key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
  const command = async (text, pause = 2200) => {
    await page.locator("#command").click();
    await page.keyboard.type(text, {delay: 110});
    await wait(350);
    await page.keyboard.press("Enter");
    await wait(pause);
  };

  await page.goto("http://127.0.0.1:8729/emergence.html");
  await page.locator("#command").waitFor();
  await cdp.send("Page.startScreencast", {format:"jpeg", quality:92, maxWidth:width, maxHeight:height, everyNthFrame:1});
  chapter("The Owlcot terminal");
  await wait(2500);
  await command("help", 2600);
  chapter("Log in");
  await command("login", 300);
  await page.locator(".field-controls").waitFor({state:"visible", timeout:20000});
  await wait(1500);
  chapter("Studies in Emergence");
  await command("ls", 3200);
  await command("neuron", 3800);
  chapter("Enter the Museum of Emergence");
  await command("museum", 300);
  await page.waitForFunction(() => document.querySelector(".rotunda .caption").textContent.includes("Drag to turn"));
  await wait(2500);
  chapter("Ambient sound, generated in the browser");
  await click(".sound");
  await wait(3000);
  chapter("The rotunda: seven exhibits");
  for (let i = 0; i < 2; i++) { await click('[aria-label="Next exhibit"]'); await wait(3000); }
  await click(".approach");
  await wait(3200);
  await click('[aria-label="Previous exhibit"]');
  await wait(1500);
  await click('[aria-label="Previous exhibit"]');
  await wait(2500);
  chapter("The floor plan");
  await click(".plan");
  await wait(3500);
  await click(".plan");
  await wait(1500);
  chapter("Free walk");
  await click(".walk");
  await page.locator(".rotunda.walking").waitFor();
  await wait(1200);
  await hold("ArrowUp", 1500);
  await hold("ArrowRight", 1100);
  await hold("ArrowUp", 900);
  await hold("ArrowLeft", 1700);
  await wait(800);
  await click(".walk");
  await wait(1500);
  // One project room per study family: the Lorenz orbits, the neuron's grove,
  // the wave tank's pier and the ant's lattice.
  const at = () => page.evaluate(() => parseInt(document.querySelector(".rotunda .ordinal").textContent, 10)-1);
  for (const [exhibit, title] of [[0,"Twin orbits"],[2,"Axon grove"],[3,"Tide hall"],[6,"The lattice"]]) {
    while (await at() !== exhibit) { await click('[aria-label="Next exhibit"]'); await wait(1300); }
    chapter("Project room: "+title);
    await click(".enter-room");
    await page.waitForFunction(t => document.querySelector(".rotunda strong").textContent === t, title, {timeout:20000});
    await wait(1800);
    await hold("ArrowUp", 1800);
    await hold("ArrowLeft", 700);
    await hold("ArrowRight", 1300);
    await wait(900);
    await click(".walk");
    await wait(1400);
  }
  chapter("The grand aquarium");
  await click(".aquarium");
  await page.locator('.rotunda[data-space="6"]').waitFor({timeout:20000});
  await wait(7000);
  chapter("Species guide");
  for (let i = 0; i < 3; i++) { await click(".species"); await wait(3000); }
  chapter("Kelp swaying in the surge");
  await hold("ArrowUp", 1300);
  await hold("ArrowLeft", 260);
  await hold("KeyA", 800);
  await wait(6000);
  await hold("KeyD", 1500);
  await hold("ArrowRight", 520);
  await hold("ArrowDown", 1100);
  chapter("Observing: the controls step aside");
  await page.mouse.move(width/2, height/2);
  await wait(10000);
  chapter("The glass garden");
  await click(".garden");
  await page.locator('.rotunda[data-space="7"]').waitFor({timeout:20000});
  await wait(2500);
  await hold("ArrowUp", 2600);
  await hold("ArrowRight", 600);
  await hold("ArrowUp", 1200);
  await hold("ArrowLeft", 1200);
  await wait(2000);
  chapter("Back to the sky");
  await click(".leave");
  await wait(3500);
  await cdp.send("Page.stopScreencast");
  const audio = await page.evaluate(() => window.takeAudio());
  if (audio) fs.writeFileSync(out+"/audio.webm", Buffer.from(audio.data, "base64"));
  fs.writeFileSync(out+"/frames.json", JSON.stringify(frames));
  fs.writeFileSync(out+"/chapters.json", JSON.stringify({chapters, audioStart: audio ? audio.start/1000 : null, end: Date.now()/1000}));
  console.log({frames: frames.length, seconds: frames.length ? frames.at(-1).t-frames[0].t : 0, errors});
  await browser.close();
})();
