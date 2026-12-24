// Run: node test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("index.html", import.meta.url), "utf8");
const block = id => html.match(new RegExp(`<script id="${id}"[^>]*>([\\s\\S]*?)</script>`))[1];
const { parseQuestions, pickAnswers, planGame, LEVELS } = new Function(`${block("logic")}; return { parseQuestions, pickAnswers, planGame, LEVELS };`)();
const QUESTIONS = parseQuestions(block("questions"));

assert.equal(QUESTIONS.length, 500);
assert.equal(new Set(QUESTIONS.map(q => q.text.toLowerCase())).size, 500, "duplicate question");
for (const q of QUESTIONS) {
  assert.ok(q.level, `unknown level: ${q.text}`);
  assert.ok(q.text.startsWith("Name nine "), q.text);
  const names = q.answers.map(a => a.name.toLowerCase());
  assert.ok(names.length > 9, `needs more than 9 answers: ${q.text}`);
  assert.equal(new Set(names).size, names.length, `duplicate answer: ${q.text}`);
  assert.ok(!names.includes(q.trap?.toLowerCase()), `trap is also an answer: ${q.text}`);
  assert.ok([...names, q.trap ?? "-"].every(n => n && n === n.trim()), `blank or padded answer: ${q.text}`);

  const nine = pickAnswers(q, false);
  assert.deepEqual(nine.map(a => a.points), [1, 1, 1, 2, 2, 2, 2, 5, 5], q.text);
  if (q.trap) assert.equal(pickAnswers(q, true)[9].points, -5, q.text);
}
for (const a of pickAnswers(QUESTIONS[0], false)) a.hit = true;
assert.ok(pickAnswers(QUESTIONS[0], false).every(a => !a.hit), "taps must not carry over to the next time a question is used");

// Fairness: in every round all players get the same level and the same trap rule, and no question repeats in a game.
for (const players of [2, 3, 4]) for (let rounds = 1; rounds <= 10; rounds++) {
  const played = new Set();
  for (let game = 0; game < 60; game++) {
    const plan = planGame(QUESTIONS, players, rounds, played);
    assert.equal(plan.length, players * rounds);
    assert.equal(new Set(plan.map(t => t.question)).size, plan.length, "repeat inside a game");
    plan.forEach((t, i) => {
      const first = plan[i - i % players];
      assert.equal(t.question.level, first.question.level);
      assert.equal(t.withTrap, first.withTrap);
      assert.ok(!t.withTrap || t.question.trap);
    });
  }
}
console.log(`ok, ${QUESTIONS.length} questions:`, LEVELS.map(l => `${QUESTIONS.filter(q => q.level === l).length} ${l}`).join(", ") + `, ${QUESTIONS.filter(q => q.trap).length} with a trap`);
