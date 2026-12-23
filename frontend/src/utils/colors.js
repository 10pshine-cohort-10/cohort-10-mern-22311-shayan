// The backend accepts the same names. The real colours are in styles/base.css (.color-lilac ...).
export const COLORS = ['lilac', 'sky', 'sun', 'coral', 'mint', 'paper'];

// A new note gets one of the bright colours. The seconds pick it, which is random enough here.
export const pickColor = () => COLORS[new Date().getSeconds() % (COLORS.length - 1)];
