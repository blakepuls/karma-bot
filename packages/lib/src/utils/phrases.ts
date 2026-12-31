import ms from 'ms';

/**
 * Get a random **cooldown** message.
 * @param remaining
 */
export function cooldown(remaining: number) {
  const timeLeft = ms(remaining, { long: true });

  const messages = [
    `Hold up! Try again in \`${timeLeft}\`.`,
    `Whoa, slow down! Wait \`${timeLeft}\`.`,
    `Cooldown active. Retry in \`${timeLeft}\`.`,
    `Chill for \`${timeLeft}\` before trying again.`,
    `Patience, please. \`${timeLeft}\` left.`,
    `Command on cooldown. Try in \`${timeLeft}\`.`,
    `Wait \`${timeLeft}\` before using that again.`,
    `Take a break! \`${timeLeft}\` timeLeft.`,
    `Not so fast! \`${timeLeft}\` to go.`,
    `Ready in \`${timeLeft}\`. Hang in there.`,
    `Hold your horses! \`${timeLeft}\` left.`,
    `Hold that thought for \`${timeLeft}\`.`,
    `Just a moment, \`${timeLeft}\` to go.`,
    `Cooldown in progress. \`${timeLeft}\` left.`,
    `Patience is a virtue. Wait \`${timeLeft}\`.`,
    `Let it cool for \`${timeLeft}\`, please.`,
    `Hold on! \`${timeLeft}\` to wait.`,
    `Relax, \`${timeLeft}\` before retrying.`,
    `Rest a bit! \`${timeLeft}\` timeLeft.`,
    `Hold tight! \`${timeLeft}\` left.`,
    `Slow down, buddy. \`${timeLeft}\` left.`,
    `Not yet! Wait \`${timeLeft}\` more.`,
    `Almost there, \`${timeLeft}\` to go.`,
    `Hold your fire! \`${timeLeft}\` left.`,
    `Give it a sec. \`${timeLeft}\` timeLeft.`,
    `Let it breathe. \`${timeLeft}\` to go.`,
    `Take it easy. \`${timeLeft}\` timeLeft.`,
    `Hold on a sec! \`${timeLeft}\` left.`,
    `In a jiffy! \`${timeLeft}\` to wait.`,
    `Just a bit more. \`${timeLeft}\` left.`,
    `Hold off for \`${timeLeft}\`, please.`,
    `Wait up! \`${timeLeft}\` left.`,
    `Not quite yet. \`${timeLeft}\` left.`,
  ];

  return messages[Math.floor(Math.random() * messages.length)];
}
