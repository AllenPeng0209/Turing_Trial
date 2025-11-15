export const shuffle = <T>(items: T[]): T[] => {
  const clone = [...items];
  for (let i = clone.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [clone[i], clone[j]] = [clone[j], clone[i]];
  }
  return clone;
};

export const pickRandom = <T>(items: T[]): T => {
  if (!items.length) {
    throw new Error('Cannot pick from empty collection');
  }
  const index = Math.floor(Math.random() * items.length);
  return items[index];
};
