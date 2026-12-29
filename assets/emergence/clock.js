// All visitor-facing clocks show Chicago time, including its daylight saving transitions.
// Keep this separate from the simulation clocks that pause with the exhibits.
export const museumZone = "America/Chicago";
const format = new Intl.DateTimeFormat("en-US", {
  timeZone: museumZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit"
});
export const clockText = date => format.format(date);

let lastMinute, angles;
export function clockHands(now = Date.now()) {
  const minute = Math.floor(now/60000);
  if (minute !== lastMinute) {
    const [hour, minutes] = clockText(minute*60000).split(":").map(Number);
    const turn = 2*Math.PI;
    angles = [((hour%12)+minutes/60)*turn/12, minutes*turn/60];
    lastMinute = minute;
  }
  return angles;
}

export const towerClock = { x:4.94, z:2.96 };
export const sortingClock = { x:0, z:5 };
export const hourHand = .625, minuteHand = .75;
export const hasClock = room => room === 0 || room === 8;
