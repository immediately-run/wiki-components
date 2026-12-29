import { Ajv } from 'ajv';
import { expect, test } from 'vitest';
import description from '../component-library.json' with { type: 'json' };
import schema from './component-library.schema.json' with { type: 'json' };

test("component-library.json passes Grove's schema", () => {
  const ajv = new Ajv({ allErrors: true });
  expect(ajv.validate(schema, description), ajv.errorsText()).toBe(true);
});

test('main exports every listed component', async () => {
  const main: Record<string, unknown> = await import(/* @vite-ignore */ `../${description.main}`);
  const missing = Object.keys(description.components).filter((name) => typeof main[name] !== 'function');
  expect(missing).toEqual([]);
});
