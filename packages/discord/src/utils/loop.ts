import { log } from '@lib/utils';

/**
 * Run a task now and then on an interval. A run is skipped while the last one is
 * still going, and an error is logged instead of ending the process.
 */
export function every(seconds: number, task: () => Promise<void>) {
  let running = false;

  const run = async () => {
    if (running) return;
    running = true;

    try {
      await task();
    } catch (error) {
      log.error(error);
    } finally {
      running = false;
    }
  };

  run();
  return setInterval(run, seconds * 1000);
}
