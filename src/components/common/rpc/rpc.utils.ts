export const isEnumMember =
  <TEnum>(enumType: TEnum) =>
  (token: unknown): token is TEnum[keyof TEnum] =>
    Object.values(enumType as { [key: string]: unknown }).includes(token as TEnum[keyof TEnum]);
