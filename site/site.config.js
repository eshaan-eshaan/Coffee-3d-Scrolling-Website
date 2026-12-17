// All products, prices and plans live here. Change a price or a tasting note once and every part of the site follows,
// including the label printed on the 3D bag.
export const brand = { name: 'Brewers Coffee', line: 'Single origin · Roasted to the second' };

export const origins = [
  { id: 'ethiopia-guji', country: 'Ethiopia', region: 'Guji', process: 'Washed', altitude: '2,100 m', drop: 205, firstCrack: '8:13', secondCrack: null,
    notes: ['jasmine', 'bergamot', 'white peach'], price: 21, grams: 250, brew: 'v60', dropHead: 'First crack.', dropBody: 'Bright, tea-like, floral.',
    theme: { bg: '#E8D8C0', ink: '#221912', muted: '#5f4d3d', number: '#7D4B30', banner: '#A5633A', bannerInk: '#FFF8EE', btn: '#221912', btnInk: '#F6EFE3', dark: false } },
  { id: 'kenya-nyeri', country: 'Kenya', region: 'Nyeri', process: 'Washed', altitude: '1,800 m', drop: 208, firstCrack: '8:23', secondCrack: null,
    notes: ['blackcurrant', 'rhubarb', 'grapefruit'], price: 23, grams: 250, brew: 'chemex', dropHead: 'Past first crack.', dropBody: 'Sweet, juicy, balanced.',
    theme: { bg: '#5B254B', ink: '#F7F1E9', muted: '#DDBFD4', number: '#2A0B20', banner: '#7A3866', bannerInk: '#FAF4EE', btn: '#F7F1E9', btnInk: '#491C3C', dark: true } },
  { id: 'colombia-huila', country: 'Colombia', region: 'Huila', process: 'Washed', altitude: '1,750 m', drop: 212, firstCrack: '8:27', secondCrack: null,
    notes: ['red apple', 'panela', 'cacao'], price: 19, grams: 250, brew: 'aeropress', dropHead: 'Past first crack.', dropBody: 'Crisp apple, panela sweetness, cocoa.',
    theme: { bg: '#A84330', ink: '#FFF6EF', muted: '#FADCD3', number: '#6E2012', banner: '#A84330', bannerInk: '#FFF6EF', btn: '#FFF6EF', btnInk: '#8E3524', dark: true } },
  { id: 'brazil-cerrado', country: 'Brazil', region: 'Cerrado', process: 'Natural', altitude: '1,150 m', drop: 218, firstCrack: '8:33', secondCrack: null,
    notes: ['hazelnut', 'milk chocolate', 'toffee'], price: 17, grams: 250, brew: 'espresso', dropHead: 'Between the cracks.', dropBody: 'Velvety hazelnut, sweet milk chocolate.',
    theme: { bg: '#C8B088', ink: '#221912', muted: '#4b3c2a', number: '#8C724A', banner: '#735730', bannerInk: '#FBF6EA', btn: '#221912', btnInk: '#F5EFE4', dark: false } },
  { id: 'sumatra-gayo', country: 'Sumatra', region: 'Gayo', process: 'Wet-hulled', altitude: '1,500 m', drop: 224, firstCrack: '8:18', secondCrack: '9:34',
    notes: ['cedar', 'dark chocolate', 'tobacco'], price: 20, grams: 250, brew: 'espresso', dropHead: 'Second crack.', dropBody: 'Syrupy dark chocolate, warm cedar spice.',
    theme: { bg: '#1E271B', ink: '#F0ECE2', muted: '#AEB8A8', number: '#394a33', banner: '#3C5036', bannerInk: '#F0ECE2', btn: '#F0ECE2', btnInk: '#1C2419', dark: true } },
];

export const grinds = ['Whole bean', 'Pour over', 'Espresso'];
export const shipping = { freeFrom: 35, flat: 5 };
/** The range we are willing to roast to. Outside it the site refuses to sell the roast. */
export const sellable = { min: 196, max: 228 };

export const tiers = [
  { id: 'free', name: "Taster's Bench", price: { monthly: 0, biweekly: 0 }, unit: 'forever', cta: 'Claim the free sample', line: 'A 60 g cupping sample, so you can taste before you ever pay for a bag.',
    points: ['One free 60 g single-origin sample', 'Every brew calculator on this page', 'The roast-it-yourself lab'] },
  { id: 'single', name: 'Single Origin Cadence', price: { monthly: 18, biweekly: 17 }, unit: 'per delivery', cta: 'Start Single Origin', featured: true, line: 'One 250 g bag, roasted to its drop point and sent the same day.',
    points: ['One 250 g single-origin bag', 'Rotate through all five, or stay with a favourite', 'Roast-curve card in every box', 'Standard shipping included'] },
  { id: 'reserve', name: "Roaster's Reserve", price: { monthly: 34, biweekly: 32 }, unit: 'per delivery', cta: 'Start Reserve', line: 'Two 250 g bags, including small experimental lots.',
    points: ['Two 250 g bags: one core origin, one seasonal micro-lot', 'Custom drop point, to the degree', 'Express shipping included'] },
];

export const methods = [
  { id: 'v60', name: 'V60', dose: [12, 18, 30], ratio: [15, 16.5, 18, 0.5], grind: 'Medium-fine', microns: '550 to 650 µm', seconds: 175, base: 95 },
  { id: 'aeropress', name: 'AeroPress', dose: [12, 16, 24], ratio: [12, 15, 17, 0.5], grind: 'Fine-medium', microns: '480 to 580 µm', seconds: 135, base: 95 },
  { id: 'chemex', name: 'Chemex', dose: [20, 30, 45], ratio: [15, 16.5, 18, 0.5], grind: 'Medium-coarse', microns: '700 to 820 µm', seconds: 240, base: 95 },
  { id: 'espresso', name: 'Espresso', dose: [16, 19, 22], ratio: [1.8, 2.2, 2.8, 0.1], grind: 'Extra-fine', microns: '220 to 280 µm', seconds: 30, base: 93 },
];
