import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DB_NAME: 'weekly_calendar_test',
    },
    fileParallelism: false,
  },
});
