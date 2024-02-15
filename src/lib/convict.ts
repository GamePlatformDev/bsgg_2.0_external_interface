import convict, { SchemaObj } from 'convict';

export const convictSourceArray = {
  name: 'source-array',
  validate(sources: unknown, schema: SchemaObj) {
    const array = typeof sources === 'string' ? sources.split(',') : sources;
    if (!Array.isArray(array)) {
      throw new Error('Must be an array');
    }
    const sourceArray = array.map((value) => ({ value }));
    for (const source of sourceArray) {
      convict(schema.children).load(source).validate();
    }
  },
  coerce(sources: unknown): Array<string | null> {
    const array = typeof sources === 'string' ? sources.split(',') : sources;
    if (!Array.isArray(array)) {
      throw new Error('Must be an array');
    }
    return array;
  },
};
