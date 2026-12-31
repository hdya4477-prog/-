import { MINISTERIAL_PART_1 } from './ministerialPart1';
import { MINISTERIAL_PART_2 } from './ministerialPart2';
import { MINISTERIAL_PART_3 } from './ministerialPart3';
import { MINISTERIAL_PART_4 } from './ministerialPart4';
import { MINISTERIAL_PART_5 } from './ministerialPart5';
import { MINISTERIAL_PART_6 } from './ministerialPart6';
import { MINISTERIAL_PART_7 } from './ministerialPart7';
import { MINISTERIAL_PART_8 } from './ministerialPart8';
import { MINISTERIAL_PART_9 } from './ministerialPart9';
import { MINISTERIAL_PART_10 } from './ministerialPart10';
import { MINISTERIAL_PART_11 } from './ministerialPart11';
import { MINISTERIAL_PART_12 } from './ministerialPart12';
import { MINISTERIAL_PART_13 } from './ministerialPart13';
import { MINISTERIAL_PART_14 } from './ministerialPart14';
import type { MinisterialQuestion, MinisterialQuestionType } from '../types';

export const MINISTERIAL_QUESTIONS: MinisterialQuestion[] = [
  ...MINISTERIAL_PART_1,
  ...MINISTERIAL_PART_2,
  ...MINISTERIAL_PART_3,
  ...MINISTERIAL_PART_4,
  ...MINISTERIAL_PART_5,
  ...MINISTERIAL_PART_6,
  ...MINISTERIAL_PART_7,
  ...MINISTERIAL_PART_8,
  ...MINISTERIAL_PART_9,
  ...MINISTERIAL_PART_10,
  ...MINISTERIAL_PART_11,
  ...MINISTERIAL_PART_12,
  ...MINISTERIAL_PART_13,
  ...MINISTERIAL_PART_14,
];

export const MINISTERIAL_SECTIONS: string[] = Array.from(
  new Set(MINISTERIAL_QUESTIONS.map((q) => q.section)),
);

export const MINISTERIAL_TYPES: MinisterialQuestionType[] = [
  'تعريف',
  'علل',
  'فراغات',
  'اختيارات',
  'مقارنة',
  'موقع وأهمية',
  'تركيب كيميائي',
  'حدد المسؤول',
  'مثل لما يأتي',
  'شرح وتعداد',
  'رسم',
];
