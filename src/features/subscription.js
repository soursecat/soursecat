export function calcEconomyBonus(tier) {
  if (tier === 'premium') return 15;
  if (tier === 'partner') return 50;
  return 0;
}

export function canUseInterserver(tier) {
  return tier === 'premium' || tier === 'partner';
}
