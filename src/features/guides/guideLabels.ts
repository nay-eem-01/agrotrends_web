import type { GuideGroup, GuideKind, GuideSetup } from '../../api/growGuides'

export const kindLabels: Record<GuideKind, string> = {
  PLANT: 'Grow a plant',
  SETUP: 'Set up my space',
  PROBLEM: 'Fix a problem',
}

export const groupLabels: Record<GuideGroup, string> = {
  VEGETABLE: 'Vegetables',
  LEAFY_GREEN: 'Leafy greens',
  HERB: 'Herbs and spices',
  ROOT_CROP: 'Root crops',
  CLIMBER: 'Climbers',
  FRUIT: 'Fruits',
  FLOWER: 'Flowers',
  ORNAMENTAL: 'Ornamentals',
  MICROGREEN: 'Microgreens',
  SUNLIGHT_SPACE: 'Sunlight and space',
  CONTAINER_SOIL: 'Containers, soil and drainage',
  SEASONAL_CARE: 'Seasonal care',
  LEAVES: 'Leaf problems',
  FLOWERING: 'Flowering problems',
  PESTS: 'Pests',
  WEATHER: 'Weather',
}

export const setupLabels: Record<GuideSetup, string> = {
  ROOFTOP: 'Rooftop',
  BALCONY: 'Balcony',
  SMALL_PLOT: 'Small plot',
}

export const groupsByKind: Record<GuideKind, GuideGroup[]> = {
  PLANT: ['VEGETABLE', 'LEAFY_GREEN', 'HERB', 'ROOT_CROP', 'CLIMBER', 'FRUIT', 'FLOWER', 'ORNAMENTAL', 'MICROGREEN'],
  SETUP: ['SUNLIGHT_SPACE', 'CONTAINER_SOIL', 'SEASONAL_CARE'],
  PROBLEM: ['LEAVES', 'FLOWERING', 'PESTS', 'WEATHER'],
}

export function guideHtmlLang(language: 'BN' | 'EN') {
  return language === 'BN' ? 'bn' : 'en'
}
