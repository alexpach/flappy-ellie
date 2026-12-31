import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene } from 'three';
import { PipeManager, PIPE_COLLAR_RADIUS } from '../src/pipes.js';
import { SkyEvents } from '../src/sky-events.js';

test('only the current first-person entrance clears, without changing collisions or scoring', () => {
  const pipes = new PipeManager(new Scene());
  const [pipe, next] = pipes.pipes;
  const { z, gapY, gapHeight } = pipe;
  pipes.update(0, z + 6, 0, '1st');
  assert.ok(pipe.topGroup.visible);

  for (const mode of ['1st', 'side', '1st', '3rd', '1st']) {
    pipes.update(0, z + PIPE_COLLAR_RADIUS, 0, mode);
    assert.equal(pipe.topGroup.visible, mode !== '1st');
    assert.equal(pipe.ringGroup.visible, mode !== '1st');
    assert.ok(pipe.bottomGroup.visible && next.topGroup.visible);
  }

  assert.ok(pipes.checkPlayer(gapY + gapHeight / 2, z).hit);
  assert.ok(pipes.checkPlayer(gapY - gapHeight / 2, z).hit);
  assert.equal(pipes.checkPlayer(gapY, z).hit, false);
  assert.equal(pipes.checkPlayer(gapY, z - 0.3).scoredPipe, pipe);
  assert.equal(pipes.checkPlayer(gapY, z - 0.5).scoredPipe, null);

  pipes.update(0.25, z - 5, 0.25, '1st');
  assert.ok(pipe.topGroup.visible && !pipe.ringGroup.visible);
  pipes.update(1, z - 20, 1.25, '1st');
  assert.ok(pipe.z < next.z && pipe.topGroup.visible && pipe.ringGroup.visible);
  pipes.update(0, pipe.z, 2, '1st');
  pipes.reset();
  assert.ok(pipe.topGroup.visible && pipe.ringGroup.visible);
});

test('sky events start 8 to 15 pipes apart, never repeat back to back, and reset on retry', () => {
  const sky = new SkyEvents(new Scene());
  let lastScore = 0;
  let previous = null;
  for (let score = 1; score <= 1000; score++) {
    sky.setScore(score);
    const visible = sky.effects.filter(effect => effect.group.visible);
    if (visible.length) {
      assert.equal(visible.length, 1);
      assert.notEqual(visible[0], previous);
      assert.ok(score - lastScore >= 8 && score - lastScore <= 15);
      previous = visible[0];
      lastScore = score;
      sky.update(2, -20, 'side', 1.6);
      sky.update(1, -40, '1st', 0.5);
      sky.update(3, -80, '3rd', 1.6);
      assert.equal(previous.group.visible, false);
    }
    assert.ok(score - lastScore < 15);
  }
  sky.setScore(sky.nextScore);
  sky.reset();
  assert.ok(sky.effects.every(effect => !effect.group.visible));
  assert.ok(sky.nextScore >= 8 && sky.nextScore <= 15);
});
