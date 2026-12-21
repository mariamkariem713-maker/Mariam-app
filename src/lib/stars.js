// Which star icons to draw for an average rating, rounded to the nearest half star.
// 4.3 -> ['full','full','full','full','empty'] ; 4.5 -> [..., 'half'] ; 0 -> all 'empty'
export function starsFor(rating, max = 5) {
  const halves = Math.round(Math.max(0, Math.min(max, Number(rating) || 0)) * 2);
  return Array.from({ length: max }, (_, i) => {
    const filled = halves - i * 2;
    return filled >= 2 ? 'full' : filled === 1 ? 'half' : 'empty';
  });
}
