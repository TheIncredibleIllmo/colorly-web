import { describe, expect, it } from 'vitest';
import { type CropBox, MIN_CROP_SIDE, moveCrop, resizeCrop } from './photoCrop';

const box: CropBox = { left: 0.2, top: 0.3, width: 0.5, height: 0.2 };
const expectBox = (actual: CropBox, expected: CropBox) => {
  expect(actual.left).toBeCloseTo(expected.left);
  expect(actual.top).toBeCloseTo(expected.top);
  expect(actual.width).toBeCloseTo(expected.width);
  expect(actual.height).toBeCloseTo(expected.height);
};

describe('moveCrop', () => {
  it('moves the box by the given fraction of the picture', () => {
    expectBox(moveCrop(box, 0.1, -0.05), { left: 0.3, top: 0.25, width: 0.5, height: 0.2 });
  });

  it('keeps the box inside the picture at every edge', () => {
    expectBox(moveCrop(box, -5, -5), { left: 0, top: 0, width: 0.5, height: 0.2 });
    expectBox(moveCrop(box, 5, 5), { left: 0.5, top: 0.8, width: 0.5, height: 0.2 });
  });
});

describe('resizeCrop', () => {
  it('grows and shrinks the box from its bottom-right corner', () => {
    expectBox(resizeCrop(box, 0.1, 0.05), { left: 0.2, top: 0.3, width: 0.6, height: 0.25 });
    expectBox(resizeCrop(box, -0.2, -0.05), { left: 0.2, top: 0.3, width: 0.3, height: 0.15 });
  });

  it('never makes the box smaller than the minimum, nor larger than the picture from its corner', () => {
    expectBox(resizeCrop(box, -5, -5), { left: 0.2, top: 0.3, width: MIN_CROP_SIDE, height: MIN_CROP_SIDE });
    expectBox(resizeCrop(box, 5, 5), { left: 0.2, top: 0.3, width: 0.8, height: 0.7 });
  });
});
