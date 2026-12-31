import { pretty } from "./dates";
import type { Phase } from "./types";
export type Message = [label: string, text: string];
/** Ready-made messages for passing a birthday page on. The link is added when it is sent. */
export function messagesFor({ name, date, phase, mine }: { name: string; date: string; phase: Phase; mine: boolean }): Message[] {
  const day = pretty(date);
  if (phase === "live") return mine
    ? [["Sweet", "It’s my birthday today! 🎂\n\nI have a page with a real little candle on it. Leave me a wish, a letter or a gift before it goes out at midnight. You don’t need an account. 💛"], ["Funny", "Legally, you have to be nice to me today. 🎂\n\nLeave a wish on my page before midnight. I will be checking who sent something. 👀"], ["Short", "Birthday page open until midnight 🕯️ Come say hi!"]]
    : [["Sweet", `It’s ${name}’s birthday today! 🎂\n\nThere is a candle burning on their page until midnight. Send a wish, a letter or a gift before it goes out. No account needed. 💛`], ["Funny", `This is your official reminder that it’s ${name}’s birthday. 🚨🎂\n\nYou have until midnight to look like you remembered.`], ["Short", `${name}’s birthday is today 🕯️ Send a wish before midnight!`]];
  if (phase === "before") return mine
    ? [["Sweet", `My birthday is on ${day}. 🗓️\n\nKeep this link. That day the lights go off, my candle is lit, and you can send me a wish, a letter or a gift. 💛`], ["Funny", `You now have zero excuses to forget my birthday. 🎂\n\n${day}. Here is the link. I will know.`], ["Short", `Save the date: ${day} 🎂`]]
    : [["Sweet", `${name}’s birthday is on ${day}. 🗓️\n\nKeep this link and send something lovely when their candle is lit. 💛`], ["Funny", `${name}’s birthday is ${day}. Now neither of us can say we forgot. 🎂`], ["Short", `Save the date: ${name}, ${day} 🎂`]];
  return mine ? [["Sweet", "I am still smiling about my birthday. 💛\n\nHere are some of the wishes I got."], ["Funny", "Proof that people like me. 📌\n\nMy birthday wall:"], ["Short", "My birthday wall 🎂"]]
    : [["Sweet", `Look at the lovely things people sent ${name}. 💛`], ["Short", `${name}’s birthday wall 🎂`]];
}
