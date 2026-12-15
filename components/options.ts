export type Option = { value: string; label: string };

export const toOptions = (record: Record<string, string>): Option[] =>
  Object.entries(record).map(([value, label]) => ({ value, label }));

export const currencyOptions = toOptions({ USD: "Dólares (USD)", ARS: "Pesos (ARS)" });
