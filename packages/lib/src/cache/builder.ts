// Define the allowed property types for each dataType
type HashTypes = 'string' | 'number' | 'boolean';
type SetTypes = 'string' | 'number';
type ListTypes = 'string' | 'number';
type StringTypes = 'string';
type ZSetTypes = 'string' | 'number';
type StreamTypes = 'string' | 'number' | 'object';
type JSONTypes = 'string' | 'number' | 'boolean' | 'object' | 'array';

// Map type strings to TypeScript types
type TypeMap = {
  string: string;
  number: number;
  boolean: boolean;
  object: object;
  array: any[];
};

// Define a mapping type for dataType to allowed property types
type DataTypeToPropType = {
  hash: HashTypes;
  set: SetTypes;
  list: ListTypes;
  string: StringTypes;
  zset: ZSetTypes;
  stream: StreamTypes;
  json: JSONTypes;
};

// Define a type for property with default value
type PropWithDefault<T extends keyof TypeMap, U extends TypeMap[T]> = {
  type: T;
  default?: U;
};

// Update the ISchema interface to enforce matching default types
export interface ISchema<T extends keyof DataTypeToPropType> {
  dataType: T;
  ttl: number;
  data: {
    [key: string]:
      | DataTypeToPropType[T]
      | ({ type: DataTypeToPropType[T] } extends { type: infer U }
          ? U extends keyof TypeMap
            ? PropWithDefault<U, TypeMap[U]>
            : never
          : never);
  };
}

// Extend the Schema class
export class Schema<T extends keyof DataTypeToPropType> {
  private schema: ISchema<T>;

  constructor(schema: ISchema<T>) {
    this.schema = schema;
  }

  default(): { [key: string]: DataTypeToPropType[T] } {
    const schema = this.getSchema();
    const data: { [key: string]: DataTypeToPropType[T] } = {};
    for (var [key, value] of Object.entries(schema.data)) {
      // @ts-ignore
      data[key] = value.default;
    }
    return data;
  }

  getSchema() {
    // data props with string value instead of object (No default value) should be converted to object with default value of null
    const data = Object.fromEntries(
      Object.entries(this.schema.data).map(([key, value]) => {
        if (typeof value === 'string') {
          return [key, { type: value, default: null }];
        }
        return [key, value];
      }),
    );

    return {
      ...this.schema,
      data,
    };
  }
}
